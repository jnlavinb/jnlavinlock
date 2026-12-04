import dotenv from 'dotenv';
import axios from 'axios';
import crypto from 'crypto';

// Cargar variables de entorno
dotenv.config();

const TTLOCK_API_URL = process.env.TTLOCK_API_URL || 'https://euapi.ttlock.com';
const CLIENT_ID = process.env.TTLOCK_CLIENT_ID;
const CLIENT_SECRET = process.env.TTLOCK_CLIENT_SECRET;

console.log('🔧 Test de Conexión con TTLock API\n');
console.log('='.repeat(50));

// Verificar que las credenciales estén configuradas
if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('❌ Error: TTLOCK_CLIENT_ID y TTLOCK_CLIENT_SECRET deben estar configurados en .env');
  process.exit(1);
}

console.log('✓ Client ID configurado:', CLIENT_ID.substring(0, 10) + '...');
console.log('✓ API URL:', TTLOCK_API_URL);
console.log('='.repeat(50) + '\n');

/**
 * Test 1: Verificar que podemos conectarnos a la API
 */
async function testConnection() {
  console.log('📡 Test 1: Verificando conexión con la API...');
  
  try {
    const response = await axios.get(TTLOCK_API_URL, {
      timeout: 5000,
      validateStatus: () => true // Aceptar cualquier status
    });
    
    console.log('✓ Conexión exitosa a la API de TTLock');
    console.log('  Status:', response.status);
    return true;
  } catch (error: any) {
    console.log('⚠️  No se pudo conectar directamente, pero esto es normal');
    console.log('  La API solo responde a endpoints específicos');
    return true; // No es un error crítico
  }
}

/**
 * Test 2: Intentar registrar un usuario de prueba
 * IMPORTANTE: Solo puedes hacer esto UNA VEZ por username
 */
