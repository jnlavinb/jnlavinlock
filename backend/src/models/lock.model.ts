import { query } from '../config/database';

export interface Lock {
  id: number;
  ttlock_id: number;
  lock_name: string;
  lock_alias: string | null;
  location: string | null;
  lock_mac: string | null;
  feature_value: string | null;
  notes: string | null;
  active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateLockData {
  ttlock_id: number;
  lock_name: string;
  lock_alias?: string;
  location?: string;
  lock_mac?: string;
  feature_value?: string;
  notes?: string;
}

export interface LockWithStatus extends Lock {
  battery_level: number | null;
  is_locked: boolean | null;
  last_sync: Date | null;
}

class LockModel {
  /**
   * Buscar cerradura por ID
   */
  async findById(id: number): Promise<Lock | null> {
    const result = await query(
      'SELECT * FROM locks WHERE id = $1',
      [id]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Buscar cerradura por TTLock ID
   */
  async findByTTLockId(ttlock_id: number): Promise<Lock | null> {
    const result = await query(
      'SELECT * FROM locks WHERE ttlock_id = $1',
      [ttlock_id]
    );
    
    return result.rows[0] || null;
  }

  /**
   * Listar todas las cerraduras activas
   */
  async findAll(activeOnly: boolean = true): Promise<Lock[]> {
    const sql = activeOnly
      ? 'SELECT * FROM locks WHERE active = true ORDER BY lock_name'
      : 'SELECT * FROM locks ORDER BY lock_name';
    
    const result = await query(sql);
    return result.rows;
  }

  /**
   * Listar cerraduras con estado (incluye batería)
   */
  async findAllWithStatus(): Promise<LockWithStatus[]> {
    const result = await query(`
      SELECT 
        l.*,
        lsc.battery_level,
        lsc.is_locked,
        lsc.last_sync
      FROM locks l
      LEFT JOIN lock_status_cache lsc ON l.id = lsc.lock_id
      WHERE l.active = true
      ORDER BY l.lock_name
    `);
    
    return result.rows;
  }

  /**
   * Listar cerraduras de un usuario específico
   */
  async findByUserId(userId: number): Promise<LockWithStatus[]> {
    const result = await query(`
      SELECT 
        l.*,
        lsc.battery_level,
        lsc.is_locked,
        lsc.last_sync,
        ul.can_unlock,
        ul.can_generate_codes
      FROM locks l
      INNER JOIN user_locks ul ON l.id = ul.lock_id
      LEFT JOIN lock_status_cache lsc ON l.id = lsc.lock_id
      WHERE ul.user_id = $1 AND l.active = true
      ORDER BY l.lock_name
    `, [userId]);
    
    return result.rows;
  }

  /**
   * Crear nueva cerradura
   */
  async create(lockData: CreateLockData): Promise<Lock> {
    const result = await query(
      `INSERT INTO locks (ttlock_id, lock_name, lock_alias, location, lock_mac, feature_value, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        lockData.ttlock_id,
        lockData.lock_name,
        lockData.lock_alias || null,
        lockData.location || null,
        lockData.lock_mac || null,
        lockData.feature_value || null,
        lockData.notes || null
      ]
    );

    return result.rows[0];
  }

  /**
   * Actualizar cerradura
   */
  async update(id: number, updates: Partial<CreateLockData>): Promise<Lock | null> {
    const fields: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (updates.lock_name !== undefined) {
      fields.push(`lock_name = $${paramCount++}`);
      values.push(updates.lock_name);
    }

    if (updates.lock_alias !== undefined) {
      fields.push(`lock_alias = $${paramCount++}`);
      values.push(updates.lock_alias);
    }

    if (updates.location !== undefined) {
      fields.push(`location = $${paramCount++}`);
      values.push(updates.location);
    }

    if (updates.notes !== undefined) {
      fields.push(`notes = $${paramCount++}`);
      values.push(updates.notes);
    }

    if (fields.length === 0) {
      return null;
    }

    values.push(id);

    const result = await query(
      `UPDATE locks 
       SET ${fields.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      values
    );

    return result.rows[0] || null;
  }

  /**
   * Actualizar cache de estado
   */
  async updateStatusCache(
    lockId: number, 
    batteryLevel: number | null, 
    isLocked: boolean | null
  ): Promise<void> {
    await query(
      `INSERT INTO lock_status_cache (lock_id, battery_level, is_locked, last_sync)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (lock_id) 
       DO UPDATE SET 
         battery_level = $2,
         is_locked = $3,
         last_sync = NOW()`,
      [lockId, batteryLevel, isLocked]
    );
  }

  /**
   * Asignar cerradura a usuario
   */
  async assignToUser(
    lockId: number, 
    userId: number, 
    canUnlock: boolean = true,
    canGenerateCodes: boolean = true
  ): Promise<void> {
    await query(
      `INSERT INTO user_locks (lock_id, user_id, can_unlock, can_generate_codes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, lock_id) DO UPDATE
       SET can_unlock = $3, can_generate_codes = $4`,
      [lockId, userId, canUnlock, canGenerateCodes]
    );
  }

  /**
   * Desasignar cerradura de usuario
   */
  async unassignFromUser(lockId: number, userId: number): Promise<boolean> {
    const result = await query(
      'DELETE FROM user_locks WHERE lock_id = $1 AND user_id = $2',
      [lockId, userId]
    );

    return (result.rowCount || 0) > 0;
  }

  /**
   * Verificar si usuario tiene acceso a una cerradura
   */
  async userHasAccess(lockId: number, userId: number): Promise<boolean> {
    const result = await query(
      'SELECT 1 FROM user_locks WHERE lock_id = $1 AND user_id = $2',
      [lockId, userId]
    );

    return result.rows.length > 0;
  }

  /**
   * Verificar permisos de usuario en cerradura
   */
  async getUserPermissions(lockId: number, userId: number): Promise<{
    can_unlock: boolean;
    can_generate_codes: boolean;
  } | null> {
    const result = await query(
      'SELECT can_unlock, can_generate_codes FROM user_locks WHERE lock_id = $1 AND user_id = $2',
      [lockId, userId]
    );

    return result.rows[0] || null;
  }

  /**
   * Desactivar cerradura (soft delete)
   */
  async deactivate(id: number): Promise<boolean> {
    const result = await query(
      'UPDATE locks SET active = false WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }

  /**
   * Activar cerradura
   */
  async activate(id: number): Promise<boolean> {
    const result = await query(
      'UPDATE locks SET active = true WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }

  /**
   * Eliminar cerradura permanentemente
   */
  async delete(id: number): Promise<boolean> {
    const result = await query(
      'DELETE FROM locks WHERE id = $1',
      [id]
    );

    return (result.rowCount || 0) > 0;
  }
}

export default new LockModel();