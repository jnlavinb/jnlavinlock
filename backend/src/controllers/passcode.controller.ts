import { Request, Response } from 'express';
import { query } from '../config/database';
import LockModel from '../models/lock.model';
import ActivityModel from '../models/activity.model';
import ttlockService from '../services/ttlock.service';

class PasscodeController {
  /**
   * POST /api/passcodes
   * Crear un nuevo passcode
   */
  async create(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const {
        lock_id,
        passcode_type, // 1=Permanente, 2=Temporal, 3=Un solo uso
        passcode_name,
        start_date,
        end_date
      } = req.body;

      // Validar campos requeridos
      if (!lock_id || !passcode_type) {
        res.status(400).json({
          error: 'Datos incompletos',
          message: 'lock_id y passcode_type son requeridos'
        });
        return;
      }

      // Validar tipo de passcode
      if (![1, 2, 3].includes(passcode_type)) {
        res.status(400).json({
          error: 'Tipo inválido',
          message: 'passcode_type debe ser 1 (Permanente), 2 (Temporal) o 3 (Un solo uso)'
        });
        return;
      }

      // Verificar acceso a la cerradura
      if (req.user.role !== 'admin') {
        const permissions = await LockModel.getUserPermissions(lock_id, req.user.id);
        if (!permissions || !permissions.can_generate_codes) {
          res.status(403).json({
            error: 'Acceso denegado',
            message: 'No tienes permiso para generar códigos en esta cerradura'
          });
          return;
        }
      }

      // Obtener cerradura
      const lock = await LockModel.findById(lock_id);

      if (!lock) {
        res.status(404).json({ error: 'Cerradura no encontrada' });
        return;
      }

      // Validar fechas si es temporal
      if (passcode_type === 2) {
        if (!start_date || !end_date) {
          res.status(400).json({
            error: 'Fechas requeridas',
            message: 'start_date y end_date son requeridos para códigos temporales'
          });
          return;
        }

        const startTimestamp = new Date(start_date).getTime();
        const endTimestamp = new Date(end_date).getTime();

        if (endTimestamp <= startTimestamp) {
          res.status(400).json({
            error: 'Fechas inválidas',
            message: 'end_date debe ser posterior a start_date'
          });
          return;
        }
      }

      // Crear passcode en TTLock
      try {
        const ttlockPasscode = await ttlockService.createPasscode(
          lock.ttlock_id,
          passcode_type,
          start_date ? new Date(start_date).getTime() : undefined,
          end_date ? new Date(end_date).getTime() : undefined,
          passcode_name
        );

        // Guardar en base de datos
        const result = await query(
          `INSERT INTO passcodes 
           (lock_id, created_by, ttlock_passcode_id, passcode, passcode_type, passcode_name, start_date, end_date)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           RETURNING *`,
          [
            lock_id,
            req.user.id,
            ttlockPasscode.keyboardPwdId,
            ttlockPasscode.keyboardPwd,
            passcode_type,
            passcode_name || ttlockPasscode.keyboardPwdName,
            start_date ? new Date(start_date) : null,
            end_date ? new Date(end_date) : null
          ]
        );

        const savedPasscode = result.rows[0];

        // Registrar actividad
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: lock_id,
          action_type: 'create_passcode',
          action_details: {
            lock_name: lock.lock_name,
            passcode_type,
            passcode_name: passcode_name || ttlockPasscode.keyboardPwdName,
            start_date,
            end_date
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: true
        });

        res.status(201).json({
          message: 'Passcode creado exitosamente',
          passcode: {
            id: savedPasscode.id,
            code: savedPasscode.passcode,
            type: passcode_type,
            name: savedPasscode.passcode_name,
            start_date: savedPasscode.start_date,
            end_date: savedPasscode.end_date,
            lock_name: lock.lock_name
          }
        });

      } catch (ttlockError: any) {
        // Registrar fallo
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: lock_id,
          action_type: 'create_passcode',
          action_details: {
            lock_name: lock.lock_name,
            passcode_type
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: ttlockError.message
        });

