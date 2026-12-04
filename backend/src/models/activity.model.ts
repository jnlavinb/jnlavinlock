import { query } from '../config/database';

export interface ActivityLog {
  id: number;
  user_id: number | null;
  lock_id: number | null;
  action_type: string;
  action_details: any;
  ip_address: string | null;
  user_agent: string | null;
  success: boolean;
  error_message: string | null;
  created_at: Date;
}

export interface ActivityLogWithDetails extends ActivityLog {
  username: string | null;
  full_name: string | null;
  lock_name: string | null;
}

export interface CreateActivityData {
  user_id?: number;
  lock_id?: number;
  action_type: string;
  action_details?: any;
  ip_address?: string;
  user_agent?: string;
  success?: boolean;
  error_message?: string;
}

class ActivityModel {
  /**
   * Registrar nueva actividad
   */
  async log(activityData: CreateActivityData): Promise<ActivityLog> {
    const result = await query(
      `INSERT INTO activity_log 
       (user_id, lock_id, action_type, action_details, ip_address, user_agent, success, error_message)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        activityData.user_id || null,
        activityData.lock_id || null,
        activityData.action_type,
        activityData.action_details ? JSON.stringify(activityData.action_details) : null,
        activityData.ip_address || null,
        activityData.user_agent || null,
        activityData.success !== undefined ? activityData.success : true,
        activityData.error_message || null
      ]
    );

    return result.rows[0];
  }

  /**
   * Obtener actividades recientes con detalles
   */
  async getRecent(limit: number = 50, offset: number = 0): Promise<ActivityLogWithDetails[]> {
    const result = await query(
      `SELECT 
        al.*,
        u.username,
        u.full_name,
        l.lock_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN locks l ON al.lock_id = l.id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    return result.rows;
  }

  /**
   * Obtener actividades por usuario
   */
  async getByUser(userId: number, limit: number = 50): Promise<ActivityLogWithDetails[]> {
    const result = await query(
      `SELECT 
        al.*,
        u.username,
        u.full_name,
        l.lock_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN locks l ON al.lock_id = l.id
       WHERE al.user_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [userId, limit]
    );

    return result.rows;
  }

  /**
   * Obtener actividades por cerradura
   */
  async getByLock(lockId: number, limit: number = 50): Promise<ActivityLogWithDetails[]> {
    const result = await query(
      `SELECT 
        al.*,
        u.username,
        u.full_name,
        l.lock_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN locks l ON al.lock_id = l.id
       WHERE al.lock_id = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [lockId, limit]
    );

    return result.rows;
  }

  /**
   * Obtener actividades por tipo
   */
  async getByActionType(actionType: string, limit: number = 50): Promise<ActivityLogWithDetails[]> {
    const result = await query(
      `SELECT 
        al.*,
        u.username,
        u.full_name,
        l.lock_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN locks l ON al.lock_id = l.id
       WHERE al.action_type = $1
       ORDER BY al.created_at DESC
       LIMIT $2`,
      [actionType, limit]
    );

    return result.rows;
  }

  /**
   * Obtener estadísticas por usuario
   */
  async getUserStats(userId: number): Promise<{
    total_actions: number;
    unlocks: number;
    passcodes_created: number;
    failed_actions: number;
    last_activity: Date | null;
  }> {
    const result = await query(
      `SELECT 
        COUNT(*) as total_actions,
        COUNT(*) FILTER (WHERE action_type = 'unlock') as unlocks,
        COUNT(*) FILTER (WHERE action_type = 'create_passcode') as passcodes_created,
        COUNT(*) FILTER (WHERE success = false) as failed_actions,
        MAX(created_at) as last_activity
       FROM activity_log
       WHERE user_id = $1`,
      [userId]
    );

    const row = result.rows[0];
    return {
      total_actions: parseInt(row.total_actions) || 0,
      unlocks: parseInt(row.unlocks) || 0,
      passcodes_created: parseInt(row.passcodes_created) || 0,
      failed_actions: parseInt(row.failed_actions) || 0,
      last_activity: row.last_activity || null
    };
  }

  /**
   * Obtener actividades con filtros
   */
  async getFiltered(filters: {
    userId?: number;
    lockId?: number;
    actionType?: string;
    success?: boolean;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<ActivityLogWithDetails[]> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (filters.userId !== undefined) {
      conditions.push(`al.user_id = $${paramCount++}`);
      values.push(filters.userId);
    }

    if (filters.lockId !== undefined) {
      conditions.push(`al.lock_id = $${paramCount++}`);
      values.push(filters.lockId);
    }

    if (filters.actionType) {
      conditions.push(`al.action_type = $${paramCount++}`);
      values.push(filters.actionType);
    }

    if (filters.success !== undefined) {
      conditions.push(`al.success = $${paramCount++}`);
      values.push(filters.success);
    }

    if (filters.startDate) {
      conditions.push(`al.created_at >= $${paramCount++}`);
      values.push(filters.startDate);
    }

    if (filters.endDate) {
      conditions.push(`al.created_at <= $${paramCount++}`);
      values.push(filters.endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const limit = filters.limit || 50;
    const offset = filters.offset || 0;

    values.push(limit, offset);

    const result = await query(
      `SELECT 
        al.*,
        u.username,
        u.full_name,
        l.lock_name
       FROM activity_log al
       LEFT JOIN users u ON al.user_id = u.id
       LEFT JOIN locks l ON al.lock_id = l.id
       ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT $${paramCount++} OFFSET $${paramCount++}`,
      values
    );

    return result.rows;
  }

  /**
   * Contar total de actividades
   */
  async count(filters?: {
    userId?: number;
    lockId?: number;
    actionType?: string;
    success?: boolean;
  }): Promise<number> {
    const conditions: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (filters?.userId !== undefined) {
      conditions.push(`user_id = $${paramCount++}`);
      values.push(filters.userId);
    }

    if (filters?.lockId !== undefined) {
      conditions.push(`lock_id = $${paramCount++}`);
      values.push(filters.lockId);
    }

    if (filters?.actionType) {
      conditions.push(`action_type = $${paramCount++}`);
      values.push(filters.actionType);
    }

    if (filters?.success !== undefined) {
      conditions.push(`success = $${paramCount++}`);
      values.push(filters.success);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await query(
      `SELECT COUNT(*) as total FROM activity_log ${whereClause}`,
      values
    );

    return parseInt(result.rows[0].total) || 0;
  }
}

export default new ActivityModel();