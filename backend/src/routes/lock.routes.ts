import { Router } from 'express';
import LockController from '../controllers/lock.controller';
import { authMiddleware, adminMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas generales
router.get('/', LockController.list.bind(LockController));
router.get('/:id', LockController.getById.bind(LockController));

// Operaciones sobre cerraduras
router.post('/:id/unlock', LockController.unlock.bind(LockController));
router.get('/:id/battery', LockController.getBattery.bind(LockController));

// Sincronización (solo admin)
router.post('/sync', adminMiddleware, LockController.sync.bind(LockController));

export default router;