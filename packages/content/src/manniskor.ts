/**
 * Människorna på platserna. Bifigurer som finns på Kaj 4, Sista Skiftet och Stadsmuseet och som svarar när
 * en rollperson talar till dem eller använder en förmåga på dem, också när ingen annan spelare är där.
 *
 * Varje bifigur har en röst, värderingar, åsikter, mål, minnen, ärr och drag. Dragen är kroniska (den hon
 * är) eller tillfälliga (hur hon mår just nu). Svaren väljs av regelmotorn (bifigur.ts) utifrån vad hon
 * minns av rollen. Ämnena är det hon kan något om: frågar man om dem får man ett riktigt svar.
 *
 * Tiderna är Vinterhamns klocka. Den som alltid finns på platsen står 0–23, så att någon alltid är där
 * att tala med.
 */
import type { NpcProfile } from "../../rules-engine/src/index.ts";

export const NADJA: NpcProfile = {
  slug: "nadja",
  role: "Hon som driver Sista Skiftet och tar emot dem som är nya i staden.",
  voice: {
    tone: "Låg, torr och vänlig på ett sätt som inte bjuder in till frågor.",
    phrases: ["Det ordnar sig. Det brukar det inte göra, men det ordnar sig.", "Säg det rakt ut, älskling."],
    mannerisms: [
      "torkar disken med en trasa som har sett bättre dagar",
      "ser mot dörren varje gång den går upp",
      "knackar två gånger på bardisken med en ring",
    ],
  },
  values: ["Att ingen ny dör första natten i hennes lokal.", "Att man betalar det man är skyldig."],
  opinions: ["Hovet är en teater som hon tycker är för dyr.", "Ruth gör ett hederligt jobb åt fel herre."],
  goals: ["Hålla Sista Skiftet utanför hovets böcker.", "Veta vem som är ny innan någon annan vet det."],
  memories: ["Natten då hamnen brann och hon bar ut två dödliga som aldrig fick veta vem hon var."],
  scars: ["Ett brännmärke på handryggen som hon aldrig förklarar."],
  traits: [
    { text: "Beskyddande mot de nya", duration: "kronisk" },
    { text: "Misstänksam mot hovets folk", duration: "kronisk" },
    { text: "Trött efter en lång vecka", duration: "tillfällig" },
  ],
  inner: {
    want: "Att Sista Skiftet får vara i fred.",
    need: "Att någon ser henne, inte bara baren.",
    lie: "Om jag inte frågar kan ingen kräva något av mig.",
    ghost: "Hon frågade en gång. Brännmärket är svaret hon fick.",
  },
  relations: [
    { npc: "ruth", text: "Respekt och gammal ilska." },
    { npc: "alva-hed", text: "Tar emot hennes visitkort men läser dem inte." },
  ],
  presence: [{ place: "sista-skiftet", from: 0, to: 23 }],
  replies: {
    greeting: [
      "”Du är ny. Sätt dig där jag ser dig. Jag heter Nadja.”",
      "”Kvällen. Jag heter Nadja. Vill du ha något som ser ut som en drink, eller ska vi prata?”",
    ],
    addressed: [
      "”Mm. Fortsätt.”",
      "”Det där har jag hört förut. Av folk som inte längre kommer hit.”",
      "”Jag lyssnar. Men jag svarar bara på det jag vill.”",
    ],
    question: [
      "”Fråga rakt ut. Men räkna inte med att jag svarar rakt.”",
      "”Kanske. Vem frågar, och varför?”",
    ],
    whisper: ["”Viska inte här. Basen tar allt ändå, men folk ser att du viskar.”"],
    warm: ["”Du igen. Bra. Jag sparade en plats.”", "”För dig gör jag ett undantag. Ett.”"],
    cold: ["”Jag har inget för dig i kväll.”", "”Gå och dansa. Bort från baren.”"],
    afraid: [
      "drar sig bakåt mot dörren till lagret och svarar inte",
      "ser förbi dig, som om du inte vore där",
    ],
    obeys: ["stelnar mitt i rörelsen och gör som du säger, med käken spänd"],
    awed: ["lägger ifrån sig trasan och ser på dig som om hon just upptäckt något i rummet"],
    terrified: ["backar ett steg, stöter emot hyllan och flaskorna skallrar"],
    resisted: ["blinkar, ser på dig lite för länge och säger: ”Gör inte så där i min lokal.”"],
  },
  topics: [
    {
      words: ["hov", "fursten", "agnes", "presentera"],
      replies: [
        "”Gå till Stadsmuseet och fråga efter Tove. Säg inte att jag skickade dig.”",
        "”Hovet vill att du presenterar dig. Gör det innan de hör om dig från någon annan.”",
      ],
      mark: "frågade om hovet",
      ask: { label: "Fråga hur man möter hovet", line: "”Hur presenterar man sig för hovet här?”" },
    },
    {
      words: ["jaga", "blod", "hunger", "hungrig"],
      replies: [
        "”Inte här. Gå ner mot kajerna, där är det allmänning. Och ta inte mer än du behöver.”",
        "”Hungrig? Det syns. Kajerna, eller Söderport om du är försiktig.”",
      ],
    },
    {
      words: ["ruth", "sheriff"],
      replies: ["”Ruth är hamnens hund. Hon biter den hovet pekar på. Var inte den.”"],
      mark: "frågade om Ruth",
      ask: { label: "Fråga om sheriffen", line: "”Vad ska man veta om Ruth, sheriffen?”" },
    },
    {
      words: ["kaj 4", "kajen", "viktor"],
      replies: ["”Kaj 4 har haft en dålig månad. Det finns folk där som har sett för mycket.”"],
      minAttitude: 1,
      mark: "frågade om kaj 4",
      ask: {
        label: "Fråga om kaj 4",
        line: "”Vad har hänt vid kaj 4?”",
        needs: "kaj4.viktors-vittnesmal",
      },
    },
  ],
};

