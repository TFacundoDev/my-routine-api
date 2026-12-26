CREATE TABLE "dictionary_entries" (
	"word" text PRIMARY KEY NOT NULL,
	"meanings" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "dictionary_sentences" (
	"word" text NOT NULL,
	"meaning" text NOT NULL,
	"sentences" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "dictionary_sentences_pkey" PRIMARY KEY("word","meaning")
);
--> statement-breakpoint
-- Seguridad por fila (RNF-09): sin políticas, nadie las lee ni las cambia salvo la API.
ALTER TABLE "dictionary_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "dictionary_sentences" ENABLE ROW LEVEL SECURITY;
