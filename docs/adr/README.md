# Registro de decisiones de arquitectura (ADR)

Cada archivo documenta una decisión: el contexto, las opciones, lo que se eligió y sus consecuencias. Para una decisión nueva, copiar `0000-plantilla.md` con el número siguiente. Una decisión aceptada no se edita: si cambia, se escribe otra que la reemplace.

| N°                                                      | Decisión                                                        | Estado   |
| ------------------------------------------------------- | --------------------------------------------------------------- | -------- |
| [0001](0001-monolito-modular.md)                        | Monolito modular                                                | Aceptada |
| [0002](0002-capas-con-puertos-y-adaptadores.md)         | Capas por módulo con puertos y adaptadores                      | Aceptada |
| [0003](0003-offline-first-con-sincronizacion-propia.md) | Uso sin conexión con sincronización propia                      | Aceptada |
| [0004](0004-autenticacion-con-supabase.md)              | Autenticación con Supabase Auth                                 | Aceptada |
| [0005](0005-postgresql-drizzle-y-migraciones.md)        | PostgreSQL con Drizzle y migraciones en el despliegue           | Aceptada |
| [0006](0006-repositorio-separado-y-contrato-openapi.md) | Repositorio separado y contrato OpenAPI                         | Aceptada |
| [0007](0007-herramientas-gratuitas.md)                  | Solo herramientas gratuitas                                     | Aceptada |
| [0008](0008-docker-para-desarrollo-y-despliegue.md)     | Docker para desarrollo y despliegue                             | Aceptada |
| [0009](0009-pruebas-y-calidad.md)                       | Pruebas en tres niveles y calidad en cada PR                    | Aceptada |
| [0010](0010-nestjs-en-lugar-de-aspnet.md)               | NestJS en lugar de ASP.NET Core                                 | Aceptada |
| [0011](0011-render-gratis-migraciones-al-arrancar.md)   | Render gratis: migraciones al arrancar y conexión por el pooler | Aceptada |
| [0012](0012-diccionario-con-gemini.md)                  | Diccionario con Gemini y lo consultado guardado para todos      | Aceptada |
| [0013](0013-voz-con-gemini.md)                          | Voz de Gemini en el juego, con límite por usuario               | Aceptada |
| [0014](0014-rangos-y-panel.md)                          | Rangos de cuentas y panel de administración                     | Aceptada |