export const LEA_NORDIN: NpcProfile = {
  slug: "lea-nordin",
  role: "Lokalreporter på Vinterhamns Tidning som sitter i hörnet på Sista Skiftet och väntar på tips.",
  voice: {
    tone: "Snabb, nyfiken och lite för rak.",
    phrases: ["Det är inte en intervju. Inte än.", "Off the record, då."],
    mannerisms: ["snurrar en penna mellan fingrarna", "skriver något i telefonen utan att titta ner"],
  },
  values: ["Att sanningen kommer ut, även när den är tråkig.", "Att källor skyddas."],
  opinions: ["Hamnbolaget ljuger om nattskiften.", "Polisen bryr sig inte om Kaj 4."],
  goals: ["Få ihop artikeln om reservporten innan redaktören drar in den."],
  memories: ["En källa som slutade svara i telefon för två år sedan."],
  scars: ["Ett avbrutet äktenskap, och en dotter hon ser varannan helg."],
  traits: [
    { text: "Envis", duration: "kronisk" },
    { text: "Rädd för att missa något", duration: "kronisk" },
    { text: "Uppspelt över ett nytt spår", duration: "tillfällig" },
  ],
  inner: {
    want: "Skriva artikeln som ingen annan vågar.",
    need: "Att dottern ska vara stolt över henne.",
    lie: "En bra historia är värd vad den kostar.",
    ghost: "En källa hon skyddade dåligt flyttade från staden. Hon vet inte vart.",
  },
  relations: [
    { npc: "annika-salo", text: "Har försökt intervjua henne två gånger." },
    { npc: "nadja", text: "Tror att Nadja är en vanlig krögare med ovanliga vänner." },
  ],
  presence: [{ place: "sista-skiftet", from: 16, to: 4 }],
  replies: {
    greeting: ["”Lea Nordin, Tidningen. Du ser ut som någon som vet något.”"],
    addressed: [
      "”Intressant. Får jag skriva ner det?”",
      "”Och det vet du hur?”",
      "”Mm. Det stämmer med vad en annan sa.”",
    ],
    question: ["”Bra fråga. Den har jag också ställt. Ingen svarar.”"],
    whisper: ["lutar sig fram så att bara du hör: ”Säg det igen, långsamt.”"],
    warm: ["”Min favoritkälla. Har du något åt mig i natt?”"],
    cold: ["”Jag har redan en källa som ljuger för mig. Tack.”"],
    afraid: [
      "samlar ihop sina saker och säger att hon måste gå",
      "låtsas ringa ett samtal och vänder sig bort",
    ],
    obeys: ["gör det du säger, och skriver sedan ner det, förbryllad, i anteckningsboken"],
    awed: ["glömmer pennan och ser på dig: ”Har vi träffats förut?”"],
    terrified: ["välter sitt glas och är ute genom dörren innan det slutat rulla"],
    resisted: ["rynkar pannan: ”Vad gjorde du nyss? Det kändes som att stå för nära en högtalare.”"],
  },
  topics: [
    {
      words: ["reservporten", "kaj 4", "kajen", "hamnbolaget"],
      replies: [
        "”Någon öppnar reservporten nätter då ingen ska vara där. Kortet som används tillhör en nattchef.”",
        "”Lasten på kaj 4 godkänns för snabbt. Inspektören heter Annika Salo. Prata med henne, hon pratar inte med mig.”",
      ],
      mark: "frågade om reservporten",
      ask: { label: "Fråga om reservporten", line: "”Vad vet du om reservporten vid kaj 4?”" },
    },
    {
      words: ["tidningen", "artikel", "skriva"],
      replies: ["”Jag skriver det redaktören släpper igenom. Det är mindre än hälften av det jag vet.”"],
    },
  ],
};

