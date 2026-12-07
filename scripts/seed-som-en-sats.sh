#!/usr/bin/env bash
# Skriver startdatan som en enda sats (ett DO-block) till filen i $1.
# supabase db query kör bara en sats åt gången, och startdatan ska köras vid varje driftsättning.
# Hela startdatan körs då i en transaktion: går något fel ändras ingenting.
set -euo pipefail
out="${1:?Ange en utfil}"
here="$(cd "$(dirname "$0")/.." && pwd)"
if grep -q '\$seed\$\|\$mall\$' "$here/supabase/seed.sql"; then
  echo "seed.sql får inte innehålla \$seed\$ eller \$mall\$" >&2
  exit 1
fi
# Startdatan sparas också som mall för varje spelares egen stad (build_world).
{
  echo 'do $seed$ begin'
  cat "$here/supabase/seed.sql"
  echo 'insert into public.world_template (id, script, updated_at) values (1, $mall$'
  cat "$here/supabase/seed.sql"
  echo '$mall$, now()) on conflict (id) do update set script = excluded.script, updated_at = now();'
  echo 'end $seed$;'
} > "$out"
