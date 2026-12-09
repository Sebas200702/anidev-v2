# Catalog data audit

`audit.sql` is a read-only report of known data inconsistencies. It returns
one row per finding as `domain,finding,count`, ordered by domain then finding.
It only runs SELECTs inside a `BEGIN READ ONLY` transaction that is rolled
back, so it cannot change data. Finding keys are stable: diff two runs line by
line to see what a reconcile script fixed.

## Run

Local (docker stack):

```bash
docker exec -i anidev-v2-postgres-30k psql -U anidev -d anidev -At -F, -f - \
  < scripts/db/audit/audit.sql > audit-before.csv
```

Production (maintainer only, with your own connection string):

```bash
psql "$DATABASE_URL" -At -F, -f scripts/db/audit/audit.sql > audit-prod-before.csv
```

## Before / after

Run once before a reconcile script and once after, then `diff before.csv
after.csv`. Fixed findings drop to `0`. `fixtures`, `external_ids` and
`coverage` findings are report-only and are expected to stay.

## Manual cases report

`manual-cases.sql` and `manual-cases/*.sql` list the residual findings the
reconcile scripts deliberately did not auto-fix, so the maintainer can decide
a rule per category. All files are SELECT-only inside a `BEGIN READ ONLY`
transaction that is rolled back, with `ON_ERROR_STOP`; they run unchanged on
local and production.

- `manual-cases.sql` — one summary row per `(category, subclass)` with the
  number of cases and rows. Totals equal the audit findings
  (`character_synthetic_with_mal_twin`, `music_same_title_type_in_anime`,
  `producer_default_title_dupes`, external id groups,
  `*_relation_conflicting_types`, `anime_music_sequence_collisions`).
- `manual-cases/NN-*.sql` — per-case evidence, one CSV each:
  `01-characters` (synthetic characters with several real twins),
  `02-synthetic-song` (synthetic song with several eligible twins),
  `03-music-groups` (same title/type repeated under one anime, with group and
  row classes), `04-producers`, `05-external-ids`, `06-relation-combos`
  (relation type combinations with sample pairs), `07-sequence-collisions`.

Local run, outputs outside the repo:

```bash
out=/tmp/manual-cases && mkdir -p "$out"
run() { docker exec -i anidev-v2-postgres-30k psql -U anidev -d anidev --csv -v ON_ERROR_STOP=1 -f - < "$1"; }
run scripts/db/audit/manual-cases.sql > "$out/summary.csv"
for f in scripts/db/audit/manual-cases/*.sql; do run "$f" > "$out/$(basename "$f" .sql).csv"; done
```

Production (maintainer only): same files with
`psql "$DATABASE_URL" --csv -v ON_ERROR_STOP=1 -f <file>`. Output is
deterministic: two runs on an unchanged database are byte-identical. The
decisions taken from this report are applied by `reconcile/05-manual.sql`.
