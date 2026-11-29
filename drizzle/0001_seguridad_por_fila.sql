-- Seguridad por fila (RNF-09). La API se conecta como dueña de las tablas y no la necesita;
-- esto es la segunda barrera: sin políticas, nadie más (por ejemplo, la API REST pública de
-- Supabase con la clave anónima) puede leer ni escribir estas tablas.
ALTER TABLE "settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "day_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "set_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "exercise_swaps" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "routines" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "meal_choices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "body_weights" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "english_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "words" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "topics" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "topic_items" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "inbox_items" ENABLE ROW LEVEL SECURITY;
