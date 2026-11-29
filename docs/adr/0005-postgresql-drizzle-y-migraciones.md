# 0005. PostgreSQL con Drizzle y migraciones en el despliegue

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Los datos viven en el PostgreSQL de Supabase (plan gratuito). El esquema va a cambiar con el tiempo.

## Decisión

- Acceso con Drizzle ORM y node-postgres. Drizzle es TypeScript puro (no descarga binarios) y sus consultas se parecen a SQL.
- Cada módulo define sus tablas.
- Los cambios de esquema se generan con `drizzle-kit` como archivos SQL versionados en el repositorio.
- Las migraciones se aplican con un comando propio en un paso del despliegue, **no** al arrancar la API: si dos instancias arrancaran a la vez, intentarían migrar en paralelo.
- Cada tipo de registro tiene su tabla con la misma forma: el registro validado en `jsonb` y las columnas que necesita la sincronización (ver ERS, sección 6). Un campo nuevo en la app no obliga a migrar la base.

## Consecuencias

- El historial del esquema queda en git como SQL legible y se revisa en los PRs.
- El despliegue tiene un paso más, pero es el que se usa en equipos reales.
