# 0005. PostgreSQL con EF Core y migraciones en el despliegue

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Los datos viven en el PostgreSQL de Supabase (plan gratuito). El esquema va a cambiar con el tiempo.

## Decisión

- Acceso con EF Core y Npgsql.
- Cada módulo define la configuración de sus tablas.
- Los cambios de esquema se versionan como migraciones de EF Core en el repositorio.
- Las migraciones se aplican en un paso del despliegue (un bundle de migraciones), **no** al arrancar la API: si dos instancias arrancaran a la vez, intentarían migrar en paralelo.
- La configuración con forma de árbol (horarios, rutina) se guarda como `jsonb`; los registros diarios, en columnas.

## Consecuencias

- El historial del esquema queda en git y se revisa en los PRs.
- El despliegue tiene un paso más, pero es el que se usa en equipos reales.
