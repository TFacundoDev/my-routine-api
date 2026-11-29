/**
 * Resultado de una operación que puede fallar por una regla de negocio.
 * Los errores esperables viajan como valor; las excepciones quedan para lo inesperado.
 */
export type Result<T, E = string> = { ok: true; value: T } | { ok: false; error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const fail = <E>(error: E): Result<never, E> => ({ ok: false, error });
