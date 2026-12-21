import type { ZodType } from "zod";
import type { BaseRecord } from "@/shared/domain/record";

/**
 * Un tipo de registro que se sincroniza (por ejemplo, "dayLogs").
 * Lo define cada módulo: su esquema (las reglas que valida la API), su clave natural y su tabla.
 */
export interface SyncableType<TTable = unknown> {
  /** Nombre del tipo, igual al de la tabla local de la app (por ejemplo, "dayLogs"). */
  type: string;
  schema: ZodType<BaseRecord>;
  /**
   * Clave que identifica al registro por su contenido, si existe (por ejemplo, la fecha de un día).
   * Dos registros vivos de un usuario no pueden compartirla aunque tengan distinto id.
   */
  naturalKey?: (record: BaseRecord) => string | null;
  /**
   * Campos que se combinan uno por uno al recibir otra versión del mismo registro (o de su clave
   * natural), en vez de "gana el último" entero. Cada campo usa su fecha en `fieldsUpdatedAt`.
   */
  mergeFields?: readonly string[];
  table: TTable;
}
