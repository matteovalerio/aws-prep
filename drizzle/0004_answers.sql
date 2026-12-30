ALTER TABLE "user_exam_date" ADD COLUMN "set_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD COLUMN "grading" text;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD COLUMN "score" double precision;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD COLUMN "opened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD COLUMN "seconds_spent" integer;--> statement-breakpoint
-- Written by hand: grades the answers saved before the score had its own column. Every
-- question type of that time is a choice, right only with all the correct options.
UPDATE "study_session_question" AS "given" SET
	"grading" = 'graded',
	"score" = CASE WHEN "given"."answer" @> ("version"."solution"->'correct') AND "given"."answer" <@ ("version"."solution"->'correct') THEN 1 ELSE 0 END
FROM "question_version" AS "version"
WHERE "given"."answer" IS NOT NULL
	AND "version"."certification_id" = "given"."certification_id"
	AND "version"."question_id" = "given"."question_id"
	AND "version"."version" = "given"."version";--> statement-breakpoint
CREATE INDEX "study_session_question_question" ON "study_session_question" USING btree ("certification_id","question_id");--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_grading" CHECK ("study_session_question"."grading" in ('graded', 'pending'));--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_answer_grading" CHECK (("study_session_question"."answer" is null) = ("study_session_question"."grading" is null));--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_graded" CHECK (("study_session_question"."score" is not null) = ("study_session_question"."grading" is not distinct from 'graded'));--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_score" CHECK ("study_session_question"."score" between 0 and 1);