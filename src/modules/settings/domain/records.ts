import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

const blockSchema = z.object({
  id: z.string().min(1),
  time: schemas.time,
  title: z.string().min(1),
  kind: z.enum(["meal", "english", "gym", "run", "study", "work", "generic"]),
});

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
    schedules: z.object({
      semester: z.array(blockSchema),
      vacation: z.array(blockSchema),
      weekend: z.array(blockSchema),
    }),
    classWeek: z.array(z.array(blockSchema)).length(6).default([[], [], [], [], [], []]),
    calendar: z.object({
      semesterEndsOn: schemas.isoDate,
      milestones: z.array(z.object({ date: schemas.isoDate, label: z.string().min(1) })),
      classSeason: z
        .object({ startsOn: schemas.isoDate, endsOn: schemas.isoDate })
        .refine((season) => season.startsOn <= season.endsOn, "La fecha de fin de la cursada tiene que ser posterior al inicio")
        .nullable()
        .default(null),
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
  })
  .loose();
