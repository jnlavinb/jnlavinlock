# 🚀 Guía de Inicio Rápido

## ✅ Lo que ya tenemos listo

### Archivos de configuración creados:
1. ✅ `README.md` - Documentación completa del proyecto
2. ✅ `.gitignore` - Configuración de Git
3. ✅ `backend/package.json` - Dependencias del backend
4. ✅ `backend/.env.example` - Plantilla de variables de entorno
5. ✅ `backend/tsconfig.json` - Configuración de TypeScript
6. ✅ `backend/src/server.ts` - Servidor Express configurado
7. ✅ `backend/src/services/ttlock.service.ts` - Cliente completo para TTLock API
8. ✅ `frontend/package.json` - Dependencias del frontend
9. ✅ `frontend/.env.example` - Variables de entorno frontend
10. ✅ `docs/DATABASE.md` - Esquema completo de la base de datos

## 📝 Pasos para Iniciar el Proyecto

### 1. Clonar y configurar el repositorio

```bash
# Clonar el repo
git clone https://github.com/jnlavinb/jnlavinlock.git
cd jnlavinlock

# Crear estructura de carpetas básica
mkdir -p backend/src/{config,controllers,middleware,models,routes,services}
mkdir -p frontend/src/{components,pages,services,hooks}
mkdir -p docs
```

### 2. Copiar los archivos creados

Copia todos los archivos de los artifacts anteriores en las ubicaciones correctas:
- README.md en la raíz
- .gitignore en la raíz
- Los archivos del backend en `backend/`
- Los archivos del frontend en `frontend/`
- DATABASE.md en `docs/`

### 3. Configurar el Backend

```bash
cd backend

# Instalar dependencias
npm install

# Copiar y configurar variables de entorno
cp .env.example .env
nano .env  # Editar con tus credenciales

# IMPORTANTE: Configurar estas variables en .env:
# TTLOCK_CLIENT_ID=tu_client_id
# TTLOCK_CLIENT_SECRET=tu_client_secret
# DATABASE_URL=postgresql://usuario:password@localhost:5432/jnlavinlock
```

### 4. Configurar la Base de Datos

```bash
# Crear la base de datos PostgreSQL
createdb jnlavinlock

# O desde psql:
psql
CREATE DATABASE jnlavinlock;
\q

# Ejecutar script de migraciones (lo crearemos después)
# npm run migrate
```

### 5. Probar el Backend

```bash
# Iniciar servidor de desarrollo
npm run dev

# Debería mostrar:
# 🚀 Servidor corriendo en http://localhost:3000
# 📝 Entorno: development
# 🔐 TTLock Client ID: ✓ Configurado
```

Prueba la API:
```bash
# Health check
curl http://localhost:3000/health

# Endpoint de prueba
curl http://localhost:3000/api/test
```

### 6. Configurar el Frontend

```bash
cd frontend

# Instalar dependencias
npm install

# Copiar variables de entorno
cp .env.example .env

# Iniciar aplicación
npm run dev

# Debería abrir en http://localhost:5173
```

## 🔧 Configuración de TTLock

### Antes de poder usar las cerraduras necesitas:

1. **Registrar un usuario de prueba en TTLock:**

```bash
# Usar el servicio de TTLock para crear un usuario
# Este será el usuario que usará tu backend para comunicarse con TTLock
```

Puedes crear un script temporal en `backend/src/scripts/register-user.ts`:

```typescript
import ttlockService from '../services/ttlock.service';

async function registerTestUser() {
  try {
    // Primero necesitas registrar un usuario en TTLock
    // Esto se hace con un endpoint diferente al que usamos normalmente
    const username = 'test_user_' + Date.now();
    const password = 'TestPass123!';
    
    console.log('Registrando usuario en TTLock...');
    console.log('Username:', username);
    console.log('Password:', password);
    
    // Guarda estas credenciales en tu .env como TTLOCK_USERNAME y TTLOCK_PASSWORD
  } catch (error) {
    console.error('Error:', error);
  }
}

registerTestUser();
```

