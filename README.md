# Maskeraden

Ett webbaserat, icke-kommersiellt textrollspel i World of Darkness, byggt på V20 (Vampire: The Masquerade 20th Anniversary Edition). Spelet utspelar sig i Vinterhamn, en påhittad nordisk Camarilla-stad, och pågår i en beständig värld där varje rollperson bara ser det hon själv har uppfattat.

Maskeraden är ett fanprojekt under Paradox Interactives Dark Pack-licens. Det säljs inte och har inga köp i spelet.

## Dokument

- [Speldesigndokument](https://claude.ai/artifact/Sua6yLBes5caBQzNrT3z13): vad spelet är och hur det känns
- [Regelmotorspecifikation (V20)](https://claude.ai/artifact/WyoZQiboFxGnADkTLNcyxW): exakta regler, testfall T1–T47, regler att verifiera
- [Teknisk specifikation](https://claude.ai/artifact/T4NaECjsCt7hQHJCkkxLXn): arkitektur, datamodell, synlighetsmodell, API
- [Designsystem](https://claude.ai/artifact/KuoUkCgnviSGhg2ybKXnwm): typsnitt, färger, ikoner, komponenter

## Struktur

```
apps/web                 Spelarklienten (React, Vite)
packages/rules-engine    V20-regelmotorn: rena funktioner, ingen databas, inget nätverk, ingen klocka
packages/ui              Designsystemets tokens, typsnitt och baskomponenter
supabase/migrations      Databasschemat med RLS
supabase/functions       Spelservern (Edge Functions, Deno)
supabase/tests/database  pgTAP-tester för synlighet och invarianter
scripts/db-local         Kör migrationer och pgTAP mot en vanlig Postgres utan Docker
```

## Kom igång

Kräver Node 22 och pnpm 10.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env.local   # fyll i Supabase-URL och den publika nyckeln
pnpm dev                                        # http://localhost:5173
```

Med Supabase CLI och Docker kan hela backenden köras lokalt:

```sh
supabase start          # databas, Auth, Realtime, Studio
supabase test db        # pgTAP
supabase functions serve
```

## Kontroller

```sh
pnpm check              # format, lint, typer, tester och bygge
pnpm tokens             # generera CSS-variabler från designsystemets tokens.json
```

Utan Docker: `PGHOST=… PGPORT=… PGUSER=postgres scripts/db-local/test.sh` kör migrationerna och pgTAP-testerna mot en vanlig Postgres med pgTAP installerat.

## Principer

- **Synlighet avgörs vid skrivning.** Varje händelse ger en observation per mottagare. Klienten läser bara observationer, aldrig källdata. Se teknisk specifikation.
- **Klienten får aldrig rollperson-id för andra.** Andra syns bara som personas. RLS-testerna kontrollerar det.
- **Klienten läser direkt men skriver bara via spelservern.** Inga tabeller har skrivpolicyer för spelare, utom några få kolumner (språk, anteckningar).
- **Regelmotorn är ren.** Slump injiceras. Varje testfall i regelmotorspecifikationen finns som ett enhetstest.

## Driftsättning

Webbklienten läggs ut på https://slarvidsson23.github.io/maskeraden/ av arbetsflödet *Webbappen på GitHub Pages* vid varje ändring på `main`.


Molnprojektet ligger i Frankfurt (eu-central-1). Arbetsflödet *Driftsätt till Supabase* i GitHub Actions driftsätter av sig självt när CI har gått igenom för main, och kan också köras för hand. Det kräver tre hemligheter i miljön `production`:

| Hemlighet | Var den finns |
| --- | --- |
| `SUPABASE_ACCESS_TOKEN` | Supabase → Account → Access Tokens |
| `SUPABASE_DB_PASSWORD` | Databaslösenordet som valdes när projektet skapades |
| `SUPABASE_PROJECT_ID` | Projektets ref, delen före `.supabase.co` |

Publicera aldrig den hemliga nyckeln (`sb_secret_…`) eller service-nyckeln i klienten, i repot eller i en chatt.
