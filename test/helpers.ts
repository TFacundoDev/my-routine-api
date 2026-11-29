import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";

export const TEST_ISSUER = "https://demo.supabase.co/auth/v1";
export const TEST_SECRET = "clave-de-prueba-solo-para-los-tests-0123456789";

/** Firma una sesión como la que emite Supabase, para un usuario dado. */
export function sessionFor(userId: string): Promise<string> {
  return new SignJWT({ role: "authenticated" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(TEST_ISSUER)
    .setAudience("authenticated")
    .setExpirationTime("1h")
    .sign(new TextEncoder().encode(TEST_SECRET));
}

export function record(extra: Record<string, unknown>, updatedAt = "2026-11-30T10:00:00.000Z") {
  return { id: randomUUID(), createdAt: "2026-11-30T08:00:00.000Z", updatedAt, deletedAt: null, ...extra };
}

export const newUser = () => randomUUID();
