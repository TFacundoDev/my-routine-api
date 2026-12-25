import { type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from "@nestjs/swagger";
import { Logger } from "nestjs-pino";
import { cleanupOpenApiDoc } from "nestjs-zod";
import { AppModule } from "./app.module";
import { ENV } from "./shared/config/config.module";
import type { Env } from "./shared/config/env";

/**
 * Tamaño máximo de un envío. La app manda hasta 500 cambios juntos: con el límite de fábrica (100 KB)
 * un lote grande se rechazaba siempre y ese dispositivo no volvía a sincronizar.
 */
const MAX_BODY = "2mb";

/** Configuración común a la API real, a la generación del contrato y a los tests. */
export function configureApp(app: NestExpressApplication): void {
  app.useBodyParser("json", { limit: MAX_BODY });
  const env = app.get<Env>(ENV);
  app.enableCors({ origin: env.CORS_ORIGINS, credentials: false, maxAge: 600 });
  app.disable("x-powered-by");
  app.enableShutdownHooks();
}

export function buildOpenApi(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle("Mi Rutina API")
    .setDescription("Cuentas y sincronización sin conexión de Mi Rutina. Ver docs/ers.md.")
    .setVersion("0.1.0")
    .addBearerAuth({ type: "http", scheme: "bearer", bearerFormat: "JWT", description: "Sesión de Supabase" })
    .build();
  return cleanupOpenApiDoc(SwaggerModule.createDocument(app, config));
}

export async function createApp(): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  configureApp(app);
  return app;
}
