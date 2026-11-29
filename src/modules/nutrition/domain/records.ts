import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

/** Comida elegida (RF-23): una por comida y día. Opción del catálogo o texto libre. */
export const mealChoiceRecordSchema = baseRecordSchema
  .extend({
    date: schemas.isoDate,
    meal: z.enum(["breakfast", "lunch", "snack", "dinner", "dessert"]),
    optionKey: z.string().nullable(),
    customName: z.string().nullable().default(null),
    customProtein: z.number().int().min(0).max(300).nullable().default(null),
  })
  .loose();
