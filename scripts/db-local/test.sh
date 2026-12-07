#!/usr/bin/env bash
# Kör migrationer, seed och pgTAP-tester mot en vanlig Postgres utan Docker.
# Kräver en Postgres med pgTAP installerat. Exempel:
#   PGHOST=/tmp PGPORT=54329 PGUSER=postgres scripts/db-local/test.sh
# Med Supabase CLI och Docker används i stället: supabase start && supabase test db
set -euo pipefail

cd "$(dirname "$0")/../.."
DB="maskeraden_test_$$"
export PGOPTIONS="--client-min-messages=warning"
PSQL=(psql -X -v ON_ERROR_STOP=1 -q)

createdb "$DB"
trap 'dropdb --if-exists "$DB" >/dev/null 2>&1 || true' EXIT

"${PSQL[@]}" -d "$DB" -f scripts/db-local/supabase_stub.sql
"${PSQL[@]}" -d "$DB" -c "create extension pgtap"
for f in supabase/migrations/*.sql; do
  echo "migration: $f"
  "${PSQL[@]}" -d "$DB" -f "$f"
done
"${PSQL[@]}" -d "$DB" -f supabase/seed.sql
# Startdatan körs vid varje driftsättning och måste gå att köra igen. Andra gången som vid driftsättningen, så att
# mallen för spelarnas egna städer sparas.
scripts/seed-som-en-sats.sh "/tmp/seed-$$.sql"
"${PSQL[@]}" -d "$DB" -f "/tmp/seed-$$.sql"
echo "seed: ok (två gånger)"

fail=0
for t in supabase/tests/database/*.test.sql; do
  out=$("${PSQL[@]}" -d "$DB" -tA -f "$t" 2>&1) || fail=1
  echo "$out" | grep -E '^(not ok|# )' || true
  if echo "$out" | grep -qE '^not ok|Looks like|ERROR'; then fail=1; fi
  echo "$t: $(echo "$out" | grep -c '^ok') ok"
done
exit $fail
