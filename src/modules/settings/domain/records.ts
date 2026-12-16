import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

const blockSchema = z
  .object({
    id: z.string().min(1),
    time: schemas.time,
    end: schemas.time.optional(),
    title: z.string().min(1),
    /** "work" ya no lo usa la app, pero puede venir en datos viejos. */
    kind: z.enum(["meal", "english", "gym", "run", "study", "work", "generic"]),
    /** Solo en bloques de comida: cuál comida es. */
    meal: z.enum(["breakfast", "lunch", "snack", "dinner", "dessert"]).optional(),
  })
  // Conserva campos que la app agregue antes que la API (si no, se perderían al guardar).
  .loose();

/** Etapa de la rutina: una sola activa a la vez, elegida por el usuario. */
const stageSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    perDay: z.boolean(),
    blocks: z.array(blockSchema),
    week: z.array(z.array(blockSchema)).length(6),
  })
  .loose();

/** Configuración del usuario (RF-20). Un único registro por usuario. */
export const settingsRecordSchema = baseRecordSchema
  .extend({
    theme: z.enum(["light", "dark", "auto"]),
    goals: z.object({
      proteinGrams: z.number().int().min(40).max(300),
      englishMinutes: z.number().int().min(5).max(300),
      restSeconds: z.number().int().min(15).max(600),
      runKm: z.number().min(0.5).max(50),
    }),
    schedules: z.object({ weekend: z.array(blockSchema) }),
    stages: z.array(stageSchema).min(1),
    activeStageId: z.string().min(1),
    calendar: z.object({
      milestones: z.array(z.object({ date: schemas.isoDate, time: schemas.time.optional(), label: z.string().min(1) }).loose()),
    }),
    hiddenFoods: z.array(z.string()),
    backupReminder: z.boolean(),
    profile: z
      .object({
        heightCm: z.number().int().min(120).max(230),
        birthYear: z.number().int().min(1930).max(2015),
        sex: z.enum(["male", "female"]),
        activity: z.enum(["sedentary", "light", "moderate", "high"]),
        goal: z.enum(["gain", "maintain", "lose"]),
      })
      .nullable()
      .default(null),
    /** Versión del arreglo de etapas ya aplicado en la app. */
    stagesRevision: z.number().int().min(1).optional(),
  })
  .loose()
  .refine((settings) => settings.stages.some((stage) => stage.id === settings.activeStageId), "La etapa activa tiene que existir");
