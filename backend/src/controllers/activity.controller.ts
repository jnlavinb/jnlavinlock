import { Request, Response } from 'express';
import ActivityModel from '../models/activity.model';

class ActivityController {
  /**
   * GET /api/activity
   * Obtener registro de actividad con filtros
   */
  async list(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const {
        user_id,
        lock_id,
        action_type,
        success,
        start_date,
        end_date,
        limit = '50',
        offset = '0'
      } = req.query;

      // Construir filtros
      const filters: any = {
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      };

      if (user_id) filters.userId = parseInt(user_id as string);
      if (lock_id) filters.lockId = parseInt(lock_id as string);
      if (action_type) filters.actionType = action_type as string;
      if (success !== undefined) filters.success = success === 'true';
      if (start_date) filters.startDate = new Date(start_date as string);
      if (end_date) filters.endDate = new Date(end_date as string);

      // Si es operador, solo puede ver su propia actividad
      if (req.user.role !== 'admin') {
        filters.userId = req.user.id;
      }

      // Obtener actividades
      const activities = await ActivityModel.getFiltered(filters);
      const total = await ActivityModel.count(filters);

      res.json({
        activities,
        pagination: {
          total,
          limit: filters.limit,
          offset: filters.offset,
          pages: Math.ceil(total / filters.limit)
        }
      });

    } catch (error: any) {
      console.error('Error listando actividad:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener registro de actividad'
      });
    }
  }

  /**
   * GET /api/activity/recent
   * Obtener actividad reciente (últimas 50)
   */
  async recent(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const limit = parseInt(req.query.limit as string) || 50;

      // Si es operador, solo su actividad
      const activities = req.user.role === 'admin'
        ? await ActivityModel.getRecent(limit)
        : await ActivityModel.getByUser(req.user.id, limit);

      res.json({
        activities,
        count: activities.length
      });

    } catch (error: any) {
      console.error('Error obteniendo actividad reciente:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener actividad reciente'
      });
    }
  }

  /**
   * GET /api/activity/user/:userId
   * Obtener actividad de un usuario específico
   */
  async byUser(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const userId = parseInt(req.params.userId);

      if (isNaN(userId)) {
        res.status(400).json({ error: 'ID inválido' });
        return;
      }

      // Solo admin puede ver actividad de otros usuarios
      if (req.user.role !== 'admin' && req.user.id !== userId) {
        res.status(403).json({
          error: 'Acceso denegado',
          message: 'Solo puedes ver tu propia actividad'
        });
        return;
      }

      const limit = parseInt(req.query.limit as string) || 50;
      const activities = await ActivityModel.getByUser(userId, limit);

      res.json({
        activities,
        count: activities.length
      });

    } catch (error: any) {
      console.error('Error obteniendo actividad de usuario:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener actividad del usuario'
      });
    }
  }

  /**
   * GET /api/activity/lock/:lockId
   * Obtener actividad de una cerradura
   */
  async byLock(req: Request, res: Response): Promise<void> {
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

      const limit = parseInt(req.query.limit as string) || 50;
      const activities = await ActivityModel.getByLock(lockId, limit);

      res.json({
        activities,
        count: activities.length
      });

    } catch (error: any) {
      console.error('Error obteniendo actividad de cerradura:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener actividad de la cerradura'
      });
    }
  }

  /**
   * GET /api/activity/stats/:userId
   * Obtener estadísticas de actividad de un usuario
   */
  async stats(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'No autorizado' });
        return;
      }

      const userId = parseInt(req.params.userId);

      if (isNaN(userId)) {
        res.status(400).json({ error: 'ID inválido' });
        return;
      }

      // Solo admin puede ver stats de otros usuarios
      if (req.user.role !== 'admin' && req.user.id !== userId) {
        res.status(403).json({
          error: 'Acceso denegado'
        });
        return;
      }

      const stats = await ActivityModel.getUserStats(userId);

      res.json({
        user_id: userId,
        stats
      });

    } catch (error: any) {
      console.error('Error obteniendo estadísticas:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener estadísticas'
      });
    }
  }

  /**
   * GET /api/activity/types
   * Obtener tipos de acciones disponibles
   */
  async actionTypes(req: Request, res: Response): Promise<void> {
    try {
      const types = [
        { value: 'login', label: 'Inicio de sesión' },
        { value: 'logout', label: 'Cierre de sesión' },
        { value: 'unlock', label: 'Desbloqueo de cerradura' },
        { value: 'create_passcode', label: 'Creación de código' },
        { value: 'delete_passcode', label: 'Eliminación de código' },
        { value: 'sync_locks', label: 'Sincronización de cerraduras' },
        { value: 'change_password', label: 'Cambio de contraseña' }
      ];

      res.json({ types });

    } catch (error: any) {
      console.error('Error obteniendo tipos de acción:', error);
      res.status(500).json({
        error: 'Error interno'
      });
    }
  }
}

export default new ActivityController();