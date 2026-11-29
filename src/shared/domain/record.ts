import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoDateTime = z.iso.datetime({ offset: true });

/**
 * Campos comunes a todos los registros que sincroniza la app (misma forma que en la app web):
 * id generado en el dispositivo, fechas ISO y borrado lógico.
 */
export const baseRecordSchema = z
  .object({
    id: z.uuid(),
    createdAt: isoDateTime,
    updatedAt: isoDateTime,
    deletedAt: isoDateTime.nullable(),
  })
  // Tolerante a campos nuevos: si la app agrega un campo antes que la API, no se rechaza el registro.
  .loose();

export type BaseRecord = z.infer<typeof baseRecordSchema>;

export const schemas = { isoDate, isoDateTime, time: z.string().regex(/^\d{1,2}:\d{2}$/) };
