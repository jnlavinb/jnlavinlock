import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import pool from './config/database.js';
import { testConnection } from './config/database';

// Cargar variables de entorno
dotenv.config();

// Importar rutas
import authRoutes from './routes/auth.routes';
import lockRoutes from './routes/lock.routes';
import passcodeRoutes from './routes/passcode.routes';
import activityRoutes from './routes/activity.routes';

const app: Application = express();
const PORT = process.env.PORT || 3000;

// Middleware de seguridad
app.use(helmet());

// CORS - permitir requests desde el frontend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Logging de requests
app.use(morgan('dev'));

// Parsear JSON
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'jnlavinlock-backend'
  });
});

// Rutas de la API
app.use('/api/auth', authRoutes);
app.use('/api/locks', lockRoutes);
app.use('/api/passcodes', passcodeRoutes);
app.use('/api/activity', activityRoutes);

// Manejo de rutas no encontradas
app.use((req: Request, res: Response) => {
  res.status(404).json({ 
    error: 'Ruta no encontrada',
    path: req.path 
  });
});

// Manejo global de errores
app.use((err: Error, req: Request, res: Response, next: any) => {
  console.error('Error:', err.message);
  res.status(500).json({ 
    error: 'Error interno del servidor',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});


// Iniciar servidor
app.listen(PORT, async () => {
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📝 Entorno: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔐 TTLock Client ID: ${process.env.TTLOCK_CLIENT_ID ? '✓ Configurado' : '✗ No configurado'}`);
  
  // Test de conexión a base de datos
  await testConnection();
});

export default app;