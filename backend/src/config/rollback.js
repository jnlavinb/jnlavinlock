const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

console.log('🗑️  Rollback de base de datos...\n');
console.log('⚠️  ADVERTENCIA: Esto eliminará todas las tablas y datos!');
console.log('='.repeat(50) + '\n');

async function rollback() {
  const client = await pool.connect();
  
  try {
    console.log('Conectado a la base de datos');
    console.log(`Database: ${process.env.DATABASE_URL?.split('/').pop()?.split('?')[0]}\n`);

    // Desactivar triggers temporalmente
    await client.query('SET session_replication_role = replica;');

    // Eliminar vistas
    console.log('🗑️  Eliminando vistas...');
    await client.query('DROP VIEW IF EXISTS recent_activity CASCADE;');
    await client.query('DROP VIEW IF EXISTS locks_low_battery CASCADE;');
    await client.query('DROP VIEW IF EXISTS user_activity_stats CASCADE;');
    console.log('  ✓ Vistas eliminadas\n');

    // Eliminar tablas en orden inverso (respetando foreign keys)
    console.log('🗑️  Eliminando tablas...');
    
    const tables = [
      'lock_status_cache',
      'passcodes',
      'activity_log',
      'user_locks',
      'locks',
      'users'
    ];

    for (const table of tables) {
      await client.query(`DROP TABLE IF EXISTS ${table} CASCADE;`);
      console.log(`  ✓ ${table}`);
    }

    // Eliminar funciones
    console.log('\n🗑️  Eliminando funciones...');
    await client.query('DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;');
    console.log('  ✓ Funciones eliminadas\n');

    // Reactivar triggers
    await client.query('SET session_replication_role = DEFAULT;');

    console.log('='.repeat(50));
    console.log('✅ Rollback completado');
    console.log('='.repeat(50) + '\n');
    
    console.log('💡 Para recrear las tablas, ejecuta: npm run migrate\n');

  } catch (error) {
    console.error('\n❌ Error durante el rollback:');
    console.error('  ', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Ejecutar rollback
rollback().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});