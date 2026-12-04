import { Request, Response } from 'express';
import pool from '../config/database';
import ttlockService from '../services/ttlock.service';

// Create passcode
export const createPasscode = async (req: Request, res: Response): Promise<void> => {
  const { lock_id, passcode_name, passcode_type, startDate, endDate } = req.body;
  const userId = req.user?.id;

  try {
    if (!lock_id || !passcode_name || !passcode_type) {
      res.status(400).json({ message: 'Faltan campos requeridos' });
      return;
    }

    if (passcode_type === 2 && (!startDate || !endDate)) {
      res.status(400).json({
        message: 'Los códigos temporales requieren fecha de inicio y fin'
      });
      return;
    }

    const lockResult = await pool.query(
      `SELECT l.* FROM locks l
       JOIN user_locks ul ON l.id = ul.lock_id
       WHERE l.id = $1 AND ul.user_id = $2`,
      [lock_id, userId]
    );

    if (lockResult.rows.length === 0) {
      res.status(404).json({ message: 'Cerradura no encontrada o sin acceso' });
      return;
    }

    const lock = lockResult.rows[0];

    // Intentar crear en TTLock
    let ttlockResult;
    try {
      ttlockResult = await ttlockService.addKeyboardPassword(
        lock.ttlock_id,
        passcode_name,
        passcode_type,
        startDate,
        endDate
      );
    } catch (ttlockError: any) {
      console.error('Error creando passcode:', ttlockError.message);
      res.status(500).json({
        message: 'Error al crear código en la cerradura. La cerradura debe estar conectada y accesible.'
      });
      return;
    }

    // Guardar en BD
    const result = await pool.query(
      `INSERT INTO passcodes (lock_id, ttlock_passcode_id, passcode, passcode_name, passcode_type, start_date, end_date, active, used, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, true, false, $8)
       RETURNING *`,
      [
        lock_id,
        ttlockResult.keyboardPwdId,
        ttlockResult.keyboardPwd,
        passcode_name,
        passcode_type,
        passcode_type === 2 ? startDate : null,
        passcode_type === 2 ? endDate : null,
        userId
      ]
    );

    const passcode = result.rows[0];

    await pool.query(
      `INSERT INTO activity_log (user_id, lock_id, action_type, action_details, ip_address, user_agent)
       VALUES ($1, $2, 'create_passcode', $3, $4, $5)`,
      [
        userId,
        lock_id,
        JSON.stringify({ passcode_name, passcode_type }),
        req.ip,
        req.get('user-agent')
      ]
    );

    res.status(201).json({
      message: 'Código creado exitosamente',
      passcode: passcode
    });
  } catch (error: any) {
    console.error('Error al crear código:', error);
    res.status(500).json({
      message: error.message || 'Error al crear código de acceso'
    });
  }
};

// Get passcodes for a lock
export const getPasscodesByLock = async (req: Request, res: Response): Promise<void> => {
  const lockId = parseInt(req.params.lockId);
  const userId = req.user?.id;

  try {
    const accessCheck = await pool.query(
      `SELECT l.id FROM locks l
       JOIN user_locks ul ON l.id = ul.lock_id
       WHERE l.id = $1 AND ul.user_id = $2`,
      [lockId, userId]
    );

    if (accessCheck.rows.length === 0) {
      res.status(404).json({ message: 'Cerradura no encontrada o sin acceso' });
      return;
    }

    const result = await pool.query(
      `SELECT 
        p.id,
        p.lock_id,
        p.ttlock_passcode_id,
        p.passcode,
        p.passcode_name,
        p.passcode_type,
        p.start_date,
        p.end_date,
        p.used,
        p.active,
        p.created_at,
        p.deleted_at,
        CASE 
          WHEN u.id IS NOT NULL THEN json_build_object('id', u.id, 'username', u.username)
          ELSE NULL
        END as created_by
       FROM passcodes p
       LEFT JOIN users u ON p.created_by = u.id
       WHERE p.lock_id = $1 AND p.deleted_at IS NULL
       ORDER BY p.created_at DESC`,
      [lockId]
    );

    res.json({ passcodes: result.rows, count: result.rows.length });
  } catch (error: any) {
    console.error('Error al obtener códigos:', error);
    res.status(500).json({
      message: 'Error al obtener códigos'
    });
  }
};

// Delete passcode
export const deletePasscode = async (req: Request, res: Response): Promise<void> => {
  const passcodeId = parseInt(req.params.id);
  const userId = req.user?.id;

  try {
    const passcodeResult = await pool.query(
      `SELECT p.*, l.ttlock_id, l.lock_name
       FROM passcodes p
       JOIN locks l ON p.lock_id = l.id
       JOIN user_locks ul ON l.id = ul.lock_id
       WHERE p.id = $1 AND ul.user_id = $2`,
      [passcodeId, userId]
    );

    if (passcodeResult.rows.length === 0) {
      res.status(404).json({ message: 'Código no encontrado o sin acceso' });
      return;
    }

    const passcode = passcodeResult.rows[0];

    // Intentar eliminar en TTLock
    try {
      await ttlockService.deleteKeyboardPassword(
        passcode.ttlock_id,
        passcode.ttlock_passcode_id
      );
    } catch (ttlockError: any) {
      console.error('Error eliminando passcode en TTLock:', ttlockError.message);
      // Continuar con la eliminación en BD aunque falle en TTLock
    }

    // Soft delete en BD
    await pool.query(
      'UPDATE passcodes SET deleted_at = NOW() WHERE id = $1',
      [passcodeId]
    );

    await pool.query(
      `INSERT INTO activity_log (user_id, lock_id, action_type, action_details, ip_address, user_agent)
       VALUES ($1, $2, 'delete_passcode', $3, $4, $5)`,
      [
        userId,
        passcode.lock_id,
        JSON.stringify({ passcode_name: passcode.passcode_name }),
        req.ip,
        req.get('user-agent')
      ]
    );

    res.json({
      message: 'Código eliminado exitosamente'
    });
  } catch (error: any) {
    console.error('Error al eliminar código:', error);
    res.status(500).json({
      message: error.message || 'Error al eliminar código'
    });
  }
};
