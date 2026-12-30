CREATE TABLE "question_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"certification_id" text NOT NULL,
	"question_id" text NOT NULL,
	"version" integer NOT NULL,
	"reason" text NOT NULL,
	"proposed_answer" jsonb,
	"details" text NOT NULL,
	"notify" boolean NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"reply" text,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "question_report_reason" CHECK ("question_report"."reason" in ('ambiguous_question', 'wrong_solution', 'wrong_explanation', 'outdated', 'typo_or_translation')),
	CONSTRAINT "question_report_status" CHECK ("question_report"."status" in ('open', 'in_review', 'closed'))
);
--> statement-breakpoint
ALTER TABLE "question_report" ADD CONSTRAINT "question_report_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_report" ADD CONSTRAINT "question_report_version_fk" FOREIGN KEY ("certification_id","question_id","version") REFERENCES "public"."question_version"("certification_id","question_id","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "question_report_one_not_closed" ON "question_report" USING btree ("user_id","certification_id","question_id","version","reason") WHERE "question_report"."status" <> 'closed';--> statement-breakpoint
CREATE INDEX "question_report_user_created" ON "question_report" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "question_report_question" ON "question_report" USING btree ("certification_id","question_id");