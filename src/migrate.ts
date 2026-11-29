import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/** Aplica las migraciones pendientes. Normalmente es un paso del despliegue (ADR 0005); en Render gratis, al arrancar (ADR 0011). */
export async function runMigrations(connectionString: string, migrationsFolder = "drizzle"): Promise<void> {
  const pool = new Pool({ connectionString, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder });
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL");
  runMigrations(url)
    .then(() => console.log("Migraciones aplicadas"))
    .catch((error: unknown) => {
      console.error(error);
      process.exit(1);
    });
}
