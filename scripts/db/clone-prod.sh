#!/usr/bin/env bash
# Clone production Postgres into the local dev DB for realistic testing.
# Reads prod, writes ONLY to local. Usage:
#   PROD_DATABASE_URL='postgres://...' bash scripts/db/clone-prod.sh [--dump-file PATH] [--dump-only|--restore-only] [--no-vacuum] [--data-only]
#   LOCAL_DATABASE_URL falls back to DATABASE_URL, then to a localhost URL built
#   from POSTGRES_USER / POSTGRES_PASSWORD / POSTGRES_DB (see .env.local.example).
#   --data-only: copy table data without touching schema (use when prod is behind
#   local migrations). Excludes the drizzle history schema.
#   Without --dump-file the dump goes to a private mktemp file that is removed
#   on exit; --dump-only / --restore-only need an explicit --dump-file because
#   the dump has to outlive this run.
#   Credentials never reach a command line: each URL is split into libpq
#   PG* environment variables, so they stay out of `ps`.
set -euo pipefail
umask 077

DUMP_FILE=''
TEMP_DUMP=false
MODE='all'
VACUUM=true
DATA_ONLY=false
build_local_url() {
  local user="${POSTGRES_USER:-}"
  local password="${POSTGRES_PASSWORD:-}"
  local database="${POSTGRES_DB:-}"
  if [[ -z "$user" || -z "$password" || -z "$database" ]]; then
    return 0
  fi
  echo "postgres://${user}:${password}@localhost:5432/${database}"
}
LOCAL_DATABASE_URL="${LOCAL_DATABASE_URL:-${DATABASE_URL:-$(build_local_url)}}"
PROD_DATABASE_URL="${PROD_DATABASE_URL:-}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dump-file) DUMP_FILE="$2"; shift 2 ;;
    --dump-only) MODE='dump'; shift ;;
    --restore-only) MODE='restore'; shift ;;
    --no-vacuum) VACUUM=false; shift ;;
    --data-only) DATA_ONLY=true; shift ;;
    *) echo "unknown arg: $1" >&2; exit 1 ;;
  esac
done

mask() {
  local url="$1"
  echo "$url" | sed -E 's#(://[^:/]+:)[^@]+@#\1***@#'
}

url_decode() {
  local encoded="${1//+/ }"
  printf '%b' "${encoded//%/\\x}"
}

# Runs "$@" with the connection URL in $1 exported as PG* variables.
# Usage: with_pg_url URL cmd args...
with_pg_url() {
  local url="$1"
  shift
  local pattern='^postgres(ql)?://([^:@/]+)(:([^@]*))?@([^:/?]+)(:([0-9]+))?/([^?]*)(\?(.*))?$'
  if [[ ! "$url" =~ $pattern ]]; then
    echo "unsupported database URL format: $(mask "$url")" >&2
    return 1
  fi
  # Copy the groups first: the sslmode match below overwrites BASH_REMATCH.
  local user="${BASH_REMATCH[2]}" password="${BASH_REMATCH[4]:-}"
  local host="${BASH_REMATCH[5]}" port="${BASH_REMATCH[7]:-5432}"
  local database="${BASH_REMATCH[8]}" query="${BASH_REMATCH[10]:-}"
  local sslmode=''
  if [[ "$query" =~ (^|\&)sslmode=([^\&]+) ]]; then
    sslmode="${BASH_REMATCH[2]}"
  fi
  # Subshell: the exports vanish with it, and nothing lands in argv.
  (
    export PGUSER PGPASSWORD PGHOST PGPORT PGDATABASE
    PGUSER="$(url_decode "$user")"
    PGPASSWORD="$(url_decode "$password")"
    PGHOST="$host"
    PGPORT="$port"
    PGDATABASE="$(url_decode "$database")"
    if [[ -n "$sslmode" ]]; then export PGSSLMODE="$sslmode"; fi
    "$@"
  )
}

command -v pg_dump >/dev/null || { echo 'missing pg_dump' >&2; exit 1; }
command -v pg_restore >/dev/null || { echo 'missing pg_restore' >&2; exit 1; }
command -v psql >/dev/null || { echo 'missing psql' >&2; exit 1; }

if [[ -z "$LOCAL_DATABASE_URL" ]]; then
  echo 'set LOCAL_DATABASE_URL, DATABASE_URL or POSTGRES_USER/PASSWORD/DB' >&2
  exit 1
fi
if [[ -z "$PROD_DATABASE_URL" ]]; then
  echo 'set PROD_DATABASE_URL (never put it in .env)' >&2
  exit 1
fi
if [[ "$PROD_DATABASE_URL" = "$LOCAL_DATABASE_URL" ]]; then
  echo 'refusing: PROD and LOCAL urls are identical' >&2
  exit 1
fi
case "$LOCAL_DATABASE_URL" in
  *localhost*|*127.0.0.1*|*@postgres:*|*@postgres/*) ;;
  *) echo 'refusing: LOCAL_DATABASE_URL does not look local' >&2; exit 1 ;;
esac
case "$PROD_DATABASE_URL" in
  *localhost*|*127.0.0.1*|*@postgres:*|*@postgres/*)
    echo 'refusing: PROD_DATABASE_URL looks local' >&2; exit 1 ;;
  *) ;;
esac

if [[ -z "$DUMP_FILE" ]]; then
  if [[ "$MODE" != 'all' ]]; then
    echo '--dump-only / --restore-only need an explicit --dump-file' >&2
    exit 1
  fi
  DUMP_FILE="$(mktemp "${TMPDIR:-/tmp}/anidev-prod.XXXXXX.dump")"
  TEMP_DUMP=true
fi
# A prod dump must never linger: always remove the file this run created.
cleanup() {
  if [[ "$TEMP_DUMP" = true ]]; then rm -f "$DUMP_FILE"; fi
}
trap cleanup EXIT

echo "prod:  $(mask "$PROD_DATABASE_URL")"
echo "local: $(mask "$LOCAL_DATABASE_URL")"
echo "dump:  $DUMP_FILE"

if [[ "$MODE" = 'all' || "$MODE" = 'dump' ]]; then
  mkdir -p "$(dirname "$DUMP_FILE")"
  if [[ "$DATA_ONLY" = true ]]; then
    with_pg_url "$PROD_DATABASE_URL" pg_dump --format=custom --data-only --no-owner --no-acl \
      --exclude-schema=drizzle --file="$DUMP_FILE"
  else
    with_pg_url "$PROD_DATABASE_URL" pg_dump --format=custom --no-owner --no-acl --file="$DUMP_FILE"
  fi
  echo 'dump ok'
fi

if [[ "$MODE" = 'all' || "$MODE" = 'restore' ]]; then
  if [[ ! -f "$DUMP_FILE" ]]; then
    echo "dump file not found: $DUMP_FILE" >&2
    exit 1
  fi
  if [[ "$DATA_ONLY" = true ]]; then
    with_pg_url "$LOCAL_DATABASE_URL" pg_restore --data-only --disable-triggers --no-owner --no-acl "$DUMP_FILE"
  else
    with_pg_url "$LOCAL_DATABASE_URL" pg_restore --clean --if-exists --no-owner --no-acl "$DUMP_FILE"
  fi
  echo 'restore ok'
  if [[ "$VACUUM" = true ]]; then
    with_pg_url "$LOCAL_DATABASE_URL" psql -c 'VACUUM (ANALYZE);'
  fi
fi

echo 'done. data-only leaves local schema and __drizzle_migrations untouched; full mode imports prod history.'
