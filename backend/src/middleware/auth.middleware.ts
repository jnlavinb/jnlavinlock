import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import UserModel from '../models/user.model';

// Extender Request para incluir user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        username: string;
        email: string;
        role: 'admin' | 'operator';
      };
    }
  }
}

interface JwtPayload {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'operator';
}

/**
 * Middleware para verificar JWT token
 */
export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Obtener token del header Authorization
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'No autorizado',
        message: 'Token de autenticación no proporcionado'
      });
      return;
    }

    const token = authHeader.substring(7); // Remover "Bearer "

    // Verificar token
    const JWT_SECRET = process.env.JWT_SECRET;
    if (!JWT_SECRET) {
      throw new Error('JWT_SECRET no está configurado');
    }

    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;

    // Verificar que el usuario todavía existe y está activo
    const user = await UserModel.findById(decoded.id);

    if (!user || !user.active) {
      res.status(401).json({
        error: 'No autorizado',
        message: 'Usuario no válido o inactivo'
      });
      return;
    }

    // Agregar usuario al request
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    next();
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json({
        error: 'No autorizado',
        message: 'Token inválido'
      });
      return;
    }

    if (error.name === 'TokenExpiredError') {
      res.status(401).json({
        error: 'No autorizado',
        message: 'Token expirado'
      });
      return;
    }

    console.error('Error en auth middleware:', error);
    res.status(500).json({
      error: 'Error interno',
      message: 'Error al verificar autenticación'
    });
  }
};

/**
 * Middleware para verificar rol de administrador
 */
export const adminMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      error: 'No autorizado',
      message: 'Debe estar autenticado'
    });
    return;
  }

  if (req.user.role !== 'admin') {
    res.status(403).json({
      error: 'Acceso denegado',
      message: 'Se requieren permisos de administrador'
    });
    return;
  }

  next();
};

/**
 * Generar JWT token
 */
export const generateToken = (user: {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'operator';
}): string => {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET no está configurado');
  }

  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    {
      expiresIn: '7d' // Token válido por 7 días
    }
  );
};