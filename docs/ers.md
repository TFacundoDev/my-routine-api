# Especificación de Requisitos de Software (ERS)

**Proyecto:** Mi Rutina — API
**Versión del documento:** 1.1
**Fecha:** 28/11/2026
**Autor:** Facundo Acevedo

Estructura basada en ISO/IEC/IEEE 29148 (sucesora de IEEE 830).

---

## 1. Introducción

### 1.1 Propósito

Este documento describe qué tiene que hacer la API de Mi Rutina: los servicios que ofrece a la aplicación web, las reglas que aplica y las condiciones de calidad que debe cumplir. Sirve como referencia para el desarrollo, las pruebas y las decisiones de arquitectura (ver `docs/adr`).

### 1.2 Alcance

Mi Rutina es una aplicación personal para organizar el día: horario con bloques, gimnasio con progresión de pesos, comidas con meta de proteína, práctica de inglés, aprendizaje de programación y un resumen semanal.

Hoy la aplicación web funciona solo en el dispositivo, sin cuentas. Esta API agrega:

- **Cuentas de usuario**, para que otras personas (amigos del autor) tengan su propia rutina.
- **Sincronización** entre dispositivos, manteniendo el uso **sin conexión**.
- **Un único lugar de verdad** en la nube para los datos de cada usuario.

Queda fuera de este alcance (ver sección 7): recomendaciones con IA, notificaciones push y versiones públicas de la API.

### 1.3 Definiciones

| Término             | Significado                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Usuario             | Persona con cuenta en Mi Rutina.                                                                                                     |
| Dispositivo         | Navegador o app instalada donde el usuario usa Mi Rutina. Un usuario puede tener varios.                                             |
| Registro            | Una fila de datos del usuario: un día, una serie, una comida elegida, una palabra, etc.                                              |
| Sincronización      | Intercambio de registros entre un dispositivo y la API: el dispositivo **envía** sus cambios y **recibe** los de otros dispositivos. |
| Versión de servidor | Número creciente que la API asigna a cada registro cada vez que cambia. Permite pedir "lo que cambió desde la versión N".            |
| Borrado lógico      | Marcar un registro como borrado (con fecha) en lugar de eliminarlo, para que el borrado también se sincronice.                       |
| Sesión              | Token emitido por Supabase Auth al iniciar sesión, que la aplicación envía en cada pedido.                                           |

### 1.4 Referencias

- Repositorio de la aplicación web: `TFacundoDev/my-routine`.
- Decisiones de arquitectura: `docs/adr/`.
- ISO/IEC/IEEE 29148:2018 — Ingeniería de requisitos.

---

## 2. Descripción general

### 2.1 Perspectiva del producto

```
 Dispositivo (app web, Vercel)            Nube
 ┌──────────────────────────┐     ┌────────────────────┐
 │ Pantallas                │     │ Supabase Auth      │◄── registro / login
 │   │                      │     │ (email y Google)   │    (directo desde la app)
 │ Base local (IndexedDB)   │     └────────────────────┘
 │   │                      │              │ emite la sesión
 │ Motor de sincronización ─┼── HTTPS ──► API Mi Rutina (NestJS, Docker)
 └──────────────────────────┘                    │
                                                 ▼
                                      PostgreSQL (Supabase)
```

La aplicación sigue trabajando contra su base local; la API es el destino y origen de la sincronización.

### 2.2 Funciones principales

1. Validar la sesión de cada pedido y aislar los datos de cada usuario.
2. Recibir cambios de un dispositivo y guardarlos, resolviendo conflictos.
3. Entregar a cada dispositivo los cambios que le faltan.
4. Validar cada registro según las reglas del módulo al que pertenece.
5. Permitir la carga inicial de datos que el usuario ya tenía en su dispositivo.

### 2.3 Usuarios

| Tipo          | Descripción                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------- |
| Usuario final | El autor y algunos amigos. Usan la app a diario desde el celular y a veces desde la compu. No son técnicos. |
| Administrador | El autor. Despliega la API, mira los logs y gestiona Supabase. No hay panel de administración.              |

### 2.4 Restricciones

- **R-01.** Costo cero o casi cero: solo herramientas y librerías gratuitas; servicios en planes gratuitos.
- **R-02.** Backend en NestJS con TypeScript (Node.js 22).
- **R-03.** Base de datos PostgreSQL en Supabase; autenticación con Supabase Auth.
- **R-04.** Despliegue con Docker (proveedor a definir: Fly.io o Render).
- **R-05.** Repositorio separado del de la aplicación web; comunicación a través de un contrato OpenAPI.
- **R-06.** Commits en formato Conventional Commits.

### 2.5 Supuestos y dependencias

- Supabase mantiene su plan gratuito con al menos 500 MB de base y autenticación con Google.
- La cantidad de usuarios es chica (decenas como máximo).
- Los identificadores de los registros (UUID) los genera el dispositivo.

---

## 3. Requisitos funcionales

Prioridad: **Alta** (imprescindible para la primera versión), **Media**, **Baja**.

### 3.1 Cuentas y sesión

