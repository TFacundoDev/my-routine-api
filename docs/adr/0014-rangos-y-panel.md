# 0014. Rangos de cuentas y panel de administración

- **Estado:** aceptada
- **Fecha:** 2026-12-30

## Contexto

Cualquiera puede crear una cuenta, y la IA usa un cupo gratis que es uno solo para toda la app ([0013](0013-voz-con-gemini.md)). Hace falta decidir quién lo gasta y ver cuántas cuentas hay.

## Decisión

- Tres rangos: **admin** (todo, sin límites, y administra), **plus** (también la IA, con límite por día) y **básico** (todo menos la IA). Una cuenta nueva es básica.
- Límites por día de una cuenta plus: **6 palabras** traducidas, **6 oraciones** (traducirlas o pedir de ejemplo) y **3 audios**. Se cuentan en `ai_uses` y solo suma lo que gasta cupo: lo ya guardado y lo que falla no. Están en `DAILY_LIMITS`.
- Al llegar al límite, la API responde 429 con `type: "daily-limit"`, para que la app lo distinga de "demasiados pedidos por minuto".
- El permiso se exige en la API con `@Requires("ai")` o `@Requires("admin")`. Lo que la app esconda es solo comodidad.
- El rango se guarda en `user_ranks`, propia de la API, y no en el token: un cambio vale desde el pedido siguiente.
- `OWNER_USERS` tiene los dueños, que son admin siempre. Su rango no se cambia desde el panel, así nadie se queda sin entrar.
- El panel muestra el correo, el rango, cuándo se registró y cuándo se usó por última vez cada cuenta. Nunca lo que cada uno anotó.
- Las cuentas se leen de las tablas de Supabase Auth (`auth.users` y `auth.sessions`), sin modificarlas.

## Consecuencias

- Supabase puede cambiar esas tablas: es la única consulta que depende de ellas, en `DrizzleAccountStore`.
- Cada pedido de IA hace una consulta más, por clave primaria.
