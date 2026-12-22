CREATE TABLE "party_removal" (
	"room_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"removed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "party_removal_room_id_user_id_pk" PRIMARY KEY("room_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "party_member" ADD COLUMN "permission_overrides" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "party_room" ADD COLUMN "role_permissions" jsonb DEFAULT '{"dj":["add","order","remove","play","skip","pick","seek","rate"],"listener":["add"]}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "party_removal" ADD CONSTRAINT "party_removal_room_id_party_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."party_room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "party_removal" ADD CONSTRAINT "party_removal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "party_removal_user_id_idx" ON "party_removal" USING btree ("user_id");