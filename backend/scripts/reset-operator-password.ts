import bcrypt from 'bcrypt';
import pool from '../src/config/database.js';

async function resetPassword() {
  try {
    console.log('🔄 Generando nuevo hash para operador123...');
    
    // Generar hash exactamente igual que en el backend
    const hashedPassword = await bcrypt.hash('operador123', 10);
    console.log('✅ Hash generado:', hashedPassword);
    console.log('   Versión bcrypt:', hashedPassword.substring(0, 4));
    
    // Actualizar en la base de datos
    const result = await pool.query(
      'UPDATE users SET password_hash = $1 WHERE username = $2 RETURNING id, username, role',
      [hashedPassword, 'juan.perez']
    );
    
    console.log('✅ Usuario actualizado:', result.rows[0]);
    
    // Verificar que el hash funciona
    const isValid = await bcrypt.compare('operador123', hashedPassword);
    console.log('✅ Validación de hash:', isValid ? 'CORRECTO' : 'INCORRECTO');
    
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

resetPassword();
