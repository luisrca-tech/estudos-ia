ALTER TABLE "note" ADD COLUMN "studied_source_id" uuid;--> statement-breakpoint
CREATE INDEX "note_studied_source_idx" ON "note" ("studied_source_id");--> statement-breakpoint
ALTER TABLE "note" ADD CONSTRAINT "note_studied_source_id_studied_source_id_fkey" FOREIGN KEY ("studied_source_id") REFERENCES "studied_source"("id") ON DELETE SET NULL;