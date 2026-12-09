# Catalog reconcile scripts

Idempotent SQL that fixes the inconsistencies reported by
`scripts/db/audit/audit.sql`. Each script is one transaction
(`BEGIN … COMMIT`), prints per-step counts as `NOTICE` lines, and a second run
changes 0 rows. E2E fixture rows (ids `999000000..999999999`) are never touched.

## Order

1. `01-vocabulary.sql` — character roles, relation types, `manga.status`,
   `music.type`, case-duplicate collapse, self-relations.

Later scripts (entities, taxonomy) are added in numeric order; run them in that
order.

## Run

Always: backup first, audit before, reconcile, audit after, then diff.

```bash
# local docker stack (use the disposable copy DB first, then the real one)
DB=anidev_reconcile   # then: anidev
RUN="docker exec -i anidev-v2-postgres-30k psql -U anidev -d $DB"
$RUN -At -F, -f - < scripts/db/audit/audit.sql > audit-before.csv
$RUN -v ON_ERROR_STOP=1 -f - < scripts/db/reconcile/01-vocabulary.sql 2>&1 | tee run-01.log
$RUN -At -F, -f - < scripts/db/audit/audit.sql > audit-after.csv
diff audit-before.csv audit-after.csv
```

Production (maintainer only, after the local run is accepted):

```bash
pg_dump -Fc "$DATABASE_URL" -f anidev-pre-reconcile.dump   # backup first
psql "$DATABASE_URL" -At -F, -f scripts/db/audit/audit.sql > audit-prod-before.csv
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/db/reconcile/01-vocabulary.sql 2>&1 | tee run-01.log
psql "$DATABASE_URL" -At -F, -f scripts/db/audit/audit.sql > audit-prod-after.csv
diff audit-prod-before.csv audit-prod-after.csv
```

Expected diff for `01-vocabulary.sql`: `vocabulary` findings and
`*_pair_dupes`, `*_relation_case_dupes`, `*_self_relations` go to 0
(`manga_status_not_lowercase` keeps only fixture rows; `*_conflicting_types`
shrinks but stays: a pair may legitimately hold several relation types).
Relation types outside the canonical map (e.g. AniList `SOURCE`, `COMPILATION`,
`CONTAINS`) are left untouched and printed by the unmapped-types query.
