/**
 * Personregistret i Giovannikrönikan (spelarens feedback 13 december): när rollen möter en person första gången
 * beskrivs hon med drag som går att minnas. Varje nytt möte lägger till en mening om vad personen vill, vad hon
 * döljer eller vad hon har blivit. Det rollen vet sparas och syns i Människorna och när muspekaren vilar på namnet.
 *
 * Ett möte är en berättelse där personen står i scenen (present) eller nämns vid namn i en nod rollen har varit i.
 * Tre noder i samma berättelse räknas som två möten: rollen har haft tid att se henne. Nivån är antalet möten, högst
 * antalet steg.
 *
 * Personen kan heta samma sak i olika delar (Paul 1444 och Paul DiCarlo 1972), därför har varje post sina delar.
 * Ett första steg kan skilja sig beroende på var rollen först möter henne (Marianna vid middagen 1444, eller i
 * Svarta klostret för den som börjar i del II).
 *
 * Egna beskrivningar, inga citat.
 */
export type Del = 1 | 2 | 3 | 4;

export interface Person {
  /** Namnet i registret. */
  namn: string;
  /** Orden som känns igen i texten. Det första är det som oftast står där. */
  ord: readonly string[];
  /** Delarna där personen finns. */
  delar: readonly Del[];
  /** Ett, två eller tre steg: hur hon ser ut, vad hon vill, vad hon döljer. */
  steg: readonly string[];
  /** Ett annat första steg när rollen möter henne första gången i en viss del. */
  forst?: Partial<Record<Del, string>>;
  /**
   * Berättelser där hon är med fast hon inte står i någon nods present-lista (gästerna och värdarna vid middagen).
   * Annars räknas ett namn i texten som ett möte bara i berättelser där hon står i scenen någon gång: att höra
   * talas om Hardestadt vid middagen är inte att möta honom.
   */
  med?: readonly string[];
}

const P = (
  namn: string,
  ord: readonly string[],
  delar: readonly Del[],
  steg: readonly string[],
  forst?: Partial<Record<Del, string>>,
  med?: readonly string[],
): Person => ({ namn, ord, delar, steg, ...(forst ? { forst } : {}), ...(med ? { med } : {}) });

/** Berättelser där personen är med fast hon inte står i någon present-lista. */
const MED: Record<string, readonly string[]> = {
  Marianna: ["middagen"],
  "Claudius Giovanni": ["middagen"],
  "Riddar Lothar": ["middagen"],
  Roderigo: ["middagen"],
  Violetta: ["middagen"],
};

