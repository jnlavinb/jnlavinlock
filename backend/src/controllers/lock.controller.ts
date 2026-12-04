import { Request, Response } from 'express';
import LockModel from '../models/lock.model';
import ActivityModel from '../models/activity.model';
import ttlockService from '../services/ttlock.service';

class LockController {
  /**
   * GET /api/locks
   * Listar todas las cerraduras del usuario
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      // Si es admin, ver todas las cerraduras
      // Si es operador, solo las asignadas
      const locks = req.user.role === 'admin'
        ? await LockModel.findAllWithStatus()
        : await LockModel.findByUserId(req.user.id);

      res.json({
        locks,
        count: locks.length
      });

    } catch (error: any) {
      console.error('Error listando cerraduras:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al listar cerraduras'
      });
    }
  }

  /**
   * GET /api/locks/:id
   * Obtener detalles de una cerradura
   */
  async getById(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const lockId = parseInt(req.params.id);

      if (isNaN(lockId)) {
        res.status(400).json({
          error: 'ID inválido'
        });
        return;
      }

      // Verificar acceso si no es admin
      if (req.user.role !== 'admin') {
        const hasAccess = await LockModel.userHasAccess(lockId, req.user.id);
        if (!hasAccess) {
          res.status(403).json({
            error: 'Acceso denegado',
            message: 'No tienes acceso a esta cerradura'
          });
          return;
        }
      }

      const lock = await LockModel.findById(lockId);

      if (!lock) {
        res.status(404).json({
          error: 'Cerradura no encontrada'
        });
        return;
      }

      res.json({ lock });

    } catch (error: any) {
      console.error('Error obteniendo cerradura:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener cerradura'
      });
    }
  }

  /**
   * POST /api/locks/:id/unlock
   * Desbloquear una cerradura
   */
  async unlock(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const lockId = parseInt(req.params.id);

      if (isNaN(lockId)) {
        res.status(400).json({ error: 'ID inválido' });
        return;
      }

      // Verificar acceso
      if (req.user.role !== 'admin') {
        const permissions = await LockModel.getUserPermissions(lockId, req.user.id);
        if (!permissions || !permissions.can_unlock) {
          res.status(403).json({
            error: 'Acceso denegado',
            message: 'No tienes permiso para desbloquear esta cerradura'
          });
          return;
        }
      }

      // Obtener cerradura
      const lock = await LockModel.findById(lockId);

      if (!lock) {
        res.status(404).json({ error: 'Cerradura no encontrada' });
        return;
      }

      // Intentar desbloquear con TTLock
      try {
        await ttlockService.unlockLock(lock.ttlock_id);

        // Registrar actividad
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: lockId,
          action_type: 'unlock',
          action_details: {
            lock_name: lock.lock_name,
            ttlock_id: lock.ttlock_id
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: true
        });

        // Actualizar estado en cache
        await LockModel.updateStatusCache(lockId, null, false);

        res.json({
          message: 'Cerradura desbloqueada exitosamente',
          lock_name: lock.lock_name
        });

      } catch (ttlockError: any) {
        // Registrar fallo
        await ActivityModel.log({
          user_id: req.user.id,
          lock_id: lockId,
          action_type: 'unlock',
          action_details: {
            lock_name: lock.lock_name,
            ttlock_id: lock.ttlock_id
          },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: ttlockError.message
        });

        res.status(500).json({
          error: 'Error al desbloquear',
          message: ttlockError.message
        });
      }

    } catch (error: any) {
      console.error('Error en unlock:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al procesar desbloqueo'
      });
    }
  }

  /**
   * GET /api/locks/:id/battery
   * Consultar nivel de batería
   */
  async getBattery(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const lockId = parseInt(req.params.id);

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

      const lock = await LockModel.findById(lockId);

      if (!lock) {
        res.status(404).json({ error: 'Cerradura no encontrada' });
        return;
      }

      // Consultar batería en TTLock
      try {
        const batteryLevel = await ttlockService.getBatteryLevel(lock.ttlock_id);

        // Actualizar cache
        await LockModel.updateStatusCache(lockId, batteryLevel, null);

        res.json({
          lock_id: lockId,
          lock_name: lock.lock_name,
          battery_level: batteryLevel,
          status: batteryLevel < 20 ? 'low' : batteryLevel < 50 ? 'medium' : 'good'
        });

      } catch (ttlockError: any) {
        res.status(500).json({
          error: 'Error al consultar batería',
          message: ttlockError.message
        });
      }

    } catch (error: any) {
      console.error('Error en getBattery:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al consultar batería'
      });
    }
  }

  /**
   * POST /api/locks/sync
   * Sincronizar cerraduras desde TTLock
   * Solo para administradores
   */
  async sync(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user || req.user.role !== 'admin') {
        res.status(403).json({
          error: 'Acceso denegado',
          message: 'Solo administradores pueden sincronizar'
        });
        return;
      }

      // Obtener cerraduras desde TTLock
      const ttlockLocks = await ttlockService.getLocks();

      let created = 0;
      let updated = 0;

      for (const ttlock of ttlockLocks) {
        // Verificar si ya existe
        const existing = await LockModel.findByTTLockId(ttlock.lockId);

        if (existing) {
          // Actualizar
          await LockModel.update(existing.id, {
            lock_name: ttlock.lockName || ttlock.lockAlias,
            lock_alias: ttlock.lockAlias,
            lock_mac: ttlock.lockMac
          });

          // Actualizar batería
          await LockModel.updateStatusCache(
            existing.id,
            ttlock.electricQuantity,
            null
          );

          updated++;
        } else {
          // Crear nueva
          const newLock = await LockModel.create({
            ttlock_id: ttlock.lockId,
            lock_name: ttlock.lockName || ttlock.lockAlias || `Lock ${ttlock.lockId}`,
            lock_alias: ttlock.lockAlias,
            lock_mac: ttlock.lockMac,
            feature_value: ttlock.featureValue
          });

          // Guardar batería
          await LockModel.updateStatusCache(
            newLock.id,
            ttlock.electricQuantity,
            null
          );

          created++;
        }
      }

      // Registrar actividad
      await ActivityModel.log({
        user_id: req.user.id,
        action_type: 'sync_locks',
        action_details: {
          total: ttlockLocks.length,
          created,
          updated
        },
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        success: true
      });

      res.json({
        message: 'Sincronización completada',
        total: ttlockLocks.length,
        created,
        updated
      });

    } catch (error: any) {
      console.error('Error en sync:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al sincronizar cerraduras'
      });
    }
  }
}

export default new LockController();