import type { Result } from "../domain/result";

export interface Session {
  userId: string;
}

export type SessionError = "missing" | "invalid" | "expired";

/** Puerto: valida el token de sesión que manda la app y devuelve de quién es. */
export abstract class SessionVerifier {
  abstract verify(token: string): Promise<Result<Session, SessionError>>;
}
