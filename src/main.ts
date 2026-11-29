import "reflect-metadata";
import { SwaggerModule } from "@nestjs/swagger";
import { buildOpenApi, createApp } from "./app.factory";
import { ENV } from "./shared/config/config.module";
import type { Env } from "./shared/config/env";

async function bootstrap(): Promise<void> {
  const app = await createApp();
  const env = app.get<Env>(ENV);
  // Documentación navegable del contrato en /docs y el JSON en /openapi.json.
  SwaggerModule.setup("docs", app, buildOpenApi(app), { jsonDocumentUrl: "openapi.json" });
  await app.listen(env.PORT, "0.0.0.0");
}

void bootstrap();
