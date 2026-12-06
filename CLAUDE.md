# Instruktioner för agenter i Maskeraden

Läs README.md först. Spelets regler, design och arkitektur finns i dokumenten som README länkar till; de är källan när koden och dokumenten skiljer sig, och skillnaden ska rapporteras.

## Måste alltid gälla

- **Synlighet.** Inget får nå en spelare som hennes rollperson inte har observerat. Lägg aldrig till en SELECT-policy som släpper rollperson-id, verklig klan, generation eller annan källdata till andra spelare. Nya tabeller får RLS från början. Varje ny läsväg behöver ett läckagetest i `supabase/tests/database`.
- **Skrivning går via spelservern.** Klienten skriver inte till speltabeller.
- **Regelmotorn är ren.** `packages/rules-engine` får inte använda `Math.random`, `Date.now`, nätverk eller databas. Imports skrivs med `.ts`-ändelse så att samma kod körs i Deno (Edge Functions) och Node (Vitest).
- **Testfallen T1–T47** i regelmotorspecifikationen ska finnas som tester. Hänvisa till numret i testnamnet.
- **Designsystemet** är källan för färger och typsnitt. Ändra `packages/ui/src/tokens.json` bara när designsystemet har ändrats, och kör `pnpm tokens`.
- **Svenska** i allt spelaren ser, i designsystemets ton.
- **Startdatan** (`supabase/seed.sql`) körs vid varje driftsättning och måste gå att köra igen: `on conflict do nothing` eller rena uppdateringar, aldrig något som återställer spelets läge.
- Inga hemligheter i repot. Bara `.env.example` checkas in.

## Innan du är klar

`pnpm check` och, om databasen ändrats, `supabase test db` (eller `scripts/db-local/test.sh`).
