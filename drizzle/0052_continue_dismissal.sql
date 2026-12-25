CREATE TABLE "continue_dismissal" (
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"media_id" integer NOT NULL,
	"dismissed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "continue_dismissal_user_id_kind_media_id_pk" PRIMARY KEY("user_id","kind","media_id")
);
--> statement-breakpoint
ALTER TABLE "continue_dismissal" ADD CONSTRAINT "continue_dismissal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;