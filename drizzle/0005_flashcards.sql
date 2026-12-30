CREATE TABLE "flashcard_review" (
	"user_id" text NOT NULL,
	"certification_id" text NOT NULL,
	"flashcard_id" text,
	"question_id" text,
	"box" integer NOT NULL,
	"due_at" timestamp with time zone NOT NULL,
	"reps" integer NOT NULL,
	"lapses" integer NOT NULL,
	"reviewed_at" timestamp with time zone NOT NULL,
	CONSTRAINT "flashcard_review_one_card" CHECK (("flashcard_review"."flashcard_id" is null) <> ("flashcard_review"."question_id" is null)),
	CONSTRAINT "flashcard_review_counts" CHECK ("flashcard_review"."box" >= 0 and "flashcard_review"."reps" >= 0 and "flashcard_review"."lapses" >= 0)
);
--> statement-breakpoint
ALTER TABLE "flashcard_review" ADD CONSTRAINT "flashcard_review_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcard_review" ADD CONSTRAINT "flashcard_review_flashcard_fk" FOREIGN KEY ("certification_id","flashcard_id") REFERENCES "public"."flashcard"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcard_review" ADD CONSTRAINT "flashcard_review_question_fk" FOREIGN KEY ("certification_id","question_id") REFERENCES "public"."question"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "flashcard_review_flashcard" ON "flashcard_review" USING btree ("user_id","certification_id","flashcard_id");--> statement-breakpoint
CREATE UNIQUE INDEX "flashcard_review_question" ON "flashcard_review" USING btree ("user_id","certification_id","question_id");