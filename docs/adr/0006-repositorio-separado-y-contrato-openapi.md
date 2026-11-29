# 0006. Repositorio separado y contrato OpenAPI

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La app web (TypeScript, en Vercel) y la API (C#, en un contenedor) se despliegan en lugares distintos y no comparten código.

## Decisión

- La API vive en su propio repositorio (`my-routine-api`).
- La API publica un documento OpenAPI generado desde el código; la app genera su cliente tipado a partir de él.
- Por ahora las rutas **no** llevan versión (`/v1`). Se decidirá si hace falta cuando haya clientes que no se puedan actualizar a la vez.

## Consecuencias

- Cada repositorio tiene su CI, sus secretos y su historia.
- Un cambio que toca ambos lados lleva dos PRs; el cliente generado hace que la app no compile si el contrato cambió y no se adaptó.
