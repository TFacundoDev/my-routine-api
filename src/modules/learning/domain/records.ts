import { z } from "zod";
import { baseRecordSchema, schemas, type BaseRecord } from "@/shared/domain/record";

/** Tema de programación (RF-25). Puede estar en una categoría (null: sin categoría). */
export const topicRecordSchema = baseRecordSchema
  .extend({ name: z.string().min(1), notes: z.string(), position: z.number().int(), categoryId: z.uuid().nullable().optional() })
  .loose();

/** Categoría que agrupa temas, ej. Backend. */
export const topicCategoryRecordSchema = baseRecordSchema.extend({ name: z.string().min(1), position: z.number().int() }).loose();

/** Punto de un tema: 0 por aprender, 1 aprendiendo, 2 aprendido. */
export const topicItemRecordSchema = baseRecordSchema
  .extend({ topicId: z.uuid(), title: z.string().min(1), status: z.union([z.literal(0), z.literal(1), z.literal(2)]) })
  .loose();

/** Concepto anotado en la bandeja. */
export const inboxItemRecordSchema = baseRecordSchema.extend({ title: z.string().min(1) }).loose();

/** Proyecto que se va avanzando. */
export const projectRecordSchema = baseRecordSchema.extend({ name: z.string().min(1), position: z.number().int() }).loose();

/** Lo hecho un día en un bloque de aprendizaje: un concepto de un tema, un proyecto o una de sus ideas. */
export const studyLogRecordSchema = baseRecordSchema
  .extend({
    date: schemas.isoDate,
    target: z.enum(["item", "project"]),
    refId: z.uuid(),
    blockId: z.string().min(1).optional(),
    taskId: z.string().min(1).optional(),
  })
  .loose();

/**
 * Cada concepto o proyecto se anota una sola vez por día (y por bloque, si el día tiene varios de aprendizaje).
 * Las ideas de un proyecto van aparte: se pueden hacer varias en un día. Sin bloque ni idea la clave queda
 * como antes, así los registros viejos no cambian. Debe coincidir con la de la app.
 */
export function studyLogKey(r: BaseRecord & { [field: string]: unknown }): string {
  const parts = [String(r.date), String(r.target), String(r.refId)];
  if (typeof r.blockId === "string" && r.blockId) parts.push(r.blockId);
  if (typeof r.taskId === "string" && r.taskId) parts.push(`idea:${r.taskId}`);
  return parts.join("|");
}

/** Algo que aprendiste o hiciste un día, escrito libre (sin ser un concepto de un tema). */
export const learningNoteRecordSchema = baseRecordSchema
  .extend({ date: schemas.isoDate, text: z.string().min(1), blockId: z.string().min(1).optional() })
  .loose();
