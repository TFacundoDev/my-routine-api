/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { mealChoiceRecordSchema } from "./domain/records";
import { mealChoicesTable } from "./infrastructure/tables";

export const nutritionSyncableTypes: SyncableType[] = [
  {
    type: "mealChoices",
    schema: mealChoiceRecordSchema,
    // Una elección por comida y día.
    naturalKey: (r) => `${String(r.date)}|${String(r.meal)}`,
    table: mealChoicesTable,
  },
];
