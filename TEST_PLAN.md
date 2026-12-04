# 📋 Plan de Pruebas - jnlavinlock PoC

**Proyecto:** jnlavinlock - Sistema de Gestión de Cerraduras TTLock  
**Versión:** 1.0  
**Fecha:** 15 de Octubre, 2025  
**Responsable:** QA Testing

---

## 📑 Índice

1. [Pruebas de Funcionalidad Básica](#1-pruebas-de-funcionalidad-básica-sin-hardware) ✅ **(Completadas)**
2. [Pruebas de Gestión de Passcodes](#2-pruebas-de-gestión-de-passcodes) ⏳ **(Pendiente)**
3. [Pruebas de Cambio de Contraseña](#3-pruebas-de-cambio-de-contraseña) ⏳ **(Pendiente)**
4. [Pruebas con Cerradura Física](#4-pruebas-con-cerradura-física) ⏳ **(Requiere Hardware)**
5. [Pruebas de Integración TTLock](#5-pruebas-de-integración-ttlock) ⏳ **(Requiere Hardware)**
6. [Pruebas de Roles y Permisos](#6-pruebas-de-roles-y-permisos) ✅ **(Completadas)**
7. [Checklist de Validación Final](#checklist-de-validación-final)

---

## 1. Pruebas de Funcionalidad Básica (Sin Hardware)

### ✅ **Estado: COMPLETADAS**

#### Test Case 1.1: Login de Usuario Admin
- **Usuario:** `admin` / `admin123`
- **Resultado Esperado:** 
  - ✓ Login exitoso
  - ✓ Toast de bienvenida
  - ✓ Redirección a Dashboard
  - ✓ Ver 3 cerraduras de prueba
  - ✓ Botón "Sincronizar" visible

#### Test Case 1.2: Login de Usuario Operador
- **Usuario:** `juan.perez` / `operador123`
- **Resultado Esperado:**
  - ✓ Login exitoso
  - ✓ Ver 2 cerraduras de prueba
  - ✓ Sin botón "Sincronizar"

#### Test Case 1.3: Dashboard y Navegación
- ✓ Ver cerraduras en grid
- ✓ Indicadores de batería funcionando
- ✓ Navegación a página de Actividad
- ✓ Auto-refresh toggle funciona
- ✓ Toast notifications aparecen correctamente

---

## 2. Pruebas de Gestión de Passcodes

### ⏳ **Estado: PENDIENTE DE PRUEBA**

#### Test Case 2.1: Ver Lista de Passcodes (Modal)

**Pre-condiciones:**
- Usuario logueado (admin o operador)
- Al menos un passcode generado previamente

**Pasos:**
1. Ir al Dashboard
2. Localizar una cerradura con códigos
3. Clic en botón **"Ver Códigos"**

**Resultados Esperados:**
- [ ] Modal se abre con título "Códigos de Acceso"
- [ ] Se muestra el nombre de la cerradura
- [ ] Lista de passcodes carga correctamente
- [ ] Cada passcode muestra:
  - [ ] Nombre del código
  - [ ] Tipo (badge de color): Permanente (azul) / Temporal (púrpura) / Un Solo Uso (amarillo)
  - [ ] Código numérico en formato grande y legible
  - [ ] Botón "Copiar"
  - [ ] Botón "Eliminar"

**Casos especiales:**
- [ ] Si no hay códigos: Mostrar mensaje "No hay códigos activos"
- [ ] Loading state mientras carga

---

#### Test Case 2.2: Copiar Código al Portapapeles

**Pre-condiciones:**
- Modal de lista de passcodes abierto
- Al menos un código visible

**Pasos:**
1. Clic en botón **"Copiar"** de un código

**Resultados Esperados:**
- [ ] Toast aparece: "Código copiado"
- [ ] Al pegar (Ctrl+V), el código se pega correctamente
- [ ] El código copiado es exactamente el mostrado

---

#### Test Case 2.3: Eliminar Passcode

**Pre-condiciones:**
- Modal de lista de passcodes abierto
- Al menos un código existente

**Pasos:**
1. Clic en botón **"Eliminar"** de un código
2. Aparece confirmación del navegador
3. Clic en **"Aceptar"**

**Resultados Esperados:**
- [ ] Mensaje de confirmación aparece
- [ ] Al confirmar:
  - [ ] Toast de éxito: "✓ Código [nombre] eliminado"
  - [ ] El código desaparece de la lista
  - [ ] La lista se actualiza automáticamente
- [ ] Al cancelar:
  - [ ] El código permanece en la lista

**Validaciones de Backend:**
- [ ] El código se elimina de la base de datos
- [ ] Se registra la acción en `activity_log`

---

#### Test Case 2.4: Ver Fechas de Código Temporal

**Pre-condiciones:**
- Generar un código de tipo "Temporal" previamente
- Modal de lista abierto

**Pasos:**
1. Observar un código de tipo "Temporal" en la lista

**Resultados Esperados:**
- [ ] Badge muestra "Temporal" en púrpura
- [ ] Se muestran dos líneas adicionales:
  - [ ] "Desde: [fecha y hora de inicio]" con ícono de calendario
  - [ ] "Hasta: [fecha y hora de fin]" con ícono de reloj
- [ ] Las fechas están en formato español: "15 de Oct, 14:30"

---

#### Test Case 2.5: Código Expirado (Temporal)

**Pre-condiciones:**
- Existe un código temporal con fecha de fin pasada

**Pasos:**
1. Abrir lista de passcodes

**Resultados Esperados:**
- [ ] El código aparece con fondo rojo claro
- [ ] Badge rojo muestra "Expirado" con ícono de alerta
- [ ] Las fechas se muestran normalmente
- [ ] Botón "Eliminar" sigue funcionando

---

#### Test Case 2.6: Actualizar Lista de Códigos

**Pre-condiciones:**
- Modal de lista abierto

**Pasos:**
1. Clic en botón de **Actualizar** (ícono RefreshCw en header del modal)

**Resultados Esperados:**
- [ ] Ícono gira (animate-spin)
- [ ] Lista se recarga desde el servidor
- [ ] Nuevos códigos (si los hay) aparecen
- [ ] Códigos eliminados desaparecen

---

## 3. Pruebas de Cambio de Contraseña

### ⏳ **Estado: PENDIENTE DE PRUEBA**

#### Test Case 3.1: Abrir Modal de Cambio de Contraseña

**Pasos:**
1. Dashboard → Clic en botón **"Contraseña"** en el header
   - Desktop: Botón con texto "Contraseña"
   - Mobile/tablet: Solo ícono de llave

**Resultados Esperados:**
- [ ] Modal se abre correctamente
- [ ] Título: "Cambiar Contraseña"
- [ ] Subtítulo: "Actualiza tu contraseña"
- [ ] 3 campos de contraseña visibles
- [ ] Botones "Cancelar" y "Cambiar Contraseña"

---

#### Test Case 3.2: Validación - Contraseña Actual Incorrecta

**Pasos:**
1. Abrir modal de cambio de contraseña
2. Contraseña actual: `incorrecta123`
3. Nueva contraseña: `nuevapass123`
4. Confirmar: `nuevapass123`
5. Clic en **"Cambiar Contraseña"**

**Resultados Esperados:**
- [ ] Toast de error aparece
- [ ] Mensaje: "Contraseña actual incorrecta" o similar
- [ ] Modal permanece abierto
- [ ] No se cambia la contraseña

---

#### Test Case 3.3: Validación - Nueva Contraseña Muy Corta

**Pasos:**
1. Contraseña actual: `admin123` (correcta)
2. Nueva contraseña: `abc` (< 6 caracteres)
3. Confirmar: `abc`
4. Clic en **"Cambiar Contraseña"**

**Resultados Esperados:**
- [ ] Toast de error: "La contraseña debe tener al menos 6 caracteres"
- [ ] No se envía la petición al servidor

---

#### Test Case 3.4: Validación - Nueva Igual a la Actual

**Pasos:**
1. Contraseña actual: `admin123`
2. Nueva contraseña: `admin123` (misma)
3. Confirmar: `admin123`
4. Clic en **"Cambiar Contraseña"**

**Resultados Esperados:**
- [ ] Toast de error: "La nueva contraseña debe ser diferente a la actual"
- [ ] No se cambia la contraseña

---

#### Test Case 3.5: Validación - Confirmación No Coincide

**Pasos:**
1. Contraseña actual: `admin123`
2. Nueva contraseña: `nuevapass123`
3. Confirmar: `otrapass123` (diferente)
4. Clic en **"Cambiar Contraseña"**

**Resultados Esperados:**
- [ ] Toast de error: "Las contraseñas no coinciden"
- [ ] Indicador visual en rojo debajo del campo de confirmación
- [ ] No se envía la petición

---

#### Test Case 3.6: Indicador Visual de Coincidencia

**Pasos:**
1. Abrir modal
2. Escribir en "Nueva contraseña": `test123`
3. Escribir en "Confirmar": `test` (incompleto)
4. Completar: `test123`

**Resultados Esperados:**
- [ ] Al escribir coincidencia parcial: Indicador rojo "✗ Las contraseñas no coinciden"
- [ ] Al coincidir completamente: Indicador verde "✓ Las contraseñas coinciden"

---

#### Test Case 3.7: Mostrar/Ocultar Contraseñas

**Pasos:**
1. Escribir contraseñas en los 3 campos
2. Clic en ícono de ojo de cada campo

**Resultados Esperados:**
- [ ] Por defecto: Contraseñas ocultas (●●●●●●)
- [ ] Al hacer clic en ojo: Contraseña visible en texto plano
- [ ] Ícono cambia de Eye a EyeOff
- [ ] Al volver a hacer clic: Contraseña se oculta nuevamente
- [ ] Cada campo tiene su propio toggle independiente

---

#### Test Case 3.8: Cambio Exitoso de Contraseña

**Pasos:**
1. Contraseña actual: `admin123` (correcta)
2. Nueva contraseña: `nuevaPass123!`
3. Confirmar: `nuevaPass123!`
4. Clic en **"Cambiar Contraseña"**

**Resultados Esperados:**
- [ ] Botón muestra "Cambiando..." con spinner
- [ ] Toast de éxito: "✓ Contraseña actualizada correctamente"
- [ ] Modal muestra pantalla de éxito:
  - [ ] Ícono verde de check
  - [ ] Título: "¡Contraseña Actualizada!"
  - [ ] Mensaje: "Tu contraseña ha sido cambiada exitosamente"
- [ ] Modal se cierra automáticamente después de 2 segundos

**Validaciones Post-Cambio:**
- [ ] Hacer logout
- [ ] Intentar login con contraseña antigua: FALLA
- [ ] Intentar login con contraseña nueva: ÉXITO
- [ ] Se registra acción en `activity_log`

---

#### Test Case 3.9: Cancelar Cambio de Contraseña

**Pasos:**
1. Abrir modal
2. Llenar algunos campos
3. Clic en **"Cancelar"**

**Resultados Esperados:**
- [ ] Modal se cierra inmediatamente
- [ ] No se envía petición al servidor
- [ ] Contraseña no cambia
- [ ] Al reabrir modal: Campos están vacíos

---

## 4. Pruebas con Cerradura Física

### ⏳ **Estado: REQUIERE HARDWARE**

#### Pre-requisitos Generales:
- ✅ Cerradura TTLock física disponible
- ✅ Gateway TTLock conectado a internet
- ✅ Cerradura vinculada a cuenta TTLock
- ✅ "Remote Unlock" habilitado en la app TTLock
- ✅ Batería > 20%
- ✅ Credenciales de cuenta TTLock configuradas en `.env` del backend

---

#### Test Case 4.1: Sincronizar Cerraduras Reales

**Pre-condiciones:**
- Login como admin
- Backend configurado con credenciales correctas de TTLock

**Pasos:**
1. Dashboard → Clic en **"Sincronizar con TTLock"**
2. Esperar respuesta (puede tomar 5-10 segundos)

**Resultados Esperados:**
- [ ] Botón muestra "Sincronizando..." con spinner
- [ ] Toast de éxito muestra:
  - [ ] Número total de cerraduras
  - [ ] Cuántas son nuevas
  - [ ] Cuántas se actualizaron
- [ ] Dashboard se actualiza
- [ ] Cerraduras reales aparecen en el grid
- [ ] Cerraduras de prueba se mantienen (si existen)

**Validar en Cerradura:**
- [ ] Nombre correcto desde TTLock
- [ ] MAC address visible (si disponible)
- [ ] Ubicación (si se configuró en TTLock)

---

#### Test Case 4.2: Verificar Estado de Batería Real

**Pre-condiciones:**
- Al menos una cerradura sincronizada

**Pasos:**
1. Observar indicador de batería en la LockCard

**Resultados Esperados:**
- [ ] Porcentaje de batería se muestra
- [ ] Ícono de batería correcto:
  - [ ] Verde si > 50%
  - [ ] Amarillo si 21-50%
  - [ ] Rojo si ≤ 20%
- [ ] Si batería ≤ 20%: Alerta roja "Batería Baja"

**Validación Cruzada:**
- [ ] Comparar con app TTLock oficial
- [ ] Porcentajes deben coincidir (±5%)

---

#### Test Case 4.3: Desbloquear Cerradura Física

**Pre-condiciones:**
- Cerradura física disponible
- Gateway conectado
- Remote Unlock habilitado

**Pasos:**
1. Dashboard → Localizar cerradura física
2. Clic en botón **"Desbloquear"**
3. Observar cerradura física

**Resultados Esperados:**

**En la UI:**
- [ ] Botón muestra "Desbloqueando..." con spinner
- [ ] Toast de loading aparece
- [ ] Después de 2-5 segundos:
  - [ ] Toast de éxito: "✓ [Nombre] desbloqueada correctamente"
  - [ ] O toast de error si falla

**En la Cerradura:**
- [ ] LED de la cerradura se ilumina
- [ ] Sonido de desbloqueo (si está configurado)
- [ ] Mecanismo se abre
- [ ] Cerradura queda desbloqueada

**En Base de Datos:**
- [ ] Nueva entrada en `activity_log`:
  - `action_type`: 'unlock'
  - `success`: true
  - `user_id`: Usuario que desbloqueó
  - `lock_id`: ID de la cerradura

---

#### Test Case 4.4: Desbloqueo Fallido (Cerradura sin Gateway)

**Pre-condiciones:**
- Cerradura sin Gateway conectado o fuera de alcance

**Pasos:**
1. Intentar desbloquear cerradura sin conexión

**Resultados Esperados:**
- [ ] Toast de error aparece
- [ ] Mensaje similar a: "No se pudo comunicar con la cerradura"
- [ ] Cerradura NO se desbloquea físicamente
- [ ] Se registra en `activity_log` con `success: false`

---

#### Test Case 4.5: Generar Passcode Permanente (Real)

**Pre-condiciones:**
- Cerradura física sincronizada
- Backend puede comunicarse con API TTLock

**Pasos:**
1. Dashboard → Clic en **"Generar"** de cerradura física
2. Seleccionar tipo: **Permanente**
3. Clic en **"Generar Código"**

**Resultados Esperados:**
- [ ] Toast: "✓ Código generado exitosamente"
- [ ] Modal muestra código de 6-10 dígitos
- [ ] Botón "Copiar Código" funciona
- [ ] Al copiar: Toast "Código copiado al portapapeles"

**Validar Código:**
- [ ] Ir a cerradura física
- [ ] Ingresar código en teclado (si tiene)
- [ ] Cerradura se desbloquea

**Validar en App TTLock:**
- [ ] Abrir app TTLock oficial
- [ ] Ver códigos de la cerradura
- [ ] El código generado aparece en la lista

---

#### Test Case 4.6: Generar Passcode Temporal (Real)

**Pasos:**
1. Dashboard → Generar código → Tipo: **Temporal**
2. Fecha inicio: Hoy, hora actual + 5 minutos
3. Fecha fin: Hoy, hora actual + 2 horas
4. Generar

**Resultados Esperados:**
- [ ] Código se genera correctamente
- [ ] Código NO funciona antes de la fecha de inicio
- [ ] Código SÍ funciona dentro del rango de fechas
- [ ] Código NO funciona después de la fecha de fin

**Validar en Lista:**
- [ ] Ver Códigos → Código temporal muestra fechas
- [ ] Después de expirar: Badge "Expirado" aparece

---

#### Test Case 4.7: Generar Passcode de Un Solo Uso

**Pasos:**
1. Generar código tipo: **Un Solo Uso**

**Resultados Esperados:**
- [ ] Código se genera
- [ ] Código funciona la primera vez
- [ ] Después de usar: Código YA NO funciona
- [ ] En lista de códigos: Aparece como "Inactivo" (si aplica)

---

#### Test Case 4.8: Eliminar Passcode Real

**Pasos:**
1. Generar un código
2. Ver Códigos → Eliminar el código
3. Confirmar eliminación

**Resultados Esperados:**
- [ ] Toast: "✓ Código [...] eliminado"
- [ ] Código desaparece de la lista local
- [ ] Intentar usar el código en cerradura: NO funciona
- [ ] En app TTLock: Código ya no aparece

---

## 5. Pruebas de Integración TTLock

### ⏳ **Estado: REQUIERE HARDWARE**

#### Test Case 5.1: Configuración de Credenciales

**Archivos a Verificar:**
```bash
backend/.env
```

**Validar Variables:**
- [ ] `TTLOCK_CLIENT_ID` está configurado
- [ ] `TTLOCK_CLIENT_SECRET` está configurado
- [ ] `TTLOCK_USERNAME` está configurado (usuario de la cuenta)
- [ ] `TTLOCK_PASSWORD` está configurado (encriptado MD5)

**Probar Conexión:**
```bash
# Logs del backend al iniciar
✓ Servidor corriendo en http://localhost:3000
✓ TTLock Client ID: ✓ Configurado
```

---

#### Test Case 5.2: Obtener Access Token de TTLock

**Monitorear Backend:**
1. Iniciar backend con logs detallados
2. Realizar una acción que requiera TTLock (sincronizar/desbloquear)
3. Observar logs

**Resultados Esperados:**
- [ ] Backend obtiene access token exitosamente
- [ ] Token se guarda en memoria
- [ ] Token se renueva automáticamente al expirar

---

#### Test Case 5.3: Manejo de Errores de API TTLock

**Casos a Probar:**

**Error: Sin Gateway**
- [ ] Mensaje claro: "Cerradura sin conexión" o similar
- [ ] No crash del backend

**Error: Batería Baja Crítica**
- [ ] Cerradura con batería < 10%
- [ ] Backend maneja el error
- [ ] UI muestra alerta crítica

**Error: Credenciales Inválidas**
- [ ] Configurar credenciales incorrectas
- [ ] Backend devuelve error claro
- [ ] UI muestra: "Error de autenticación con TTLock"

---

## 6. Pruebas de Roles y Permisos

### ✅ **Estado: COMPLETADAS**

#### Test Case 6.1: Permisos de Admin
- ✓ Puede ver todas las cerraduras asignadas
- ✓ Puede sincronizar cerraduras
- ✓ Puede desbloquear cerraduras
- ✓ Puede generar passcodes
- ✓ Puede ver actividad de todos los usuarios

#### Test Case 6.2: Permisos de Operador
- ✓ Solo ve cerraduras asignadas a él
- ✓ NO puede sincronizar cerraduras
- ✓ Puede desbloquear cerraduras asignadas
- ✓ Puede generar passcodes
- ✓ Solo ve su propia actividad

---

## Checklist de Validación Final

### 📱 Frontend
- [ ] Todas las páginas cargan sin errores
- [ ] Toast notifications funcionan correctamente
- [ ] Modales abren y cierran correctamente
- [ ] Responsive design funciona (mobile/tablet/desktop)
- [ ] Loading states aparecen en todas las acciones
- [ ] Empty states se muestran cuando no hay datos
- [ ] Botones disabled durante operaciones
- [ ] Navegación entre páginas funciona

### 🔧 Backend
- [ ] Todos los endpoints responden correctamente
- [ ] Errores devuelven mensajes claros
- [ ] JWT tokens funcionan correctamente
- [ ] Rate limiting (si está implementado)
- [ ] Logs registran todas las acciones importantes
- [ ] Base de datos mantiene integridad

### 🔐 Seguridad
- [ ] Contraseñas se guardan hasheadas (bcrypt)
- [ ] JWT tokens expiran correctamente
- [ ] Rutas protegidas requieren autenticación
- [ ] Operadores no pueden acceder a funciones de admin
- [ ] XSS/CSRF protections

### 📊 Base de Datos
- [ ] `activity_log` registra todas las acciones
- [ ] `passcodes` se crean/eliminan correctamente
- [ ] `lock_status_cache` se actualiza
- [ ] Relaciones FK funcionan correctamente
- [ ] Datos se persisten después de restart

---

## 📝 Reporte de Bugs

### Template para Reportar Bugs:

```markdown
**ID:** BUG-001
**Título:** [Descripción corta del bug]
**Severidad:** Critical / High / Medium / Low
**Pasos para Reproducir:**
1. ...
2. ...
3. ...

**Resultado Esperado:**
...

**Resultado Actual:**
...

**Screenshots:** [Si aplica]
**Logs:** [Si aplica]
**Entorno:** 
- OS: ...
- Browser: ...
- Versión Backend: ...
```

---

## ✅ Aprobación Final

### Criterios de Aceptación:

- [ ] **Funcionalidad Core:** Login, Dashboard, Desbloqueo funcionan sin errores
- [ ] **Gestión de Passcodes:** Crear, listar, copiar, eliminar funcionan
- [ ] **Cambio de Contraseña:** Validaciones y cambio exitoso funcionan
- [ ] **Integración TTLock:** Sincronización y desbloqueo físico funcionan
- [ ] **Roles:** Admin y Operador tienen permisos correctos
- [ ] **UX:** Toast notifications, loading states, y feedback funcionan
- [ ] **Seguridad:** Autenticación y autorización funcionan correctamente
- [ ] **Sin Bugs Críticos:** No hay errores que impidan uso normal

### Firma de Aprobación:

```
Fecha: __________
Testeador: __________
Estado: [ ] Aprobado  [ ] Rechazado  [ ] Requiere Correcciones
Comentarios: _______________________________________________
```

---

## 📞 Soporte

**En caso de dudas durante las pruebas:**
- Revisar logs del backend: `npm run dev` (terminal)
- Revisar console del browser: F12 → Console
- Verificar base de datos: `psql -U jnlavinlock_user -d jnlavinlock`
- Revisar documentación: `README.md`, `NEXT_SESSION_CONTEXT.md`

---

**Fin del Plan de Pruebas**