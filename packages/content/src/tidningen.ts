/**
 * Vinterhamns Tidning, natt för natt. När rollen vaknar i sin egen stad har tidningen kommit ut med något av det här,
 * vid sidan av det som följer av hennes egna val. Det är stadens vardag: det mesta betyder ingenting, en del är
 * falska spår, och några rader är början på något.
 */
export interface DailyNews {
  key: string;
  headline: string;
  body: string;
  /** Området nyheten handlar om, som slug. */
  area?: string;
}

export const DAILY_NEWS: readonly DailyNews[] = [
  {
    key: "isen-i-alven",
    headline: "Isen lägger sig i älvmynningen",
    body: "Sjöfartsverket varnar för drivis vid Färjeläget. Nattfärjan till Fredrikshavn går med reducerad fart, och väntetiderna i terminalen blir längre.",
    area: "farjelaget",
  },
  {
    key: "stoldvag-pa-kajerna",
    headline: "Inbrottsvåg i magasinen på Kajerna",
    body: "Tre lagerlokaler har brutits upp på en vecka. Ingenting av värde ska ha tagits. Polisen tror att det är ungdomar som letar efter någonstans att sova.",
    area: "kajerna",
  },
  {
    key: "konsert-i-domkyrkan",
    headline: "Nattkonsert i domkyrkan fylldes till sista plats",
    body: "Bachs passionsmusik framfördes med levande ljus. Arrangören, en stiftelse som vill vara anonym, betalade både musiker och kyrkvaktare.",
    area: "gamla-stan",
  },
  {
    key: "bussforare-saknas",
    headline: "Brist på nattförare i kollektivtrafiken",
    body: "Var fjärde nattbuss från Södra torget har ställts in sedan november. Förbundet skyller på lönerna, bolaget på sjukskrivningarna.",
    area: "soderport",
  },
  {
    key: "radjur-i-centrum",
    headline: "Rådjur sett vid Centralstationen",
    body: "Flera resenärer har filmat ett rådjur som går över spåren mitt i natten. Ingen vet hur det har kommit in i stan.",
    area: "centralstationen",
  },
  {
    key: "blodgivare-sokes",
    headline: "Blodcentralen ber om fler givare",
    body: "Lagren är de lägsta på tio år. Blodcentralen har öppet till midnatt hela december och bjuder på glögg efteråt.",
  },
  {
    key: "stadsarkivet-flyttar",
    headline: "Stadsarkivet ska flytta – efter 140 år",
    body: "Arkivets äldsta samlingar ska packas ned under vintern. En forskare som vill vara anonym säger att ”vissa lådor har aldrig öppnats”.",
    area: "gamla-stan",
  },
  {
    key: "stromavbrott",
    headline: "Strömavbrott släckte Söderport i en timme",
    body: "En transformator brann ut strax efter två på natten. Krogarna serverade vid stearinljus, och flera gäster vägrade gå när ljuset kom tillbaka.",
    area: "soderport",
  },
  {
    key: "sjoman-forsvunnen",
    headline: "Filippinsk sjöman saknas sedan i lördags",
    body: "Mannen gick i land från ett lastfartyg vid Kajerna och kom aldrig tillbaka. Rederiet har satt upp lappar i hamnen.",
    area: "kajerna",
  },
  {
    key: "auktion-wrede",
    headline: "Rekordbud på okänd målning",
    body: "Ett porträtt av en okänd kvinna i svart sammet såldes för fyra miljoner på Auktionshuset Wrede. Köparen betalade kontant.",
    area: "gamla-stan",
  },
  {
    key: "hundar-skaller",
    headline: "Grannar klagar på hundar som skäller om natten",
    body: "I Söderport har boende skrivit till kommunen om hundar som skäller samtidigt, i hela kvarteret, varje natt runt tre. Ingen vet varför.",
  },
  {
    key: "nattkliniken-hot",
    headline: "Nattkliniken vid terminalen kan stänga",
    body: "Regionen vill spara in nattöppna mottagningar. Personalen vid Färjeläget har samlat tusen namn för att behålla kliniken.",
    area: "farjelaget",
  },
  {
    key: "kortspel",
    headline: "Polisen slog till mot olagligt kortspel",
    body: "Sju personer greps i ett lagerrum vid Centralstationen. Insatsen ska ha föregåtts av ett anonymt tips. Polisen vill inte säga vem som höll i spelet.",
    area: "centralstationen",
  },
  {
    key: "vargflock",
    headline: "Varg setts i skogarna norr om stan",
    body: "Länsstyrelsen bekräftar spår av minst tre vargar tio kilometer från stadsgränsen. Jägarförbundet vill ha skyddsjakt.",
  },
  {
    key: "teatern",
    headline: "Stora Teatern sätter upp ”Dracula” igen",
    body: "Premiären är den 21 december. Regissören säger att föreställningen handlar om ”vad vi är beredda att ge bort för att få leva längre”.",
    area: "gamla-stan",
  },
  {
    key: "fasta-telefoner",
    headline: "Sista telefonkiosken i stan ska rivas",
    body: "Kiosken vid Stortorget har inte använts på åtta år, enligt Telia. Ändå har någon sett till att luren alltid hänger på plats.",
    area: "gamla-stan",
  },
  {
    key: "blek-man",
    headline: "Okänd man kollapsade på perrongen",
    body: "En man i 30-årsåldern hittades medvetslös vid spår 4. Han var kraftigt nedkyld men oskadd, och minns ingenting av natten.",
    area: "centralstationen",
  },
  {
    key: "fackmote",
    headline: "Hamnfacket kallar till extramöte",
    body: "Hamnarbetarna vid Kajerna samlas på torsdag efter skiftet. Ordföranden vill inte säga vad mötet gäller, bara att ”det rör säkerheten”.",
    area: "kajerna",
  },
  {
    key: "snon",
    headline: "Första snön – och första olyckorna",
    body: "Tolv halkolyckor på en natt. Räddningstjänsten ber cyklister att hålla sig hemma, och taxibolagen har aldrig haft så mycket att göra.",
  },
  {
    key: "bokhandel",
    headline: "Antikvariatet vid Stortorget har öppet på natten",
    body: "Ägaren, en äldre man som kallar sig Herr Lind, säger att hans bästa kunder ”inte tycker om dagsljus”. Han säger det med ett leende.",
    area: "gamla-stan",
  },
];

/** Nattens nyheter: de första som inte redan har stått i tidningen, i en ordning som beror på datumet. */
export function newsForNight(seed: number, published: readonly string[], count = 2): DailyNews[] {
  const fresh = DAILY_NEWS.filter((n) => !published.includes(n.headline));
  const start = fresh.length ? Math.abs(seed) % fresh.length : 0;
  return [...fresh.slice(start), ...fresh.slice(0, start)].slice(0, count);
}
