CREATE TABLE "ai_uses" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"use" text NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "ai_uses_pkey" PRIMARY KEY("user_id","day","use")
);
--> statement-breakpoint
-- Lo ya usado sigue contando.
INSERT INTO "ai_uses" ("user_id", "day", "use", "count") SELECT "user_id", "day", 'audio', "count" FROM "dictionary_audio_uses";--> statement-breakpoint
-- Seguridad por fila (RNF-09): sin políticas, nadie la lee ni la cambia salvo la API.
ALTER TABLE "ai_uses" ENABLE ROW LEVEL SECURITY;
