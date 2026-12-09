CREATE TABLE "search_query_stats" (
	"path" text PRIMARY KEY NOT NULL,
	"runs" integer DEFAULT 1 NOT NULL,
	"first_seen_at" timestamp DEFAULT now() NOT NULL,
	"last_seen_at" timestamp DEFAULT now() NOT NULL
);
