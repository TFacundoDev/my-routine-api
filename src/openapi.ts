import "reflect-metadata";
import { writeFileSync } from "node:fs";
import { buildOpenApi, createApp } from "./app.factory";

/** Escribe el contrato OpenAPI en openapi.json, para que la app genere su cliente tipado (ADR 0006). */
async function generate(): Promise<void> {
  const app = await createApp();
  writeFileSync("openapi.json", `${JSON.stringify(buildOpenApi(app), null, 2)}\n`);
  await app.close();
}

void generate();