const PERSONER_UTAN_MED: readonly Person[] = [
  // ---------- Del I: Röda lammet och borgen ----------
  P(
    "Sigismund",
    ["Sigismund "],
    [1],
    [
      "Värden på Röda lammet: rund om magen, mjölig om händerna, med en stor nyckelknippa som slår mot låret när han går. Han ber om ursäkt för allt, också för elden.",
      "Han har gjort det här förut. Han vet att gästerna inte kommer tillbaka, och han ger dem bättre soppa för det.",
    ],
  ),
  P(
    "Synovea",
    ["Synovea"],
    [1],
    [
      "En flicka med smutsiga fötter och en bukett vildblommor plockade i mörkret. Hon räknar folk med läpparna, och hon blir aldrig erbjuden en plats vid elden.",
      "Hon räknade till tretton och var rädd för talet. Ingen annan i rummet tänkte på det.",
      "Flickan på Röda lammet och den gamla kvinnan i Hardestadts källare har samma blinkning. Durga Syn bär många ansikten, och ett av dem plockade blommor åt dig.",
    ],
  ),
  P(
    "Paul",
    ["Paul"],
    [1],
    [
      "En soldat med ett spjutsår i låret som drar när han står still. Han håller hatten i båda händerna som om den vore det sista han äger.",
      "Han stred under Hunyadi och vill bara ha ett golv att sova på och en dörr att vakta. Han lovar lite och håller det.",
      "Han korsar sig när han ser vad du har blivit, men han går inte. Det är mer än de flesta skulle ha gjort.",
    ],
  ),
  P(
    "Broder Clement",
    ["Clement"],
    [1],
    [
      "En munk vars kåpa luktar av vägdamm och gammal rädsla. Han lutar sig för nära när han talar och tittar mot dörren hela tiden.",
      "Han kom för att varna, och ingen lyssnade. Han visste mer om din värd än någon annan i rummet.",
    ],
  ),
  P(
    "Marianna",
    ["Marianna"],
    [1, 2, 3, 4],
    [
      "En smal ung kvinna med långt rött hår som hon fäster upp med en enda nål. Hon reser med en sjuk farbror och ser sig om i rummet som om hon räknade utgångar.",
      "Hon överlever det som inte går att överleva, och hon gör det utan att be om hjälp. Det gör henne svår att lita på och svår att lämna.",
      "Hon jagar texten som Claudius jagar, men inte för att använda den. Hon vill att den ska sluta finnas, och hon har ingen aning om vad det kommer att kosta henne.",
      "Hon har burit samma fråga i fem hundra år: om det går att vara skapad av någon som Claudius och ändå vara sin egen.",
    ],
    {
      2: "En smal kvinna i en enkel svart klänning, med rött hår uppsatt från ansiktet. Hon tittar upp när du kommer in, orolig, och hennes händer ligger stilla på bordet som om hon tvingade dem till det.",
    },
  ),
  P(
    "Ilona",
    ["Ilona"],
    [1],
    [
      "Vävardottern som skrattar för högt och äter för fort. Hon har en sticka i håret och tjocka fingrar av arbete.",
      "Hon kom för maten och stannade för att någon var vänlig mot henne. Det är så folk som hon dör.",
    ],
  ),
  P(
    "Mircea",
    ["Mircea"],
    [1],
    [
      "Hästhandlaren med gröna fläckar på stövlarna. Han har sålt till Giovanni förut och tror att det gör honom trygg.",
    ],
  ),
  P(
    "Hedvig",
    ["Hedvig"],
    [1],
    ["Färgerskan med händer som är blå upp till handlederna. Hon håller dem i knät, som om de kunde smitta."],
  ),
  P(
    "Lorenzo",
    ["Lorenzo"],
    [1],
    [
      "En glasmålare från Venedig med ett skissblock under armen. Han tittar på fönstren innan han tittar på människorna.",
    ],
  ),
  P(
    "Riddar Lothar",
    ["Lothar"],
    [1],
    [
      "Herrens förvaltare: ett ärr över kinden som drar mungipan uppåt, ett träkors om halsen och två soldater bakom sig. Han säger aldrig ett ord mer än han behöver.",
      "Det var han som valde ut er tretton. Han har ett öga för vem som inte kommer att saknas.",
    ],
  ),
  P(
    "Roderigo",
    ["Roderigo"],
    [1],
    [
      "Kusken med de breda axlarna, som bänder upp luckorna så att ljuset kommer in och saktar in över varje grop. Han ser på vägen, inte på er.",
      "Han kör vagnen åt Giovanni och rider under Hardestadts ros. Han tjänar två herrar och berättar inte för någon av dem vem han tjänar mest.",
      "Han ber om ursäkt med händerna, inte med munnen. Det du gjorde för honom minns han.",
    ],
  ),
  P(
    "Claudius Giovanni",
    ["Claudius"],
    [1, 2, 3, 4],
    [
      "En kort, satt man med en dödskalle i guld om halsen och ett leende som sitter kvar när ögonen slutar le. Han talar om samtal som om de vore vin.",
      "Han har bjudit er hit för att äta er, och han vill att ni ska tycka om honom först. Han vill ha något av Cappadocius som ingen ger frivilligt.",
      "Han dog inte vid klostret. Han väntade i århundraden på att en text skulle ge honom tillbaka det han förlorade där.",
    ],
  ),
  P(
    "Lady Jadviga Almanov",
    ["Jadviga"],
    [1],
    [
      "Svart från hals till fot, med en hållning som får rummet att luta åt henne. Hon frågar om din börd innan hon frågar om ditt namn.",
      "Hon vill se om du kan befalla, och hon testar det med blod och bröd. Den som tvekar har hon redan glömt.",
    ],
  ),
  P(
    "Lord Casmir",
    ["Casmir"],
    [1],
    [
      "Ett stort vitt skägg, svart dräkt med silvertråd och ögon som inte blinkar. Han förklarar allt långsamt, som för ett barn.",
    ],
  ),
  P(
    "Lady Dimitra",
    ["Dimitra"],
    [1],
    [
      "Hon luktar häst och tallkåda och har lera på klänningsfållen. Hon tystnar mitt i meningar, som en jägare som hör något i skogen.",
    ],
  ),
  P(
    "Marchettus",
    ["Marchettus"],
    [1],
    [
      "En riddare i sliten men välsmord rustning, med rostrött skägg. Han säger farliga saker högt för att se vem som skrattar.",
    ],
  ),
  P(
    "Lady Theophana",
    ["Theophana"],
    [1],
    [
      "Lång och smal, med hår till midjan och vissnade blommor instuckna i det. Hennes klänning var vacker en gång. Hennes pupiller vidgas när hon ser på dig.",
    ],
  ),
  P(
    "Sir Wenceslas",
    ["Wenceslas"],
    [1],
    [
      "Kunglig purpur, en fjäderprydd mössa och så många juveler att han klirrar. Han tar ditt ansikte i händerna som om han redan ägde det.",
    ],
  ),
  P(
    "Violetta",
    ["Violetta"],
    [1, 2, 3],
    [
      "En gestalt i en grå spetälskekappa och en läderskor till mask, med sårskorpor kring ögonhålen. Hon talar om skönhet som om den luktade illa.",
      "Ansiktet hon visar är ett val. Under det finns något hon inte låter någon se, och hon dömer andra med samma blick hon vänder mot sig själv.",
      "Hon blev en av dem som dömer över alla odöda. Hon glömmer ingen som har sett henne som hon är.",
    ],
    {
      2: "En kvinna i lila efter senaste modet från Paris, spansk, med ögon som verkligen är violetta. Hon är en av de vackraste du har sett, och hon vet exakt hur länge du har tittat.",
    },
  ),
  P(
    "Hardestadt",
    ["Hardestadt"],
    [1, 2],
    [
      "Herren i borgen ovanför passet: lång, kal, med händer som vilar på stolsarmarna som på en tron. Han låter uttråkad, och det är farligare än ilska.",
      "Han bygger något större än sin borg: en ordning där alla odöda lyder samma lag. Ni är ett medel, inte ett mål.",
      "Han minns varje löfte han har fått och varje han har gett, och han skiljer på dem.",
    ],
  ),
  P(
    "Mästarinnan Fanchon",
    ["Fanchon"],
    [1, 2],
    [
      "Hon antecknar med en fjäderpenna medan andra grälar, och hennes bläck torkar aldrig på fingrarna.",
      "Hon vill hellre äga er än förinta er. Hon kallar det klokhet, och hon har rätt oftare än hon borde.",
    ],
  ),
  P(
    "Josef von Bauren",
    ["Josef"],
    [1, 2],
    [
      "Ringar på varje finger och en röst som aldrig höjs. Han håller med den som talade sist.",
      "Två hundra år senare bär han munkkåpa och ser trött ut, som om det han byggde blev mindre än han tänkt sig.",
    ],
  ),
  P(
    "Rafael de Corazón",
    ["Rafael"],
    [1, 2],
    [
      "En vacker röst och vackra händer. Han talar om att människorna aldrig får veta, och han menar det.",
      "Han tror på det han säger. Det gör honom mer obeveklig än de andra.",
    ],
  ),
  P(
    "Milov Petrenkov",
    ["Milov"],
    [1, 2],
    [
      "Han visar tänderna när han ler och ler när han vill se någon brinna. Tiden har inte gjort honom mildare.",
    ],
  ),
  P(
    "Camilla",
    ["Camilla"],
    [1, 2],
    [
      "Hon byter sida i grälet två gånger och skrattar varje gång, i en vit särk som om hon just stigit ur sängen.",
      "Hennes skratt är det enda ärliga i rummet. Hon vet hur länge det här kommer att pågå, och det roar henne inte alls.",
    ],
  ),
  P(
    "Adana de Sforza",
    ["Adana"],
    [1, 2],
    [
      "Hon säger ingenting medan de andra grälar. Hennes ögon flyttar sig mellan er som om hon skrev upp något.",
      "Hon hade skrivit upp allt. Två hundra år senare räknar hon upp var du har bott, och med vem, utan att missa en enda gång.",
    ],
  ),
  P(
    "Durga Syn",
    ["Durga"],
    [1, 3],
    [
      "En gammal kvinna i hörnet med en tiggarskål, som muttrar på ett språk du inte förstår och smakar på ditt blod med en nagel.",
      "Grundarna låter henne tala, och det gör ingen annan. Hon blinkade åt dig, så kort att ingen annan såg det.",
      "Hon ser framåt i tiden som andra ser över en åker. Det hon såg 1444 har hon väntat på i fyra hundra år.",
    ],
  ),
  P(
    "Japheth",
    ["Japheth"],
    [1],
    [
      "En gammal Cappadocier i munkkåpa som sitter stilla i timmar. När han talar gör han det som om varje ord kostade honom något.",
      "Han har redan förlåtit Claudius. Det är hans svaghet och han vet om den.",
    ],
  ),
  P(
    "Augustus Giovanni",
    ["Augustus"],
    [1, 4],
    [
      "En hårdhänt gammal vampyr med en förvriden högerarm som han håller mot bröstet. Han ser på sin skapare som en köpman ser på ett lager.",
      "Han tog Cappadocius blod och blev det han ville bli. Fem hundra år senare ger han fortfarande tillstånd att döda.",
    ],
  ),
  P(
    "Cappadocius",
    ["Cappadocius"],
    [1, 4],
    [
      "Han lyser. Bröstkorgen är som glas, och vreden i honom driver alla bakåt. Han säger att hans blod inte är hans att ge.",
      "Han dog inte helt. Han väntar i stormen bakom döden, och han talar till den som är dum nog att lyssna.",
    ],
  ),
  // ---------- Del II: Rom, Schweiz och London ----------
  P(
    "Alfonse D'Sarcina",
    ["Alfonse"],
    [2],
    [
      "Bokhandlaren bakom disken: fetlagd, med svart lockigt skägg och pockmärkt ansikte, i holländska kläder han tror gör honom värdig. Han säljer under disken det som får köpare brända.",
    ],
  ),
  P(
    "Sigismundo",
    ["Sigismundo"],
    [2],
    [
      "Bokhandlarens brorson, en liten pojke med svärta på fingrarna som sätter typ fel och vet om det.",
      "Efter natten i tryckeriet talar han ibland med en gammal mans röst.",
    ],
  ),
  P(
    "Tomas Frascatore",
    ["Frascatore", "Tomas"],
    [2],
    [
      "Värden på De tre lejonen, en björn till karl med svart lockigt skägg. Inga vapen dras i hans krog, och han har två laddade pistoler under disken för att hålla det så.",
    ],
  ),
  P(
    "Toby Entwhistle",
    ["Toby"],
    [2],
    [
      "En engelsk legoknekt som ser hoppfullt ner i sin mugg tills någon fyller den. Han ryser när Schweiz kommer på tal.",
    ],
  ),
  P(
    "Adonijah ben Reuven",
    ["Adonijah"],
    [2],
    [
      "En lärd i judiska kvarteret med lera under naglarna och ett rum fullt av lertavlor. Han räknar innan han svarar.",
    ],
  ),
  P(
    "Mario Giovanni",
    ["Mario"],
    [2],
    [
      "Ung till utseendet, svarthårig och slätrakad, i svarta handskar och kläder vars dyrhet syns i snittet, inte i glansen. Han ber om ursäkt för sin kusin.",
      "Han är artig för att det lönar sig, och han lönar sig själv bäst av alla.",
    ],
  ),
  P(
    "Bernini",
    ["Bernini"],
    [2],
    [
      "Familjens faktor vid Tibern: kort, kraftig, svartskäggig med genomträngande blå ögon, och beväpnad både med pistoler och kniv. Han vrålar order från toppen av ett lass.",
    ],
  ),
  P(
    "Ambrogino Giovanni",
    ["Ambrogino"],
    [2, 3],
    [
      "Familjens svarta får, som sällan syns när det gäller affärer. Andra talar om honom oftare än han talar själv.",
      "Han jagar samma text som du, och han gör det åt någon som han inte nämner.",
      "Två hundra år senare står han i en krypta och läser runor högt, och han har för första gången på länge något att förlora.",
    ],
  ),
  P(
    "Dieter Frankel",
    ["Dieter"],
    [2],
    [
      "En brunnskarl i Basel med en bricka på rocken. Han vet var de odöda sitter och vill inte bli inblandad.",
    ],
  ),
  P(
    "Manfred von Schorr",
    ["Manfred"],
    [2],
    [
      "Lång och mager, med ett trött skäggigt ansikte och ryggen mot väggen. Tre ur hans hov ställer sig i vägen tills du sagt ditt ärende.",
    ],
  ),
  P(
    "Lady Meridie de Chancie",
    ["Meridie"],
    [2],
    [
      "En kvinna i lång grön kappa med gröna ögon, som väntade er innan ni kom. Hon låter de andra gå in först.",
      "Hon är inte Sabbat, men hon håller deras hus. Hon vill att deras krig ska ta slut innan det äter upp dem.",
    ],
  ),
  P(
    "Lord Alexandre",
    ["Alexandre"],
    [2],
    [
      "Nattblått och en hållning som säger att världen är ett schackbräde. Han förklarar sektens behov som om han förklarade väder.",
    ],
  ),
  P(
    "Master Frazier",
    ["Frazier"],
    [2],
    [
      "En väldig man med grått lockigt skägg som stoppar ett finger i boken innan han tittar upp. Han ogillar nästan alla, högt.",
    ],
  ),
  P(
    "Lady Melisande",
    ["Melisande"],
    [2],
    [
      "Hon slår upp en solfjäder och ser på dig över kanten. Hennes leende säger att du snart ska få se något.",
    ],
  ),
  P(
    "Intisar",
    ["Intisar"],
    [2],
    [
      "Hon reser sig långsamt från kuddarna, och hennes skugga verkar komma efter henne. Hon är inte Sabbat, och alla vet det.",
    ],
  ),
  P(
    "Veradis",
    ["Veradis"],
    [2],
    ["Han glider fram ur skuggorna bakom Intisar med ett ansikte som inte röjer något alls."],
  ),
  P(
    "Theron",
    ["Theron"],
    [2],
    [
      "Han kommer in som en storm, kastar sig baklänges på en stol och stirrar med utstående ögon. Han frågar vilka dårarna är, och han menar dig.",
    ],
  ),
  P(
    "Julian Sanders",
    ["Julian"],
    [2],
    [
      "Han kysser handen på närmaste dam innan han har tagit av sig kappan. Charmen är verklig, och den är ett vapen.",
      "Han minns vem som drack ur samma skål som han. Den skulden glömmer han inte.",
    ],
  ),
  P(
    "Vadislava",
    ["Vadislava"],
    [2],
    ["Hon stannar i dörröppningen med ögon som flinta och ser vem som rör sig först."],
  ),
  P(
    "Haakon",
    ["Haakon"],
    [2],
    [
      "En jägare i bondkläder med jord under naglarna. Han tror att odjuret är släkt med djuren och talar till det som till en hund.",
    ],
  ),
  P(
    "Lord Mendel",
    ["Mendel"],
    [2],
    [
      "En man i slitna dräkter bakom en pulpet, med ljus som svävar runt honom som eldflugor. Han är pratsam när han har någon värd att prata med.",
    ],
  ),
  P(
    "Mateusz Gryzbowsky",
    ["Mateusz"],
    [2],
    [
      "En Nosferatu i ett lånat ansikte: en medelålders man med helskägg som inte riktigt sitter. Han säljer ingenting billigt.",
    ],
  ),
  P(
    "Kapten Burr",
    ["Burr"],
    [2],
    [
      "En jovialisk ghoul med grå ögon och gråsprängt skägg, i mörkblå rock med silverkant. Han svär färgstarkt och fantasifullt mot dimman.",
    ],
  ),
  P(
    "Lester Vance",
    ["Vance"],
    [2],
    [
      "En ung man med jordgubbsblont hår, bleka fräknar och glasögon, med en bok i handen och kläder i havets färger.",
      "Han är inte den lärde han säger. Han reser för någon som vill att du kommer fram till London.",
    ],
  ),
  P(
    "Gretchen",
    ["Gretchen"],
    [2],
    ["Vances ghoul, som ställer stövlarna i rad och lindar tyg om ena paret så att ingen hör när hon går."],
  ),
  P("Iago", ["Iago"], [2], ["Vances andra ghoul, tyst och stark, som bär bagage som om det vore lätt."]),
  P(
    "Charles Robin",
    ["Charles Robin"],
    [2],
    ["Värden på Rosewood, en sömnig man som bestämmer sig för vem du är efter dina kläder."],
  ),
  P(
    "Joseph Gaiman",
    ["Gaiman"],
    [2, 3],
    [
      "En ung Ventrue som väntar på någon som inte kommer, och frågar dig var han är.",
      "Han vill bli någon i London, och han vet att det kräver vänner som minns honom.",
    ],
  ),
  P(
    "Prins Mithras",
    ["Mithras"],
    [2, 3],
    [
      "Medellång, med en krigares kropp, mörkt hår och leriga stövlar till jaktuniformen. Han ser på dig utan att blinka.",
      "Han har styrt London i århundraden och tänker fortsätta. Han glömmer inte den som gör honom en tjänst, och inte heller den som tar en.",
    ],
  ),
  P(
    "Valerius",
    ["Valerius"],
    [2, 3],
    [
      "Rödhårig, med kortklippt skägg och en röst som är van att befalla soldater. Han kallar artighet för tillgjordhet och menar det.",
      "Två hundra år senare är han prinsens röst i London när prinsen är borta, och han vet hur lite det betyder.",
    ],
  ),
  P(
    "Geoffrey Leigh",
    ["Leigh"],
    [2, 3],
    [
      "Lång och muskulös som ett kattdjur före språnget, i slitna reskläder med blod på skjortan.",
      "Han är prinsens jägare och föredrar en rak jakt framför allt annat. Han jagar inte för att döda, utan för att vinna.",
    ],
  ),
  P(
    "Rose",
    ["Rose"],
    [2],
    [
      "En ung kvinna i en tjänsteklänning som inte passar henne. Hon ser nedslagen ut och håller händerna stilla i förklädet.",
      "Hon klarar mer än någon tror. Hon vet namnen på alla i sin gränd och vem som är skyldig vem.",
      "Hon har överlevt en häxjägare och en brand, och hon frågar inte längre om lov.",
    ],
  ),
  P(
    "Doktor Hopkins",
    ["Hopkins"],
    [2],
    [
      "Häxjägargeneralen efter en lång dag med två hängningar, och han vill bara ha öl. Han räknar sina offer som en köpman räknar säckar.",
    ],
  ),
  P(
    "Gillespi",
    ["Gillespi"],
    [2, 3],
    [
      "Han möter dig i lagret med hela sitt följe och fem beväpnade ghouler, och det är kallt där inne på ett sätt som inte har med vädret att göra.",
      "Han leder familjens affärer i London och är ingens tjänare. Han samlar ansikten.",
    ],
  ),
  P(
    "Catherine",
    ["Catherine"],
    [2],
    [
      "Ett av Hittebarnen, mager och vaksam. Hon ger upp så fort hon tas, för hon har lärt sig att det är så man överlever.",
    ],
  ),
  P(
    "Tobias Leveler",
    ["Tobias"],
    [2],
    ["Ett Hittebarn som barrikaderar sig i Ludgate och får grannarna att ljuga för honom. De gör det gärna."],
  ),
  P(
    "Snee",
    ["Snee"],
    [2],
    ["Ett Hittebarn i panik inför eld och sol, starkt men sårat och nästan tömt på blod."],
  ),
  P(
    "Andre Mallotte",
    ["Mallotte"],
    [2],
    [
      "En artig man med ett galthuvud på väggen och två blonda tvillingar vid sidan. Han har aldrig hört talas om någon Ambrogino, och han säger det övertygande.",
      "Han har studerat eld för länge. Till sist tände han den i sig själv.",
    ],
  ),
  P(
    "Freia och Frigga",
    ["Freia", "Frigga"],
    [2],
    ["Två blonda tvillingar som porslinsdockor, som låtsas inte förstå engelska och förstår varje ord."],
  ),
  P(
    "Greve Jocalo",
    ["Jocalo"],
    [2, 3],
    [
      "Ett namn som andra viskar och ett ansikte ingen minns. Han finns där det brinner, och borta när elden slocknar.",
    ],
  ),
  P(
    "Gerard",
    ["Gerard"],
    [2],
    [
      "Violettas ghoul, en tyst man som har vaktat hus i många år och lärt sig att inte se det han inte ska se.",
    ],
  ),
  // ---------- Del III: London och Egypten ----------
  P(
    "Marcel",
    ["Marcel"],
    [3],
    [
      "En ung Sabbatvampyr med mössan i händerna och en hånfull mun som inte riktigt håller. Han säger att han är Sabbat som om han läste det innantill.",
      "De lovade honom hämnd och lämnade honom att ruttna. Han vet det, och det är det enda han vet säkert.",
    ],
  ),
  P(
    "Carlyle",
    ["Carlyle"],
    [3],
    [
      "Valerius tjänare, som hämtar dig i en täckt vagn och behandlar dig med en respekt som han har övat in.",
    ],
  ),
  P(
    "Lady Anne Bowesley",
    ["Anne"],
    [3],
    ["Valerius barn, med en hållning som är äldre än hennes ansikte. Hon lyssnar mer än hon talar."],
  ),
  P(
    "Hortense Holden",
    ["Hortense", "Holden"],
    [3],
    ["Toreadorernas primogen, med en sorg hon bär som ett smycke. Hon vet mer om angreppen än hon säger."],
  ),
  P(
    "Victoria Ash",
    ["Victoria"],
    [3],
    [
      "Ung, grönögd och rödhårig, vacker på ett sätt som får äldste att lägga märke till henne.",
      "Sedan hennes älskare dog ser hon honom i fönster och speglar. Det hon ser är inte alltid han.",
    ],
  ),
  P(
    "Monsieur Pachard",
    ["Pachard"],
    [3],
    [
      "Liten och intensiv, med vita hårtofsar som växer som gräs ur ett kalt huvud. Det är något grodaktigt över honom, och händerna har simhud upp till första knogen.",
    ],
  ),
  P(
    "Fader Coughlin",
    ["Coughlin"],
    [3],
    ["Kyrkans präst, en trött man som har ärvt en kyrka med fler hemligheter än församlingsbor."],
  ),
  P(
    "Alice Seymour",
    ["Alice"],
    [3],
    [
      "En Gangrel som ber om ursäkt för leken på ett sätt som inte är helt menat. Hon har följt spår i en vecka och vet vem som ligger utanför staden.",
    ],
  ),
  P(
    "Lady Astor",
    ["Astor"],
    [3],
    [
      "Lång och kunglig vid ett svartlackerat cembalo, med glänsande svarta läppar och hår som rör sig som om det levde.",
      "Hon styr rummet med musiken. När hon slutar spela vet alla att samtalet är över.",
    ],
  ),
  P(
    "Doktor Streck",
    ["Streck"],
    [3],
    ["Ett namn som har hörts i London de senaste nätterna, och en man som ingen av hans egna har sett."],
  ),
  P(
    "Marron",
    ["Marron"],
    [3],
    [
      "En liten vampyr med mustasch i röd överrock, som ser på dig från ett bord medan någon hänger sig på scenen.",
    ],
  ),
  P(
    "Catherine Baker",
    ["Catherine Baker", "Catherine"],
    [3],
    [
      "Hon stänger inte huvudboken när du kommer in. Hon har bläck på fingrarna och ett sätt att räkna som om varje siffra var en människa.",
      "Hennes namn står på en rad i boken, och hon vet vilken.",
    ],
  ),
  P(
    "Lucretia Giovanni",
    ["Lucretia"],
    [3],
    [
      "En kvinna som pratar om vädret och om hur användbara spöken är. Hon hälsar på dig med namn.",
      "Hon står vid trappan med klingan dragen och ser på dig som på en gammal bekant, och det är du.",
    ],
  ),
  P(
    "John Dunsirn",
    ["Dunsirn"],
    [3],
    ["En liten skäggig man som lutar sig mot en svart käpp med ett vildsvinshuvud."],
  ),
  P(
    "Greve Dunlop",
    ["Dunlop"],
    [3],
    [
      "En storvuxen skotte med en vargs sätt att gå, och tre barn som ser på salen som hundar ser på ett kök. Hans artighet är värre än ohyfs.",
    ],
  ),
  P(
    "Mukhtar Bey",
    ["Mukhtar"],
    [3],
    [
      "En prins utan klan i en stad där ormarna är fler än han. Han håller Traditionerna, åtminstone i teorin.",
    ],
  ),
  P(
    "Hank Biggs",
    ["Biggs"],
    [3],
    [
      "En engelsman som säljer nyheter i basarerna till den som betalar, och som har sålt samma nyhet till fler än en.",
    ],
  ),
  P(
    "Kenneth Stahl",
    ["Stahl"],
    [3],
    ["En holländare som ser ut som om han ångrar att han tog anställningen."],
  ),
  P(
    "Rosaura Rossellini",
    ["Rosaura"],
    [3],
    [
      "Kall och vacker, med andar i reserv som inte har gått sönder i Egypten.",
      "Hon är främling här, som du. Hon jagar Marianna åt familjen, men hon jagar inte för att döda.",
    ],
  ),
  P(
    "Baldesar Rossellini",
    ["Baldesar"],
    [3],
    ["Rosauras bror, lösare i kanterna än hon. Han skjuter först när han är rädd, och han är ofta rädd."],
  ),
  P(
    "Prinsessan Ionna",
    ["Ionna"],
    [3],
    [
      "Härskarinnan över ett hov i ruiner vid östra hamnen, där gräset växer ur väggarna och ingen kommer in utan bindel för ögonen.",
    ],
  ),
  P("Antonius", ["Antonius"], [3], ["En ung grek som kliver ut ur mörkret och frågar vänligt vem du är."]),
  P(
    "Omega",
    ["Omega"],
    [3],
    [
      "Mörk hud och en röst från öknen. Hon ställer samma frågor en gång till, för att höra om svaret ändras.",
    ],
  ),
  P(
    "Lilim",
    ["Lilim"],
    [3],
    ["En vägvisare i öknen som lovar att visa vägen, och som håller det hon lovar så länge du håller ditt."],
  ),
  P(
    "Glycon",
    ["Glycon"],
    [3],
    ["En lång, vacker man vars ögon är för lika en orms. Han säger att han bara ville se dig."],
  ),
  P(
    "Alexei",
    ["Alexei"],
    [3],
    ["En reslig Tzimisce med en vetenskapsmans ögon, som ser på kroppar som på utkast."],
  ),
  P(
    "Sobek",
    ["Sobek"],
    [3],
    [
      "En skallig man i grön och guld visirsdräkt framför tronen. Han flyttar de vita pjäserna försiktigare än de svarta.",
    ],
  ),
  P(
    "Neferu",
    ["Neferu"],
    [3],
    [
      "Hon sitter på tronen med ett ansikte utan ålder och ögon äldre än pyramiderna. Hennes skönhet letar sig in i tankarna som ett ljud.",
    ],
  ),
  P(
    "Edmund",
    ["Edmund"],
    [3, 4],
    [
      "En slav på läktaren med ärmarna neddragna över händerna, som kan schack och viskar drag mellan raderna.",
      "Han vet vad varje drag kostade. Han kommer att kräva sin del av det ni vann.",
    ],
  ),
  // ---------- Del IV: Boston ----------
  P(
    "Nora Ferraro",
    ["Nora"],
    [4],
    [
      "En ung sömmerska med nålstick i fingertopparna och en silvermedaljong om halsen. Hon vaknar och ser på dig utan rädsla, som om hon hade väntat.",
      "Hennes mors folk är kusiner till Giovanni på så långt håll att ingen räknar det. Hon vill leva sitt eget liv, och hon vet redan att någon har andra planer.",
      "Hon har ditt ansikte i en medaljong. Hon har frågat sig hela livet varför.",
    ],
  ),
  P(
    "Doktor Abbott",
    ["Abbott"],
    [4],
    [
      "En ung läkare med en journal under armen och skuggor under ögonen. Han behöver en underskrift och vill inte veta varför.",
    ],
  ),
  P(
    "Effie Feng",
    ["Effie"],
    [4],
    [
      "En liten kvinna i svart siden som säger att hon är galen och lägger två fingrar på en handled som om hon lyssnade på en röst.",
      "Hon ser det andra inte ser, och hon säljer det dyrt. Hon vill veta vem hon kan vända sig till när du är borta.",
    ],
  ),
  P(
    "Andreas Giovanni",
    ["Andreas"],
    [4],
    [
      "Han ser ut som tjugofem och har inte varit det på länge. Han tänder en cigarett som han inte röker, med handskarna i den andra handen.",
      "Han har en lång lista och ett långt minne, och han förhandlar som om ett löfte vore en vara.",
    ],
  ),
  P(
    "Stephano Giovanni",
    ["Stephano"],
    [4],
    [
      "En herre i dyr svart kostym som sitter längre bak än de andra och ser på allt. Han lovar att den skyldige ska brinna.",
    ],
  ),
  P(
    "Hank Rothenstein",
    ["Rothenstein"],
    [4],
    [
      "En man som skriver H. Rothenstein i inskrivningsböcker och betalar för eget rum. Han lämnar inget annat efter sig än familjens vax.",
    ],
  ),
  P(
    "King Solomon",
    ["King Solomon"],
    [4],
    [
      "Ägaren till Röda mattan, med jazz på övervåningen och en ring i källaren. Han tror att hans klubb är hans.",
    ],
  ),
  P(
    "Tommy Doyle",
    ["Doyle"],
    [4],
    [
      "En boxare med en flicka i Southie och en hyra att betala. Han letar efter sitt hörn fast ronden är slut.",
    ],
  ),
  P(
    "Peter Solomon",
    ["Peter"],
    [4],
    [
      "Kings son, som prinsen på Beacon Hill har gjort till sin tjänare. Han går som en som vet att han är utlånad.",
    ],
  ),
  P(
    "Edward Neary",
    ["Neary"],
    [4],
    [
      "Mannen som för Kennedys affärer i staden. Han har ett möte klockan ett och tror att det är ett vanligt möte.",
    ],
  ),
  P("Feng Lin", ["Feng Lin"], [4], ["En tyst man som talar för prinsen och lyssnar mer än han talar."]),
  P(
    "Francis Milliner",
    ["Milliner"],
    [4],
    [
      "Bankiren, med pressade byxor och en röst som aldrig blir hög. Han ber familjens tjänare göra saker han aldrig säger högt.",
      "Han blev en av familjen 1954. Han har gjort saker med Augustus tillstånd som ingen annan i Boston vet om.",
    ],
  ),
  P(
    "Quentin King",
    ["Quentin"],
    [4],
    [
      "Prinsen på Beacon Hill, i en sal full av rustningar, som kallar sina gäster vid riddarnamn och tror att han håller Rundabordet.",
    ],
  ),
  P(
    "Teresa Powers",
    ["Teresa"],
    [4],
    [
      "Trettio år, glasögon och en anteckningsbok som hon inte släpper. Hon skriver en bok om maffian och har hittat ditt ansikte på ett fotografi från 1929.",
      "Hon väntar inte på lov. Hon vill veta hur någon kan se likadan ut efter trettio år.",
    ],
  ),
  P(
    "Jason Milliner",
    ["Jason"],
    [4],
    [
      "En ung man i dyr kostym med sin farbrors ögon. Han frågar efter människor som familjen inte tycker om.",
    ],
  ),
  P(
    "Micky Patriarca",
    ["Micky"],
    [4],
    [
      "En tjugotvååring som boxas för pengar i ringen som en gång var Röda mattans, och som inte vet att han redan är såld.",
    ],
  ),
  P(
    "William Halbert",
    ["Halbert"],
    [4],
    ["En åklagare som ingen har lyckats köpa. Han har sett fotografier från 1929 och vill förstå dem."],
  ),
  P("Terrance Monk", ["Monk"], [4], ["En FBI-agent med en portfölj full av namn och inga bevis som håller."]),
  P(
    "Paul DiCarlo",
    ["DiCarlo"],
    [4],
    [
      "En av familjens tjänare som står på kyrktrappan och frågar vad du vill. Han frågar som om svaret skulle ändra något.",
    ],
  ),
  P(
    "Danny Russo",
    ["Danny"],
    [4],
    [
      "En pojke i familjens tjänst med en kula i bröstet. Han andas fortfarande, och han vet inte vem som sköt.",
    ],
  ),
  P(
    "Genevra",
    ["Genevra"],
    [4],
    [
      "En av familjens äldre, med falska ögonfransar och ett rykte om att ha skickat fler Giovanni i döden än någon fiende. Hon säger att hon har något att sälja.",
    ],
  ),
  P(
    "Lillian",
    ["Lillian"],
    [4],
    [
      "En kvinna som predikar i stearinljusets sken för en församling av nya i staden. Hon säger att döden är en dörr.",
    ],
  ),
  P(
    "Kevin",
    ["Kevin"],
    [4],
    ["En pojke på fjorton som har rymt hemifrån och räknar dörrarna han passerar på fingrarna."],
  ),
  P(
    "Reginald",
    ["Reginald"],
    [4],
    [
      "En ande i en sliten hatt som frös ihjäl under en bro. Han tror att han är i skärselden och arbetar av sin tid, och det gör honom glad.",
    ],
  ),
  P(
    "Max Lowell",
    ["Lowell"],
    [4],
    ["Stadsgangrelen som har velat ha Boston i femtio år och kommer från New York med fyra flockar."],
  ),
  P("Lucia", ["Lucia"], [4], ["Noras dotter, som har sin mors händer och sin fars tålamod."]),
];

