import "reflect-metadata";
import { SwaggerModule } from "@nestjs/swagger";
import { buildOpenApi, createApp } from "./app.factory";
import { runMigrations } from "./migrate";
import { ENV } from "./shared/config/config.module";
import type { Env } from "./shared/config/env";

async function bootstrap(): Promise<void> {
  // En Render gratis no hay paso previo al despliegue: las migraciones se aplican acá, antes de atender (ADR 0011).
  if (process.env.MIGRATE_ON_START === "true") {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Falta DATABASE_URL");
    await runMigrations(url);
    console.log("Migraciones aplicadas");
  }
  const app = await createApp();
  const env = app.get<Env>(ENV);
  // Documentación navegable del contrato en /docs y el JSON en /openapi.json.
  SwaggerModule.setup("docs", app, buildOpenApi(app), { jsonDocumentUrl: "openapi.json" });
  await app.listen(env.PORT, "0.0.0.0");
}

bootstrap().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
