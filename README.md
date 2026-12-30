# Mi Rutina — API

API de [Mi Rutina](https://github.com/TFacundoDev/my-routine): cuentas de usuario y sincronización entre dispositivos, manteniendo el uso sin conexión de la app.

- **Stack:** NestJS (TypeScript, Node.js 22), Drizzle ORM, PostgreSQL (Supabase), Supabase Auth, Docker.
- **Arquitectura:** monolito modular; cada módulo en capas, con puertos y adaptadores en los bordes.

## Documentación

- [Especificación de requisitos (ERS)](docs/ers.md)
- [Decisiones de arquitectura (ADR)](docs/adr/README.md)

## Cómo funciona

La app guarda todo en el dispositivo y sincroniza en segundo plano con dos endpoints:

- `POST /sync/push`: el dispositivo envía un lote de cambios; la respuesta dice qué pasó con cada uno (`applied`, `unchanged`, `stale`, `superseded` o `rejected`).
- `GET /sync/pull?since=N`: devuelve los cambios con versión mayor a `N`, en orden, con el `cursor` para el próximo pedido.

Además, el diccionario ayuda a completar las palabras de inglés:

- `GET /me`: el rango de la cuenta.
- `GET /admin/accounts`, `PUT /admin/accounts/:id/rank` y `GET /admin/ai-usage`: el panel, solo para admin.
- `GET /dictionary/meanings?word=branch`: significados con su contexto.
- `GET /dictionary/sentences?word=branch&meaning=rama`: oraciones de ejemplo.
- `GET /dictionary/speech?text=branch`: el texto leído por la voz de IA ([ADR 0013](docs/adr/0013-voz-con-gemini.md)).

Primero busca en la base, compartida por todos los usuarios; si la palabra no está, consulta a Gemini y la guarda ([ADR 0012](docs/adr/0012-diccionario-con-gemini.md)).

Todo pedido necesita la sesión de Supabase (`Authorization: Bearer ...`), salvo `GET /health`. El contrato completo está en [`openapi.json`](openapi.json) y, con la API corriendo, en `/docs`.

## Desarrollo

Requisitos: Node.js 22, pnpm y Docker.

```bash
pnpm install
cp .env.example .env          # completar SUPABASE_URL
docker compose up -d db       # PostgreSQL local
pnpm db:migrate:dev           # crear las tablas
pnpm start:dev                # API en http://localhost:3000 (documentación en /docs)
```

O todo junto en contenedores: `docker compose up --build`.

| Comando             | Qué hace                                                             |
| ------------------- | -------------------------------------------------------------------- |
| `pnpm test`         | Todas las pruebas (las de integración levantan PostgreSQL en Docker) |
| `pnpm test:unit`    | Solo reglas y casos de uso, sin base                                 |
| `pnpm lint`         | ESLint                                                               |
| `pnpm format:check` | Formato con Prettier                                                 |
| `pnpm arch`         | Reglas de arquitectura (dependency-cruiser)                          |
| `pnpm db:generate`  | Genera una migración a partir de los cambios en las tablas           |
| `pnpm openapi`      | Regenera `openapi.json`                                              |

Para usar una base propia en las pruebas en lugar de Docker: `TEST_DATABASE_URL=postgres://... pnpm test` (la base se vacía).

## Despliegue

En Render (plan gratis) con la imagen Docker del repo; la configuración está en `render.yaml` ([ADR 0011](docs/adr/0011-render-gratis-migraciones-al-arrancar.md)).

- Con `MIGRATE_ON_START=true` (ya está en `render.yaml`), la API aplica las migraciones pendientes al arrancar y después atiende.
- `DATABASE_URL`: la conexión del **pooler de Supabase en modo sesión** (puerto 5432).
- `CORS_ORIGINS`: los dominios de la app, separados por coma.
- `GEMINI_API_KEY`: clave de [Google AI Studio](https://aistudio.google.com) para el diccionario. Sin ella el resto funciona igual.
- `OWNER_USERS`: ids de los dueños de la app, separados por coma. Siempre son admin ([ADR 0014](docs/adr/0014-rangos-y-panel.md)). Si no está, se usa `VOICE_UNLIMITED_USERS`, su nombre anterior.
- `SUPABASE_JWT_SECRET`: solo si el proyecto firma las sesiones con el secreto viejo (HS256).

## Estructura

```
src/
  modules/
    sync/            sincronización: reglas de conflicto, casos de uso, puertos y adaptador PostgreSQL
    settings/ today/ gym/ nutrition/ english/ learning/ progress/
                     cada uno: domain/ (reglas de sus registros) e infrastructure/ (sus tablas)
    accounts/        cuentas, rangos y qué puede usar cada uno
    dictionary/      significados, oraciones y voz de las palabras, con Gemini y lo guardado en la base
  shared/            configuración, base de datos, sesión, reloj, formato de errores, salud
drizzle/             migraciones SQL versionadas
test/                pruebas de integración y de API
```
