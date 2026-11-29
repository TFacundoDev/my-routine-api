import { type DynamicModule, Module } from "@nestjs/common";
import { Clock } from "@/shared/application/clock";
import { DATABASE, type Database } from "@/shared/database/database.module";
import { SyncController } from "./api/sync.controller";
import { PullChanges } from "./application/pull-changes";
import { PushChanges } from "./application/push-changes";
import { SyncStore } from "./application/sync-store";
import { SyncableRegistry } from "./application/syncable-registry";
import type { SyncableType } from "./domain/syncable-type";
import { DrizzleSyncStore } from "./infrastructure/drizzle-sync-store";

@Module({})
export class SyncModule {
  /** Arma la sincronización con los tipos que aporta cada módulo. */
  static register(types: SyncableType[]): DynamicModule {
    return {
      module: SyncModule,
      controllers: [SyncController],
      providers: [
        { provide: SyncableRegistry, useValue: new SyncableRegistry(types) },
        { provide: SyncStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleSyncStore(db, types) },
        {
          provide: PushChanges,
          inject: [SyncableRegistry, SyncStore, Clock],
          useFactory: (registry: SyncableRegistry, store: SyncStore, clock: Clock) => new PushChanges(registry, store, clock),
        },
        { provide: PullChanges, inject: [SyncStore], useFactory: (store: SyncStore) => new PullChanges(store) },
      ],
    };
  }
}
