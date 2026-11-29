# 0007. Solo herramientas y librerías gratuitas

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Es un proyecto personal sin presupuesto.

## Decisión

Se usan, todas con licencia libre: Node.js 22, NestJS, TypeScript, Drizzle ORM, node-postgres, Zod, jose, Pino, Vitest, Supertest, Testcontainers, dependency-cruiser, ESLint, Prettier y pnpm.

No se usan librerías ni servicios con licencia comercial.

Los servicios externos se usan en planes gratuitos (Supabase; hosting a definir entre Fly.io y Render).

## Consecuencias

- Si una dependencia cambia a licencia comercial, se reemplaza y se documenta en un ADR nuevo.
