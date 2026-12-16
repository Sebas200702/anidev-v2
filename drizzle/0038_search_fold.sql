-- Folded search: `search_fold(text)` normalizes stored text exactly like the
-- query is normalized in JS (`foldSearchText`, `@lib/db/text-rank/fold`):
-- NFC, accented Latin letters to plain ones, lower case, apostrophes dropped,
-- separator runs to one space. The trigram indexes of the searched columns
-- move to `search_fold(column)` so the folded `LIKE '%q%'` stays index-backed.
-- Keep the literals in sync with the JS module (`text-rank-fold.test.ts`).
CREATE OR REPLACE FUNCTION "search_fold"("value" text) RETURNS text
	LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
	AS $$ SELECT btrim(regexp_replace(regexp_replace(lower(translate(normalize("value", NFC),
		'ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿĀāĂăĄąĆćĈĉĊċČčĎďĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĨĩĪīĬĭĮįİĴĵĶķĹĺĻļĽľŃńŅņŇňŌōŎŏŐőŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŨũŪūŬŭŮůŰűŲųŴŵŶŷŸŹźŻżŽžƠơƯưǍǎǏǐǑǒǓǔǕǖǗǘǙǚǛǜǞǟǠǡǦǧǨǩǪǫǬǭǰǴǵǸǹǺǻȀȁȂȃȄȅȆȇȈȉȊȋȌȍȎȏȐȑȒȓȔȕȖȗȘșȚțȞȟȦȧȨȩȪȫȬȭȮȯȰȱȲȳḀḁḂḃḄḅḆḇḈḉḊḋḌḍḎḏḐḑḒḓḔḕḖḗḘḙḚḛḜḝḞḟḠḡḢḣḤḥḦḧḨḩḪḫḬḭḮḯḰḱḲḳḴḵḶḷḸḹḺḻḼḽḾḿṀṁṂṃṄṅṆṇṈṉṊṋṌṍṎṏṐṑṒṓṔṕṖṗṘṙṚṛṜṝṞṟṠṡṢṣṤṥṦṧṨṩṪṫṬṭṮṯṰṱṲṳṴṵṶṷṸṹṺṻṼṽṾṿẀẁẂẃẄẅẆẇẈẉẊẋẌẍẎẏẐẑẒẓẔẕẖẗẘẙẠạẢảẤấẦầẨẩẪẫẬậẮắẰằẲẳẴẵẶặẸẹẺẻẼẽẾếỀềỂểỄễỆệỈỉỊịỌọỎỏỐốỒồỔổỖỗỘộỚớỜờỞởỠỡỢợỤụỦủỨứỪừỬửỮữỰựỲỳỴỵỶỷỸỹØøĐđŁłĦħı',
		'aaaaaaceeeeiiiinooooouuuuyaaaaaaceeeeiiiinooooouuuuyyaaaaaaccccccccddeeeeeeeeeegggggggghhiiiiiiiiijjkkllllllnnnnnnoooooorrrrrrssssssssttttuuuuuuuuuuuuwwyyyzzzzzzoouuaaiioouuuuuuuuuuaaaaggkkoooojggnnaaaaaaeeeeiiiioooorrrruuuusstthhaaeeooooooooyyaabbbbbbccddddddddddeeeeeeeeeeffgghhhhhhhhhhiiiikkkkkkllllllllmmmmmmnnnnnnnnoooooooopppprrrrrrrrssssssssssttttttttuuuuuuuuuuvvvvwwwwwwwwwwxxxxyyzzzzzzhtwyaaaaaaaaaaaaaaaaaaaaaaaaeeeeeeeeeeeeeeeeiiiioooooooooooooooooooooooouuuuuuuuuuuuuuyyyyyyyyooddllhhi')),
		'[\x27\x60\u00b4\u02bc\u2018\u2019]', '', 'g'),
		'[\x01-\x2f\x3a-\x40\x5b-\x60\x7b-\xbf\xd7\xf7\u2000-\u206f\u2190-\u2bff\u3000-\u303f\u30fb\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]+', ' ', 'g')) $$;--> statement-breakpoint
DROP INDEX IF EXISTS "anime_title_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "anime_title_english_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "anime_title_japanese_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "anime_title_synonym_title_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "artist_name_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "character_name_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "manga_title_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "manga_title_english_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "manga_title_japanese_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "manga_title_synonym_title_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "music_title_search_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "playlist_name_search_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "producer_title_title_trgm_idx";--> statement-breakpoint
DROP INDEX IF EXISTS "staff_name_trgm_idx";--> statement-breakpoint
CREATE INDEX "anime_title_fold_trgm_idx" ON "anime" USING gin (search_fold("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "anime_title_english_fold_trgm_idx" ON "anime" USING gin (search_fold("title_english") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "anime_title_japanese_fold_trgm_idx" ON "anime" USING gin (search_fold("title_japanese") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "anime_title_synonym_title_fold_trgm_idx" ON "anime_title_synonym" USING gin (search_fold("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "artist_name_fold_trgm_idx" ON "artist" USING gin (search_fold("name") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "character_name_fold_trgm_idx" ON "character" USING gin (search_fold("name") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "manga_title_fold_trgm_idx" ON "manga" USING gin (search_fold("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "manga_title_english_fold_trgm_idx" ON "manga" USING gin (search_fold("title_english") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "manga_title_japanese_fold_trgm_idx" ON "manga" USING gin (search_fold("title_japanese") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "manga_title_synonym_title_fold_trgm_idx" ON "manga_title_synonym" USING gin (search_fold("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "music_title_fold_trgm_idx" ON "music" USING gin (replace(search_fold("title"), ' ', '') gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "playlist_name_fold_trgm_idx" ON "playlist" USING gin (replace(search_fold("name"), ' ', '') gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "producer_title_title_fold_trgm_idx" ON "producer_title" USING gin (search_fold("title") gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "staff_name_fold_trgm_idx" ON "staff" USING gin (search_fold("name") gin_trgm_ops);