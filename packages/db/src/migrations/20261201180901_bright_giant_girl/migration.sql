CREATE TABLE "studied_source" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"module_id" uuid NOT NULL,
	"session_id" uuid,
	"title" text NOT NULL,
	"source_url" text,
	"studied_on" date NOT NULL,
	"score" smallint NOT NULL,
	"rationale" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "studied_source_score_check" CHECK ("score" between 0 and 10)
);
--> statement-breakpoint
CREATE INDEX "studied_source_module_studied_on_idx" ON "studied_source" ("module_id","studied_on");--> statement-breakpoint
ALTER TABLE "studied_source" ADD CONSTRAINT "studied_source_module_id_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "module"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "studied_source" ADD CONSTRAINT "studied_source_session_id_study_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "study_session"("id") ON DELETE SET NULL;