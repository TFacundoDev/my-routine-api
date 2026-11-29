# 0010. NestJS en lugar de ASP.NET Core

- **Estado:** aceptada
- **Fecha:** 2026-11-29

## Contexto

La primera idea era hacer la API en ASP.NET Core (.NET 10). Al empezar, el entorno donde se desarrolla no podía descargar paquetes de NuGet ni había forma práctica de habilitarlo. Además, el autor trabaja hoy más con Node.js.

## Opciones consideradas

1. **ASP.NET Core compilando solo en el CI:** cada prueba requeriría un ciclo de push y espera.
2. **NestJS (TypeScript).**
3. **Express o Fastify sin framework:** más liviano, pero habría que armar a mano la inyección de dependencias y la estructura por módulos.

## Decisión

NestJS. Sus módulos, providers e inyección de dependencias encajan con el monolito modular (ADR 0001) y con puertos y adaptadores (ADR 0002). Comparte lenguaje y librería de validación (Zod) con la app web.

## Consecuencias

- Las decisiones de arquitectura se mantienen; cambian las herramientas (ADR 0005, 0007, 0008 y 0009).
- El proyecto deja de sumar experiencia en .NET; si se quiere, se practica en otro proyecto.
