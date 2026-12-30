import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_PIPE } from "@nestjs/core";
import { ThrottlerModule } from "@nestjs/throttler";
import { randomUUID } from "node:crypto";
import { LoggerModule } from "nestjs-pino";
import { ZodValidationPipe } from "nestjs-zod";
import { AccountsModule } from "./modules/accounts";
import { DictionaryModule } from "./modules/dictionary";
import { englishSyncableTypes } from "./modules/english";
import { gymSyncableTypes } from "./modules/gym";
import { learningSyncableTypes } from "./modules/learning";
import { nutritionSyncableTypes } from "./modules/nutrition";
import { progressSyncableTypes } from "./modules/progress";
import { settingsSyncableTypes } from "./modules/settings";
import { SyncModule } from "./modules/sync";
import { todaySyncableTypes } from "./modules/today";
import { AuthModule } from "./shared/auth/auth.module";
import { ConfigModule, ENV } from "./shared/config/config.module";
import type { Env } from "./shared/config/env";
import { DatabaseModule } from "./shared/database/database.module";
import { HealthController } from "./shared/health/health.controller";
import { ProblemDetailsFilter } from "./shared/http/problem-details.filter";
import { UserThrottlerGuard } from "./shared/http/user-throttler.guard";
import { ClockModule } from "./shared/infrastructure/clock.module";

/** Todos los tipos de registro que se sincronizan, aportados por cada módulo. */
export const SYNCABLE_TYPES = [
  ...settingsSyncableTypes,
  ...todaySyncableTypes,
  ...gymSyncableTypes,
  ...nutritionSyncableTypes,
  ...englishSyncableTypes,
  ...learningSyncableTypes,
  ...progressSyncableTypes,
];

@Module({
  imports: [
    ConfigModule,
    ClockModule,
    LoggerModule.forRootAsync({
      inject: [ENV],
      useFactory: (env: Env) => ({
        pinoHttp: {
          level: env.LOG_LEVEL,
          // Un id por pedido para seguir un error de punta a punta; si la app manda uno, se respeta.
          genReqId: (request, response) => {
            const incoming = request.headers["x-request-id"];
            const id = typeof incoming === "string" && incoming.length <= 64 ? incoming : randomUUID();
            response.setHeader("x-request-id", id);
            return id;
          },
          // La sesión nunca se escribe en los logs.
          redact: ["req.headers.authorization", "req.headers.cookie"],
          transport: env.NODE_ENV === "development" ? { target: "pino-pretty" } : undefined,
        },
      }),
    }),
    // Límite de pedidos para evitar abusos (RNF-08).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    DatabaseModule,
    AuthModule,
    SyncModule.register(SYNCABLE_TYPES),
    AccountsModule,
    DictionaryModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: UserThrottlerGuard },
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_FILTER, useClass: ProblemDetailsFilter },
  ],
})
export class AppModule {}
