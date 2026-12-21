CREATE TABLE "learning_notes" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learning_notes_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "topic_categories" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_categories_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "learning_notes_user_version_idx" ON "learning_notes" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_notes_user_natural_key_idx" ON "learning_notes" USING btree ("user_id","natural_key") WHERE "learning_notes"."deleted_at" is null and "learning_notes"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "topic_categories_user_version_idx" ON "topic_categories" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "topic_categories_user_natural_key_idx" ON "topic_categories" USING btree ("user_id","natural_key") WHERE "topic_categories"."deleted_at" is null and "topic_categories"."natural_key" is not null;--> statement-breakpoint
-- Seguridad por fila (RNF-09), igual que el resto de las tablas: sin políticas nadie más puede leerlas.
ALTER TABLE "learning_notes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "topic_categories" ENABLE ROW LEVEL SECURITY;
