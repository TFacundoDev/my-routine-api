import { errors, jwtVerify, type JWTVerifyGetKey } from "jose";
import { fail, ok, type Result } from "../domain/result";
import { type Session, type SessionError, SessionVerifier } from "./session-verifier";

export interface SupabaseVerifierOptions {
  /** Claves para verificar la firma: las públicas del proyecto (JWKS) o la clave simétrica. */
  key: JWTVerifyGetKey | Uint8Array;
  /** Emisor esperado: `${SUPABASE_URL}/auth/v1`. */
  issuer: string;
}

/** Adaptador: valida sesiones emitidas por Supabase Auth (firma, emisor, audiencia y vencimiento). */
export class SupabaseSessionVerifier extends SessionVerifier {
  constructor(private readonly options: SupabaseVerifierOptions) {
    super();
  }

  async verify(token: string): Promise<Result<Session, SessionError>> {
    try {
      const verifyOptions = { issuer: this.options.issuer, audience: "authenticated" };
      const { payload } =
        this.options.key instanceof Uint8Array
          ? await jwtVerify(token, this.options.key, verifyOptions)
          : await jwtVerify(token, this.options.key, verifyOptions);
      if (typeof payload.sub !== "string" || !/^[0-9a-f-]{36}$/i.test(payload.sub)) return fail("invalid");
      return ok({ userId: payload.sub });
    } catch (error) {
      return fail(error instanceof errors.JWTExpired ? "expired" : "invalid");
    }
  }
}
