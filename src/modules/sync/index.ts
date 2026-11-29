/** API pública del módulo de sincronización. Los demás módulos solo importan desde acá. */
export { SyncModule } from "./sync.module";
export type { SyncableType } from "./domain/syncable-type";
export { syncTable, syncVersion, type SyncTable } from "./infrastructure/sync-table";
