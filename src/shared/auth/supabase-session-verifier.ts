import { decodeProtectedHeader, errors, jwtVerify, type JWTVerifyGetKey } from "jose";
import { fail, ok, type Result } from "../domain/result";
import { type Session, type SessionError, SessionVerifier } from "./session-verifier";

export interface SupabaseVerifierOptions {
  /** Claves públicas del proyecto (JWKS), para tokens firmados con clave asimétrica (ES256/RS256). */
  jwks: JWTVerifyGetKey;
  /** Clave simétrica (secreto JWT viejo de Supabase), para tokens HS256. Opcional. */
  secret?: Uint8Array;
  /** Emisor esperado: `${SUPABASE_URL}/auth/v1`. */
  issuer: string;
}

/**
 * Adaptador: valida sesiones emitidas por Supabase Auth (firma, emisor, audiencia y vencimiento).
 * Acepta los dos tipos de firma de Supabase: las claves nuevas (públicas, por JWKS) y el secreto viejo (HS256).
 */
export class SupabaseSessionVerifier extends SessionVerifier {
  constructor(private readonly options: SupabaseVerifierOptions) {
    super();
  }

  async verify(token: string): Promise<Result<Session, SessionError>> {
    try {
      const verifyOptions = { issuer: this.options.issuer, audience: "authenticated" };
      const { alg } = decodeProtectedHeader(token);
      let payload;
      if (alg === "HS256") {
        if (!this.options.secret) return fail("invalid");
        ({ payload } = await jwtVerify(token, this.options.secret, { ...verifyOptions, algorithms: ["HS256"] }));
      } else {
        ({ payload } = await jwtVerify(token, this.options.jwks, { ...verifyOptions, algorithms: ["ES256", "RS256", "EdDSA"] }));
      }
      if (typeof payload.sub !== "string" || !/^[0-9a-f-]{36}$/i.test(payload.sub)) return fail("invalid");
      return ok({ userId: payload.sub });
    } catch (error) {
      return fail(error instanceof errors.JWTExpired ? "expired" : "invalid");
    }
  }
}
