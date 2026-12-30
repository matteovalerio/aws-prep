CREATE TABLE "study_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"certification_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone,
	"ended_at" timestamp with time zone,
	CONSTRAINT "study_session_status" CHECK ("study_session"."status" in ('open', 'completed', 'abandoned')),
	CONSTRAINT "study_session_ended" CHECK (("study_session"."status" = 'open') = ("study_session"."ended_at" is null)),
	CONSTRAINT "study_session_exam_expires" CHECK (("study_session"."kind" = 'exam') = ("study_session"."expires_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "study_session_question" (
	"session_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"certification_id" text NOT NULL,
	"question_id" text NOT NULL,
	"version" integer NOT NULL,
	"item_order" text[] NOT NULL,
	"answer" jsonb,
	"answered_at" timestamp with time zone,
	"flagged" boolean DEFAULT false NOT NULL,
	CONSTRAINT "study_session_question_session_id_position_pk" PRIMARY KEY("session_id","position"),
	CONSTRAINT "study_session_question_position" CHECK ("study_session_question"."position" > 0),
	CONSTRAINT "study_session_question_answered" CHECK (("study_session_question"."answer" is null) = ("study_session_question"."answered_at" is null))
);
--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_session" ADD CONSTRAINT "study_session_certification_id_certification_id_fk" FOREIGN KEY ("certification_id") REFERENCES "public"."certification"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_session_id_study_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."study_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "study_session_question" ADD CONSTRAINT "study_session_question_version_fk" FOREIGN KEY ("certification_id","question_id","version") REFERENCES "public"."question_version"("certification_id","question_id","version") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "study_session_one_open" ON "study_session" USING btree ("user_id","certification_id") WHERE "study_session"."status" = 'open';--> statement-breakpoint
CREATE INDEX "study_session_user_certification" ON "study_session" USING btree ("user_id","certification_id");