        res.status(500).json({
          error: 'Error al crear passcode',
          message: ttlockError.message
        });
      }

    } catch (error: any) {
      console.error('Error en create passcode:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al crear passcode'
      });
    }
  }

  /**
   * GET /api/passcodes/lock/:lockId
   * Listar passcodes de una cerradura
   */
  async listByLock(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const lockId = parseInt(req.params.lockId);

      if (isNaN(lockId)) {
        res.status(400).json({ error: 'ID inválido' });
        return;
      }

      // Verificar acceso
      if (req.user.role !== 'admin') {
        const hasAccess = await LockModel.userHasAccess(lockId, req.user.id);
        if (!hasAccess) {
          res.status(403).json({
            error: 'Acceso denegado'
          });
          return;
        }
      }

      // Obtener passcodes activos
      const result = await query(
        `SELECT 
          p.*,
          l.lock_name,
          u.username as created_by_username,
          u.full_name as created_by_name
         FROM passcodes p
         LEFT JOIN locks l ON p.lock_id = l.id
         LEFT JOIN users u ON p.created_by = u.id
         WHERE p.lock_id = $1 AND p.active = true
         ORDER BY p.created_at DESC`,
        [lockId]
      );

      res.json({
        passcodes: result.rows,
        count: result.rows.length
      });

    } catch (error: any) {
      console.error('Error listando passcodes:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al listar passcodes'
      });
    }
  }

  /**
   * DELETE /api/passcodes/:id
   * Eliminar un passcode
   */
  async delete(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const passcodeId = parseInt(req.params.id);

      if (isNaN(passcodeId)) {
        res.status(400).json({ error: 'ID inválido' });
        return;
      }

      // Obtener passcode
      const passcodeResult = await query(
        'SELECT * FROM passcodes WHERE id = $1',
        [passcodeId]
      );

      if (passcodeResult.rows.length === 0) {
        res.status(404).json({ error: 'Passcode no encontrado' });
        return;
      }

      const passcode = passcodeResult.rows[0];

      // Verificar acceso a la cerradura
      if (req.user.role !== 'admin') {
        const permissions = await LockModel.getUserPermissions(passcode.lock_id, req.user.id);
        if (!permissions || !permissions.can_generate_codes) {
          res.status(403).json({
            error: 'Acceso denegado',
            message: 'No tienes permiso para eliminar códigos de esta cerradura'
          });
          return;
        }
      }

      // Obtener cerradura
      const lock = await LockModel.findById(passcode.lock_id);

      if (!lock) {
        res.status(404).json({ error: 'Cerradura no encontrada' });
        return;
      }

      // Eliminar en TTLock
      try {
        await ttlockService.deletePasscode(lock.ttlock_id, passcode.ttlock_passcode_id);

        // Marcar como eliminado en base de datos (soft delete)
        await query(
          `UPDATE passcodes 
           SET active = false, deleted_at = NOW()
           WHERE id = $1`,
          [passcodeId]
        );

        // Registrar actividad
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: passcode.lock_id,
          action_type: 'delete_passcode',
          action_details: {
            lock_name: lock.lock_name,
            passcode_name: passcode.passcode_name
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: true
        });

        res.json({
          message: 'Passcode eliminado exitosamente'
        });

      } catch (ttlockError: any) {
        // Registrar fallo
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: passcode.lock_id,
          action_type: 'delete_passcode',
          action_details: {
            lock_name: lock.lock_name,
            passcode_name: passcode.passcode_name
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: ttlockError.message
        });

        res.status(500).json({
          error: 'Error al eliminar passcode',
          message: ttlockError.message
        });
      }

    } catch (error: any) {
      console.error('Error en delete passcode:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al eliminar passcode'
      });
    }
  }
}

export default new PasscodeController();