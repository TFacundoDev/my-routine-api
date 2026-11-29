# 0009. Pruebas en tres niveles y calidad automática en cada PR

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Decisión

Pruebas:

1. **Unitarias:** reglas de dominio y casos de uso, sin base ni HTTP.
2. **Integración:** adaptadores de datos contra PostgreSQL real en un contenedor.
3. **API:** pedidos HTTP completos contra la aplicación en memoria, con sesiones de prueba.
4. **Arquitectura:** verifican la regla de dependencias entre capas y módulos.

Cada PR pasa en el CI:

- compilación de TypeScript en modo estricto;
- lint (ESLint) y chequeo de formato (Prettier);
- reglas de arquitectura (dependency-cruiser);
- todas las pruebas (Vitest);
- revisión de paquetes con vulnerabilidades conocidas (`pnpm audit`).

Las actualizaciones de dependencias se revisan a mano (no se usa Dependabot).

## Consecuencias

- Los errores se detectan antes de llegar a `main`.
- El CI necesita Docker para las pruebas de integración (disponible en los runners de GitHub).