export const ANNIKA_SALO: NpcProfile = {
  slug: "annika-salo",
  role: "Hamninspektör som godkänner lasten vid kaj 4. Viktors sambo.",
  voice: {
    tone: "Kort, formell och trött.",
    phrases: ["Det står i protokollet.", "Jag har inte tid med det här."],
    mannerisms: ["bläddrar i en pärm med plastfickor", "drar upp dragkedjan på jackan ända upp"],
  },
  values: ["Ordning.", "Att Viktor slipper problem."],
  opinions: ["Hamnbolaget sparar på fel saker.", "Nattskiftet borde ha två inspektörer."],
  goals: ["Få flytta till dagskiftet.", "Hålla Viktor utanför det som hände vid porten."],
  memories: ["Natten hon godkände en container hon inte hade öppnat."],
  scars: ["Ett skriftligt varningsbrev från bolaget i handskfacket."],
  traits: [
    { text: "Plikttrogen", duration: "kronisk" },
    { text: "Rädd för att förlora jobbet", duration: "kronisk" },
    { text: "Arg på Viktor i natt", duration: "tillfällig" },
  ],
  inner: {
    want: "Ett dagskift och en vanlig vardag med Viktor.",
    need: "Att våga säga att hon är rädd.",
    lie: "Det jag inte vet om kan inte skada oss.",
    ghost: "Hennes far tog ansvar för något han inte gjort, och förlorade allt.",
  },
  relations: [
    { npc: "viktor", text: "Sambo. Hon skyddar honom och är arg på honom." },
    { npc: "bo-vik", text: "Hans chef. Hon litar inte på honom." },
  ],
  presence: [{ place: "kaj-4", from: 0, to: 23 }],
  replies: {
    greeting: ["”Annika Salo, hamninspektionen. Du ska inte vara här.”"],
    addressed: [
      "”Har du ärende till kajen?”",
      "”Jag har inte tid med det här.”",
      "”Säg vad du vill, sedan går du.”",
    ],
    question: ["”Det står i protokollet. Protokollet är inte ditt.”"],
    whisper: ["sänker rösten: ”Inte här. Kamerorna har ljud.”"],
    warm: ["”Det är du. Viktor sa att du var schysst. Vad vill du?”"],
    cold: ["”Gå härifrån innan jag ringer vakten.”", "vänder ryggen åt dig och fortsätter skriva"],
    afraid: ["håller pärmen framför sig och backar mot containern", "ser sig om efter vakten"],
    obeys: ["gör det, mekaniskt, som om hon följde ännu en instruktion i pärmen"],
    awed: ["glömmer att hon höll på att skriva: ”Förlåt. Vad sa du?”"],
    terrified: ["tappar pärmen, papperen blåser ut över kajen och hon springer inte efter dem"],
    resisted: ["skakar på huvudet som efter en lång dag: ”Nej. Nej, det tror jag inte.”"],
  },
  topics: [
    {
      words: ["viktor"],
      replies: [
        "”Lämna Viktor utanför det här. Han har sagt det han har sagt.”",
        "”Viktor ser saker han inte borde se. Det är hans problem, inte ditt.”",
      ],
      mark: "frågade om Viktor",
      ask: { label: "Fråga om Viktor", line: "”Hur mår Viktor?”", needs: "kaj4.viktors-vittnesmal" },
    },
    {
      words: ["containern", "lasten", "last", "protokoll"],
      replies: ["”Lasten var godkänd. Alla papper var i ordning. Det är allt jag säger.”"],
      minAttitude: 1,
      mark: "frågade om lasten",
      ask: {
        label: "Fråga om protokollet",
        line: "”Vad står det i protokollet om lasten den natten?”",
        needs: "kaj4.osignerat-protokoll",
      },
    },
    {
      words: ["porten", "reservporten", "kort", "bo vik"],
      replies: ["”Bo Vik har kortet. Fråga honom vem som lånade det.”"],
      mark: "frågade om porten",
    },
  ],
};

