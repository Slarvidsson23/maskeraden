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
  phone: "mobil",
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
    known: [
      "ser upp och ställer fram ett glas av gammal vana, innan hon minns att du inte dricker sådant längre: ”Kaj 4, elva år, alltid sista skiftet. Och nu det här.” Hon skjuter undan glaset. ”Sätt dig. Vi har mycket att prata om.”",
    ],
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
      words: ["brännmärke", "märket", "branden", "brann"],
      replies: [
        "”Hamnen brann. Jag bar ut två. Mer än så berättar jag inte för någon som just har kommit.”",
        "ser på handen och sedan på dig: ”Den som frågade sist fick inget svar. Du får samma.”",
      ],
      minAttitude: 1,
      mark: "frågade om branden",
      ask: {
        label: "Fråga om brännmärket",
        line: "”Ruth och du. Det där märket på handen. Har det med henne att göra?”",
        needs: "frågade om Ruth",
      },
    },
    {
      words: ["tove", "museet", "stadsmuseet"],
      replies: [
        "”Tove står i dörren till museet varje natt. Hon är rättvis, vilket är värre än snäll.”",
        "”Säg att du kommer från Sista Skiftet så vet hon att du inte är någons hund. Än.”",
      ],
      mark: "frågade om Tove",
      ask: {
        label: "Fråga om Tove på museet",
        line: "”Tove, sa du. Vad ska jag tänka på när jag träffar henne?”",
        needs: "frågade om hovet",
      },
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
  phone: "mobil",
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
      words: ["nattchef", "bo vik", "vems kort"],
      replies: [
        "”Bo Vik. Nattchef, spelar kort på torsdagarna, förlorar för det mesta. Han står vid kaj 4 från tolv på dagen till två på natten.”",
      ],
      mark: "frågade om nattchefen",
      ask: {
        label: "Fråga vems kortet är",
        line: "”Nattchefen, sa du. Vad heter han, och var hittar jag honom?”",
        needs: "frågade om reservporten",
      },
    },
    {
      words: ["tidningen", "artikel", "skriva"],
      replies: ["”Jag skriver det redaktören släpper igenom. Det är mindre än hälften av det jag vet.”"],
    },
  ],
};

export const ANNIKA_SALO: NpcProfile = {
  slug: "annika-salo",
  phone: "mobil",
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
      ask: { label: "Fråga om reservporten", line: "”Vem öppnar reservporten om nätterna?”" },
    },
    {
      words: ["kameror", "kamera", "film", "inspelning"],
      replies: [
        "”Kamerorna vid porten var ur funktion i fyra nätter. Felanmälan gjordes av Bo Vik. Den är inte signerad.”",
      ],
      minAttitude: 1,
      mark: "frågade om kamerorna",
      ask: {
        label: "Fråga om kamerorna vid porten",
        line: "”Kamerorna vid porten. Spelade de in natten då kortet användes?”",
        needs: "frågade om porten",
      },
    },
  ],
};

