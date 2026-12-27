CREATE TABLE "ai_call" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"agent" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"modality" text,
	"status" text NOT NULL,
	"input_tokens" integer,
	"output_tokens" integer,
	"amount" integer,
	"unit" text,
	"latency_ms" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "ai_call_provider_created_idx" ON "ai_call" USING btree ("provider","created_at");