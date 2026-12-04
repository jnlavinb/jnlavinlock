const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

console.log('🗄️  Iniciando migraciones de base de datos...\n');
console.log('='.repeat(50));

async function runMigrations() {
  const client = await pool.connect();
  
  try {
    console.log('✓ Conectado a la base de datos');
    console.log(`  Database: ${process.env.DATABASE_URL?.split('/').pop()?.split('?')[0]}`);
    console.log('='.repeat(50) + '\n');

    // Leer el archivo SQL
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log('📄 Ejecutando schema.sql...\n');

    // Ejecutar el schema completo
    await client.query(schemaSql);

    console.log('\n' + '='.repeat(50));
    console.log('✅ Migraciones completadas exitosamente');
    console.log('='.repeat(50) + '\n');

    // Mostrar resumen
    console.log('📊 Resumen de la base de datos:\n');

    // Contar tablas
    const tablesResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
    `);
    console.log(`  ✓ Tablas creadas: ${tablesResult.rows[0].count}`);

    // Contar vistas
    const viewsResult = await client.query(`
      SELECT COUNT(*) as count 
      FROM information_schema.views 
      WHERE table_schema = 'public'
    `);
    console.log(`  ✓ Vistas creadas: ${viewsResult.rows[0].count}`);

    // Contar usuarios
    const usersResult = await client.query('SELECT COUNT(*) as count FROM users');
    console.log(`  ✓ Usuarios iniciales: ${usersResult.rows[0].count}`);

    // Listar tablas
    const tablesList = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);

    console.log('\n📋 Tablas creadas:');
    tablesList.rows.forEach((row, index) => {
      console.log(`  ${index + 1}. ${row.table_name}`);
    });

    console.log('\n💡 Usuarios de prueba creados:');
    console.log('  1. admin@example.com (password: admin123)');
    console.log('  2. operador@example.com (password: operador123)');

    console.log('\n✅ Base de datos lista para usar!\n');

  } catch (error) {
    console.error('\n❌ Error durante las migraciones:');
    console.error('  ', error.message);
    
    if (error.code) {
      console.error('   Código de error:', error.code);
    }
    
    if (error.detail) {
      console.error('   Detalle:', error.detail);
    }
    
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Ejecutar migraciones
runMigrations().catch(err => {
  console.error('Error fatal:', err);
  process.exit(1);
});