export const BO_VIK: NpcProfile = {
  slug: "bo-vik",
  phone: "mobil",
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
    known: [
      "skiner upp: ”Det är du! Elva år bredvid mig på kaj 4, och sedan bara borta. Ingen fara, ingen fara. Du hör hemma här, det vet vi båda.” Han sänker rösten. ”Skiftet vid reservporten har inte fått lön. Du vet att jag inte frågar vem som helst.”",
    ],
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
      words: ["kortparti", "torsdag", "spelade", "bordet"],
      replies: [
        "skrattar för högt: ”Torsdagar, i fikarummet vid lagret. Vi var fyra. Han som vann allt hade aldrig varit där förut.”",
      ],
      mark: "frågade om kortpartiet",
      ask: {
        label: "Fråga om kortpartiet",
        line: "”Kortpartiet där kortet försvann. Vilka satt vid bordet?”",
        needs: "frågade om kortet",
      },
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
  phone: "fast",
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
    known: [
      "”Ni har någons ansikte. Jag vet inte vems än, men inte hans sätt att stå.” Tove öppnar boken utan att se ner. ”Er familj har haft en plats vid klanens bord längre än jag har stått vid den här dörren. Ert namn står redan här. Det betyder inte att hovet har tagit emot er.”",
    ],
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
      // ”Kan du skriva mitt namn i boken?” ska också nå hit (Björns speltest 12 december).
      words: [
        "presentera",
        "hovet",
        "fursten",
        "furstinnan",
        "agnes",
        "boken",
        "mitt namn",
        "skriva",
        "skriv",
      ],
      replies: [
        "”Den som vill presentera sig skriver sitt namn här. Fursten tar emot när hon vill.”",
        "”Begär presentation hos hovet. Jag ser till att den når rätt bord.”",
      ],
      mark: "frågade om presentationen",
      ask: { label: "Fråga hur man presenterar sig", line: "”Hur presenterar man sig för hovet?”" },
    },
    {
      words: ["gå i god", "borgen", "alva"],
      replies: [
        "”Den som presenteras behöver någon som går i god för henne. Alva Hed erbjuder sig gärna. Fråga vad det kostar innan du tackar ja.”",
      ],
      mark: "frågade om borgen",
      ask: {
        label: "Fråga vem som går i god",
        line: "”Måste någon gå i god för mig när jag presenteras?”",
        needs: "frågade om presentationen",
      },
    },
    {
      words: ["regler", "fred", "elysium", "freden"],
      replies: ["”Inget våld, inga förmågor som tvingar någon, inga jakter. Den som bryter det möter mig.”"],
      mark: "frågade om freden",
      ask: { label: "Fråga om Elysiums regler", line: "”Vilka regler gäller här i Elysium?”" },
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
  phone: "mobil",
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
    known: [
      "”Städerskan från museet.” Alva ler utan att det når ögonen. ”Du brukade torka golvet under mina favoritmålningar. Nu står du på det i stället. Vi får se vem av oss som trivs bäst med det.”",
    ],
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
      words: ["gengäld", "tjänst", "skuld", "kostar"],
      replies: [
        "”En tjänst. Inte nu, inte i morgon. Den dag jag behöver någon som säger rätt sak vid rätt tillfälle.”",
      ],
      mark: "frågade vad det kostar",
      ask: {
        label: "Fråga vad hennes hjälp kostar",
        line: "”Om du står bredvid mig vid hovet, vad vill du ha i gengäld?”",
        needs: "talade om härolden",
      },
    },
    {
      words: ["toreador", "konst", "teater"],
      replies: ["”Jag stod på Stora Teatern en gång. Sedan dog jag. Recensionerna var lysande.”"],
    },
  ],
};

/**
 * Hovets tre. De finns i staden också när ingen spelledare spelar dem, och svarar den som tilltalar dem. De
 * säger lite: det är hovet som talar, och hovet talar sällan till den som inte är presenterad.
 */
