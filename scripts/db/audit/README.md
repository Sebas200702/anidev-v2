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
