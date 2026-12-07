/**
 * Personakten fördjupad (steg 15, efter Förvaltningens kontaktkort). Varje bifigur har ett officiellt mål som alla
 * vet, ett personligt mål som rollen får veta först när hon kommer nära, en oro som hen bara visar den hen litar på,
 * och en egen berättelse i fem steg: introduktion, upptäckt, fördjupning, vändpunkt och konsekvens.
 *
 * Stegen räknas fram ur vad bifiguren minns och vad rollen vet (se `arcStage`). Texterna stannar på spelservern tills
 * rollen har nått dit: det personliga målet och oron är källdata.
 */

export const ARC_STAGES = ["Introduktion", "Upptäckt", "Fördjupning", "Vändpunkt", "Konsekvens"] as const;

export interface PersonArc {
  slug: string;
  official: string;
  personal: string;
  worry: string;
  /** Vad som är sant om bifiguren i varje steg, sett från rollen. */
  arc: readonly [string, string, string, string, string];
  /** Berättelsen vars slut för bifigurens historia till konsekvensen. */
  finale?: string;
}

export const PERSON_ARCS: readonly PersonArc[] = [
  {
    slug: "nadja",
    official: "Hålla Sista Skiftet öppet, och fritt från hovets bråk.",
    personal: "Bli fri från skulden till Wien innan någon där kräver tillbaka mer än pengar.",
    worry: "Att Ruth en dag ber henne göra om det hon gjorde natten hamnen brann.",
    arc: [
      "Hon häller upp åt dig och frågar inget. Det är hennes sätt att säga att du är välkommen.",
      "Klubben går sämre än det verkar. Någon betalar hyran, och det är inte gästerna.",
      "Hon berättar om natten hamnen brann, inte allt men nog för att du förstår varför hon inte sover.",
      "Du vet nu vad hon är skyldig och till vem. Hon vet att du vet. Det har förändrat hur hon ser på dig.",
      "Sista Skiftet står kvar, med eller utan henne bakom baren. Det du gjorde avgjorde vilket.",
    ],
  },
  {
    slug: "lea-nordin",
    official: "Skriva Vinterhamns viktigaste artikel det här året.",
    personal: "Bli av med skulden innan den når hennes mamma, och utan att någon på redaktionen får veta.",
    worry: "Att hon har rätt om hamnen, och att ingen kommer att tro henne.",
    arc: [
      "En journalist med block och för mycket kaffe, som tittar på dörren varje gång den öppnas.",
      "Hon skriver om hamnen på natten. Hon är närmare sanningen än hon tror, och längre bort än hon hoppas.",
      "Artikeln handlar om pengar, och om henne själv. Det är hennes skuld som håller pennan.",
      "Någon har erbjudit henne att skulden försvinner om hon slutar fråga. Hon har inte svarat än.",
      "Artikeln gick i tryck, eller gjorde det inte. Det du gjorde står i vad hon skrev, eller i att hon tystnade.",
    ],
    finale: "artikeln",
  },
  {
    slug: "annika-salo",
    official: "Hålla kaj 4 i ordning och klara inspektionen.",
    personal: "Ge dottern ett bättre liv än skiftarbete och kuvert.",
    worry: "Att kuverten en dag får ett namn, och att det blir hennes.",
    arc: [
      "En inspektör med pärm och reflexväst, som är en annan människa i telefon med sin dotter.",
      "Hon godkänner laster hon inte har sett. Hon vet att du har sett henne göra det.",
      "Kuverten kommer från ett rederi. Hon har aldrig öppnat dem, och hon har aldrig lämnat tillbaka dem.",
      "Någon vet om kuverten. Om det är du avgör vad hon gör härnäst.",
      "Kaj 4 öppnar igen med henne eller utan henne. Dottern sjunger i luciatåget i alla fall.",
    ],
  },
  {
    slug: "bo-vik",
    official: "Leda nattskiftet vid reservporten utan att något händer.",
    personal: "Bli skuldfri och sluta spela, den här gången på riktigt.",
    worry: "Att mannen han lånade ut kortet till kommer tillbaka och vill ha mer.",
    arc: [
      "En nattchef som skrattar för högt och ser sig över axeln när han tror att ingen tittar.",
      "Han spelar kort på torsdagar och förlorar. Han har gjort något för att betala, och skäms över det.",
      "Han lånade ut sitt passerkort natten mot tisdag. Han vet inte vad det användes till, och vill inte veta.",
      "Någon har pressat honom, eller hjälpt honom. Han har valt sida, och han vet inte om det var rätt.",
      "Bo står vid porten igen, eller har slutat. Det beror på vem som höll hans hemlighet.",
    ],
  },
  {
    slug: "tove-svarte",
    official: "Hålla Elysium fredat, och skriva ner alla som kommer in.",
    personal: "Skydda den hon strök ur den svarta boken, också från fursten.",
    worry: "Att någon hittar bladet som saknas och läser namnet på det.",
    arc: [
      "Väktaren i dörren med den svarta boken. Hon ser alla, och nickar till få.",
      "Ett blad saknas ur boken. Hon låtsas inte om det, men hon räknar sidorna när ingen ser.",
      "Namnet hon strök var någon hon älskade. Hon har aldrig sagt det högt.",
      "Bladet finns i staden igen. Den som har det har makt över henne, och hon vet det.",
      "Boken är hel eller trasig, och Tove står kvar i dörren eller har gått. Det du gjorde med bladet bestämde det.",
    ],
  },
  {
    slug: "alva-hed",
    official: "Bli utsedd till härold.",
    personal: "Bli älskad av hovet, och inte bara beundrad.",
    worry: "Att alla tre hon har lovat samma tjänst kräver den samtidigt.",
    arc: [
      "En Toreador i röd kappa som alltid har en kopp te hon inte dricker.",
      "Hon samlar människor kring sig inför valet av härold. Hon lovar mycket.",
      "Hon har lovat samma sak till tre personer. Hon tror att det kommer att gå bra.",
      "Ett av löftena har krävts in. Hon måste välja vem hon sviker.",
      "Alva är härold, eller inte. Den som stod vid hennes sida minns det.",
    ],
  },
  {
    slug: "agnes-wrede",
    official: "Hålla Vinterhamn stilla och under sitt beskydd.",
    personal: "Få veta vad som hände på isen vintern 1987.",
    worry: "Att någon vet mer om hennes sire än hon själv.",
    arc: [
      "Furstinnan. Ung, orörlig, uttråkad på ett sätt som är en form av makt.",
      "Hon frågar aldrig om något hon inte redan vet svaret på. Utom en sak.",
      "Hennes sire försvann på isen. Hon har sagt vid hovet att han dog. Hon tror det inte själv.",
      "Någon i staden vet sanningen om Gustav Wrede. Om det är du har du något hon vill ha.",
      "Furstinnan vet, eller vet inte. Vinterhamn är detsamma, men hon är det inte.",
    ],
    finale: "vad-fursten-inte-vet",
  },
  {
    slug: "carl-holm",
    official: "Föra hovets protokoll och se till att ingenting glöms.",
    personal: "Hålla namnet han bar som dödlig borta från alla papper, också från furstinnans.",
    worry: "Att Holm & Söner kopplas till honom innan han har bestämt vad han vill med det.",
    arc: [
      "Seneschalen. Han antecknar allt, och han tittar på dig över glasögonen.",
      "Han för två protokoll. Det ena är furstinnans. Det andra är hans eget.",
      "I hans eget protokoll står saker som inte sades vid hovet. Och ett namn han bar innan han dog.",
      "Någon letar i arkivet efter Holm & Söner. Han har inte bestämt sig för om han vill att de hittar det.",
      "Protokollet står kvar. Det står något annat i det än det gjorde innan du kom.",
    ],
    finale: "artikeln",
  },
  {
    slug: "ruth",
    official: "Hålla Maskeraden i Vinterhamn, med alla medel.",
    personal: "Bli förlåten för natten på kaj 4, av någon som vet vad hon gjorde.",
    worry: "Att hon är för trött för att se nästa gång något går fel.",
    arc: [
      "Sheriffen. Hon sitter på varvet efter tre och dricker kaffe hon inte kan dricka.",
      "Hon var på kaj 4 den natten. Hon säger att hon kom efteråt.",
      "Hon kom före, och gick därifrån utan att göra något. Det har hon inte sagt till någon.",
      "Någon vet vad hon gjorde, eller vad hon lät bli. Hon väntar på att få se vad de gör med det.",
      "Ruth sitter kvar på varvet, eller sitter inte där längre. Den som visste bestämde vilket.",
    ],
    finale: "signes-forsta-gryning",
  },
  {
    slug: "viktor",
    official: "Gå tillbaka till jobbet vid reservporten när sjukskrivningen tar slut.",
    personal: "Bli trodd. Bara en gång, av någon som räknas.",
    worry: "Att mannen med handskarna vet vem han är och var hans syster bor.",
    arc: [
      "Nattarbetaren vid reservporten, som röker mellan tre och fyra och ringer sin syster varje timme.",
      "Han såg något på kaj 4. Ingen tror på det han säger, så han har slutat säga det.",
      "Han har en kopia av filmen. Han bär nyckeln runt halsen och sover inte hemma.",
      "Han har berättat för någon var kopian finns. Om det var rätt person vet han inte än.",
      "Viktor är kvar i Vinterhamn, eller har tagit färjan. Det du gjorde med det han visste avgjorde det.",
    ],
  },
  {
    slug: "inez-sand",
    official: "Hålla Nattklinikens blodlager i ordning.",
    personal: "Bli fri från sin domitor, eller åtminstone värd mer för honom än blodet hon säljer.",
    worry: "Att Signe, flickan hon säljer till, blir det som avslöjar dem båda.",
    arc: [
      "Administratören som räknar blodpåsar själv, varje natt, och rättar siffrorna efteråt.",
      "Det saknas blod i lagret. Hon säger att saken är löst.",
      "Hon säljer blod åt en arbetsgivare som använder furstens namn. Hon är någons ghoul, och inte furstens.",
      "Någon vet vad hon säljer, och till vem. Hon har börjat räkna fel med flit.",
      "Lagret stämmer, eller stämmer inte. Inez är kvar, eller hennes domitor har tagit henne härifrån.",
    ],
    finale: "signes-forsta-gryning",
  },
];