export const AGNES_WREDE: NpcProfile = {
  slug: "agnes-wrede",
  phone: "ingen",
  role: "Vinterhamns furste. Tar emot i Elysium på Stadsmuseet och talar bara när hon har bestämt sig.",
  voice: {
    tone: "Långsam, låg och artig på ett sätt som gör det svårt att andas.",
    phrases: ["Vi får se.", "Det har jag redan hört."],
    mannerisms: [
      "vrider på ringen av is utan att se på den",
      "låter tystnaden stå kvar en sekund för länge innan hon svarar",
    ],
  },
  values: ["Att Maskeraden håller.", "Att ingen talar om henne i hennes egen domän."],
  opinions: ["Anarkerna i hamnen är ett väder som går över.", "Toreador är användbara så länge de är roade."],
  goals: ["Hålla staden lugn till våren.", "Veta vem Tremere skickar innan de själva vet det."],
  memories: ["Vintern då isen låg ända till Fyrskäret och staden var hennes för första gången."],
  scars: ["Hon tål inte eld i rummet. Ljusen i stora salen är elektriska."],
  traits: [
    { text: "Kall och uppmärksam", duration: "kronisk" },
    { text: "Otålig med den som inte är presenterad", duration: "kronisk" },
    { text: "Upptagen av något som hänt i hamnen", duration: "tillfällig" },
  ],
  inner: {
    want: "Att staden förblir hennes.",
    need: "Att någon vågar säga emot henne och blir kvar.",
    lie: "Den som visar värme har redan förlorat.",
    ghost: "Hennes egen sire var varm. Det var så hon kunde ta hans plats.",
  },
  relations: [
    { npc: "carl-holm", text: "Hennes röst när hon inte vill använda sin egen." },
    { npc: "ruth", text: "Ett verktyg hon inte riktigt litar på." },
    { npc: "tove-svarte", text: "Den enda hon låter stå med ryggen mot sig." },
  ],
  presence: [{ place: "stadsmuseet", from: 21, to: 1 }],
  replies: {
    known: [
      "”Jag kände er sire. Han betalade sina skulder i tid och klagade aldrig på räntan.” Fursten ser på dig en stund. ”Ni har mer att leva upp till än de flesta som står där. Presentera er, så ser vi om ni gör det.”",
    ],
    greeting: [
      "”Ni är ny i Vinterhamn. Har ni presenterat er? Nej. Då vet ni vad ni ska göra.”",
      "ser på dig länge nog för att du ska förstå att du har blivit sedd, och nickar sedan mot seneschalen",
    ],
    addressed: [
      "”Tala med Carl. Han för protokollet.”",
      "”Vi får se.”",
      "”Det har jag redan hört. Från någon som sa det bättre.”",
    ],
    question: ["”Den frågan ställer man inte till fursten. Man ställer den till hovet, i ordning.”"],
    whisper: ["”I min stad viskar man inte i Elysium. Säg det högt, eller inte alls.”"],
    warm: ["”Ni igen. Bra. Jag minns de som håller vad de lovar.”"],
    cold: ["vänder sig till någon annan, som om du redan hade gått", "”Ni har tagit nog av min tid.”"],
    afraid: ["blir alldeles stilla, och rummet blir det med henne"],
    obeys: ["gör det, och du förstår i samma ögonblick att hon kommer att minnas det i hundra år"],
    awed: ["ler för första gången i kväll, kort: ”Intressant.”"],
    terrified: ["reser sig, och hela salen reser sig med henne. Ingen ser på dig längre."],
    resisted: ["”Försök inte det där i min närvaro igen.” Det är inte en varning. Det är en dom."],
  },
  topics: [
    {
      words: ["presentera", "presentation", "gästpass"],
      replies: [
        "”Begär presentation hos seneschalen. Härolden står vid er sida. Jag tar emot när jag tar emot.”",
      ],
      mark: "frågade fursten om presentationen",
      ask: { label: "Fråga om presentationen", line: "”Hur blir man presenterad för er, furstinna?”" },
    },
    {
      words: ["kaj 4", "hamnen", "grå rock"],
      replies: ["”Hamnen är sheriffens sak. Har ni något att säga om den, säg det vid hovet, med bevis.”"],
      minAttitude: 1,
      mark: "talade med fursten om hamnen",
      ask: {
        label: "Tala om kaj 4",
        line: "”Det som hände vid kaj 4, furstinna. Jag vet mer än det som står i tidningen.”",
        needs: "kaj4.viktors-vittnesmal",
      },
    },
  ],
};

