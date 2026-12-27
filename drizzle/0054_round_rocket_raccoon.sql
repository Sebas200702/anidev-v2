CREATE TABLE "news_article" (
	"id" serial PRIMARY KEY NOT NULL,
	"story_id" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"standfirst" text NOT NULL,
	"body" jsonb NOT NULL,
	"language" text DEFAULT 'en' NOT NULL,
	"composed_by" text NOT NULL,
	"model_name" text,
	"check_flags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"doubts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	"approved_at" timestamp with time zone,
	"approved_via" text,
	"approved_by" text,
	CONSTRAINT "news_article_story_language_unique" UNIQUE("story_id","language"),
	CONSTRAINT "news_article_status_check" CHECK ("news_article"."status" IN ('draft', 'published', 'discarded')),
	CONSTRAINT "news_article_composed_by_check" CHECK ("news_article"."composed_by" IN ('model', 'template', 'person')),
	CONSTRAINT "news_article_model_name_check" CHECK ("news_article"."composed_by" <> 'model' OR "news_article"."model_name" IS NOT NULL),
	CONSTRAINT "news_article_slug_check" CHECK ("news_article"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
	CONSTRAINT "news_article_body_check" CHECK (jsonb_typeof("news_article"."body") = 'array'),
	CONSTRAINT "news_article_check_flags_check" CHECK (jsonb_typeof("news_article"."check_flags") = 'array'),
	CONSTRAINT "news_article_doubts_check" CHECK (jsonb_typeof("news_article"."doubts") = 'array'),
	CONSTRAINT "news_article_approved_via_check" CHECK ("news_article"."approved_via" IN ('person', 'system')),
	CONSTRAINT "news_article_published_check" CHECK ("news_article"."status" <> 'published'
        OR ("news_article"."published_at" IS NOT NULL AND "news_article"."approved_at" IS NOT NULL AND "news_article"."approved_via" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "news_signal" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"source_name" text NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"published_at" timestamp with time zone,
	"facts" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"story_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_signal_url_unique" UNIQUE("url"),
	CONSTRAINT "news_signal_url_check" CHECK ("news_signal"."url" ~ '^https?://'),
	CONSTRAINT "news_signal_title_check" CHECK (length("news_signal"."title") <= 500),
	CONSTRAINT "news_signal_facts_check" CHECK (jsonb_typeof("news_signal"."facts") = 'object'
        AND octet_length("news_signal"."facts"::text) <= 8192)
);
--> statement-breakpoint
CREATE TABLE "news_story" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text DEFAULT 'other' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "news_story_type_check" CHECK ("news_story"."type" IN ('announcement', 'date', 'trailer', 'cast', 'music',
        'interview', 'obituary', 'industry', 'other'))
);
--> statement-breakpoint
CREATE TABLE "news_story_entity" (
	"story_id" integer NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" integer NOT NULL,
	"confidence" real NOT NULL,
	"is_main" boolean DEFAULT false NOT NULL,
	CONSTRAINT "news_story_entity_story_id_entity_type_entity_id_pk" PRIMARY KEY("story_id","entity_type","entity_id"),
	CONSTRAINT "news_story_entity_type_check" CHECK ("news_story_entity"."entity_type" IN ('anime', 'manga', 'character', 'staff',
        'producer', 'magazine', 'music')),
	CONSTRAINT "news_story_entity_confidence_check" CHECK ("news_story_entity"."confidence" BETWEEN 0 AND 1)
);
--> statement-breakpoint
ALTER TABLE "news_article" ADD CONSTRAINT "news_article_story_id_news_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."news_story"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_article" ADD CONSTRAINT "news_article_approved_by_user_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_signal" ADD CONSTRAINT "news_signal_story_id_news_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."news_story"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "news_story_entity" ADD CONSTRAINT "news_story_entity_story_id_news_story_id_fk" FOREIGN KEY ("story_id") REFERENCES "public"."news_story"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "news_article_published_idx" ON "news_article" USING btree ("published_at" DESC NULLS LAST,"id" DESC NULLS LAST) WHERE "news_article"."status" = 'published';--> statement-breakpoint
CREATE INDEX "news_signal_story_idx" ON "news_signal" USING btree ("story_id");--> statement-breakpoint
CREATE INDEX "news_story_entity_target_idx" ON "news_story_entity" USING btree ("entity_type","entity_id");