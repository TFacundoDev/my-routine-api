import { Module } from "@nestjs/common";
import { ENV } from "@/shared/config/config.module";
import type { Env } from "@/shared/config/env";
import { DATABASE, type Database } from "@/shared/database/database.module";
import { AccountsController } from "./api/accounts.controller";
import { AccountStore } from "./application/account-store";
import { Accounts } from "./application/accounts";
import { DrizzleAccountStore } from "./infrastructure/drizzle-account-store";

@Module({
  controllers: [AccountsController],
  providers: [
    { provide: AccountStore, inject: [DATABASE], useFactory: (db: Database) => new DrizzleAccountStore(db) },
    {
      provide: Accounts,
      inject: [AccountStore, ENV],
      useFactory: (store: AccountStore, env: Env) => new Accounts(store, env.OWNER_USERS),
    },
  ],
  exports: [Accounts],
})
export class AccountsModule {}