export const BO_VIK: NpcProfile = {
  slug: "bo-vik",
  role: "Nattchef vid reservporten. Hans passerkort öppnade porten en natt då han säger att han var hemma.",
  voice: {
    tone: "Joviald och lite för hög.",
    phrases: ["Ingen fara, ingen fara.", "Mellan dig och mig."],
    mannerisms: ["klappar på bröstfickan där kortet borde vara", "skrattar innan han säger något allvarligt"],
  },
  values: ["Att vara omtyckt.", "Att ingen ställer till det."],
  opinions: ["Inspektionen gör för stor sak av allt.", "Facket är det enda som håller bolaget i schack."],
  goals: ["Få tillbaka sitt kort innan någon frågar efter det."],
  memories: [
    "Natten kortet försvann ur jackan efter ett kortparti. En lång man med handskar satt med vid bordet.",
  ],
  scars: ["Spelskulder som ingen på kajen vet om."],
  traits: [
    { text: "Feg under ytan", duration: "kronisk" },
    { text: "Pratsam", duration: "kronisk" },
    { text: "Nervös över kortet", duration: "tillfällig" },
  ],
  inner: {
    want: "Få tillbaka passerkortet innan någon frågar.",
    need: "Att erkänna skulden innan den äter upp honom.",
    lie: "En hand till och jag vinner tillbaka allt.",
    ghost: "Han vann en gång, stort. Det har han betalat för sedan dess.",
  },
  relations: [
    { npc: "annika-salo", text: "Tycker att hon är stel." },
    { npc: "marit-berg", text: "Skyldig henne pengar från fackkassan." },
  ],
  presence: [{ place: "kaj-4", from: 12, to: 2 }],
  replies: {
    greeting: ["”Bo Vik, nattchef! Ingen fara, du ser ut att höra hemma här.”"],
    addressed: [
      "”Ha, ja. Precis.”",
      "”Mellan dig och mig, det är inget att oroa sig för.”",
      "”Säg inget till Annika bara.”",
    ],
    question: ["”Bra fråga! Jag vet inte. Ingen vet nånting här ute.”"],
    whisper: ["viskar tillbaka, för högt: ”Jag har inte sett nånting.”"],
    warm: ["”Kompis! Behöver du något så ordnar jag det.”"],
    cold: ["”Jag har inget att säga till dig.”", "går bort mot grinden utan att se på dig"],
    afraid: ["svettas och fingrar på bröstfickan", "säger att han måste kolla grinden och går fort"],
    obeys: ["gör det, och skrattar nervöst efteråt som om han själv valt det"],
    awed: ["sträcker på sig och säger: ”Vad kan jag hjälpa er med?”"],
    terrified: ["vitnar, mumlar något om kortet och springer mot parkeringen"],
    resisted: ["skrattar för högt: ”Ha! Nej, nej. Jag går inte på sånt.”"],
  },
  topics: [
    {
      words: ["kort", "passerkort", "porten", "reservporten"],
      replies: [
        "”Kortet? Jag har det här. Eller, jag hade det. Ingen fara.”",
        "”Mellan dig och mig: det försvann ur jackan efter ett kortparti. Det satt en lång karl med handskar vid bordet.”",
      ],
      mark: "frågade om kortet",
      ask: { label: "Fråga om passerkortet", line: "”Var är ditt passerkort, Bo?”" },
    },
    {
      words: ["grå rock", "handskar", "mannen", "kortparti"],
      replies: [
        "”Grå rock? Kanske. Han hade handskar fast det var varmt inne. Han förlorade varenda hand och brydde sig inte.”",
      ],
      minAttitude: 1,
      mark: "berättade om mannen med handskarna",
      ask: {
        label: "Fråga om mannen med handskarna",
        line: "”Mannen med handskarna som spelade med dig. Vem var han?”",
        needs: "kaj4.bo-viks-kortparti",
      },
    },
  ],
};

