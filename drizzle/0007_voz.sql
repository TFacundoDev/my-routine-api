CREATE TABLE "dictionary_audio_uses" (
	"user_id" uuid NOT NULL,
	"day" date NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "dictionary_audio_uses_pkey" PRIMARY KEY("user_id","day")
);
--> statement-breakpoint
CREATE TABLE "dictionary_audios" (
	"word" text PRIMARY KEY NOT NULL,
	"audio" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Seguridad por fila (RNF-09): sin políticas, nadie las lee ni las cambia salvo la API.
ALTER TABLE "dictionary_audios" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dictionary_audio_uses" ENABLE ROW LEVEL SECURITY;