export const PERSONER: readonly Person[] = PERSONER_UTAN_MED.map((p) =>
  MED[p.namn] ? { ...p, med: MED[p.namn] } : p,
);

/** Vilken del en berättelse hör till, efter dess år. */
export function delAvAr(ar: number): Del {
  return ar < 1600 ? 1 : ar < 1800 ? 2 : ar < 1900 ? 3 : 4;
}

/** Personerna som syns i en text eller står i en scen, i en viss del. */
export function personerI(text: string, present: readonly string[], del: Del): Person[] {
  return PERSONER.filter(
    (p) =>
      p.delar.includes(del) &&
      (present.some((n) => n === p.namn || p.ord.some((o) => n.includes(o.trim()))) ||
        p.ord.some((o) => ordFinns(text, o.trim()))),
  );
}

/** Ordet som eget ord, inte inne i ett annat ("Paul" i "Paulus" räknas inte). */
function ordFinns(text: string, ord: string): boolean {
  const bokstav = /\p{L}/u;
  let i = text.indexOf(ord);
  while (i >= 0) {
    const fore = i === 0 ? "" : text[i - 1]!;
    let efter = text[i + ord.length] ?? "";
    // Genitiv-s räknas som samma ord: "Pauls".
    if (efter === "s") efter = text[i + ord.length + 1] ?? "";
    if (!bokstav.test(fore) && !bokstav.test(efter)) return true;
    i = text.indexOf(ord, i + 1);
  }
  return false;
}

/** Första steget för personen, efter delen där rollen mötte henne först. */
export function forstaSteget(p: Person, del: Del): string {
  return p.forst?.[del] ?? p.steg[0]!;
}

/** Det rollen vet om personen vid en viss nivå (1 = första mötet). */
export function vadRollenVet(p: Person, niva: number, forstaDel: Del): string[] {
  const steg = [forstaSteget(p, forstaDel), ...p.steg.slice(1)];
  return steg.slice(0, Math.max(0, Math.min(niva, steg.length)));
}