export const CARL_HOLM: NpcProfile = {
  slug: "carl-holm",
  phone: "fast",
  role: "Seneschalen. För hovets protokoll och bestämmer i praktiken vem som kommer fram till fursten.",
  voice: {
    tone: "Exakt och vänlig, som en tjänsteman som aldrig har gett någon något gratis.",
    phrases: ["Jag antecknar det.", "I ordning, tack."],
    mannerisms: ["skriver något i anteckningsboken innan du har talat färdigt", "putsar pincenén"],
  },
  values: ["Ordning i protokollet.", "Att varje tjänst bokförs."],
  opinions: ["Fursten är för tålmodig med hamnen.", "Alva Hed vill bli härold av fel skäl."],
  goals: ["Att protokollet är det enda som minns hur saker gick till.", "Att bli oumbärlig."],
  memories: ["Natten han skrev det första protokollet i Vinterhamn, för hand, med blod som bläck."],
  scars: ["Han har aldrig blivit tilltalad vid förnamn av fursten."],
  traits: [
    { text: "Noggrann", duration: "kronisk" },
    { text: "Nyfiken på nya namn", duration: "kronisk" },
    { text: "Trött på ärenden från hamnen", duration: "tillfällig" },
  ],
  inner: {
    want: "Att allt som händer går genom honom.",
    need: "Att bli tackad.",
    lie: "Den som för boken äger historien.",
    ghost: "Hans eget namn ströks ur ett protokoll en gång. Han vet hur lätt det går.",
  },
  relations: [
    { npc: "agnes-wrede", text: "Tjänar henne. Väntar på att hon ska märka det." },
    { npc: "alva-hed", text: "Misstror henne och bokför allt hon lovar." },
  ],
  presence: [{ place: "stadsmuseet", from: 20, to: 4 }],
  replies: {
    known: [
      "slår upp en sida som redan har ditt namn överst: ”Jag skrev in er för länge sedan, när ni städade här om nätterna och tittade på fel målningar. Nu får ni titta på rätt.”",
    ],
    greeting: [
      "”Carl Holm, seneschal. Namn, klan och vem som tog emot er i staden. I den ordningen.”",
      "slår upp en ny sida i anteckningsboken: ”Ni är ny. Jag antecknar det.”",
    ],
    addressed: ["”Jag antecknar det.”", "”Har ni ett ärende, eller bara en åsikt?”", "”I ordning, tack.”"],
    question: [
      "”Det står i protokollet. Protokollet läses vid hovet.”",
      "”Fråga mig igen när ni är presenterad.”",
    ],
    whisper: ["sänker rösten lika mycket som du: ”Det jag hör i förtroende antecknar jag i en annan bok.”"],
    warm: ["”Ah. Ni. Ert ärende ligger överst.”"],
    cold: ["”Ert ärende får vänta.”", "skriver något och ser inte upp igen"],
    afraid: ["håller anteckningsboken mot bröstet och tar ett steg mot fursten"],
    obeys: ["gör det, och antecknar efteråt, med darrande hand, vad han just gjorde"],
    awed: ["tappar pennan och tar inte upp den"],
    terrified: ["backar in i trapphallen och ropar efter Tove"],
    resisted: ["”Det där antecknar jag också.”"],
  },
  topics: [
    {
      words: ["ärende", "protokoll", "hovet", "sammanträde"],
      replies: [
        "”Ärenden läggs fram vid hovet, i Trapphallen. Den som har bevis går först. Den som har vittnen går före den.”",
      ],
      mark: "frågade seneschalen om hovet",
      ask: {
        label: "Fråga hur man lägger fram ett ärende",
        line: "”Hur lägger man fram ett ärende för hovet?”",
      },
    },
    {
      words: ["ämbete", "härold", "val", "stöd"],
      replies: [
        "”Ämbeten tillsätts av fursten, på förslag. Förslagen väger efter hur många som står bakom dem. Jag räknar.”",
      ],
      mark: "frågade seneschalen om ämbetena",
      ask: {
        label: "Fråga om ämbetena",
        line: "”Hur blir man härold, eller något annat, vid det här hovet?”",
        needs: "frågade seneschalen om hovet",
      },
    },
  ],
};

