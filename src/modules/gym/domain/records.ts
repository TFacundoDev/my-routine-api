import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

/** Una serie registrada (RF-22): una por ejercicio, número de serie y fecha. */
export const setLogRecordSchema = baseRecordSchema
  .extend({
    date: schemas.isoDate,
    exerciseKey: z.string().min(1),
    setIndex: z.number().int().min(1),
    kg: z.number().min(0).nullable(),
    reps: z.number().int().min(0).nullable(),
    done: z.boolean(),
    performedAs: z.string().nullable(),
  })
  .loose();

/** Reemplazo elegido para un ejercicio: uno por ejercicio. */
export const exerciseSwapRecordSchema = baseRecordSchema.extend({ exerciseKey: z.string().min(1), replacement: z.string().min(1) }).loose();

const exerciseSchema = z
  .object({
    key: z.string().min(1),
    name: z.string().min(1),
    sets: z.number().int().min(1).max(10),
    min: z.number().int().min(1).max(300),
    max: z.number().int().min(1).max(300),
    measure: z.enum(["reps", "seconds"]),
    increment: z.number().min(0).max(20),
    alternatives: z.array(z.string()),
  })
  .refine((e) => e.min <= e.max, "El mínimo de repeticiones no puede superar al máximo");

/** Rutina propia del usuario: única por usuario. */
export const routineRecordSchema = baseRecordSchema
  .extend({
    days: z.array(
      z.object({
        weekday: z.number().int().min(0).max(6),
        label: z.string().min(1),
        name: z.string().min(1),
        focus: z.string().min(1),
        exercises: z.array(exerciseSchema),
      }),
    ),
  })
  .loose();
