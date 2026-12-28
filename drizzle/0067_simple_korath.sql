CREATE TABLE "news_article_event" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor" text NOT NULL,
	"actor_id" text,
	"kind" text NOT NULL,
	"title" text,
	"standfirst" text,
	"body" jsonb,
	"doubts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"details" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "news_article_event_actor_check" CHECK ("news_article_event"."actor" IN ('system', 'person')),
	CONSTRAINT "news_article_event_kind_check" CHECK ("news_article_event"."kind" IN ('written', 'rewritten', 'read', 'edited', 'published',
        'unpublished', 'discarded', 'restored')),
	CONSTRAINT "news_article_event_details_check" CHECK (jsonb_typeof("news_article_event"."details") = 'object')
);
--> statement-breakpoint
ALTER TABLE "news_article_event" ADD CONSTRAINT "news_article_event_article_id_news_article_id_fk" FOREIGN KEY ("article_id") REFERENCES "public"."news_article"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_article_event" ADD CONSTRAINT "news_article_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "news_article_event_article_idx" ON "news_article_event" USING btree ("article_id","at");--> statement-breakpoint
CREATE INDEX "news_article_event_decision_idx" ON "news_article_event" USING btree ("at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "news_article_event"."actor" = 'person' AND "news_article_event"."kind" IN ('published', 'discarded');