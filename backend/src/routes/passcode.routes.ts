import { Router } from 'express';
import PasscodeController from '../controllers/passcode.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(authMiddleware);

router.post('/', PasscodeController.create.bind(PasscodeController));
router.get('/lock/:lockId', PasscodeController.listByLock.bind(PasscodeController));
router.delete('/:id', PasscodeController.delete.bind(PasscodeController));

export default router;