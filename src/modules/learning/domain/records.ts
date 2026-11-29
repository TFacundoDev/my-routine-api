import { z } from "zod";
import { baseRecordSchema } from "@/shared/domain/record";

/** Tema de programación (RF-25). */
export const topicRecordSchema = baseRecordSchema
  .extend({ name: z.string().min(1), notes: z.string(), position: z.number().int() })
  .loose();

/** Punto de un tema: 0 por aprender, 1 aprendiendo, 2 aprendido. */
export const topicItemRecordSchema = baseRecordSchema
  .extend({ topicId: z.uuid(), title: z.string().min(1), status: z.union([z.literal(0), z.literal(1), z.literal(2)]) })
  .loose();

/** Concepto anotado en la bandeja. */
export const inboxItemRecordSchema = baseRecordSchema.extend({ title: z.string().min(1) }).loose();
