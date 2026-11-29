import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

/** Peso corporal semanal (RF-26): una medición por semana. */
export const bodyWeightRecordSchema = baseRecordSchema.extend({ weekStart: schemas.isoDate, kg: z.number().min(30).max(250) }).loose();
