/**
 * Reglas de conflicto de la sincronización (ADR 0003).
 * Gana la versión con la fecha de modificación más reciente ("gana el último").
 */
export type WriteDecision = "apply" | "unchanged" | "stale";

export function decideWrite(incomingUpdatedAt: Date, storedUpdatedAt: Date | null): WriteDecision {
  if (storedUpdatedAt === null) return "apply";
  const incoming = incomingUpdatedAt.getTime();
  const stored = storedUpdatedAt.getTime();
  if (incoming > stored) return "apply";
  // Reenviar lo mismo no cambia nada: la operación es idempotente.
  if (incoming === stored) return "unchanged";
  return "stale";
}

/**
 * Dos registros distintos con la misma clave natural (por ejemplo, dos dispositivos que crearon
 * el mismo día sin conexión): queda el más reciente. En un empate queda el que ya estaba.
 */
export function naturalKeyWinner(incomingUpdatedAt: Date, existingUpdatedAt: Date): "incoming" | "existing" {
  return incomingUpdatedAt.getTime() > existingUpdatedAt.getTime() ? "incoming" : "existing";
}

/** El registro que pierde por clave natural se marca como borrado, así todos los dispositivos lo eliminan. */
export function supersede<T extends { updatedAt: string; deletedAt: string | null }>(record: T, now: Date): T {
  const iso = now.toISOString();
  return { ...record, deletedAt: iso, updatedAt: iso };
}
