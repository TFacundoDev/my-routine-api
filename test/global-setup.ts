import type { StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { Client } from "pg";
import type { TestProject } from "vitest/node";
import { runMigrations } from "../src/migrate";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

let container: StartedPostgreSqlContainer | undefined;

/**
 * Base de datos real para las pruebas de integración y de API (ADR 0009).
 * - En el CI y en una compu con Docker: un PostgreSQL nuevo en un contenedor (Testcontainers).
 * - Si se define TEST_DATABASE_URL: esa base, que se vacía antes de empezar.
 */
export async function setup(project: TestProject): Promise<void> {
  let url = process.env.TEST_DATABASE_URL;
  if (url) {
    const client = new Client({ connectionString: url });
    await client.connect();
    await client.query("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
    await client.end();
  } else {
    const { PostgreSqlContainer } = await import("@testcontainers/postgresql");
    container = await new PostgreSqlContainer("postgres:17-alpine").start();
    url = container.getConnectionUri();
  }
  // Las tablas de cuentas son de Supabase: acá, solo lo que se lee de ellas.
  const auth = new Client({ connectionString: url });
  await auth.connect();
  await auth.query(`drop schema if exists auth cascade; create schema auth;
    create table auth.users (id uuid primary key, email text, created_at timestamptz default now(), last_sign_in_at timestamptz);
    create table auth.sessions (user_id uuid, created_at timestamptz, refreshed_at timestamp);`);
  await auth.end();
  await runMigrations(url);
  project.provide("databaseUrl", url);
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
