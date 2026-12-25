CREATE TABLE "own_meals" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "own_meals_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "own_meals_user_version_idx" ON "own_meals" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "own_meals_user_natural_key_idx" ON "own_meals" USING btree ("user_id","natural_key") WHERE "own_meals"."deleted_at" is null and "own_meals"."natural_key" is not null;--> statement-breakpoint
-- Seguridad por fila (RNF-09), igual que el resto de las tablas: sin políticas nadie más puede leerlas.
ALTER TABLE "own_meals" ENABLE ROW LEVEL SECURITY;
