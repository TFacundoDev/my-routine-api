import { Global, Inject, Logger, Module, type OnApplicationShutdown } from "@nestjs/common";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { ENV } from "../config/config.module";
import type { Env } from "../config/env";

export const PG_POOL = Symbol("PG_POOL");
export const DATABASE = Symbol("DATABASE");
export type Database = NodePgDatabase;

@Global()
@Module({
  providers: [
    {
      provide: PG_POOL,
      inject: [ENV],
      useFactory: (env: Env) => {
        const pool = new Pool({ connectionString: env.DATABASE_URL, max: 10, connectionTimeoutMillis: 10_000 });
        // La base corta cada tanto las conexiones en reposo. Sin nadie escuchando ese error, Node cierra
        // todo el proceso; el pool ya descarta esa conexión y abre otra en el próximo pedido.
        const logger = new Logger("Database");
        pool.on("error", (error) => logger.warn(`Se cortó una conexión en reposo: ${error.message}`));
        return pool;
      },
    },
    { provide: DATABASE, inject: [PG_POOL], useFactory: (pool: Pool): Database => drizzle(pool) },
  ],
  exports: [PG_POOL, DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}
