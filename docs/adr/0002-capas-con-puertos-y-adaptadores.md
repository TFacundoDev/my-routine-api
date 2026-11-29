# 0002. Capas dentro de cada módulo, con puertos y adaptadores en los bordes

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Queremos los beneficios de Clean Architecture (reglas de negocio aisladas y testeables, dependencias hacia adentro) sin la ceremonia de aplicarla "pura": interfaces para todo y cada funcionalidad repartida en cuatro proyectos.

## Opciones consideradas

1. **Clean "pura" a nivel solución:** capas globales para toda la API.
2. **Capas por módulo, con puertos y adaptadores solo donde hay un borde real.**
3. **Sin capas:** endpoints que acceden directo a la base.

## Decisión

Opción 2. Cada módulo tiene cuatro capas:

| Capa            | Contiene                                                                        | Depende de          |
| --------------- | ------------------------------------------------------------------------------- | ------------------- |
| Dominio         | Entidades y reglas. Sin base, sin HTTP.                                         | Nada                |
| Aplicación      | Casos de uso y **puertos** (interfaces de lo que el módulo necesita de afuera). | Dominio             |
| Infraestructura | **Adaptadores**: Drizzle, clientes externos.                                    | Aplicación, Dominio |
| Endpoints       | Controladores de NestJS: rutas HTTP, validación de pedidos y respuestas.        | Aplicación          |

Puertos solo en bordes reales: base de datos de cada módulo, usuario actual (sesión), reloj y, en el futuro, la IA.

Patrones elegidos:

- **Result** para errores de negocio (sin excepciones para el flujo normal), traducidos a respuestas de error con formato estándar (RFC 9457, "problem details").
- **Options** para la configuración.
- **Strategy** para que cada módulo registre cómo validar sus registros en la sincronización.
- **Decorator** para agregar comportamiento transversal sin tocar un adaptador (por ejemplo, caché o límites).

Descartados:

- **Repositorio genérico sobre el ORM:** agrega una capa que no aporta; cada módulo define solo los métodos que necesita.
- **Bus de comandos (CQRS con despachador):** los casos de uso son clases simples que NestJS inyecta.

Cada capa de un módulo es un módulo de NestJS o un conjunto de providers; los puertos son clases abstractas (o tokens de inyección) y los adaptadores se registran en el módulo de infraestructura.

## Consecuencias

- Las reglas se prueban sin base de datos ni NestJS.
- Cambiar una pieza externa (por ejemplo, otro proveedor de IA) toca solo su adaptador.
- La regla de dependencias se verifica con tests de arquitectura que fallan en el CI si se rompe.
