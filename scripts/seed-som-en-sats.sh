#!/usr/bin/env bash
# Skriver startdatan som en enda sats (ett DO-block) till filen i $1.
# supabase db query kör bara en sats åt gången, och startdatan ska köras vid varje driftsättning.
# Hela startdatan körs då i en transaktion: går något fel ändras ingenting.
set -euo pipefail
out="${1:?Ange en utfil}"
here="$(cd "$(dirname "$0")/.." && pwd)"
if grep -q '\$seed\$' "$here/supabase/seed.sql"; then
  echo "seed.sql får inte innehålla \$seed\$" >&2
  exit 1
fi
{
  echo 'do $seed$ begin'
  cat "$here/supabase/seed.sql"
  echo 'end $seed$;'
} > "$out"
