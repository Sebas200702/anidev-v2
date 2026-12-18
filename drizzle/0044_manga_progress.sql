CREATE TABLE "manga_progress" (
	"user_id" text NOT NULL,
	"manga_id" integer NOT NULL,
	"source" text NOT NULL,
	"chapter_id" text NOT NULL,
	"chapter_number" real,
	"page" integer DEFAULT 0 NOT NULL,
	"page_count" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "manga_progress_user_id_manga_id_pk" PRIMARY KEY("user_id","manga_id")
);
--> statement-breakpoint
ALTER TABLE "manga_progress" ADD CONSTRAINT "manga_progress_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "manga_progress" ADD CONSTRAINT "manga_progress_manga_id_manga_mal_id_fk" FOREIGN KEY ("manga_id") REFERENCES "public"."manga"("mal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "manga_progress_user_updated_idx" ON "manga_progress" USING btree ("user_id","updated_at");