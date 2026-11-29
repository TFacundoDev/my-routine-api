import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { createRemoteJWKSet } from "jose";
import { ENV } from "../config/config.module";
import type { Env } from "../config/env";
import { AuthGuard } from "./auth.guard";
import { SessionVerifier } from "./session-verifier";
import { SupabaseSessionVerifier } from "./supabase-session-verifier";

@Global()
@Module({
  providers: [
    {
      provide: SessionVerifier,
      inject: [ENV],
      useFactory: (env: Env) => {
        const base = env.SUPABASE_URL.replace(/\/$/, "");
        return new SupabaseSessionVerifier({
          jwks: createRemoteJWKSet(new URL(`${base}/auth/v1/.well-known/jwks.json`)),
          ...(env.SUPABASE_JWT_SECRET ? { secret: new TextEncoder().encode(env.SUPABASE_JWT_SECRET) } : {}),
          issuer: `${base}/auth/v1`,
        });
      },
    },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
  exports: [SessionVerifier],
})
export class AuthModule {}
