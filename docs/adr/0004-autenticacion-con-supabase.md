# 0004. Autenticación con Supabase Auth

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Se necesitan cuentas con email y contraseña y con Google, sin costo y sin guardar contraseñas propias.

## Decisión

- La app usa Supabase Auth directamente para registrarse, iniciar sesión (email o Google) y recuperar la contraseña.
- La app envía la sesión (JWT) en cada pedido a la API.
- La API valida firma, emisor, audiencia y vencimiento con las claves públicas de Supabase (JWKS, con la librería `jose`) en un guard global de NestJS, y toma el identificador de usuario de la sesión.
- La verificación pasa por un puerto (`SessionVerifier`), así los tests usan sesiones de prueba sin Supabase.

## Consecuencias

- No hay contraseñas ni flujos de login que mantener en la API.
- La API depende de Supabase solo para validar sesiones; cambiar de proveedor toca un adaptador y la configuración.
