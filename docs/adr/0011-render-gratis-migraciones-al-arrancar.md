# 0011. Render gratis: migraciones al arrancar y conexión por el pooler

- **Estado:** aceptada
- **Fecha:** 2026-11-29
- **Modifica:** [0005](0005-postgresql-drizzle-y-migraciones.md)

## Contexto

La API se publica en Render con el plan gratis, con la imagen Docker del repo ([0008](0008-docker-para-desarrollo-y-despliegue.md)). Ese plan:

- no tiene "comando previo al despliegue" (_pre-deploy command_): es solo de los planes pagos;
- se apaga tras 15 minutos sin tráfico y tarda alrededor de un minuto en volver;
- no sale a internet por IPv6, y la conexión directa a la base de Supabase es solo IPv6.

## Decisión

- El contenedor corre `node dist/migrate.js && node dist/main.js`: aplica las migraciones pendientes y recién después atiende pedidos. Es seguro porque hay **una sola instancia** (el plan gratis no escala) y las migraciones ya aplicadas no se repiten.
- La base se usa por el **pooler de Supabase en modo sesión** (puerto 5432), que tiene dirección IPv4.
- La configuración del servicio queda en `render.yaml`. Los secretos (`DATABASE_URL`, `SUPABASE_JWT_SECRET`, `CORS_ORIGINS`) se cargan en el panel de Render.
- La verificación de sesiones acepta las dos firmas de Supabase: las claves nuevas por JWKS y, si se configura, el secreto viejo (HS256).

## Consecuencias

- Si un día hay más de una instancia o un plan pago, se vuelve a lo de 0005: las migraciones como paso previo del despliegue.
- La primera sincronización después de un rato sin uso tarda hasta un minuto. La app funciona sin conexión, así que no se bloquea.
