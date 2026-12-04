-- ==================================================
-- SCHEMA PARA jnlavinlock PoC
-- Base de datos: jnlavinlock
-- ==================================================

-- Extensiones
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================================================
-- 1. TABLA: users - Usuarios Operadores
-- ==================================================
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(20) DEFAULT 'operator' CHECK (role IN ('admin', 'operator')),
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para users
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(active);

-- ==================================================
-- 2. TABLA: locks - Cerraduras (Mapeo TTLock)
-- ==================================================
CREATE TABLE IF NOT EXISTS locks (
  id SERIAL PRIMARY KEY,
  ttlock_id INTEGER UNIQUE NOT NULL,
  lock_name VARCHAR(100) NOT NULL,
  lock_alias VARCHAR(100),
  location VARCHAR(200),
  lock_mac VARCHAR(50),
  feature_value VARCHAR(100),
  notes TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para locks
CREATE INDEX IF NOT EXISTS idx_locks_ttlock_id ON locks(ttlock_id);
CREATE INDEX IF NOT EXISTS idx_locks_active ON locks(active);
CREATE INDEX IF NOT EXISTS idx_locks_location ON locks(location);

-- ==================================================
-- 3. TABLA: user_locks - Relación Usuarios-Cerraduras
-- ==================================================
CREATE TABLE IF NOT EXISTS user_locks (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  can_unlock BOOLEAN DEFAULT true,
  can_generate_codes BOOLEAN DEFAULT true,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, lock_id)
);

-- Índices para user_locks
CREATE INDEX IF NOT EXISTS idx_user_locks_user ON user_locks(user_id);
CREATE INDEX IF NOT EXISTS idx_user_locks_lock ON user_locks(lock_id);

-- ==================================================
-- 4. TABLA: activity_log - Registro de Actividad
-- ==================================================
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  lock_id INTEGER REFERENCES locks(id) ON DELETE SET NULL,
  action_type VARCHAR(50) NOT NULL,
  action_details JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  success BOOLEAN DEFAULT true,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para activity_log
CREATE INDEX IF NOT EXISTS idx_activity_user ON activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_lock ON activity_log(lock_id);
CREATE INDEX IF NOT EXISTS idx_activity_type ON activity_log(action_type);
CREATE INDEX IF NOT EXISTS idx_activity_date ON activity_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_success ON activity_log(success);

-- ==================================================
-- 5. TABLA: passcodes - Códigos de Acceso Generados
-- ==================================================
CREATE TABLE IF NOT EXISTS passcodes (
  id SERIAL PRIMARY KEY,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  created_by INTEGER NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  ttlock_passcode_id INTEGER NOT NULL,
  passcode VARCHAR(20) NOT NULL,
  passcode_type INTEGER NOT NULL CHECK (passcode_type IN (1, 2, 3)),
  passcode_name VARCHAR(100),
  start_date TIMESTAMP,
  end_date TIMESTAMP,
  used BOOLEAN DEFAULT false,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

-- Índices para passcodes
CREATE INDEX IF NOT EXISTS idx_passcodes_lock ON passcodes(lock_id);
CREATE INDEX IF NOT EXISTS idx_passcodes_created_by ON passcodes(created_by);
CREATE INDEX IF NOT EXISTS idx_passcodes_active ON passcodes(active);
CREATE INDEX IF NOT EXISTS idx_passcodes_dates ON passcodes(start_date, end_date);

-- ==================================================
-- 6. TABLA: lock_status_cache - Cache de Estado
-- ==================================================
CREATE TABLE IF NOT EXISTS lock_status_cache (
  id SERIAL PRIMARY KEY,
  lock_id INTEGER NOT NULL REFERENCES locks(id) ON DELETE CASCADE,
  battery_level INTEGER,
  is_locked BOOLEAN,
  last_sync TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(lock_id)
);

-- Índices para lock_status_cache
CREATE INDEX IF NOT EXISTS idx_cache_lock ON lock_status_cache(lock_id);
CREATE INDEX IF NOT EXISTS idx_cache_sync ON lock_status_cache(last_sync);
CREATE INDEX IF NOT EXISTS idx_cache_battery ON lock_status_cache(battery_level);

-- ==================================================
-- TRIGGERS: Actualizar updated_at automáticamente
-- ==================================================

-- Función para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para users
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at 
  BEFORE UPDATE ON users
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger para locks
DROP TRIGGER IF EXISTS update_locks_updated_at ON locks;
CREATE TRIGGER update_locks_updated_at 
  BEFORE UPDATE ON locks
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- ==================================================
-- DATOS INICIALES
-- ==================================================

-- Usuario administrador por defecto
-- Password: admin123 (hash bcrypt)
INSERT INTO users (username, email, password_hash, full_name, role)
VALUES (
  'admin',
  'admin@example.com',
  '$2a$10$rOKdZvXBnFZyVxEHlVYvVuJ4eJ3xkLLGCELhcGpGxCvJC1DhPHzJm',
  'Administrador',
  'admin'
)
ON CONFLICT (username) DO NOTHING;

-- Usuario operador de ejemplo
-- Password: operador123 (hash bcrypt)
INSERT INTO users (username, email, password_hash, full_name, role)
VALUES (
  'juan.perez',
  'operador@example.com',
  '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'Juan Pérez',
  'operator'
)
ON CONFLICT (username) DO NOTHING;

-- ==================================================
-- VISTAS ÚTILES
-- ==================================================

-- Vista: Actividad reciente con detalles
CREATE OR REPLACE VIEW recent_activity AS
SELECT 
  al.id,
  al.created_at,
  u.username,
  u.full_name,
  l.lock_name,
  al.action_type,
  al.success,
  al.error_message
FROM activity_log al
LEFT JOIN users u ON al.user_id = u.id
LEFT JOIN locks l ON al.lock_id = l.id
ORDER BY al.created_at DESC;

-- Vista: Cerraduras con batería baja
CREATE OR REPLACE VIEW locks_low_battery AS
SELECT 
  l.id,
  l.lock_name,
  l.location,
  lsc.battery_level,
  lsc.last_sync
FROM locks l
JOIN lock_status_cache lsc ON l.id = lsc.lock_id
WHERE lsc.battery_level < 20
  AND l.active = true
ORDER BY lsc.battery_level ASC;

-- Vista: Estadísticas por usuario
CREATE OR REPLACE VIEW user_activity_stats AS
SELECT 
  u.id,
  u.username,
  u.full_name,
  COUNT(*) as total_actions,
  COUNT(*) FILTER (WHERE al.action_type = 'unlock') as unlocks,
  COUNT(*) FILTER (WHERE al.action_type = 'create_passcode') as passcodes_created,
  COUNT(*) FILTER (WHERE al.success = false) as failed_actions,
  MAX(al.created_at) as last_activity
FROM users u
LEFT JOIN activity_log al ON u.id = al.user_id
GROUP BY u.id, u.username, u.full_name
ORDER BY total_actions DESC;

-- ==================================================
-- INFORMACIÓN
-- ==================================================

-- Verificar que todo se creó correctamente
SELECT 
  'Tables created' as status,
  COUNT(*) as count 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE';

SELECT 
  'Views created' as status,
  COUNT(*) as count 
FROM information_schema.views 
WHERE table_schema = 'public';

-- Mostrar tablas creadas
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as columns
FROM information_schema.tables t
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
ORDER BY table_name;