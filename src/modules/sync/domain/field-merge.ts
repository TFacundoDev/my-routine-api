/**
 * Combinar dos versiones del mismo registro campo por campo, en vez de "gana el último" entero.
 *
 * Cada registro trae en `fieldsUpdatedAt` cuándo cambió cada campo. Al juntar dos versiones,
 * de cada campo queda el más nuevo. Así, si un dispositivo agrega un bloque al día y otro (con la
 * versión vieja) marca algo como hecho, no se pisan. Debe coincidir con la app (`field-merge.ts`).
 */
type Mergeable = { updatedAt: string; fieldsUpdatedAt?: unknown } & Record<string, unknown>;

/** Cuándo cambió un campo; en registros viejos sin marcas, la fecha del registro. */
export function fieldTime(record: Mergeable, field: string): string {
  const stamps = record.fieldsUpdatedAt;
  const stamp = stamps && typeof stamps === "object" ? (stamps as Record<string, unknown>)[field] : undefined;
  return typeof stamp === "string" ? stamp : record.updatedAt;
}

/** Junta `a` y `b`: de cada campo, el más nuevo (en empate, el de `a`). El resto sale de la versión modificada más recientemente. */
export function mergeFields<T extends Mergeable>(a: T, b: T, fields: readonly string[]): T {
  const newer = a.updatedAt >= b.updatedAt ? a : b;
  const merged: Record<string, unknown> = { ...newer };
  const stamps: Record<string, string> = {};
  for (const field of fields) {
    const from = fieldTime(a, field) >= fieldTime(b, field) ? a : b;
    merged[field] = from[field];
    stamps[field] = fieldTime(from, field);
  }
  merged.fieldsUpdatedAt = stamps;
  merged.updatedAt = newer.updatedAt;
  return merged as T;
}

/** Mismo contenido, sin importar el orden de las claves (Postgres las reordena) ni la fecha de modificación. */
export function sameContent(a: Record<string, unknown>, b: Record<string, unknown>): boolean {
  const { updatedAt: _a, ...restA } = a;
  const { updatedAt: _b, ...restB } = b;
  return stable(restA) === stable(restB);
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}
