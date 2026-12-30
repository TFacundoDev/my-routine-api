CREATE TABLE "user_ranks" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"rank" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Seguridad por fila (RNF-09): sin políticas, nadie la lee ni la cambia salvo la API.
ALTER TABLE "user_ranks" ENABLE ROW LEVEL SECURITY;