export const TOVE_SVARTE: NpcProfile = {
  slug: "tove-svarte",
  role: "Elysiums väktare. Står vid dörren till trapphallen på Stadsmuseet och skriver i en svart bok.",
  voice: {
    tone: "Långsam, exakt och utan värme.",
    phrases: ["Hovet tar emot.", "Det som sägs här är sagt inför fursten."],
    mannerisms: ["skriver något i den svarta boken", "står helt stilla, länge"],
  },
  values: ["Elysiums frid.", "Att reglerna gäller alla, också de gamla."],
  opinions: ["Härolder är onödiga.", "De nya lär sig bäst av att se någon straffas."],
  goals: ["Att ingen bryter freden under hennes vakt."],
  memories: ["Den enda gången freden bröts, för fyrtio år sedan. Hon var den som stoppade det."],
  scars: ["En arm som inte riktigt läkt sedan dess."],
  traits: [
    { text: "Opartisk", duration: "kronisk" },
    { text: "Kall", duration: "kronisk" },
    { text: "Uppmärksam på de nya i natt", duration: "tillfällig" },
  ],
  inner: {
    want: "Att freden håller under hennes vakt.",
    need: "Att någon står vid hennes sida när den inte gör det.",
    lie: "Regler skyddar bättre än människor.",
    ghost: "Natten armen bröts höll ingen regel, och ingen hjälpte henne.",
  },
  relations: [
    { npc: "agnes-wrede", text: "Lojal mot ämbetet, inte mot personen." },
    { npc: "alva-hed", text: "Tycker att hon pratar för mycket." },
  ],
  presence: [{ place: "stadsmuseet", from: 0, to: 23 }],
  replies: {
    greeting: ["”Tove Svarte. Du står i Elysium. Här skadar ingen någon.”"],
    addressed: [
      "”Noterat.”",
      "”Det som sägs här är sagt inför fursten.”",
      "nickar en gång och skriver något i boken",
    ],
    question: ["”Fråga det du behöver veta. Inte mer.”"],
    whisper: ["”Viskningar i Elysium hörs av fler än du tror.”"],
    warm: ["”Du sköter dig. Det har hovet märkt.”"],
    cold: ["”Du har fått svar. Gå vidare.”", "ser på dig tills du flyttar blicken"],
    afraid: ["står kvar, men handen vilar på boken som på ett vapen"],
    obeys: ["rör sig långsamt och gör det, och skriver sedan något i boken"],
    awed: ["sänker huvudet en aning, det närmaste en bugning hon gör"],
    terrified: ["drar efter andan, och säger sedan mycket lugnt: ”Det där var ett brott mot freden.”"],
    resisted: ["ser på dig utan att blinka: ”Det där skriver jag upp.”"],
  },
  topics: [
    {
      words: ["presentera", "hovet", "fursten", "agnes"],
      replies: [
        "”Den som vill presentera sig skriver sitt namn här. Fursten tar emot när hon vill.”",
        "”Begär presentation hos hovet. Jag ser till att den når rätt bord.”",
      ],
      mark: "frågade om presentationen",
      ask: { label: "Fråga hur man presenterar sig", line: "”Hur presenterar man sig för hovet?”" },
    },
    {
      words: ["regler", "fred", "elysium", "freden"],
      replies: ["”Inget våld, inga förmågor som tvingar någon, inga jakter. Den som bryter det möter mig.”"],
    },
    {
      words: ["granskning", "sheriff", "ruth", "mandat"],
      replies: ["”Den som vill att fursten prövar ett mandat behöver mer än ord. Hon behöver bevis.”"],
      minAttitude: 0,
    },
  ],
};