| ID    | Requisito                                                                                        | Prioridad |
| ----- | ------------------------------------------------------------------------------------------------ | --------- |
| RF-01 | El usuario puede registrarse con email y contraseña. _(Lo resuelve Supabase Auth desde la app.)_ | Alta      |
| RF-02 | El usuario puede registrarse e iniciar sesión con su cuenta de Google. _(Supabase Auth.)_        | Alta      |
| RF-03 | El usuario puede recuperar su contraseña por email. _(Supabase Auth.)_                           | Media     |
| RF-04 | La API rechaza con 401 todo pedido sin sesión válida (firma, emisor, audiencia y vencimiento).   | Alta      |
| RF-05 | La API identifica al usuario por la sesión y nunca por un dato que mande el cliente.             | Alta      |
| RF-06 | El usuario puede cerrar sesión; la app borra los datos locales de ese dispositivo.               | Alta      |
| RF-07 | El usuario puede eliminar su cuenta y todos sus datos.                                           | Baja      |

### 3.2 Sincronización

| ID    | Requisito                                                                                                                           | Prioridad |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-10 | La API recibe un lote de cambios (registros creados, modificados o borrados) de distintos tipos en un solo pedido.                  | Alta      |
| RF-11 | Reenviar el mismo lote no duplica ni altera datos (operación idempotente).                                                          | Alta      |
| RF-12 | Si el registro ya existe, se conserva la versión con fecha de modificación más reciente ("gana el último").                         | Alta      |
| RF-13 | Cada registro guardado recibe una nueva versión de servidor.                                                                        | Alta      |
| RF-14 | La API entrega todos los registros del usuario cuya versión de servidor sea mayor a la indicada, incluidos los borrados, paginados. | Alta      |
| RF-15 | La respuesta indica la última versión entregada, para que el dispositivo la use en el próximo pedido.                               | Alta      |
| RF-16 | Un registro que no cumple las reglas de su módulo se rechaza individualmente, con el motivo; el resto del lote se guarda.           | Alta      |
| RF-17 | Un usuario no puede leer, crear ni modificar registros de otro usuario, aunque conozca su identificador.                            | Alta      |
| RF-18 | En el primer inicio de sesión, los datos que el dispositivo ya tenía se suben como datos del usuario.                               | Alta      |

### 3.3 Datos por módulo

La API guarda y valida estos tipos de registro. Las reglas de negocio de uso diario (qué se marca solo, sugerencias de peso, etc.) se ejecutan en la app para que funcionen sin conexión; la API valida forma y coherencia.

| ID    | Módulo       | Registros                                                                                                                             | Reglas que valida la API                                                                                                         |
| ----- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| RF-20 | Ajustes      | Configuración del usuario (uno por usuario): tema, metas, horarios, cursada, fechas importantes, alimentos ocultos, datos del cuerpo. | Horas en formato `H:MM`; fecha de fin de cursada posterior al inicio; metas dentro de rangos; datos del cuerpo dentro de rangos. |
| RF-21 | Hoy          | Registro del día: bloques hechos y salteados, bloques agregados solo para ese día, km corridos, resumen.                              | Una fecha por día y usuario; km ≥ 0.                                                                                             |
| RF-22 | Gym          | Series (kg, repeticiones, hecha), reemplazos de ejercicio, rutina propia.                                                             | Kg ≥ 0; número de serie ≥ 1; series por ejercicio entre 1 y 10; mínimo de repeticiones ≤ máximo.                                 |
| RF-23 | Comida       | Comida elegida por día (opción del catálogo o texto libre con proteína).                                                              | Una elección por comida y día; proteína entre 0 y 300 g.                                                                         |
| RF-24 | Inglés       | Actividades hechas por día, palabras anotadas.                                                                                        | Minutos > 0; palabra no vacía.                                                                                                   |
| RF-25 | Programación | Temas, puntos de cada tema, bandeja.                                                                                                  | Nombre no vacío; estado del punto válido.                                                                                        |
| RF-26 | Progreso     | Peso corporal semanal.                                                                                                                | Una medición por semana; peso entre 30 y 250 kg.                                                                                 |

### 3.4 Configuración inicial

| ID    | Requisito                                                                                                                                                                                       | Prioridad |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| RF-30 | Un usuario nuevo sin datos recibe una configuración por defecto genérica (sin datos personales del autor).                                                                                      | Alta      |
| RF-31 | La app ofrece un asistente inicial (horario, gym, cuerpo y objetivo, secciones a usar); cada paso se puede saltear. _(Se implementa en la app; la API guarda el resultado como configuración.)_ | Media     |

---

## 4. Requisitos no funcionales

### 4.1 Rendimiento

- **RNF-01.** Un pedido de sincronización con hasta 500 registros responde en menos de 1 segundo (sin contar el arranque en frío del servidor).
- **RNF-02.** La app nunca espera a la API para mostrar o guardar datos: toda la sincronización ocurre en segundo plano.

### 4.2 Disponibilidad y uso sin conexión

