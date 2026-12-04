import { Pool, PoolClient, QueryResult } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Configuración del pool de conexiones
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20, // Máximo de conexiones
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Evento de error del pool
pool.on('error', (err: Error) => {
  console.error('Error inesperado en el cliente de PostgreSQL:', err);
});

// Función helper para ejecutar queries
export const query = async (text: string, params?: any[]): Promise<QueryResult> => {
  const start = Date.now();
  
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    
    if (process.env.NODE_ENV === 'development') {
      console.log('Query ejecutada:', {
        text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
        duration: duration + 'ms',
        rows: res.rowCount
      });
    }
    
    return res;
  } catch (error) {
    console.error('Error en query:', error);
    throw error;
  }
};

// Función para obtener un cliente del pool (transacciones)
export const getClient = async (): Promise<PoolClient> => {
  return await pool.connect();
};

// Función para cerrar el pool (shutdown)
export const closePool = async (): Promise<void> => {
  await pool.end();
};

// Test de conexión
export const testConnection = async (): Promise<boolean> => {
  try {
    await query('SELECT NOW()');
    console.log('✓ Conexión a PostgreSQL establecida');
    return true;
  } catch (error) {
    console.error('✗ Error al conectar con PostgreSQL:', error);
    return false;
  }
};

export default pool;