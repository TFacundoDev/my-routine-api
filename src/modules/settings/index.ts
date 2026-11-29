/** API pública del módulo: los tipos de registro que sincroniza. */
import type { SyncableType } from "@/modules/sync";
import { settingsRecordSchema } from "./domain/records";
import { settingsTable } from "./infrastructure/tables";

export const settingsSyncableTypes: SyncableType[] = [
  {
    type: "settings",
    schema: settingsRecordSchema,
    // La configuración es única por usuario.
    naturalKey: () => "settings",
    table: settingsTable,
  },
];
