#!/usr/bin/env bash
# Mäter valen i drift: hur lång tid stories/choose tar för riktiga spelare, ur Supabase loggar.
#
# Läser bara. Kräver SUPABASE_ACCESS_TOKEN (med läsrätt till loggarna) och SUPABASE_PROJECT_ID.
# DAGAR (standard 7) bakåt, ett dygn i taget, eftersom loggarnas API bara svarar för högst 24 timmar per fråga.
#
# Skriver bara ut sådant som inte säger något om vem som spelar: tider, statuskoder, berättelse och nod för de
# långsamma valen, och namnen (inte värdena) på loggfälten.
set -euo pipefail

: "${SUPABASE_ACCESS_TOKEN:?saknas}" "${SUPABASE_PROJECT_ID:?saknas}"
DAGAR="${DAGAR:-7}"
API="https://api.supabase.com/v1/projects/${SUPABASE_PROJECT_ID}/analytics/endpoints/logs"
UT=$(mktemp)

fraga() { # $1 = sql, $2 = start, $3 = slut
  curl -sS --get "$API" \
    --header "Authorization: Bearer ${SUPABASE_ACCESS_TOKEN}" \
    --data-urlencode "sql=$1" \
    --data-urlencode "iso_timestamp_start=$2" \
    --data-urlencode "iso_timestamp_end=$3"
}

# Vilka fält har en anropsrad? Bara namnen, för att hitta fältet för körtid.
NU=$(date -u +%Y-%m-%dT%H:%M:00Z)
DYGN=$(date -u -d '1 day ago' +%Y-%m-%dT%H:%M:00Z)
echo "## Fälten i function_edge_logs" >>"$UT"
fraga "select arraySort(mapKeys(log_attributes)) as falt from logs where source = 'function_edge_logs' limit 1" "$DYGN" "$NU" |
  jq -r '.result[0].falt // [] | join(", ")' >>"$UT"

TID="toFloat64OrZero(log_attributes['execution_time_ms'])"
echo "" >>"$UT"
echo "## stories/choose per dygn" >>"$UT"
echo "" >>"$UT"
echo "| Dygn till | Anrop | Median ms | 90 % ms | 99 % ms | Längst ms | 5xx |" >>"$UT"
echo "| --- | --- | --- | --- | --- | --- | --- |" >>"$UT"
LANGSAMMA=""
for i in $(seq 0 $((DAGAR - 1))); do
  SLUT=$(date -u -d "$i days ago" +%Y-%m-%dT%H:%M:00Z)
  START=$(date -u -d "$((i + 1)) days ago" +%Y-%m-%dT%H:%M:00Z)
  fraga "select count() as n,
      round(quantile(0.5)($TID)) as p50, round(quantile(0.9)($TID)) as p90, round(quantile(0.99)($TID)) as p99,
      round(max($TID)) as mx,
      countIf(toInt32OrZero(log_attributes['response.status_code']) >= 500) as fel
    from logs
    where source = 'function_edge_logs' and log_attributes['request.pathname'] like '%/stories/choose%'" "$START" "$SLUT" |
    jq -r --arg d "$SLUT" '.result[0] // {} | "| \($d) | \(.n // 0) | \(.p50 // "-") | \(.p90 // "-") | \(.p99 // "-") | \(.mx // "-") | \(.fel // 0) |"' >>"$UT"
  L=$(fraga "select event_message from logs
      where source = 'function_logs' and event_message like '%långsamt:%'
      order by timestamp desc limit 50" "$START" "$SLUT" | jq -r '.result[]?.event_message' | sed 's/^.*långsamt:/långsamt:/')
  [ -n "$L" ] && LANGSAMMA+="$L"$'\n'
done

# De långsammaste anropen det senaste dygnet, och om funktionen startade om strax före: en kall start laddar hela
# innehållet innan valet ens börjar räknas.
echo "" >>"$UT"
echo "## De tio långsammaste valen senaste dygnet" >>"$UT"
echo "" >>"$UT"
echo "| Tid | ms | Status |" >>"$UT"
echo "| --- | --- | --- |" >>"$UT"
fraga "select toString(timestamp) as t, round($TID) as ms, log_attributes['response.status_code'] as status
    from logs
    where source = 'function_edge_logs' and log_attributes['request.pathname'] like '%/stories/choose%'
    order by ms desc limit 10" "$DYGN" "$NU" |
  jq -r '.result[]? | "| \(.t) | \(.ms) | \(.status) |"' >>"$UT"
echo "" >>"$UT"
echo "## Uppstarter av funktionerna senaste dygnet" >>"$UT"
echo "" >>"$UT"
echo '```' >>"$UT"
fraga "select toString(timestamp) as t, event_message from logs
    where source = 'function_logs' and positionCaseInsensitive(event_message, 'boot') > 0
    order by timestamp desc limit 40" "$DYGN" "$NU" |
  jq -r '.result[]? | "\(.t) \(.event_message)"' | cut -c1-160 >>"$UT"
echo '```' >>"$UT"

echo "" >>"$UT"
echo "## Val som tog mer än 1,5 sekunder i spelservern" >>"$UT"
echo "" >>"$UT"
if [ -z "$LANGSAMMA" ]; then
  echo "Inga." >>"$UT"
else
  echo '```' >>"$UT"
  printf '%s' "$LANGSAMMA" >>"$UT"
  echo '```' >>"$UT"
  echo "" >>"$UT"
  echo "Ruths slag (fn-hamnens-hund):" >>"$UT"
  echo '```' >>"$UT"
  printf '%s' "$LANGSAMMA" | grep "fn-hamnens-hund" >>"$UT" || echo "inga långsamma" >>"$UT"
  echo '```' >>"$UT"
fi

cat "$UT"
if [ -n "${GITHUB_STEP_SUMMARY:-}" ]; then cat "$UT" >>"$GITHUB_STEP_SUMMARY"; fi
