CREATE TABLE "party_member" (
	"id" serial PRIMARY KEY NOT NULL,
	"room_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'listener' NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "party_member_role_check" CHECK ("party_member"."role" IN ('host', 'dj', 'listener'))
);
--> statement-breakpoint
CREATE TABLE "party_room" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"access_type" text DEFAULT 'public' NOT NULL,
	"password_hash" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"last_activity_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "party_room_access_type_check" CHECK ("party_room"."access_type" IN ('public', 'invite', 'password')),
	CONSTRAINT "party_room_password_consistency_check" CHECK (("party_room"."access_type" = 'password') = ("party_room"."password_hash" IS NOT NULL)),
	CONSTRAINT "party_room_revision_check" CHECK ("party_room"."revision" >= 0)
);
--> statement-breakpoint
ALTER TABLE "party_member" ADD CONSTRAINT "party_member_room_id_party_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."party_room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_member" ADD CONSTRAINT "party_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_room" ADD CONSTRAINT "party_room_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "party_member_room_user_uidx" ON "party_member" USING btree ("room_id","user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "party_member_one_host_uidx" ON "party_member" USING btree ("room_id") WHERE "party_member"."role" = 'host';--> statement-breakpoint
CREATE INDEX "party_member_user_id_idx" ON "party_member" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "party_member_room_joined_idx" ON "party_member" USING btree ("room_id","joined_at");--> statement-breakpoint
CREATE UNIQUE INDEX "party_room_code_uidx" ON "party_room" USING btree ("code");--> statement-breakpoint
CREATE INDEX "party_room_owner_id_idx" ON "party_room" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "party_room_listing_idx" ON "party_room" USING btree ("is_active","access_type","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "party_room_activity_idx" ON "party_room" USING btree ("is_active","last_activity_at");