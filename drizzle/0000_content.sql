CREATE TABLE "certification" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"vendor" text NOT NULL,
	"locale" text NOT NULL,
	"name" text NOT NULL,
	"pass_mark" integer NOT NULL,
	"exam_questions" integer NOT NULL,
	"exam_minutes" integer NOT NULL,
	"mock_lengths" integer[] NOT NULL,
	"scoring_note" text NOT NULL,
	"facts" text NOT NULL,
	CONSTRAINT "certification_id_slug" CHECK ("certification"."id" ~ '^[a-z0-9-]+$'),
	CONSTRAINT "certification_pass_mark_percentage" CHECK ("certification"."pass_mark" between 1 and 100),
	CONSTRAINT "certification_exam_positive" CHECK ("certification"."exam_questions" > 0 and "certification"."exam_minutes" > 0),
	CONSTRAINT "certification_mock_lengths_present" CHECK (cardinality("certification"."mock_lengths") > 0)
);
--> statement-breakpoint
CREATE TABLE "certification_translation" (
	"certification_id" text NOT NULL,
	"locale" text NOT NULL,
	"name" text NOT NULL,
	"scoring_note" text NOT NULL,
	"facts" text NOT NULL,
	CONSTRAINT "certification_translation_certification_id_locale_pk" PRIMARY KEY("certification_id","locale")
);
--> statement-breakpoint
CREATE TABLE "concept" (
	"certification_id" text NOT NULL,
	"id" text NOT NULL,
	"position" integer NOT NULL,
	"label" text NOT NULL,
	"keywords" text[] NOT NULL,
	CONSTRAINT "concept_certification_id_id_pk" PRIMARY KEY("certification_id","id")
);
--> statement-breakpoint
CREATE TABLE "concept_translation" (
	"certification_id" text NOT NULL,
	"concept_id" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "concept_translation_certification_id_concept_id_locale_pk" PRIMARY KEY("certification_id","concept_id","locale")
);
--> statement-breakpoint
CREATE TABLE "domain" (
	"certification_id" text NOT NULL,
	"key" text NOT NULL,
	"position" integer NOT NULL,
	"label" text NOT NULL,
	"full_name" text NOT NULL,
	"weight" integer NOT NULL,
	"tint" text NOT NULL,
	CONSTRAINT "domain_certification_id_key_pk" PRIMARY KEY("certification_id","key"),
	CONSTRAINT "domain_weight_percentage" CHECK ("domain"."weight" between 1 and 100)
);
--> statement-breakpoint
CREATE TABLE "domain_translation" (
	"certification_id" text NOT NULL,
	"domain_key" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	"full_name" text NOT NULL,
	CONSTRAINT "domain_translation_certification_id_domain_key_locale_pk" PRIMARY KEY("certification_id","domain_key","locale")
);
--> statement-breakpoint
CREATE TABLE "flashcard" (
	"certification_id" text NOT NULL,
	"id" text NOT NULL,
	"position" integer NOT NULL,
	"category" text NOT NULL,
	"front" text NOT NULL,
	"back" text NOT NULL,
	CONSTRAINT "flashcard_certification_id_id_pk" PRIMARY KEY("certification_id","id"),
	CONSTRAINT "flashcard_id_transferable" CHECK ("flashcard"."id" ~ '^[^:.\x3b]+$')
);
--> statement-breakpoint
CREATE TABLE "flashcard_translation" (
	"certification_id" text NOT NULL,
	"flashcard_id" text NOT NULL,
	"locale" text NOT NULL,
	"category" text NOT NULL,
	"front" text NOT NULL,
	"back" text NOT NULL,
	CONSTRAINT "flashcard_translation_certification_id_flashcard_id_locale_pk" PRIMARY KEY("certification_id","flashcard_id","locale")
);
--> statement-breakpoint
CREATE TABLE "question" (
	"certification_id" text NOT NULL,
	"id" text NOT NULL,
	"domain_key" text NOT NULL,
	"task_code" text,
	"level" integer NOT NULL,
	"is_trial" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text,
	CONSTRAINT "question_certification_id_id_pk" PRIMARY KEY("certification_id","id"),
	CONSTRAINT "question_id_transferable" CHECK ("question"."id" ~ '^[^:.\x3b]+$'),
	CONSTRAINT "question_level_range" CHECK ("question"."level" between 1 and 3)
);
--> statement-breakpoint
CREATE TABLE "question_concept" (
	"certification_id" text NOT NULL,
	"question_id" text NOT NULL,
	"concept_id" text NOT NULL,
	CONSTRAINT "question_concept_certification_id_question_id_concept_id_pk" PRIMARY KEY("certification_id","question_id","concept_id")
);
--> statement-breakpoint
CREATE TABLE "question_version" (
	"certification_id" text NOT NULL,
	"question_id" text NOT NULL,
	"version" integer NOT NULL,
	"status" text NOT NULL,
	"type" text NOT NULL,
	"prompt" text NOT NULL,
	"content" jsonb NOT NULL,
	"solution" jsonb NOT NULL,
	"explanation" text NOT NULL,
	"takeaway" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text,
	CONSTRAINT "question_version_certification_id_question_id_version_pk" PRIMARY KEY("certification_id","question_id","version"),
	CONSTRAINT "question_version_positive" CHECK ("question_version"."version" > 0),
	CONSTRAINT "question_version_status" CHECK ("question_version"."status" in ('draft', 'published', 'retired')),
	CONSTRAINT "question_version_complete" CHECK ("question_version"."status" = 'draft' or ("question_version"."prompt" ~ '[^[:space:]]' and "question_version"."explanation" ~ '[^[:space:]]' and "question_version"."takeaway" ~ '[^[:space:]]'))
);
--> statement-breakpoint
CREATE TABLE "question_version_translation" (
	"certification_id" text NOT NULL,
	"question_id" text NOT NULL,
	"version" integer NOT NULL,
	"locale" text NOT NULL,
	"prompt" text,
	"content" jsonb,
	"explanation" text NOT NULL,
	"takeaway" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" text,
	CONSTRAINT "question_version_translation_pk" PRIMARY KEY("certification_id","question_id","version","locale"),
	CONSTRAINT "question_version_translation_prompt_with_content" CHECK (("question_version_translation"."prompt" is null) = ("question_version_translation"."content" is null)),
	CONSTRAINT "question_version_translation_complete" CHECK ("question_version_translation"."explanation" ~ '[^[:space:]]' and "question_version_translation"."takeaway" ~ '[^[:space:]]')
);
--> statement-breakpoint
CREATE TABLE "task" (
	"certification_id" text NOT NULL,
	"code" text NOT NULL,
	"domain_key" text NOT NULL,
	"position" integer NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "task_certification_id_code_pk" PRIMARY KEY("certification_id","code"),
	CONSTRAINT "task_domain_code" UNIQUE("certification_id","domain_key","code")
);
--> statement-breakpoint
CREATE TABLE "task_translation" (
	"certification_id" text NOT NULL,
	"task_code" text NOT NULL,
	"locale" text NOT NULL,
	"label" text NOT NULL,
	CONSTRAINT "task_translation_certification_id_task_code_locale_pk" PRIMARY KEY("certification_id","task_code","locale")
);
--> statement-breakpoint
ALTER TABLE "certification_translation" ADD CONSTRAINT "certification_translation_certification_id_certification_id_fk" FOREIGN KEY ("certification_id") REFERENCES "public"."certification"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept" ADD CONSTRAINT "concept_certification_id_certification_id_fk" FOREIGN KEY ("certification_id") REFERENCES "public"."certification"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept_translation" ADD CONSTRAINT "concept_translation_concept_fk" FOREIGN KEY ("certification_id","concept_id") REFERENCES "public"."concept"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domain" ADD CONSTRAINT "domain_certification_id_certification_id_fk" FOREIGN KEY ("certification_id") REFERENCES "public"."certification"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "domain_translation" ADD CONSTRAINT "domain_translation_domain_fk" FOREIGN KEY ("certification_id","domain_key") REFERENCES "public"."domain"("certification_id","key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcard" ADD CONSTRAINT "flashcard_certification_id_certification_id_fk" FOREIGN KEY ("certification_id") REFERENCES "public"."certification"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flashcard_translation" ADD CONSTRAINT "flashcard_translation_flashcard_fk" FOREIGN KEY ("certification_id","flashcard_id") REFERENCES "public"."flashcard"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_domain_fk" FOREIGN KEY ("certification_id","domain_key") REFERENCES "public"."domain"("certification_id","key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_task_fk" FOREIGN KEY ("certification_id","domain_key","task_code") REFERENCES "public"."task"("certification_id","domain_key","code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_concept" ADD CONSTRAINT "question_concept_question_fk" FOREIGN KEY ("certification_id","question_id") REFERENCES "public"."question"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_concept" ADD CONSTRAINT "question_concept_concept_fk" FOREIGN KEY ("certification_id","concept_id") REFERENCES "public"."concept"("certification_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_version" ADD CONSTRAINT "question_version_question_fk" FOREIGN KEY ("certification_id","question_id") REFERENCES "public"."question"("certification_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_version_translation" ADD CONSTRAINT "question_version_translation_version_fk" FOREIGN KEY ("certification_id","question_id","version") REFERENCES "public"."question_version"("certification_id","question_id","version") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_domain_fk" FOREIGN KEY ("certification_id","domain_key") REFERENCES "public"."domain"("certification_id","key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_translation" ADD CONSTRAINT "task_translation_task_fk" FOREIGN KEY ("certification_id","task_code") REFERENCES "public"."task"("certification_id","code") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "question_version_one_published" ON "question_version" USING btree ("certification_id","question_id") WHERE "question_version"."status" = 'published';--> statement-breakpoint
CREATE UNIQUE INDEX "question_version_one_draft" ON "question_version" USING btree ("certification_id","question_id") WHERE "question_version"."status" = 'draft';