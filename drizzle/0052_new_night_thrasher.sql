ALTER TABLE "party_member" ADD COLUMN "can_chat" boolean;--> statement-breakpoint
ALTER TABLE "party_room" ADD COLUMN "chat_mode" text DEFAULT 'everyone' NOT NULL;--> statement-breakpoint
ALTER TABLE "party_room" ADD CONSTRAINT "party_room_chat_mode_check" CHECK ("party_room"."chat_mode" IN ('everyone', 'picked', 'off'));