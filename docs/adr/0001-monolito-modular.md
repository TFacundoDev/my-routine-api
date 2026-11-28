# 0001. Monolito modular

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

La API tiene que dar servicio a siete secciones de la app (Ajustes, Hoy, Gym, Comida, Inglés, Programación, Progreso) más la sincronización. La usan pocas personas y la mantiene una sola. El despliegue tiene que ser simple y barato.

## Opciones consideradas

1. **Microservicios:** un servicio por sección.
2. **Monolito por capas clásico:** proyectos Domain, Application, Infrastructure y Api para todo.
3. **Monolito modular:** un solo servicio dividido primero por módulo de negocio.

## Decisión

Monolito modular. Un solo despliegue, dividido en módulos con límites claros: cada módulo es dueño de sus tablas y expone solo lo que otros necesitan.

## Consecuencias

- Un único contenedor y una única base: barato y fácil de operar.
- Todo lo de una sección está junto, igual que en la app web.
- Si un módulo creciera mucho, se podría separar porque ya tiene límites definidos.
- Hay que cuidar que un módulo no use el interior de otro: se controla con tests de arquitectura (ADR 0002).
- Los microservicios se descartan porque agregan red, despliegues y consistencia distribuida sin ningún beneficio a esta escala.
