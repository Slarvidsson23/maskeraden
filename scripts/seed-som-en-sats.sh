#!/usr/bin/env bash
# Skriver startdatan som en enda sats (ett DO-block) till filen i $1.
# supabase db query kör bara en sats åt gången, och startdatan ska köras vid varje driftsättning.
# Hela startdatan körs då i en transaktion: går något fel ändras ingenting.
#
# Startdatan sparas också som mallen vinterhamn för varje spelares egen stad (build_world), och varje fil i
# supabase/templates sparas som en mall med det namn, den epok och det id-prefix som står i filens huvud.
set -euo pipefail
out="${1:?Ange en utfil}"
here="$(cd "$(dirname "$0")/.." && pwd)"
vinterhamn_prefix='01938000-0000-7000-8000-'

for f in "$here/supabase/seed.sql" "$here"/supabase/templates/*.sql; do
  [ -e "$f" ] || continue
  if grep -q '\$seed\$\|\$mall\$' "$f"; then
    echo "$(basename "$f") får inte innehålla \$seed\$ eller \$mall\$" >&2
    exit 1
  fi
done

# Läser ett fält ur mallens huvud: "-- namn: värde".
field() { sed -n "s/^-- $2: *//p" "$1" | head -1; }

save() { # slug epok prefix fil
  echo "insert into public.world_template (slug, era, id_prefix, script, updated_at) values ('$1', '$2', '$3', \$mall\$"
  cat "$4"
  echo "\$mall\$, now()) on conflict (slug) do update set era = excluded.era, id_prefix = excluded.id_prefix,"
  echo "  script = excluded.script, updated_at = now();"
}

{
  echo 'do $seed$ begin'
  cat "$here/supabase/seed.sql"
  save vinterhamn nutid "$vinterhamn_prefix" "$here/supabase/seed.sql"
  for f in "$here"/supabase/templates/*.sql; do
    [ -e "$f" ] || continue
    slug="$(field "$f" mall)"
    era="$(field "$f" epok)"
    prefix="$(field "$f" prefix)"
    if [ "$slug.sql" != "$(basename "$f")" ] || [ -z "$era" ] || ! [[ "$prefix" =~ ^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-$ ]]; then
      echo "$(basename "$f"): huvudet ska ha mall (samma som filnamnet), epok och prefix" >&2
      exit 1
    fi
    if [ "$prefix" = "$vinterhamn_prefix" ] || grep -q "$vinterhamn_prefix" "$f"; then
      echo "$(basename "$f") använder Vinterhamns id-prefix; varje mall ska ha ett eget" >&2
      exit 1
    fi
    if ! grep -q "'${prefix}000000000001'" "$f" || ! grep -q "'$slug'" "$f"; then
      echo "$(basename "$f") skapar ingen krönika med id ${prefix}000000000001 och slug '$slug'" >&2
      exit 1
    fi
    save "$slug" "$era" "$prefix" "$f"
  done
  echo 'end $seed$;'
} > "$out"
