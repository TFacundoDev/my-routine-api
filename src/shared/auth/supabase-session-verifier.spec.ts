import { exportJWK, generateKeyPair, createLocalJWKSet, SignJWT } from "jose";
import { describe, expect, it } from "vitest";
import { SupabaseSessionVerifier } from "./supabase-session-verifier";

const ISSUER = "https://demo.supabase.co/auth/v1";
const USER = "11111111-1111-4111-8111-111111111111";

describe("validación de la sesión de Supabase", async () => {
  const { privateKey, publicKey } = await generateKeyPair("ES256");
  const jwk = { ...(await exportJWK(publicKey)), kid: "clave-1", alg: "ES256" };
  const verifier = new SupabaseSessionVerifier({ jwks: createLocalJWKSet({ keys: [jwk] }), issuer: ISSUER });

  const sign = (claims: { iss?: string; aud?: string; exp?: string | number; sub?: string } = {}) =>
    new SignJWT({ role: "authenticated" })
      .setProtectedHeader({ alg: "ES256", kid: "clave-1" })
      .setSubject(claims.sub ?? USER)
      .setIssuer(claims.iss ?? ISSUER)
      .setAudience(claims.aud ?? "authenticated")
      .setExpirationTime(claims.exp ?? "1h")
      .sign(privateKey);

  it("acepta una sesión válida y devuelve el usuario", async () => {
    expect(await verifier.verify(await sign())).toEqual({ ok: true, value: { userId: USER } });
  });

  it("rechaza sesiones vencidas, de otro emisor, de otra audiencia o mal formadas", async () => {
    expect(await verifier.verify(await sign({ exp: Math.floor(Date.now() / 1000) - 60 }))).toEqual({ ok: false, error: "expired" });
    expect(await verifier.verify(await sign({ iss: "https://otro.supabase.co/auth/v1" }))).toEqual({ ok: false, error: "invalid" });
    expect(await verifier.verify(await sign({ aud: "anon" }))).toEqual({ ok: false, error: "invalid" });
    expect(await verifier.verify(await sign({ sub: "no-es-un-uuid" }))).toEqual({ ok: false, error: "invalid" });
    expect(await verifier.verify("cualquier-cosa")).toEqual({ ok: false, error: "invalid" });
  });

  it("rechaza una sesión firmada con otra clave", async () => {
    const other = await generateKeyPair("ES256");
    const forged = await new SignJWT({})
      .setProtectedHeader({ alg: "ES256", kid: "clave-1" })
      .setSubject(USER)
      .setIssuer(ISSUER)
      .setAudience("authenticated")
      .setExpirationTime("1h")
      .sign(other.privateKey);
    expect(await verifier.verify(forged)).toEqual({ ok: false, error: "invalid" });
  });

  it("acepta tokens HS256 solo si está configurado el secreto viejo de Supabase", async () => {
    const secret = new TextEncoder().encode("secreto-de-prueba-de-al-menos-32-caracteres");
    const hs = await new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(USER)
      .setIssuer(ISSUER)
      .setAudience("authenticated")
      .setExpirationTime("1h")
      .sign(secret);
    const withSecret = new SupabaseSessionVerifier({ jwks: createLocalJWKSet({ keys: [jwk] }), secret, issuer: ISSUER });
    expect(await withSecret.verify(hs)).toEqual({ ok: true, value: { userId: USER } });
    expect(await verifier.verify(hs)).toEqual({ ok: false, error: "invalid" });
    // Con secreto configurado, igual sigue aceptando las claves nuevas.
    expect(await withSecret.verify(await sign())).toEqual({ ok: true, value: { userId: USER } });
  });
});
