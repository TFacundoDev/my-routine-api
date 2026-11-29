import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

/** Actividad de inglés hecha un día (RF-24). */
export const englishSessionRecordSchema = baseRecordSchema
  .extend({ date: schemas.isoDate, activityKey: z.string().min(1), minutes: z.number().int().positive() })
  .loose();

/** Palabra anotada. */
export const wordRecordSchema = baseRecordSchema
  .extend({ word: z.string().min(1), translation: z.string(), sentence: z.string(), learned: z.boolean() })
  .loose();
