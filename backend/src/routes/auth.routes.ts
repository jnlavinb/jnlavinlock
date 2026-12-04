import { Router } from 'express';
import AuthController from '../controllers/auth.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// Rutas públicas
router.post('/login', AuthController.login.bind(AuthController));

// Rutas protegidas (requieren autenticación)
router.post('/logout', authMiddleware, AuthController.logout.bind(AuthController));
router.get('/me', authMiddleware, AuthController.me.bind(AuthController));
router.post('/change-password', authMiddleware, AuthController.changePassword.bind(AuthController));

export default router;