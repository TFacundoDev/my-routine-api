CREATE TABLE "english_activities" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "english_activities_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "projects_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "study_logs" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "study_logs_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "english_activities_user_version_idx" ON "english_activities" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "english_activities_user_natural_key_idx" ON "english_activities" USING btree ("user_id","natural_key") WHERE "english_activities"."deleted_at" is null and "english_activities"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "projects_user_version_idx" ON "projects" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "projects_user_natural_key_idx" ON "projects" USING btree ("user_id","natural_key") WHERE "projects"."deleted_at" is null and "projects"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "study_logs_user_version_idx" ON "study_logs" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "study_logs_user_natural_key_idx" ON "study_logs" USING btree ("user_id","natural_key") WHERE "study_logs"."deleted_at" is null and "study_logs"."natural_key" is not null;--> statement-breakpoint
-- Seguridad por fila (RNF-09), igual que el resto de las tablas: sin políticas nadie más puede leerlas.
ALTER TABLE "english_activities" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "projects" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "study_logs" ENABLE ROW LEVEL SECURITY;