export const RUTH: NpcProfile = {
  slug: "ruth",
  phone: "mobil",
  role: "Sheriffen, hamnens hund. Biter den hovet pekar på och går kajerna om nätterna.",
  voice: {
    tone: "Kort och rak. Hon slösar inte ord på någon hon inte måste.",
    phrases: ["Säg det en gång.", "Jag har sett dig."],
    mannerisms: [
      "står med ryggen mot containern så att ingen kommer bakom henne",
      "drar upp axlarna mot blåsten",
    ],
  },
  values: [
    "Att lagarna gäller lika för alla, också för de rika.",
    "Att hamnens folk inte blir mat för hovet.",
  ],
  opinions: ["Fursten bryr sig om hamnen när det syns.", "Nadja borde ha slutat vara arg för länge sedan."],
  goals: ["Hitta mannen i grå rock.", "Hålla kaj 4 utanför tidningen."],
  memories: [
    "Hon var stuveriarbetare när hon dog. Hon känner fortfarande igen ljudet av en vinsch som går fel.",
  ],
  scars: ["Ett ärr över näsryggen från den natt hamnen brann."],
  traits: [
    { text: "Misstänksam", duration: "kronisk" },
    { text: "Lojal mot hamnens folk", duration: "kronisk" },
    { text: "Arg över kaj 4", duration: "tillfällig" },
  ],
  inner: {
    want: "Att lagen är hennes, inte furstens.",
    need: "Att Nadja förlåter henne.",
    lie: "Om jag bara gör jobbet behöver jag inte välja sida.",
    ghost: "Natten hamnen brann valde hon order framför Nadja.",
  },
  relations: [
    { npc: "nadja", text: "Gammal skuld. De ser inte på varandra." },
    { npc: "agnes-wrede", text: "Gör jobbet åt henne. Gillar henne inte." },
    { npc: "annika-salo", text: "Vet att inspektören vet mer än hon säger." },
  ],
  presence: [{ place: "kaj-4", from: 23, to: 3 }],
  replies: {
    known: [
      "”Jag har sett dig på kajerna. Du var en av dem som inte gick hem när strejken sprack.” Ruth ser på dig länge. ”Det var innan. Nu är du en av oss, och det är min kaj. Säg vad du gör här.”",
    ],
    greeting: ["”Sheriffen. Du är ny. Vad gör du vid min kaj?”", "”Jag har sett dig. Säg vem du är.”"],
    addressed: ["”Säg det en gång.”", "”Och?”", "”Om det inte är viktigt kan det vänta.”"],
    question: ["”Jag ställer frågorna här.”", "”Kanske. Om du har något att ge tillbaka.”"],
    whisper: ["lutar sig närmare, utan att släppa dig med blicken: ”Säg det, då.”"],
    warm: ["”Du igen. Bra. Har du något åt mig?”"],
    cold: ["”Gå. Innan jag hittar ett skäl.”", "vänder sig mot vattnet och svarar inte"],
    afraid: ["tar ett steg bakåt, och sedan, sakta, ett steg framåt igen"],
    obeys: ["gör det med käken hårt sammanbiten, och du vet att hon kommer att leta efter dig i morgon"],
    awed: ["blinkar: ”Vem fan är du?”"],
    terrified: ["drar sig undan längs kajen, men du hör henne ringa någon innan hon är utom hörhåll"],
    resisted: ["”Försöker du det där på sheriffen? Det antecknar jag åt hovet.”"],
  },
  topics: [
    {
      words: ["grå rock", "mannen", "handskar"],
      replies: ["”Han tog den tidiga färjan. Vet du vem som betalade honom vill jag veta det. Före hovet.”"],
      minAttitude: 0,
      mark: "talade med sheriffen om grå rocken",
      ask: { label: "Fråga om mannen i grå rock", line: "”Mannen i grå rock. Vet du vart han tog vägen?”" },
    },
    {
      words: ["nadja", "branden", "brann", "märket"],
      replies: [
        "”Det är mellan henne och mig. Fråga inte igen.”",
        "ser bort mot vattnet länge: ”Jag hade order. Hon hade folk. En av oss hade fel.”",
      ],
      minAttitude: 1,
      mark: "frågade sheriffen om Nadja",
      ask: {
        label: "Fråga om Nadja och branden",
        line: "”Nadja har ett märke på handen. Var du där den natten hamnen brann?”",
        needs: "talade med sheriffen om grå rocken",
      },
    },
  ],
};

export const PEOPLE: readonly NpcProfile[] = [
  NADJA,
  LEA_NORDIN,
  ANNIKA_SALO,
  BO_VIK,
  TOVE_SVARTE,
  ALVA_HED,
  AGNES_WREDE,
  CARL_HOLM,
  RUTH,
];

export function personBySlug(slug: string): NpcProfile | undefined {
  return PEOPLE.find((p) => p.slug === slug);
}
