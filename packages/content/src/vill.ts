/**
 * Vad den berörda själv vill (manusinventeringen, korrigeringsplanen 12 december). Ett utkast av Claude ur
 * berättelserna och korrigeringsplanen, för författaren att skriva om. Visas i inventeringens kolumn Vill, så att
 * varje val kan prövas mot vad människan på andra sidan har för egen sak.
 */
import { NPCS } from "./npcs.ts";

export const WANTS: Readonly<Record<string, string>> = {
  // Giovannikrönikan, del I (G4).
  "Jadvigas tjänare":
    "Att överleva kvällen utan att bli den som piskas, och att någon minns att han hette något.",
  "Agnes Wrede": "Att hamnens nätter förblir hennes, och att ingen frågar vad hon hittade på isen 1911.",
  "Alva Hed": "Att bli härold, utan att förlora det hon fortfarande skapar.",
  "Annika Salo": "Att ingen vet att hon och Ruth känner varandra.",
  "Bo Vik": "Att lönerna som utlovades betalas, och att kaj 4 får sitt namn tillbaka.",
  "Carl Holm": "Att hamnen förblir tyst och att mötet går lugnt.",
  "Disa West": "Att köket går runt och att ingen frågar om de sena gästerna.",
  "Elin Strand": "Att klara tentan och att någon frågar hur hon mår, en gång.",
  Elsa: "Att den hon har frågat kommer, och att ingen ljuger för henne om varför.",
  "Felix Ahlgren": "Att priset är det man kommer överens om, och att ingen tittar för noga på penseldragen.",
  "Gustav Wrede": "Att få komma hem utan att straffas för det han gjorde på isen.",
  Hassan: "Att någon ser honom, och att den andra muggen inte står kvar full.",
  "Henrietta Löwe": "Att salongen är där hovet bestämmer vad som är sant.",
  "Ingrid Malm": "Att Camarillan får veta vem som håller Vinterhamn, och att svaret går att skriva i en bok.",
  "Inez Sand": "Att blodet räcker utan att någon upptäcker vem hon arbetar åt.",
  Jonas: "Att få sova igen, och att det han skrev ner skyddar honom.",
  Kenneth: "Att maten når dem den är till för, vad tullen än säger.",
  "Lea Nordin": "Att skilja mellan källskydd, skada och vad läsarna har rätt att veta.",
  Leif: "Att bli frisk nog att stå i kön igen, utan att behöva tacka någon.",
  Lisen: "Ett jobb som håller, och att någon räknar henne när hon saknas.",
  "Mannen med två par vantar": "Skor som håller, och att få bestämma själv vem han följer med.",
  "Janne Lund": "Att komma hem efter passet.",
  "Mannen sist i matkön": "Att få äta i fred utan att någon ser på honom.",
  "Margit Sjöö": "Att hovet fortsätter tro att hon är Toreador, och att någon förstår dikterna.",
  "Marit Berg": "Att den som ingen letade efter får ett ljus, och att facket får veta vad som hände.",
  Mikael: "Att återuppta kontakten med någon han trodde att han hade förlorat.",
  "Mona Ek": "Att veta vilka som försvinner ur kön, och varför.",
  "Nadja Ryd": "Att Sista Skiftet får vara i fred, och att ingen ny dör första natten.",
  "Oscar Rehn": "Att ingen märker att hans sire har gått, förrän han har blivit någon själv.",
  Ruth: "Att skydda både sitt mandat och en människa vars vittnesmål kan kosta henne det.",
  "Servitrisen på Stjärnan": "Att avsluta passet och gå hem.",
  Signe: "Att få bestämma själv vad som händer med henne innan hovet gör det.",
  Tomas: "Ett jobb som faktiskt betalar, inte en natt i taget.",
  "Tove Svarte": "Att freden i Elysium håller, och att boken bara innehåller de namn hon vill.",
  Viktor: "Att själv få bestämma vem som får tro på honom, och hur det han såg används.",
  "mannen i grå rock": "Att filmen från kaj 4 aldrig når hovet, och att ingen minns hans ansikte.",
  "en ung kvinna": "Bara en påse per natt, och att ingen ser vad hon har blivit.",
  "två män i en Volvo": "Att skulden betalas i kväll, av vem som helst.",
  "biträdet i Pressbyrån": "Att den artige kunden fortsätter komma, utan att han behöver fråga varför.",
  "{band}": "Att du kommer när du säger att du ska komma, och att du inte ljuger.",
};

const NAME_BY_SLUG = new Map(NPCS.map((n) => [n.slug, n.name]));

/** Personens namn utan tillägg ("Ruth, sheriff" → "Ruth", "viktor" → "Viktor Ed" → "Viktor"). */
export function wantOf(person: string): string | null {
  const name = (NAME_BY_SLUG.get(person) ?? person).split(",")[0]!.trim();
  return WANTS[name] ?? WANTS[name.split(" ")[0]!] ?? null;
}
