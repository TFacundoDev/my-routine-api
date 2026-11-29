CREATE SEQUENCE "public"."sync_version" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "english_sessions" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "english_sessions_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "words" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "words_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "exercise_swaps" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exercise_swaps_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "routines" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "routines_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "set_logs" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "set_logs_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "inbox_items" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "inbox_items_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "topic_items" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topic_items_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "topics_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "meal_choices" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "meal_choices_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "body_weights" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "body_weights_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "day_logs" (
	"user_id" uuid NOT NULL,
	"id" uuid NOT NULL,
	"data" jsonb NOT NULL,
	"natural_key" text,
	"updated_at" timestamp with time zone NOT NULL,
	"deleted_at" timestamp with time zone,
	"server_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "day_logs_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "english_sessions_user_version_idx" ON "english_sessions" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "english_sessions_user_natural_key_idx" ON "english_sessions" USING btree ("user_id","natural_key") WHERE "english_sessions"."deleted_at" is null and "english_sessions"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "words_user_version_idx" ON "words" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "words_user_natural_key_idx" ON "words" USING btree ("user_id","natural_key") WHERE "words"."deleted_at" is null and "words"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "exercise_swaps_user_version_idx" ON "exercise_swaps" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "exercise_swaps_user_natural_key_idx" ON "exercise_swaps" USING btree ("user_id","natural_key") WHERE "exercise_swaps"."deleted_at" is null and "exercise_swaps"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "routines_user_version_idx" ON "routines" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "routines_user_natural_key_idx" ON "routines" USING btree ("user_id","natural_key") WHERE "routines"."deleted_at" is null and "routines"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "set_logs_user_version_idx" ON "set_logs" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "set_logs_user_natural_key_idx" ON "set_logs" USING btree ("user_id","natural_key") WHERE "set_logs"."deleted_at" is null and "set_logs"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "inbox_items_user_version_idx" ON "inbox_items" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "inbox_items_user_natural_key_idx" ON "inbox_items" USING btree ("user_id","natural_key") WHERE "inbox_items"."deleted_at" is null and "inbox_items"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "topic_items_user_version_idx" ON "topic_items" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "topic_items_user_natural_key_idx" ON "topic_items" USING btree ("user_id","natural_key") WHERE "topic_items"."deleted_at" is null and "topic_items"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "topics_user_version_idx" ON "topics" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "topics_user_natural_key_idx" ON "topics" USING btree ("user_id","natural_key") WHERE "topics"."deleted_at" is null and "topics"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "meal_choices_user_version_idx" ON "meal_choices" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "meal_choices_user_natural_key_idx" ON "meal_choices" USING btree ("user_id","natural_key") WHERE "meal_choices"."deleted_at" is null and "meal_choices"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "body_weights_user_version_idx" ON "body_weights" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "body_weights_user_natural_key_idx" ON "body_weights" USING btree ("user_id","natural_key") WHERE "body_weights"."deleted_at" is null and "body_weights"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "settings_user_version_idx" ON "settings" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "settings_user_natural_key_idx" ON "settings" USING btree ("user_id","natural_key") WHERE "settings"."deleted_at" is null and "settings"."natural_key" is not null;--> statement-breakpoint
CREATE INDEX "day_logs_user_version_idx" ON "day_logs" USING btree ("user_id","server_version");--> statement-breakpoint
CREATE UNIQUE INDEX "day_logs_user_natural_key_idx" ON "day_logs" USING btree ("user_id","natural_key") WHERE "day_logs"."deleted_at" is null and "day_logs"."natural_key" is not null;