async function registerTestUser() {
  console.log('\n📝 Test 2: Registro de usuario de prueba...');
  
  // Generar un username único
  const timestamp = Date.now();
  // TTLock requiere: 3-16 caracteres, solo letras minúsculas y números
  const username = `testuser${timestamp.toString().slice(-8)}`;
  const password = 'testpass123'; // Password simple para encriptar
  
  // TTLock requiere password en MD5
  const passwordMd5 = crypto.createHash('md5').update(password).digest('hex');
  
  console.log('  Username a registrar:', username);
  console.log('  Password (sin encriptar):', password);
  console.log('  Password (MD5):', passwordMd5);
  console.log('  ⚠️  GUARDA ESTAS CREDENCIALES - Las necesitarás en el .env\n');
  
  try {
    const params = new URLSearchParams({
      clientId: CLIENT_ID!,
      clientSecret: CLIENT_SECRET!,
      username: username,
      password: passwordMd5,
      date: Date.now().toString()
    });

    const response = await axios.post(
      `${TTLOCK_API_URL}/v3/user/register`,
      params,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    if (response.data.username) {
      const registeredUsername = response.data.username;
      console.log('✅ ¡Usuario registrado exitosamente!');
      console.log('   Username registrado:', registeredUsername);
      console.log('\n📋 IMPORTANTE: Agrega estas credenciales a tu .env:');
      console.log('─'.repeat(50));
      console.log(`TTLOCK_USERNAME=${registeredUsername}`);
      console.log(`TTLOCK_PASSWORD=${password}`);
      console.log('─'.repeat(50));
      console.log('\n⚠️  IMPORTANTE: Usa el username COMPLETO (con el prefijo)');
      
      return { username: registeredUsername, password };
    } else if (response.data.errcode !== 0) {
      console.log('❌ Error al registrar usuario:', response.data.errmsg);
      console.log('   Respuesta completa:', JSON.stringify(response.data, null, 2));
      return null;
    } else {
      console.log('✅ ¡Usuario registrado exitosamente!');
      console.log('\n📋 IMPORTANTE: Agrega estas credenciales a tu .env:');
      console.log('─'.repeat(50));
      console.log(`TTLOCK_USERNAME=${username}`);
      console.log(`TTLOCK_PASSWORD=${password}`);
      console.log('─'.repeat(50));
      
      return { username, password };
    }
  } catch (error: any) {
    console.log('❌ Error en registro:', error.response?.data?.errmsg || error.message);
    
    if (error.response?.data?.errcode === 10003) {
      console.log('\n💡 Sugerencia: Este username ya existe. Intenta con otro.');
    }
    
    return null;
  }
}

/**
 * Test 3: Obtener Access Token (solo si ya tienes usuario)
 */
async function testAccessToken() {
  console.log('\n🔑 Test 3: Obtención de Access Token...');
  
  const username = process.env.TTLOCK_USERNAME;
  const password = process.env.TTLOCK_PASSWORD;
  
  if (!username || !password) {
    console.log('⚠️  TTLOCK_USERNAME y TTLOCK_PASSWORD no están configurados');
    console.log('   Configúralos en .env después de registrar un usuario');
    return null;
  }
  
  console.log('  Intentando con usuario:', username);
  
  // TTLock requiere password en MD5 para OAuth también
  const passwordMd5 = crypto.createHash('md5').update(password).digest('hex');
  console.log('  Password MD5:', passwordMd5.substring(0, 10) + '...');
  
  try {
    const params = new URLSearchParams({
      client_id: CLIENT_ID!,
      client_secret: CLIENT_SECRET!,
      username: username,
      password: passwordMd5,
      grant_type: 'password'
    });

    const response = await axios.post(
      `${TTLOCK_API_URL}/oauth2/token`,
      params,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    if (response.data.access_token) {
      console.log('✅ Access Token obtenido exitosamente!');
      console.log('  Token:', response.data.access_token.substring(0, 20) + '...');
      console.log('  Expira en:', response.data.expires_in, 'segundos');
      console.log('  UID:', response.data.uid);
      
      return response.data.access_token;
    } else {
      console.log('❌ No se recibió access token');
      console.log('  Respuesta:', JSON.stringify(response.data, null, 2));
      return null;
    }
  } catch (error: any) {
    console.log('❌ Error obteniendo token:', error.response?.data?.errmsg || error.message);
    if (error.response?.data) {
      console.log('  Respuesta completa:', JSON.stringify(error.response.data, null, 2));
    }
    return null;
  }
}

/**
 * Test 4: Listar cerraduras (si tiene access token)
 */
async function testListLocks(accessToken: string) {
  console.log('\n🔐 Test 4: Listando cerraduras...');
  
  try {
    const params = new URLSearchParams({
      clientId: CLIENT_ID!,
      accessToken: accessToken,
      pageNo: '1',
      pageSize: '20',
      date: Date.now().toString()
    });

    console.log('  Parámetros:', {
      clientId: CLIENT_ID!.substring(0, 10) + '...',
      accessToken: accessToken.substring(0, 10) + '...',
      pageNo: '1',
      pageSize: '20'
    });

    const response = await axios.get(
      `${TTLOCK_API_URL}/v3/lock/list`,
      { params }
    );

    console.log('  Status HTTP:', response.status);
    console.log('  Respuesta completa:', JSON.stringify(response.data, null, 2));
    
    // Si hay errcode y no es 0, es un error
    if (response.data.errcode && response.data.errcode !== 0) {
      console.log('❌ Error al listar cerraduras:', response.data.errmsg);
      console.log('   Código de error:', response.data.errcode);
      return null;
    }
    
    // Si la respuesta tiene la estructura esperada (con list), es exitosa
    if (response.data.hasOwnProperty('list')) {
      const locks = response.data.list || [];
      console.log(`✅ Cerraduras encontradas: ${locks.length}`);
      
      if (locks.length === 0) {
        console.log('\n💡 No hay cerraduras vinculadas a este usuario todavía.');
        console.log('   Para agregar cerraduras:');
        console.log('   1. Descarga la app TTLock en tu móvil');
        console.log('   2. Inicia sesión con las credenciales:');
        console.log(`      Username: ${process.env.TTLOCK_USERNAME || '(TTLOCK_USERNAME)'}`);
        console.log('      Password: (la de TTLOCK_PASSWORD en tu .env)');
        console.log('   3. Agrega cerraduras físicas usando la app');
      } else {
        console.log('\n📋 Lista de cerraduras:');
        locks.forEach((lock: any, index: number) => {
          console.log(`\n  ${index + 1}. ${lock.lockName || 'Sin nombre'}`);
          console.log(`     ID: ${lock.lockId}`);
          console.log(`     MAC: ${lock.lockMac}`);
          console.log(`     Batería: ${lock.electricQuantity}%`);
        });
      }
      
      return locks;
    }
    
    // Si llegamos aquí, la respuesta no tiene el formato esperado
    console.log('⚠️  Respuesta con formato inesperado');
    return null;
  } catch (error: any) {
    console.log('❌ Error listando cerraduras:', error.response?.data?.errmsg || error.message);
    if (error.response?.data) {
      console.log('   Respuesta de error:', JSON.stringify(error.response.data, null, 2));
    }
    if (error.response?.status) {
      console.log('   Status HTTP:', error.response.status);
    }
    return null;
  }
}

/**
 * Ejecutar todos los tests
 */
async function runAllTests() {
  try {
    // Test 1: Conexión
    await testConnection();
    
    // Test 2: Registro (solo si no hay credenciales configuradas)
    if (!process.env.TTLOCK_USERNAME || !process.env.TTLOCK_PASSWORD) {
      console.log('\n⚠️  No hay usuario configurado. Intentando registrar uno nuevo...');
      await registerTestUser();
      console.log('\n💡 Después de configurar TTLOCK_USERNAME y TTLOCK_PASSWORD en .env,');
      console.log('   vuelve a ejecutar este script para continuar con los tests.');
      process.exit(0);
    }
    
    // Test 3: Access Token
    const accessToken = await testAccessToken();
    
    if (accessToken) {
      // Test 4: Listar cerraduras
      await testListLocks(accessToken);
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('✅ Tests completados');
    console.log('='.repeat(50) + '\n');
    
  } catch (error: any) {
    console.error('\n❌ Error inesperado:', error.message);
    process.exit(1);
  }
}

// Ejecutar
runAllTests();