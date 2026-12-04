# 🗄️ Esquema de Base de Datos

## Descripción General

La base de datos PostgreSQL almacena información sobre usuarios operadores, mapeo de cerraduras y registro de actividad.

## Tablas

### 1. `users` - Usuarios Operadores

Almacena los operadores que pueden acceder al sistema (guardias de seguridad).

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) DEFAULT 'operator', -- 'admin' o 'operator'
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
```

### 2. `locks` - Cerraduras (Mapeo TTLock)

Mapea las cerraduras de TTLock con nombres descriptivos y metadatos adicionales.

```sql
CREATE TABLE locks (
  id SERIAL PRIMARY KEY,
  ttlock_id INTEGER UNIQUE NOT NULL, -- lockId de TTLock
  lock_name VARCHAR(100) NOT NULL, -- Nombre descriptivo (ej: "Bodega Principal")
  lock_alias VARCHAR(100), -- Alias opcional
  location VARCHAR(200), -- Ubicación física
  lock_mac VARCHAR(50), -- Dirección MAC de la cerradura
  feature_value VARCHAR(100), -- Características del lock
  notes TEXT, -- Notas adicionales
  active BOOLEAN DEFAULT true, -- Si está activo en el sistema
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_locks_ttlock_id ON locks(ttlock_id);
CREATE INDEX idx_locks_active ON locks(active);
```

### 3. `user_locks` - Relación Usuarios-Cerraduras

Define qué cerraduras puede operar cada usuario.

```sql
CREATE TABLE user_locks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  can_unlock BOOLEAN DEFAULT true, -- Permiso para desbloquear
  can_generate_codes BOOLEAN DEFAULT true, -- Permiso para crear passcodes
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, lock_id)
);

-- Índices
CREATE INDEX idx_user_locks_user ON user_locks(user_id);
CREATE INDEX idx_user_locks_lock ON user_locks(lock_id);
```

### 4. `activity_log` - Registro de Actividad

Auditoría de todas las acciones realizadas en el sistema.

```sql
CREATE TABLE activity_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  lock_id INTEGER REFERENCES locks(id) ON DELETE SET NULL,
  action_type VARCHAR(50) NOT NULL, -- 'unlock', 'create_passcode', 'delete_passcode'
  action_details JSONB, -- Información adicional en formato JSON
  ip_address VARCHAR(45), -- IP desde donde se realizó la acción
  user_agent TEXT, -- Navegador/dispositivo
  success BOOLEAN DEFAULT true, -- Si la acción fue exitosa
  error_message TEXT, -- Mensaje de error si falló
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_activity_user ON activity_log(user_id);
CREATE INDEX idx_activity_lock ON activity_log(lock_id);
CREATE INDEX idx_activity_type ON activity_log(action_type);
CREATE INDEX idx_activity_date ON activity_log(created_at DESC);
```

### 5. `passcodes` - Códigos de Acceso Generados

Rastrea los códigos de acceso creados desde el sistema.

```sql
CREATE TABLE passcodes (
  id SERIAL PRIMARY KEY,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  ttlock_passcode_id INTEGER NOT NULL, -- keyboardPwdId de TTLock
  passcode VARCHAR(20) NOT NULL, -- El código numérico
  passcode_type INTEGER NOT NULL, -- 1=Permanente, 2=Temporal, 3=Un solo uso
  passcode_name VARCHAR(100), -- Nombre descriptivo
  start_date TIMESTAMP, -- Para códigos temporales
  end_date TIMESTAMP, -- Para códigos temporales
  used BOOLEAN DEFAULT false, -- Para códigos de un solo uso
  active BOOLEAN DEFAULT true, -- Si sigue activo
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP -- Soft delete
);

-- Índices
CREATE INDEX idx_passcodes_lock ON passcodes(lock_id);
CREATE INDEX idx_passcodes_created_by ON passcodes(created_by);
CREATE INDEX idx_passcodes_active ON passcodes(active);
```

### 6. `lock_status_cache` - Cache de Estado de Cerraduras

Cache temporal del estado y batería de cerraduras para reducir llamadas a la API.

```sql
CREATE TABLE lock_status_cache (
  id SERIAL PRIMARY KEY,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  battery_level INTEGER, -- Nivel de batería (0-100)
  is_locked BOOLEAN, -- Estado bloqueado/desbloqueado
  last_sync TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(lock_id)
);

-- Índices
CREATE INDEX idx_cache_lock ON lock_status_cache(lock_id);
CREATE INDEX idx_cache_sync ON lock_status_cache(last_sync);
```

## Script de Inicialización

Ejecutar en orden:

```sql
-- 1. Crear extensión para UUIDs (opcional)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Crear tablas en orden (respetar foreign keys)
-- Ejecutar los CREATE TABLE de arriba en orden

-- 3. Insertar usuario administrador por defecto
INSERT INTO users (username, email, password_hash, full_name, role)
VALUES (
  'admin',
  'admin@example.com',
  '$2a$10$ejemplo_hash_aqui', -- Cambiar por hash real
  'Administrador',
  'admin'
);

-- 4. Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_locks_updated_at BEFORE UPDATE ON locks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

## Migraciones

Para desarrollo, puedes crear el archivo `backend/src/config/migrate.js`:

```javascript
// Script simple para crear las tablas
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function migrate() {
  try {
    console.log('Ejecutando migraciones...');
    
    // Aquí copiar todos los CREATE TABLE de arriba
    // await pool.query('CREATE TABLE users ...');
    
    console.log('✓ Migraciones completadas');
  } catch (error) {
    console.error('Error en migraciones:', error);
  } finally {
    await pool.end();
  }
}

migrate();
```

## Consultas Útiles

### Ver actividad reciente
```sql
SELECT 
  al.created_at,
  u.username,
  l.lock_name,
  al.action_type,
  al.success
FROM activity_log al
LEFT JOIN users u ON al.user_id = u.id
LEFT JOIN locks l ON al.lock_id = l.id
ORDER BY al.created_at DESC
LIMIT 50;
```

### Cerraduras con batería baja
```sql
SELECT 
  l.lock_name,
  lsc.battery_level,
  lsc.last_sync
FROM locks l
JOIN lock_status_cache lsc ON l.id = lsc.lock_id
WHERE lsc.battery_level < 20
ORDER BY lsc.battery_level ASC;
```

### Actividad por usuario
```sql
SELECT 
  u.username,
  COUNT(*) as total_actions,
  COUNT(*) FILTER (WHERE al.action_type = 'unlock') as unlocks,
  COUNT(*) FILTER (WHERE al.action_type = 'create_passcode') as passcodes_created
FROM users u
LEFT JOIN activity_log al ON u.id = al.user_id
GROUP BY u.username
ORDER BY total_actions DESC;
```