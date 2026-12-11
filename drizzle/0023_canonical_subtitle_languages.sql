-- Rewrites raw episode_subtitle.language values to canonical BCP-47 codes
-- (mirror of src/domains/streaming/languages/constants.ts). Idempotent.
-- Ambiguous Miruro truncations carry no label here, so the documented
-- majority meaning applies: po -> pt, sp -> es, ch -> zh-Hans, ma -> ms
-- (Miruro's "Malay"; confirmed by the local rows' sources).
-- Any other real ISO 639 / BCP-47 tag keeps its value or gets the entries
-- below (identical to the TS generic fallback); strings that are not a
-- recognised language are left untouched (the API drops them at read time).
CREATE TEMP TABLE "_lang_map" ("raw" text PRIMARY KEY, "code" text NOT NULL);--> statement-breakpoint
INSERT INTO "_lang_map" ("raw", "code") VALUES
  ('es','es'),('sp','es'),('spa','es'),('spanish','es'),('español','es'),('es-es','es'),
  ('es-419','es-419'),('es-mx','es-419'),('es-la','es-419'),('spanish (latin america)','es-419'),
  ('pt','pt'),('po','pt'),('por','pt'),('portuguese','pt'),
  ('pob','pt-BR'),('pt-br','pt-BR'),('portuguese (brazil)','pt-BR'),
  ('en','en'),('eng','en'),('english','en'),
  ('fr','fr'),('fra','fr'),('fre','fr'),('french','fr'),
  ('de','de'),('deu','de'),('ger','de'),('ge','de'),('german','de'),
  ('it','it'),('ita','it'),('italian','it'),
  ('ja','ja'),('jpn','ja'),('japanese','ja'),
  ('ko','ko'),('kor','ko'),('korean','ko'),
  ('ar','ar'),('ara','ar'),('arabic','ar'),
  ('ru','ru'),('rus','ru'),('russian','ru'),
  ('zh','zh-Hans'),('zho','zh-Hans'),('chi','zh-Hans'),('ch','zh-Hans'),('chinese','zh-Hans'),
  ('zh-hans','zh-Hans'),('zh-cn','zh-Hans'),
  ('zh-hant','zh-Hant'),('zh-tw','zh-Hant'),('zht','zh-Hant'),
  ('id','id'),('in','id'),('ind','id'),('indonesian','id'),
  ('tr','tr'),('tu','tr'),('tur','tr'),('turkish','tr'),
  ('vi','vi'),('vie','vi'),('vietnamese','vi'),
  ('pl','pl'),('pol','pl'),('polish','pl'),
  ('th','th'),('tha','th'),('thai','th'),
  ('nl','nl'),('du','nl'),('nld','nl'),('dut','nl'),('dutch','nl'),
  ('gr','el'),('cz','cs'),('ma','ms'),
  ('hun','hu'),('dan','da'),('bul','bg'),('srp','sr'),('ces','cs'),('cze','cs'),
  ('swe','sv'),('may','ms'),('msa','ms'),('tam','ta'),('ukr','uk'),('sqi','sq'),
  ('alb','sq'),('mal','ml'),('tel','te'),('sin','si'),('slv','sl'),('kat','ka'),
  ('geo','ka'),('heb','he'),('glg','gl'),('fin','fi'),('nor','no'),('swa','sw'),
  ('ron','ro'),('rum','ro'),('hrv','hr'),('ell','el'),('gre','el'),('fas','fa'),
  ('per','fa'),('hin','hi'),('ben','bn'),('cat','ca'),('iw','he');--> statement-breakpoint
DELETE FROM "episode_subtitle" WHERE "id" IN (
  SELECT "id" FROM (
    SELECT s."id", ROW_NUMBER() OVER (
      PARTITION BY s."episode_id", COALESCE(m."code", s."language"), s."src"
      ORDER BY s."id"
    ) AS "rn"
    FROM "episode_subtitle" s
    LEFT JOIN "_lang_map" m ON m."raw" = lower(btrim(s."language"))
  ) ranked WHERE ranked."rn" > 1
);--> statement-breakpoint
UPDATE "episode_subtitle" s SET "language" = m."code"
FROM "_lang_map" m
WHERE m."raw" = lower(btrim(s."language")) AND s."language" <> m."code";--> statement-breakpoint
DROP TABLE "_lang_map";