export function arcFor(slug: string): PersonArc | undefined {
  return PERSON_ARCS.find((a) => a.slug === slug);
}

/** Läget mellan rollen och bifiguren, som spelservern ser det. */
export interface ArcInput {
  attitude: number;
  trust: number;
  respect: number;
  loyalty: number;
  marks: readonly string[];
  beliefs: readonly string[];
  facts: readonly { field: string; used: string | null }[];
  /** Berättelser rollen har avslutat. */
  storiesDone: readonly string[];
}

/**
 * Hur långt bifigurens egen berättelse har kommit, 1–5. Introduktion när de har mötts. Upptäckt när rollen vet något
 * om hen eller hen litar lite på rollen. Fördjupning när de står nära eller rollen vet en hemlighet. Vändpunkt när en
 * hemlighet har använts, någon har hämnats eller bifiguren har bestämt sig om rollen. Konsekvens när bifigurens
 * berättelse har nått sitt slut, eller hen tar strid för rollen.
 */
export function arcStage(a: ArcInput, finale?: string): 1 | 2 | 3 | 4 | 5 {
  if ((finale && a.storiesDone.includes(finale)) || a.loyalty >= 2) return 5;
  if (
    a.facts.some((f) => f.used) ||
    a.marks.some((m) => ["hämnas", "har hämnats", "pressad"].includes(m)) ||
    a.beliefs.length >= 2 ||
    Math.abs(a.respect) >= 2
  )
    return 4;
  if (a.trust >= 2 || a.attitude >= 2 || a.facts.some((f) => f.field === "secret")) return 3;
  if (a.facts.length > 0 || a.trust >= 1) return 2;
  return 1;
}

/** Fyra sidor av varje relation, med fem namngivna steg (−3 till 3). */
export const REL_DIMS = {
  attitude: ["Ogillar dig", "Sval", "Neutral", "Tycker om dig", "Varm"],
  trust: ["Misstror dig", "Försiktig", "Avvaktande", "Litar på dig", "Anförtror dig saker"],
  respect: ["Avfärdar dig", "Tvivlar", "Lyssnar", "Tar dig på allvar", "Frågar efter din bedömning"],
  loyalty: [
    "Arbetar emot dig",
    "Håller sig undan",
    "Neutral",
    "Står på din sida",
    "Försvarar dig när det kostar",
  ],
} as const;

export function relWord(dim: keyof typeof REL_DIMS, v: number): string {
  const i = v <= -2 ? 0 : v === -1 ? 1 : v === 0 ? 2 : v === 1 ? 3 : 4;
  return REL_DIMS[dim][i]!;
}
