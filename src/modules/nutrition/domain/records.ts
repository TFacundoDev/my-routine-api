import { z } from "zod";
import { baseRecordSchema, schemas } from "@/shared/domain/record";

const mealSchema = z.enum(["breakfast", "lunch", "snack", "dinner", "dessert"]);
const proteinSchema = z.number().int().min(0).max(300).nullable();

/** Comida elegida (RF-23): una por comida y día. Opción del catálogo o texto libre. */
export const mealChoiceRecordSchema = baseRecordSchema
  .extend({
    date: schemas.isoDate,
    meal: mealSchema,
    optionKey: z.string().nullable(),
    customName: z.string().nullable().default(null),
    customProtein: proteinSchema.default(null),
  })
  .loose();

/** Comida propia: una opción que el usuario agregó a una de las comidas del día. Proteína null = no se sabe. */
export const ownMealRecordSchema = baseRecordSchema.extend({ meal: mealSchema, name: z.string().min(1), protein: proteinSchema }).loose();
