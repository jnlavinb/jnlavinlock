import { Router } from 'express';
import ActivityController from '../controllers/activity.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

// Rutas específicas primero
router.get('/recent', ActivityController.recent.bind(ActivityController));
router.get('/types', ActivityController.actionTypes.bind(ActivityController));
router.get('/user/:userId', ActivityController.byUser.bind(ActivityController));
router.get('/lock/:lockId', ActivityController.byLock.bind(ActivityController));
router.get('/stats/:userId', ActivityController.stats.bind(ActivityController));

// Ruta general al final
router.get('/', ActivityController.list.bind(ActivityController));

export default router;