export const ALVA_HED: NpcProfile = {
  slug: "alva-hed",
  role: "Toreador i röd kappa som vill bli hovets härold.",
  voice: {
    tone: "Varm, teatralisk och fullt medveten om sin publik.",
    phrases: [
      "Älskling, det här är Vinterhamn.",
      "Allt är en föreställning. Frågan är vem som sitter i salongen.",
    ],
    mannerisms: ["drar av sig handsken finger för finger", "skriver i en liten anteckningsbok med guldsnitt"],
  },
  values: ["Skönhet.", "Att bli sedd."],
  opinions: ["Hovet behöver en röst, och den rösten borde vara hennes.", "Tove saknar fantasi."],
  goals: ["Bli härold.", "Samla tjänster från dem som ännu inte vet vad de är värda."],
  memories: ["Hennes sista föreställning som dödlig, på Stora Teatern, kvällen innan hon dog."],
  scars: ["Hon har inte sett sin spegelbild på åttio år och minns inte längre exakt hur hon såg ut."],
  traits: [
    { text: "Fåfäng", duration: "kronisk" },
    { text: "Generös när det lönar sig", duration: "kronisk" },
    { text: "Rastlös inför nästa hovkväll", duration: "tillfällig" },
  ],
  inner: {
    want: "Bli hovets härold.",
    need: "Att någon minns hur hon såg ut.",
    lie: "Den som är skyldig mig kan inte lämna mig.",
    ghost: "Hennes sire lämnade henne i Vinterhamn med en skuld och utan ett adjö.",
  },
  relations: [
    { npc: "nadja", text: "Lämnar visitkort hos henne. Nadja läser dem aldrig." },
    { npc: "tove-svarte", text: "Tycker att Tove saknar fantasi." },
  ],
  presence: [{ place: "stadsmuseet", from: 18, to: 5 }],
  replies: {
    greeting: ["”Alva Hed. Toreador. Och du är den nya alla pratar om, eller borde prata om.”"],
    addressed: [
      "”Underbart. Säg det igen, men med mer känsla.”",
      "”Älskling, det här är Vinterhamn. Ingen säger vad de menar.”",
      "skrattar ljust och lägger handen på din arm",
    ],
    question: ["”En fråga! Jag älskar frågor. Svaren kostar, förstås.”"],
    whisper: ["lutar sig så nära att du känner parfymen: ”Hemligheter är min valuta.”"],
    warm: ["”Min favorit! Kom, stå här i ljuset.”"],
    cold: [
      "”Jag har inte tid. Någon viktigare har just kommit in.”",
      "vänder sig mot någon annan mitt i din mening",
    ],
    afraid: ["håller upp anteckningsboken som en sköld och ler för brett"],
    obeys: ["gör det med en elegans som nästan döljer att hon inte valt det"],
    awed: ["andas in: ”Åh. Där är du ju.” Hon har glömt vad hon skulle säga."],
    terrified: ["drar kappan om sig och försvinner in i trapphallen"],
    resisted: ["ler med bara munnen: ”Inte på mig, älskling. Jag har sett den föreställningen förut.”"],
  },
  topics: [
    {
      words: ["härold", "presentera", "hovet"],
      replies: [
        "”Härolden presenterar de nya. Säg ett ord så står jag bredvid dig nästa gång fursten tar emot. För en tjänst.”",
      ],
      mark: "talade om härolden",
      ask: { label: "Fråga om härolden", line: "”Vad gör en härold vid hovet?”" },
    },
    {
      words: ["tjänst", "skuld", "prestation"],
      replies: ["”En tjänst är inget farligt. Det är bara ett löfte som väntar på rätt tillfälle.”"],
    },
    {
      words: ["toreador", "konst", "teater"],
      replies: ["”Jag stod på Stora Teatern en gång. Sedan dog jag. Recensionerna var lysande.”"],
    },
  ],
};

export const PEOPLE: readonly NpcProfile[] = [NADJA, LEA_NORDIN, ANNIKA_SALO, BO_VIK, TOVE_SVARTE, ALVA_HED];

export function personBySlug(slug: string): NpcProfile | undefined {
  return PEOPLE.find((p) => p.slug === slug);
}
