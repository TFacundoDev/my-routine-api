# 0008. Docker para desarrollo y despliegue

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Queremos que la API corra igual en la compu y en producción, y no atarnos a un proveedor de hosting.

## Decisión

- La API se empaqueta en una imagen Docker de varias etapas (dependencias, compilación y ejecución) sobre Node.js 22.
- `docker compose` levanta en desarrollo la API y un PostgreSQL local, sin depender de Supabase.
- El proveedor de producción (Fly.io o Render) se elige al desplegar; ambos aceptan la misma imagen.

## Consecuencias

- Mudarse de proveedor es cambiar la configuración del despliegue, no el código.
- Los tests de integración usan PostgreSQL en contenedores (Testcontainers), igual que producción.
