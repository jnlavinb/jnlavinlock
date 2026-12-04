import { Request, Response } from 'express';
import UserModel from '../models/user.model';
import ActivityModel from '../models/activity.model';
import { generateToken } from '../middleware/auth.middleware';

class AuthController {
  /**
   * POST /api/auth/login
   * Iniciar sesión
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { username, password } = req.body;

      // Validar campos requeridos
      if (!username || !password) {
        res.status(400).json({
          error: 'Datos incompletos',
          message: 'Username y password son requeridos'
        });
        return;
      }

      // Buscar usuario
      const user = await UserModel.findByUsername(username);

      if (!user) {
        // Registrar intento fallido
        await ActivityModel.log({
          action_type: 'login_failed',
          action_details: { username, reason: 'user_not_found' },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: 'Usuario no encontrado'
        });

        res.status(401).json({
          error: 'Credenciales inválidas',
          message: 'Usuario o contraseña incorrectos'
        });
        return;
      }

      // Verificar que el usuario esté activo
      if (!user.active) {
        await ActivityModel.log({
          user_id: user.id,
          action_type: 'login_failed',
          action_details: { username, reason: 'user_inactive' },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: 'Usuario inactivo'
        });

        res.status(401).json({
          error: 'Acceso denegado',
          message: 'Usuario inactivo'
        });
        return;
      }

      // Verificar password
      const isValidPassword = await UserModel.verifyPassword(password, user.password_hash);

      if (!isValidPassword) {
        await ActivityModel.log({
          user_id: user.id,
          action_type: 'login_failed',
          action_details: { username, reason: 'invalid_password' },
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: false,
          error_message: 'Password incorrecto'
        });

        res.status(401).json({
          error: 'Credenciales inválidas',
          message: 'Usuario o contraseña incorrectos'
        });
        return;
      }

      // Generar token
      const token = generateToken({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      });

      // Registrar login exitoso
      await ActivityModel.log({
        user_id: user.id,
        action_type: 'login',
        action_details: { username },
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        success: true
      });

      // Responder con token y datos del usuario
      res.json({
        message: 'Login exitoso',
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role
        }
      });

    } catch (error: any) {
      console.error('Error en login:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al procesar login'
      });
    }
  }

  /**
   * POST /api/auth/logout
   * Cerrar sesión (registrar evento)
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      // El logout en JWT es principalmente del lado del cliente
      // Aquí solo registramos el evento
      if (req.user) {
        await ActivityModel.log({
          user_id: req.user.id,
          action_type: 'logout',
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          success: true
        });
      }

      res.json({
        message: 'Logout exitoso'
      });

    } catch (error: any) {
      console.error('Error en logout:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al procesar logout'
      });
    }
  }

  /**
   * GET /api/auth/me
   * Obtener información del usuario autenticado
   */
  async me(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          error: 'No autorizado',
          message: 'Usuario no autenticado'
        });
        return;
      }

      // Obtener datos completos del usuario
      const user = await UserModel.findById(req.user.id);

      if (!user) {
        res.status(404).json({
          error: 'Usuario no encontrado'
        });
        return;
      }

      res.json({
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          active: user.active,
          created_at: user.created_at
        }
      });

    } catch (error: any) {
      console.error('Error en me:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al obtener información del usuario'
      });
    }
  }

  /**
   * POST /api/auth/change-password
   * Cambiar contraseña del usuario autenticado
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          error: 'No autorizado'
        });
        return;
      }

      const { current_password, new_password } = req.body;

      if (!current_password || !new_password) {
        res.status(400).json({
          error: 'Datos incompletos',
          message: 'Se requieren current_password y new_password'
        });
        return;
      }

      // Validar largo mínimo de password
      if (new_password.length < 6) {
        res.status(400).json({
          error: 'Password inválido',
          message: 'El password debe tener al menos 6 caracteres'
        });
        return;
      }

      // Obtener usuario
      const user = await UserModel.findById(req.user.id);

      if (!user) {
        res.status(404).json({
          error: 'Usuario no encontrado'
        });
        return;
      }

      // Verificar password actual
      const isValidPassword = await UserModel.verifyPassword(current_password, user.password_hash);

      if (!isValidPassword) {
        res.status(401).json({
          error: 'Password incorrecto',
          message: 'El password actual no es correcto'
        });
        return;
      }

      // Actualizar password
      await UserModel.update(user.id, {
        password: new_password
      });

      // Registrar cambio
      await ActivityModel.log({
        user_id: user.id,
        action_type: 'change_password',
        ip_address: req.ip,
        user_agent: req.get('user-agent'),
        success: true
      });

      res.json({
        message: 'Password actualizado exitosamente'
      });

    } catch (error: any) {
      console.error('Error en changePassword:', error);
      res.status(500).json({
        error: 'Error interno',
        message: 'Error al cambiar password'
      });
    }
  }
}

export default new AuthController();