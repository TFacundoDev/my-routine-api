# 0007. Solo herramientas y librerías gratuitas

- **Estado:** aceptada
- **Fecha:** 2026-11-28

## Contexto

Es un proyecto personal sin presupuesto. Varias librerías clásicas de .NET pasaron a licencia comercial en 2025.

## Decisión

Se usan: .NET 10, ASP.NET Core, EF Core, Npgsql, Serilog, xUnit, Shouldly, Testcontainers, NetArchTest (o equivalente gratuito).

Se evitan por licencia comercial: MediatR, AutoMapper, FluentAssertions (desde la versión 8).

Los servicios externos se usan en planes gratuitos (Supabase; hosting a definir entre Fly.io y Render).

## Consecuencias

- Algunas cosas se escriben a mano (mapeos, despacho de casos de uso), lo que además deja el código más explícito.