- **RNF-03.** La app funciona completa sin conexión, salvo el primer inicio de sesión en cada dispositivo.
- **RNF-04.** Si la API no responde o está dormida, los cambios quedan pendientes y se reintentan sin perderse.
- **RNF-05.** La API expone un endpoint de salud para que el proveedor de hosting sepa si está viva.

### 4.3 Seguridad y privacidad

- **RNF-06.** Toda comunicación por HTTPS.
- **RNF-07.** La API solo acepta pedidos desde los dominios de la app (CORS).
- **RNF-08.** Límite de pedidos por usuario para evitar abusos.
- **RNF-09.** La API se conecta a la base con un usuario de permisos mínimos; las políticas de seguridad por fila (RLS) de Supabase están activas como segunda barrera.
- **RNF-10.** Ningún secreto (claves, cadenas de conexión) se guarda en el repositorio ni aparece en los logs.
- **RNF-11.** No se guardan contraseñas: las gestiona Supabase Auth.

### 4.4 Mantenibilidad

- **RNF-12.** Arquitectura de monolito modular; cada módulo organizado en capas con puertos y adaptadores en los bordes (ADR 0001 y 0002).
- **RNF-13.** Pruebas en tres niveles: unitarias (reglas), integración (base real en Docker) y de API (pedidos HTTP completos).
- **RNF-14.** Tests de arquitectura que fallan si se rompe la regla de dependencias entre capas o módulos.
- **RNF-15.** Cada PR pasa compilación de TypeScript en modo estricto, lint, chequeo de formato, tests y revisión de paquetes vulnerables.
- **RNF-16.** Cada decisión de arquitectura relevante queda registrada como ADR.

### 4.5 Portabilidad

- **RNF-17.** La API corre en un contenedor Docker; el mismo contenedor se usa en desarrollo y producción.
- **RNF-18.** El entorno de desarrollo se levanta con `docker compose` (API + PostgreSQL) sin depender de servicios externos.

### 4.6 Datos

- **RNF-19.** Fechas y horas se guardan en UTC; la zona horaria del usuario forma parte de su configuración.
- **RNF-20.** Los cambios de esquema se versionan como migraciones y se aplican en un paso del despliegue, no al arrancar la API.
- **RNF-21.** Respaldo semanal de la base, independiente de Supabase.

---

## 5. Interfaces externas

| Sistema                            | Uso                                                              | Comunicación                                                                            |
| ---------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Aplicación web (Next.js en Vercel) | Cliente principal.                                               | HTTPS + JSON, contrato OpenAPI generado por la API.                                     |
| Supabase Auth                      | Registro, inicio de sesión (email, Google), emisión de sesiones. | La app habla directo; la API solo valida la sesión con las claves públicas de Supabase. |
| PostgreSQL (Supabase)              | Almacenamiento.                                                  | Conexión directa desde la API (Drizzle ORM + node-postgres).                            |
| Hosting (Fly.io o Render)          | Ejecución del contenedor.                                        | Despliegue de la imagen Docker.                                                         |

---

## 6. Modelo de datos (alto nivel)

Cada tipo de registro tiene su propia tabla, y todas comparten la misma forma:

| Columna          | Descripción                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `user_id`        | Dueño del registro (de la sesión de Supabase). Forma parte de la clave primaria junto con `id`. |
| `id`             | UUID generado por el dispositivo.                                                               |
| `data`           | El registro completo, ya validado por las reglas de su módulo (`jsonb`).                        |
| `natural_key`    | Clave por contenido, si el tipo la tiene (por ejemplo, la fecha de un día).                     |
| `updated_at`     | Fecha de modificación en UTC; decide los conflictos.                                            |
| `deleted_at`     | Borrado lógico (nulo si no está borrado).                                                       |
| `server_version` | Versión de servidor asignada al guardar, de una secuencia compartida por todas las tablas.      |
| `created_at`     | Cuándo llegó el registro a la API por primera vez.                                              |

Tablas: `settings`, `day_logs`, `set_logs`, `exercise_swaps`, `routines`, `meal_choices`, `body_weights`, `english_sessions`, `words`, `topics`, `topic_items`, `inbox_items`.

Claves naturales (dos registros vivos de un usuario no pueden compartirlas):

| Tipo                   | Clave natural                       |
| ---------------------- | ----------------------------------- |
| Configuración, rutina  | Única por usuario                   |
| Día                    | Fecha                               |
| Serie                  | Fecha + ejercicio + número de serie |
| Reemplazo de ejercicio | Ejercicio                           |
| Comida elegida         | Fecha + comida                      |
| Peso corporal          | Semana                              |

Se guarda el registro como `jsonb` porque la sincronización lo trata como una unidad y su forma la define la app: así un campo nuevo en la app no obliga a migrar la base. Las columnas aparte son solo las que la sincronización necesita para filtrar y ordenar.

---

## 7. Fuera de alcance (por ahora)

- Recomendaciones con IA (Gemini) para comidas y rutinas. Se prevé un puerto en la arquitectura para sumarlas más adelante.
- Versionado de rutas de la API (`/v1/...`).
- Notificaciones push.
- Compartir datos entre usuarios.
- Panel de administración.