2. **Vincular cerraduras físicas:**
   - Descargar la app TTLock en tu móvil
   - Iniciar sesión con el usuario creado
   - Agregar cerraduras siguiendo las instrucciones de la app
   - Configurar un Gateway TTLock para control remoto

3. **Habilitar "Remote Unlock":**
   - En la app TTLock, ir a configuración de cada cerradura
   - Activar "Remote Unlock"
   - Sin esto, no podrás desbloquear remotamente

## 🎯 Próximos Pasos de Desarrollo

### Semana 1: Backend Core
- [x] Configuración inicial ✅
- [x] Servicio TTLock completo ✅
- [ ] Modelos de base de datos
- [ ] Rutas de autenticación (login/logout)
- [ ] Middleware de autenticación JWT
- [ ] Rutas para cerraduras (listar, desbloquear)

### Semana 2: Frontend Core
- [ ] Setup de React + Vite + TailwindCSS
- [ ] Página de login
- [ ] Dashboard principal
- [ ] Componente de tarjeta de cerradura
- [ ] Modal de desbloqueo

### Semana 3: Funcionalidades Avanzadas
- [ ] Generación de passcodes
- [ ] Registro de actividad
- [ ] Actualización automática del dashboard
- [ ] Indicadores de batería baja

### Semana 4: Testing y Deploy
- [ ] Tests básicos
- [ ] Documentación de API
- [ ] Deploy en Railway (backend)
- [ ] Deploy en Vercel (frontend)
- [ ] Video demostrativo

## 📚 Recursos Útiles

### Documentación Oficial TTLock
- Portal de desarrolladores: https://open.ttlock.com/
- API Reference: https://euopen.ttlock.com/document/
- Videos de setup: Buscar en YouTube "TTLock Gateway setup"

### Endpoints clave de TTLock ya implementados:
- ✅ `POST /oauth2/token` - Obtener access token
- ✅ `GET /v3/lock/list` - Listar cerraduras
- ✅ `POST /v3/lock/unlock` - Desbloquear
- ✅ `GET /v3/lock/queryElectricQuantity` - Batería
- ✅ `POST /v3/lock/addKeyboardPwd` - Crear passcode
- ✅ `POST /v3/lock/deleteKeyboardPwd` - Eliminar passcode

### Stack técnico:
- Node.js docs: https://nodejs.org/docs
- Express.js: https://expressjs.com/
- React: https://react.dev/
- TailwindCSS: https://tailwindcss.com/
- PostgreSQL: https://www.postgresql.org/docs/

## ❓ Solución de Problemas Comunes

### Error: "No se pudo obtener el Access Token"
- Verifica que TTLOCK_CLIENT_ID y CLIENT_SECRET estén correctos en .env
- Asegúrate de haber creado un usuario en TTLock primero

### Error: "No se pudo desbloquear la cerradura"
- La cerradura debe estar conectada a un Gateway TTLock
- El "Remote Unlock" debe estar habilitado en la app
- Verifica que la cerradura tenga batería suficiente

### Error de conexión a la base de datos
- Verifica que PostgreSQL esté corriendo: `sudo service postgresql status`
- Verifica la cadena de conexión en DATABASE_URL
- Asegúrate de que la base de datos existe: `psql -l`

### El frontend no conecta con el backend
- Verifica que VITE_API_URL apunte a http://localhost:3000/api
- Revisa que el backend esté corriendo en el puerto 3000
- Verifica la configuración de CORS en server.ts

## 📞 Siguiente Sesión

En nuestra próxima sesión crearemos:
1. Los modelos de base de datos con sus queries
2. Las rutas y controladores del backend
3. El sistema de autenticación con JWT
4. El script de migraciones de la base de datos

¿Tienes alguna duda sobre esta configuración inicial?