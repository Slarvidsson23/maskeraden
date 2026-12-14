/**
 * Scenens lager i Giovannikrönikan (spelarens feedback 13 december, kväll):
 *
 * 1. De inre rösterna. Före förvandlingen talar människan i rollen: Empatin, Samvetet, Skarpsynen, Kvalet,
 *    Misstanken. Hungern och Odjuret finns inte förrän hon har blivit det de talar för. Rösterna hör till scenen,
 *    inte till en allmän lista.
 * 2. Platsen: hur den ser ut, luktar och känns, i en egen ruta. Den ändras med åren och med det rollen har gjort,
 *    och den som har rätt förmåga eller färdighet ser mer.
 * 3. Läsningar av personer: det rollen kan se i någon med Empati, Auspex, Medicin och liknande, utöver det
 *    personregistret säger.
 *
 * Egna texter, inga citat.
 */
import type { Condition } from "../../../rules-engine/src/index.ts";

export interface Rost {
  /** Röstens namn: Empatin, Samvetet, Skarpsynen, Kvalet, Misstanken, Hungern, Odjuret … */
  rost: string;
  text: string;
  when?: readonly Condition[];
  /** Bara före förvandlingen (människan), eller bara efter (vampyren). Utan: båda. */
  bara?: "manniska" | "vampyr";
}

export interface Lasning {
  /** Egenskapen som krävs, t.ex. "disciplines.auspex" eller "abilities.empathy". */
  ref: string;
  min: number;
  /** Namnet som står i rutan: "Auspex", "Empati", "Medicin" … */
  namn: string;
  text: string;
}

export interface Plats {
  namn: string;
  text: string;
  /** Senare tider, eller det rollen har gjort: den första som stämmer ersätter grundtexten. */
  varianter?: readonly { when: readonly Condition[]; text: string }[];
  lasningar?: readonly Lasning[];
}

const R = (rost: string, text: string, bara?: Rost["bara"], when?: readonly Condition[]): Rost => ({
  rost,
  text,
  ...(bara ? { bara } : {}),
  ...(when ? { when } : {}),
});
const auspex = (min: number, text: string): Lasning => ({
  ref: "disciplines.auspex",
  min,
  namn: "Auspex",
  text,
});
const L = (ref: string, min: number, namn: string, text: string): Lasning => ({ ref, min, namn, text });

/** Rösterna per scen och nod: "berättelse/nod". */
export const ROSTER: Readonly<Record<string, readonly Rost[]>> = {
  // ---------- Middagen: människan ----------
  "middagen/vardshuset": [
    R("Skarpsynen", "Tolv brev med samma sigill. Någon har räknat er innan ni kom."),
    R("Kvalet", "Du har inte ätit kött sedan påsk. Gryta som luktar så här borde inte skrämma dig."),
  ],
  "middagen/gasterna": [
    R("Empatin", "Ingen av dem tror att de är utvalda. Alla hoppas det ändå."),
    R("Misstanken", "Värden ropar upp er som till ett bröllop. Han har gjort det här förut."),
  ],
  "middagen/paul": [R("Empatin", "Han håller hatten som ett barn håller en filt. Han har inget annat kvar.")],
  "middagen/clement": [
    R("Misstanken", "Han är galen, men han är inte dum. Det är en farligare kombination än du vill tro."),
  ],
  "middagen/synovea": [
    R("Skarpsynen", "Blommorna är plockade i mörker. Ingen flicka plockar blommor i mörker utan skäl."),
  ],
  "middagen/lothar": [
    R("Samvetet", "Munken skriker, och du tittar bort. Det är så det börjar."),
    R("Misstanken", "Han valde ut er. Fråga dig varför just du."),
  ],
  "middagen/vagnen": [R("Skarpsynen", "Luckorna är till för att hålla något ute. Eller inne.")],
  "middagen/ankomsten": [
    R("Kvalet", "Det är vackrare än något du har sett. Det borde göra dig gladare än det gör."),
  ],
  "middagen/valkomnandet": [
    R("Empatin", "Värdarna ler som människor som har övat på att le."),
    R("Misstanken", "Varför går de fram till er en och en, som om de valde?"),
  ],
  "middagen/jadviga": [R("Samvetet", "Hon frågar om din börd som en slaktare frågar om vikten.")],
  "middagen/piskan": [
    R("Samvetet", "Pojken har inte gjort något. Det vet du, och det vet hon. Det är därför du står här."),
  ],
  "middagen/brodet": [
    R(
      "Kvalet",
      "Brödet är varmt och det som droppar från det är det också. Din mage vänder sig, och sedan inte.",
    ),
  ],
  "middagen/theophana": [
    R("Skarpsynen", "Hennes pupiller är fel. De vidgas när du ljuger, inte när du är rädd."),
  ],
  "middagen/violetta": [
    R("Empatin", "Hon hatar skönheten för att den har sårat henne. Det hörs under föraktet."),
  ],
  "middagen/wenceslas": [
    R("Kvalet", "Han rör vid ditt ansikte som en köpare. Du låter honom, och det är det värsta."),
  ],
  "middagen/casmir": [
    R("Misstanken", "Han vill veta vad du vet om magi. Han vill veta om du kan bli farlig."),
  ],
  "middagen/middagen": [
    R(
      "Skarpsynen",
      "Tretton gäster, tretton värdar. Varje värd sitter bredvid sin gäst. Det är inte en bordsplacering. Det är en matsedel.",
    ),
    R("Kvalet", "Du har aldrig ätit så gott. Du märker att ingen av värdarna äter."),
  ],
  "middagen/talet": [
    R(
      "Samvetet",
      "Han talar om yxan och skrattar. Någon vid bordet skrattar med honom, och det är inte en värd.",
    ),
  ],
  "middagen/bagaren": [
    R("Samvetet", "Om du dricker är du en av dem som drack. Om du inte gör det är du en av dem som såg på."),
  ],
  "middagen/uppenbarelsen": [
    R("Empatin", "Marianna har slutat andas av rädsla. Hon väntar på sitt namn som på ett slag."),
    R("Kvalet", "Du förstår nu vad maten var till för. Den var till för att ni skulle bli goda att äta."),
  ],
  "middagen/paul-provet": [R("Empatin", "Han tittar på dig, inte på dörren. Han väntar på ditt tecken.")],
  "middagen/tappningen": [
    R("Kvalet", "Du känner hur det går ur dig. Det känns inte som döden. Det känns som att somna i snö."),
    R("Samvetet", "Någon vid bordet ber. Du hör vem det är, och du kan inte vända på huvudet."),
  ],
  "middagen/anfallet": [R("Skarpsynen", "Fler steg än vakterna. Fler än Hardestadt borde ha.")],
  "middagen/forvandlingen": [
    R("Kvalet", "Hjärtat slår långsammare, och sedan inte alls, och du är fortfarande här."),
  ],
  "middagen/striden": [
    R("Hungern", "Du har två droppar i dig och en sal full av varmt blod.", "vampyr"),
    R("Samvetet", "Mannen framför dig har ett barn. Du vet inte hur du vet det.", "vampyr"),
  ],
  // ---------- Borgen och Hundarna: den nyss förvandlade ----------
  "borgen/cellen": [
    R("Odjuret", "Ljuset kommer. Riv dig loss, riv dig loss, riv dig loss.", "vampyr"),
    R(
      "Kvalet",
      "Du har sett solen varje morgon i hela ditt liv. Nu kryper den mot dig som en råtta.",
      "vampyr",
    ),
  ],
  "borgen/durga": [R("Skarpsynen", "Hon blinkar. Ingen annan ser det. Varför vill hon att du ska se det?")],
  "borgen/radslaget": [
    R("Misstanken", "Sju röster om ert öde. Den åttonde, den gamla kvinnan, tiger. Det är hon som avgör."),
  ],
  "lejonet/fangen": [
    R("Hungern", "Han andas fortfarande. Det är det enda som spelar roll.", "vampyr"),
    R("Samvetet", "Han ville ha en börs. Inte det här.", "vampyr"),
  ],
  "lejonet/konspiratorerna": [R("Misstanken", "Claudius är inte arg. Han är nöjd. Det är värre.")],
  "valet/veckan": [
    R("Kvalet", "Munkarna sjunger mässa medan du sover i deras källare. De ber för dig utan att veta det."),
  ],
  "valet/kyssen": [
    R("Odjuret", "Han dricker en gud. Det borde ha varit du.", "vampyr"),
    R(
      "Empatin",
      "Japheth ser inte på sin far. Han ser på Claudius, och han förlåter honom fortfarande.",
      "vampyr",
    ),
  ],
  // ---------- Del II–IV: urval ----------
  "kallelsen/gravkammaren": [R("Kvalet", "Två hundra år. De har inte glömt dig. Du hade hoppats det.")],
  "spaaret-i-rom/alfonse-doden": [
    R("Hungern", "Bläck och blod i samma pöl. Det ena går att dricka.", "vampyr"),
    R("Empatin", "Pojken vaggar. Han kommer att göra det i resten av sitt liv.", "vampyr"),
  ],
  "svarta-klostret/salen": [
    R("Misstanken", "Alla här bär sin tro som en rustning. Vem bär den som en mask?"),
  ],
  "london-1666/hopkins": [
    R("Samvetet", "Två hängningar och två bål, och han vill ha öl. Du har gjort värre och velat mindre."),
  ],
  "branden/branden": [
    R("Odjuret", "Eld. Spring. Spring.", "vampyr"),
    R("Empatin", "Rose läser namn. Varje namn hon läser är någon hon inte kan bära ut.", "vampyr"),
  ],
  "justitiarien/marcel": [
    R("Empatin", "Han hånler för att inte gråta. Det är det enda han har lärt sig av dem som skapade honom."),
  ],
  "bryggeriet/kontoret": [R("Skarpsynen", "Hon har inte stängt boken. Hon vill att du ska se raden.")],
  "eldhovet/forsta": [
    R("Hungern", "Han är ung och rädd, och han smakar som Nilen.", "vampyr"),
    R(
      "Samvetet",
      "De ger dig en människa som man ger en gäst vin. Vad säger det om dig om du dricker?",
      "vampyr",
    ),
  ],
  "sjukhuset/avdelningen": [R("Kvalet", "Ett namn som ingen levande ska kunna. Hon sa det i sömnen.")],
  "massan/kyrkan": [
    R("Hungern", "Sju unga, varma halsar i första bänken. Andreas har dukat bättre än Claudius.", "vampyr"),
  ],
  "kyrkan/kyssen": [
    R(
      "Kvalet",
      "Fem hundra år, och hon dör i en kyrka i North End. Du trodde att det skulle vara större.",
      "vampyr",
    ),
  ],
  "kulten/tunneln": [R("Empatin", "Pojken räknar dörrar. Han vill hem, och han vet inte att han får.")],
};

/** Platserna per berättelse. */
export const PLATSER: Readonly<Record<string, Plats>> = {
  "vagen-till-borgen": {
    namn: "Passet",
    text: "En väg som är mer sten än väg, med granar som står för tätt och en kyla som kommer upp ur marken. Det luktar kåda och våt ull. Ingen fågel sjunger.",
    lasningar: [
      L(
        "abilities.survival",
        2,
        "Överlevnad",
        "Ett träd är fällt för att stänga vägen, inte av storm. Snittet är färskt. Någon väntar längre fram.",
      ),
    ],
  },
  middagen: {
    namn: "Röda lammet och herresätet",
    text: "Röda lammet är rök, för mycket ved och lukten av gryta och blöta hundar. Herresätet tre timmar upp i skogen är motsatsen: vax, rosvatten och stillhet, med väggar så tjocka att inget ljud utifrån når in. Allt är vackert. Inget är gjort för att bo i.",
    lasningar: [
      L(
        "abilities.alertness",
        2,
        "Vaksamhet",
        "Varje dörr i salen har en tjänare bredvid sig. Ingen av dem tittar på maten.",
      ),
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Dödskallen i guld om värdens hals är inte ett smycke. Den är ett tecken, och det gamla folket i bergen skulle korsa sig om de såg den.",
      ),
    ],
  },
  borgen: {
    namn: "Hardestadts borg",
    text: "En borg som klamrar sig fast vid berget som en fästing. Inne är det fukt, ruttnande halm och en stank av gammal skräck som har satt sig i stenen. Någonstans droppar vatten i samma takt hela natten.",
    lasningar: [
      auspex(1, "Väggarna minns. Hundratals har hängt i de här kedjorna, och de flesta skrek samma sak."),
    ],
  },
  lejonet: {
    namn: "Lejonets värdshus",
    text: "Sten, två jättelika eldstäder och tystnaden hos ett hus där alla gäster gömmer sig. Golvet är skurat rent kring borden och smutsigt vid väggarna, där ingen vågar gå nära fönstren.",
  },
  valet: {
    namn: "S:t Timoteus kloster",
    text: "Ett kloster mellan tre klippor, med rosor och törnen i trädgården för att påminna om smärtan före fullkomligheten. Munkarna sjunger om dagarna. Om nätterna är det så tyst att du hör stearinet rinna.",
    lasningar: [
      auspex(2, "Under klostret finns något stort som sover lätt. Det vänder sig när du går förbi."),
    ],
  },
  "det-sista-dagsljuset": {
    namn: "Byn hemma",
    text: "Lerig byväg, halmtak som ångar i morgonsolen, en kyrka med klocka som slår för sent. Det luktar mjöl från kvarnen och gödsel från lagårdarna. Allt är så vanligt att det inte går att se.",
    lasningar: [
      L(
        "abilities.empathy",
        2,
        "Empati",
        "Grannarna hälsar lite för länge. De vet om inbjudan, och de avundas dig. Ingen av dem skulle vilja byta.",
      ),
    ],
  },
  "skuggan-av-en-gast": {
    namn: "Röda lammets stall",
    text: "Halm, hästvärme och en lykta som någon har glömt att släcka. Stallet ligger närmast vägen, och vägen leder bort.",
    lasningar: [
      L(
        "abilities.alertness",
        2,
        "Vaksamhet",
        "Någon har smort gångjärnen på stallporten nyligen. Det är inte första gången någon försöker härifrån i natt.",
      ),
    ],
  },
  "forsta-hungern": {
    namn: "Byn under Deverick",
    text: "Tolv hus som klamrar sig fast vid berget under borgen, med fönsterluckor som stängs tidigt. Rönnkvistar över dörrarna. En brunn mitt på torget och en fårfålla i utkanten.",
    lasningar: [
      auspex(
        1,
        "Varje hus har en levande värme bakom väggarna. Du ser dem som ljus genom papper, och du vet precis hur många det är.",
      ),
    ],
  },
  "roderigo-i-stallet": {
    namn: "Stallet i Deverick",
    text: "Ett stall byggt för krigshästar, långt och mörkt, med rent golv och en enda lykta. Det luktar läder, olja och den söta lukten av en ghoul som har sköt sig själv lika noga som djuren.",
  },
  hemma: {
    namn: "Byn hemma, om natten",
    text: "Samma byväg, samma tak, men natten har gjort allt till en kuliss. Hundarna känner din lukt och vet inte vad den betyder. Ett ljus står i ditt gamla fönster.",
    lasningar: [
      L(
        "abilities.awareness",
        2,
        "Uppmärksamhet",
        "Kyrkdörren har fått ett nytt järnkors sedan du gick. Någon i byn har varit rädd.",
      ),
    ],
  },
  "lothars-jakt": {
    namn: "Vägen under korsen",
    text: "De korsfästa hänger kvar. Ingen har vågat ta ner dem. Vinden får repen att knarra, och mellan granarna längs vägen är det mörkare än det borde vara.",
    lasningar: [
      L(
        "abilities.survival",
        2,
        "Överlevnad",
        "Hovspår från sex hästar, skodda med samma smed. De har stått här förut, flera nätter.",
      ),
    ],
  },
  "mariannas-tystnad": {
    namn: "En cell i S:t Timoteus",
    text: "Kalkade väggar, en brits, ett fönster stort som en hand. Ett krucifix av trä och en hög klippt rött hår under fönstret.",
  },
  "durgas-lager": {
    namn: "De resandes läger",
    text: "Fyra vagnar i en glänta, hästar som betar i mörkret, en eld som aldrig slocknar. Någon sjunger på ett språk du inte kan. De ser dig och ser bort, som man ser bort från en storm.",
    lasningar: [
      auspex(
        2,
        "Den gamla kvinnans aura är inte gammal. Den är djup som en brunn och har en färg du aldrig har sett.",
      ),
    ],
  },
  "paul-i-roda-lammet": {
    namn: "Röda lammets stall",
    text: "Samma stall, en vecka senare. Halmen är ny. Värdshuset är tyst, för gästerna som skulle ha kommit tillbaka kom aldrig.",
  },
  katakomberna: {
    namn: "Katakomberna under S:t Timoteus",
    text: "Gravnischer i tre hundra år, munk efter munk, och längre in gångar som är äldre än klostret och inte gjorda av munkar alls. Luften smakar salt.",
    lasningar: [
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Tecknen i den innersta gången är inte latin och inte grekiska. De är äldre än skrift, och de varnar.",
      ),
    ],
  },
  inkvisitionen: {
    namn: "Röda lammet, fullsatt",
    text: "Skänkrummet är fullt av folk som borde sova. Elden är för stor igen. Vid det bästa bordet sitter en man i vit kåpa, och ingen sitter vid borden närmast honom.",
    lasningar: [
      L(
        "abilities.empathy",
        2,
        "Empati",
        "Bönderna är inte arga. De är rädda, och de vill att någon annan ska bära det.",
      ),
    ],
  },
  "tvahundra-ar": {
    namn: "Minnet",
    text: "Inget rum, bara ljus genom ett fönster i en stad du inte minns namnet på, och lukten av regn på en väg som inte finns längre.",
  },
  skuggriket: {
    namn: "London i askan",
    text: "Samma gator som ovanför, men grå, och fulla av folk som har glömt att de är döda. Gaslyktorna brinner med kall låga. Themsen är ett hav av viskningar.",
    lasningar: [
      L(
        "abilities.occult",
        3,
        "Ockultism",
        "Kedjorna leder alla åt samma håll. Någon samlar på de döda här, som andra samlar på fjärilar.",
      ),
    ],
  },
  "claudius-aterkomst": {
    namn: "Huset på Isle of Dogs",
    text: "Ett hus med utsikt över varven, där skrovens järn sjunger när det svalnar. Mattorna är persiska, silvret är venetianskt, och någonstans i huset gråter någon tyst.",
    lasningar: [
      auspex(
        2,
        "Claudius aura har ett hål i sig där fyra hundra år borde vara. Han är inte färdig med något.",
      ),
    ],
  },
  pjasen: {
    namn: "Penny-teatern i Whitechapel",
    text: "Ett gammalt stall med bänkar, ostronskal på golvet, gin i luften och tvåhundra människor som skriker åt scenen. Rampljuset är talgljus i blecklådor.",
    lasningar: [
      L(
        "abilities.expression",
        2,
        "Uttryck",
        "Någon har skrivit det här som kände rytmen i hur ni talade vid bordet. Det kan inte vara gissning.",
      ),
    ],
  },
  "bikten-i-sacred-heart": {
    namn: "Vår fru av det heliga hjärtat",
    text: "En kupol som är för stor för kvarteret och ett krucifix av gips målat med för mycket kärlek. Tron sitter i stenarna som ett tryck mot huden.",
  },
  "en-fest-for-spoken": {
    namn: "Danssalen i Woolwich",
    text: "Ljuskronor, en orkester som spelar för tomma stolar och fyrtio kuvert. Champagnen står orörd i glasen.",
    lasningar: [
      auspex(
        2,
        "Stolarna är inte tomma. Varannan gäst har en aura som en sotfläck, utan färg och utan värme.",
      ),
    ],
  },
  impetigo: {
    namn: "Impetigo, Kairo",
    text: "Gränder smalare än en kamel, rök från vattenpipor, engelska uniformer och vita turbaner. Hettan sitter kvar i murarna långt efter mörkret.",
    lasningar: [
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Varje gatuhörn har en man som inte säljer något. De är Mukhtar Beys, och de räknar främlingar.",
      ),
    ],
  },
  "lilims-natt": {
    namn: "Källaren under badhuset",
    text: "Pelare äldre än staden, ånga från baden ovanför, myrra och svett och blod. Ett trettiotal kroppar i en ring, målade med henna och aska.",
  },
  "den-hangde-mannen": {
    namn: "Brunnen i Wadi Hammamat",
    text: "En brunn, en lägereld, sjutton kameler och en död akacia. Stjärnorna är så många att himlen ser grå ut. Ingen måne.",
    lasningar: [
      L(
        "abilities.survival",
        2,
        "Överlevnad",
        "Det finns inga spår runt akacian. Inte av djur, inte av människor. Sanden runt den är orörd sedan förra stormen.",
      ),
    ],
  },
  "de-tre-dryckerna": {
    namn: "Bakre rummet på Röda mattan",
    text: "Ett rum utan fönster bakom baren, med röd sammet på väggarna och en grammofon som spelar för sig själv. Det luktar gin, cigarrer och något sött under det.",
  },
  kretsen: {
    namn: "Kolkällaren i Charlestown",
    text: "En krets av sågspån under en enda glödlampa, tvåhundra män i kavaj och hatt, och kolstoft i luften som lägger sig i svetten. Pengarna byter ägare i nävar.",
    lasningar: [
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Domaren tittar mot samma man vid väggen varje gång någon går ner. Det är han som bestämmer när det är slut.",
      ),
    ],
  },
  agnes: {
    namn: "Köket på Prince Street",
    text: "Linoleum, en gasspis, ett bröllopsfoto från 1930 och en radio som spelar Sinatra lågt. Allt är rent på det sätt som saker blir rena när någon inte kan sova.",
  },
  "forhoret-1972": {
    namn: "Rum 4B",
    text: "Lysrör, ett bord som är fastskruvat i golvet, två stolar och en spegel som inte är en spegel. Kaffet har stått sedan i går.",
  },
  "reginalds-skugga": {
    namn: "Trappan till domstolen",
    text: "Granit, duvor och en trappa som är för bred för att vara vänlig. Det blåser alltid här, också när det är stilla i resten av staden.",
    lasningar: [
      auspex(
        2,
        "Reginald har två skuggor. Den ena ligger där ljuset säger att den ska ligga. Den andra rör sig när han inte gör det.",
      ),
    ],
  },
  "den-gamla-i-north-end": {
    namn: "Fjärde våningen på Hanover Street",
    text: "En tv som aldrig stängs av, en madonna i plast, mediciner på ett fat och fotografier på varje vägg av människor som har varit döda länge.",
  },
  "ladorna-i-hamnen": {
    namn: "Tullagret i East Boston",
    text: "Ett lager stort som en kyrka, med lådor staplade till taket och ett glasbås där en nattvakt sitter med en termos. Det luktar tjära, salt och papper som har blivit blött och torkat för många gånger.",
    lasningar: [
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Den sjätte lådan är kallare än de andra. Någon har ritat ett tecken på den med kol, ett som håller något inne, eller ute.",
      ),
    ],
  },
  fangarna: {
    namn: "Cellen under sepulkret",
    text: "Sten, kedjor, ett schakt i taket och ett bränt spår i golvet där solstrimman har landat varje middag i två hundra år. Det luktar råtta och vissna blommor.",
    lasningar: [
      auspex(
        2,
        "Marchettus aura är nästan genomskinlig, som ett ljus som har brunnit ner till pappret. Theophanas är full av färger som inte hör ihop.",
      ),
    ],
  },
  "den-gamle-kusken": {
    namn: "Stallet vid Casa Hardestadt",
    text: "Regn på takpannorna, hö och hästvärme och en lykta som fladdrar. En gammal man som borstar ett sto med darrande händer.",
  },
  bokbindaren: {
    namn: "Verkstaden i Trastevere",
    text: "En källare med limgrytor, pressar och kalvskinn på tork. Lukten av lim och läder sätter sig i kläderna.",
    lasningar: [
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Något i lådan under bänken gör att ljuset i rummet lutar, som en låga lutar mot ett drag.",
      ),
    ],
  },
  hospitset: {
    namn: "Hospitset på S:t Bernhard",
    text: "En sten i snön, ett tänt fönster, hundar stora som kalvar. Tron sitter i väggarna som värme i en ugn, och den värmen är inte för dig.",
  },
  pestgroparna: {
    namn: "Finsbury",
    text: "En grop fyrtio fot djup, kalk mellan lagren, kärror som kommer om natten. Hus med röda kors på dörrarna och vakter på pallar.",
    lasningar: [
      L(
        "abilities.medicine",
        2,
        "Medicin",
        "Mannen i huset är frisk. Han har varit frisk i tre veckor. Det är lagen som kommer att döda honom, inte pesten.",
      ),
    ],
  },
  "lararna-i-karpaterna": {
    namn: "Veckan i Karpaterna",
    text: "Klostrets källare, de resandes eld och en klippa i månskenet bakom Lejonet. Tre platser där någon kan lära dig det ditt blod ännu inte vet.",
  },
  "lararna-i-rom": {
    namn: "Lärarna i Rom",
    text: "Ett rum utan fönster i Casa Hardestadt, ett hus med en mezuza på en spik, och katakomber där påvens gardister aldrig går.",
  },
  grinden: {
    namn: "Ghettots grind",
    text: "En grind av järn som stängs vid solnedgången på påvens order. På insidan lyktor och tysta ansikten. På utsidan den som kom för sent.",
    lasningar: [
      L(
        "abilities.empathy",
        2,
        "Empati",
        "De som står bakom grinden är inte rädda för gardisterna. De är rädda för vad som händer om någon av dem öppnar.",
      ),
    ],
  },
  "jocalos-erbjudande": {
    namn: "Logen på Drury Lane",
    text: "Röd sammet, talgljus och en publik som pratar högre än skådespelarna. Logen bredvid din har en gardin som rör sig fast det inte drar.",
    lasningar: [
      auspex(
        2,
        "Mannen i masken har ingen aura alls. Det är som att se på ett hål i luften som har lärt sig att le.",
      ),
    ],
  },
  "lararna-i-london": {
    namn: "Lärarna i London",
    text: "En salong i rosa och guld, en pråm i Wapping och ett bibliotek med böcker staplade till taket.",
  },
  "lararna-i-boston": {
    namn: "Lärarna i Boston",
    text: "En kyrka i North End, ett italienskt bord där ingen äter och en gränd bakom en tehandel i Chinatown.",
  },
  "genevras-portfolj": {
    namn: "Portföljen",
    text: "Svart läder, ett lås som redan är brutet, och en doft av Genevras parfym som har överlevt henne.",
  },
  kallelsen: {
    namn: "Rom, katakomberna",
    text: "Rom 1666: palatsens fönster lysande högt uppe, och i gränderna under dem ruttnande kål och sjuka barn. Under staden ligger de döda i lager, kalk och ben, och luften där nere har inte rört sig på tusen år.",
    lasningar: [
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Benen i väggarna är ordnade efter ett mönster som inte är kristet. Någon har vaktat de här döda.",
      ),
    ],
  },
  "spaaret-i-rom": {
    namn: "Roms gränder",
    text: "Vagnar från palats till palats, och i gränderna tiggare som dör i rader. Varje kvarter har sin lukt: bläck vid Via Frattina, ister och vin vid De tre lejonen, tjära och kryddor vid Tibern.",
    lasningar: [
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Hälften av tiggarna längs Via Frattina arbetar åt någon. De ser vart du går.",
      ),
    ],
  },
  "vagen-till-klostret": {
    namn: "Basel och vägen upp i bergen",
    text: "Basel är prydligt, skuret i trä och sten, med bålrök som hänger över torget. Vägen upp mot klostret blir smalare för varje mil, och vinden ylar som om den hade tänder.",
  },
  "svarta-klostret": {
    namn: "Svarta klostret",
    text: "Ett kloster på en klippa, med gobelänger som var praktfulla för hundra år sedan och möbler från tre sekler. Elden ger det mesta av ljuset. Mellan ljuspölarna är skuggorna djupa, och några av dem rör sig.",
    lasningar: [
      auspex(
        2,
        "Alla här har ett ljus kring sig som är för mörkt i kanten. Hos några är kanten allt som är kvar.",
      ),
    ],
  },
  overfarten: {
    namn: "Kanalen",
    text: "Tjära, salt och fuktiga rep, en dimma så tjock att lyktan bara lyser upp sig själv. Skeppet knakar som ett hus i storm. Någonstans i mörkret ligger en annan båt och väntar.",
  },
  "london-1666": {
    namn: "London i augusti",
    text: "London luktar avlopp och hö och hett trä efter en torr sommar. Husen lutar mot varandra över gränderna, och pesten har tömt hela kvarter. Folk går fort och ser inte upp.",
    lasningar: [
      L(
        "abilities.alertness",
        2,
        "Vaksamhet",
        "Det är för torrt. En gnista i fel gränd och staden går inte att rädda.",
      ),
    ],
  },
  branden: {
    namn: "London brinner",
    text: "Himlen är orange från horisont till horisont, och regnet som faller är aska. Det dånar som av en flod. Folk bär sina möbler mot Themsen och lämnar dem på kajen när det inte går längre.",
  },
  justitiarien: {
    namn: "London 1848",
    text: "Gaslampor, sot och kolrök, och Themsen som stinker så att parlamentet hänger lakan doppade i klor för fönstren. Staden är rikare än någonsin. Den är också fattigare än någonsin, två gator bort.",
  },
  kammarherren: {
    namn: "Woolwich och London",
    text: "Rött tegel, höga murar med spjut på krönet och hundar som går längs muren i mörkret. Inne doftar det läder och pipa, och klockan i biblioteket slår en minut för sent.",
  },
  viskgalleriet: {
    namn: "Lady Astors hus",
    text: "Svarta basaltreliefer i rysk barock, människor och djur som rör sig i stearinljusets fladder. Musiken kommer före gästen. Allt luktar liljor, och under liljorna något som har legat för länge.",
  },
  rattslottet: {
    namn: "Råttslottet",
    text: "En teater i slummen, bullrig och för starkt upplyst, med arbetare, huliganer och bohemer som skrattar åt en hängning på scenen. Golvet klibbar av öl. Ingen här vet att det som händer på scenen är på riktigt.",
  },
  bryggeriet: {
    namn: "Dunsirns bryggeri",
    text: "Ånga, jäst och hett järn. Grå arbetare tappar öl ur kar stora som kyrkor, och maskinerna går aldrig tysta. Kontoren i andra änden är tysta som en bank.",
  },
  festen: {
    namn: "Festen för greven",
    text: "Kristallkronor, för många gäster och en kyla som drar genom salen när ingen dörr står öppen.",
    lasningar: [auspex(2, "Kylan har en riktning. Den går ner, mot källaren.")],
  },
  anfallet: {
    namn: "London natten då Sabbat kom",
    text: "Bud som springer genom snön, rök från tre håll samtidigt och klockor som slår fel timme. Staden vet inte att den är i krig. Den kommer att veta det i morgon.",
  },
  kryptan: {
    namn: "Kryptan",
    text: "Kall sten, runor som glöder svagt i golvet och ett ljud av något tungt som lyfter sig en tum i taget. Luften smakar koppar.",
    lasningar: [
      L(
        "abilities.occult",
        3,
        "Ockultism",
        "Ritualen är halvvägs. Den som bryter den nu tar med sig en del av den.",
      ),
    ],
  },
  stjarnkartan: {
    namn: "Kyrkan i London",
    text: "En kyrka som har sett bättre århundraden, med kalkat trä och fönster som släpper in mer kyla än ljus.",
  },
  kairo: {
    namn: "Kairo",
    text: "Damm, kryddor, kamelgödsel och kaffe. Basarerna är levande hela natten, och varje gränd har sitt eget ljud: hammare, böner, köpslående. Ormarna här har ben.",
    lasningar: [
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Pojken som säljer dadlar vid hörnet har sett dig tre gånger i kväll. Han säljer inga dadlar.",
      ),
    ],
  },
  alexandria: {
    namn: "Alexandria",
    text: "Havet, alltid havet, och ett gammalt kafé där gräset växer ur väggarna. Under staden finns en äldre stad, och under den en ännu äldre.",
  },
  "vagen-till-luxor": {
    namn: "Öknen och Nilen",
    text: "Sand som rör sig även när vinden ligger still, och en flod så bred att andra stranden bara är en mörkare linje. Om dagen är allt eld. Om natten är det så kallt att stjärnorna verkar frysa.",
  },
  eldhovet: {
    namn: "Eldhovet",
    text: "En tronsal under jorden med eld i skålar, trettio vakter längs väggarna och en luft som är för varm att andas för den som fortfarande andas. Allt är guld, och guldet är gammalt.",
    lasningar: [
      auspex(
        2,
        "Neferus ljus är så gammalt att det inte har någon färg kvar. Det har bara en riktning: mot dig.",
      ),
    ],
  },
  "lasarus-grav": {
    namn: "Lasarus grav",
    text: "En korsformad kulle på en rund slätt där inga andar finns. Under kyrkan: pelare som en skog, mosaiker som ingen har sett på sekler och en tystnad som trycker mot öronen.",
    lasningar: [
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Det finns inga andar här för att något har ätit dem. Det är inte dött. Det väntar.",
      ),
    ],
  },
  sjukhuset: {
    namn: "Massachusetts General",
    text: "Karbol, stärkta förkläden och elektriskt ljus som surrar. Nattsköterskorna går tyst i mjuka skor. På avdelningen sover åtta kvinnor, och en av dem säger ditt namn i sömnen.",
    lasningar: [
      L(
        "abilities.medicine",
        1,
        "Medicin",
        "Hon har ingen feber och inga sår. Hon har förlorat blod, mycket, och ingen läkare har frågat sig varför.",
      ),
    ],
  },
  massan: {
    namn: "S:t Leonards kyrka",
    text: "Murgröna på stenen, rökelse tjock som dimma och stearinljus framför Marias staty. Församlingen sitter i söndagskläder fast det är torsdag. Prästen biter på naglarna.",
    lasningar: [auspex(1, "Kalken på altaret har ett ljus som inte är vin. Det rör sig.")],
  },
  "roda-mattan": {
    namn: "Röda mattan",
    text: "Jazz från övervåningen, sprit i tekoppar och röken så tjock att lamporna har gloria. I källaren luktar det svett och blod och pengar, och publiken skriker efter mer av alla tre.",
  },
  banken: {
    namn: "Columbia Trust",
    text: "Marmor, mässing och tystnad. Klockan på väggen tickar högre än den borde. I konferensrummet står fyra stolar och en karaff vatten som ingen kommer att dricka.",
  },
  "trettio-ar": {
    namn: "Boston 1959",
    text: "Neon där det förr var gaslampor, bilar med fenor och radio från varje öppet fönster. North End luktar fortfarande bröd och tomat, men Röda mattan heter något annat nu.",
  },
  hamnen: {
    namn: "Hamnen",
    text: "Diesel, tång och fisk som har legat för länge. Lyftkranarna rör sig som jättefåglar mot himlen. Lådan från Alexandria står bland hundra andra och luktar cederträ.",
    lasningar: [
      auspex(
        1,
        "En av lådorna har ett ljus kring sig som inte hör till trä. Den är tung av något som inte väger.",
      ),
    ],
  },
  rattegangen: {
    namn: "Boston 1972",
    text: "Lysrör, kaffe i pappmuggar och journalister på domstolstrappan. Staden har blivit hårdare och tröttare. Klotter på stenen, och ingen som tvättar bort det.",
  },
  kyrkan: {
    namn: "S:t Leonard 1972",
    text: "Murgrönan är borta. Ljusen inne är elektriska utom vid Marias staty. Det luktar fortfarande rökelse, och under rökelsen krut.",
  },
  genevra: {
    namn: "Boston 1999",
    text: "Glas, stål och mobiltelefoner. Copley Square är upplyst hela natten. I hotellrummet luktar det klorin, och under klorinet aska.",
    lasningar: [auspex(2, "Rummet minns. Det är som att gå in i ett skrik som har stannat mitt i.")],
  },
  kulten: {
    namn: "Tunnlarna under staden",
    text: "Gamla tunnelbanetunnlar, stearinljus på rälsen och kalla väggar svettiga av fukt. Någonstans ovanför går ett tåg, och dammet faller från taket.",
    lasningar: [
      auspex(
        1,
        "Det som står i mörkret bakom predikanten har inget ljus alls. Det har ett hål där ljuset borde vara.",
      ),
    ],
  },
  "till-var-och-en-som-segrar": {
    namn: "Boston, hösten 1999",
    text: "En stad i krig utan att veta det: bränder i Dorchester, polisbilar utan sirener och fyra vägar ut ur staden där fyra telefoner väntar. Luften före ritualen är tät som före ett åskväder.",
  },
};

/** Läsningar av personer: vad Empati, Auspex, Medicin och liknande visar utöver det registret säger. */
export const PERSONLASNINGAR: Readonly<Record<string, readonly Lasning[]>> = {
  Paul: [
    L(
      "abilities.medicine",
      1,
      "Medicin",
      "Benet har läkt snett. Han har ont varje steg och har slutat märka det.",
    ),
  ],
  Synovea: [auspex(1, "Hennes ljus är för gammalt för hennes ansikte, och det skrattar.")],
  Marianna: [
    L("abilities.empathy", 2, "Empati", "Hon räknar utgångar för att hon har varit instängd förut."),
    auspex(1, "Kring henne finns ett tunt, blått ljus, och mitt i det något hårt som inte går sönder."),
  ],
  "Claudius Giovanni": [
    auspex(1, "Hans ljus är grönt och snålt, och det ryser när någon säger Cappadocius namn."),
  ],
  Hardestadt: [
    L(
      "abilities.politics",
      2,
      "Politik",
      "Han talar till Grundarna men ser på dörren. Han väntar på någon som inte är här.",
    ),
  ],
  "Durga Syn": [auspex(2, "Hon har inget ljus alls. Hon har en öppning, och ur den ser något tillbaka.")],
  Roderigo: [
    L("abilities.empathy", 1, "Empati", "Han skäms. Inte för vad han gör, utan för vem han gör det åt."),
  ],
  Japheth: [auspex(2, "Han är så gammal att hans ljus har blivit genomskinligt. Det finns inget hat i det.")],
  "Lady Meridie de Chancie": [
    L("abilities.empathy", 2, "Empati", "Hon är trött på att hålla ihop ett hus som vill falla isär."),
  ],
  "Julian Sanders": [auspex(1, "Charmen är äkta. Under den finns en hunger som inte är efter blod.")],
  Rose: [
    L(
      "abilities.empathy",
      1,
      "Empati",
      "Hon är inte rädd för dig. Hon är rädd för att någon ska se att hon inte är det.",
    ),
  ],
  Violetta: [
    auspex(3, "Ansiktet är en slöja. Under den finns ett annat, och det är inte fult. Det är sårat."),
  ],
  Gillespi: [auspex(1, "Kylan kommer från honom, inte från lagret.")],
  "Andre Mallotte": [
    L(
      "abilities.occult",
      2,
      "Ockultism",
      "Han luktar svavel under parfymen. Han har läst det han inte borde.",
    ),
  ],
  Marcel: [L("abilities.empathy", 1, "Empati", "Han vill att någon ska säga att han inte var värdelös.")],
  "Victoria Ash": [auspex(1, "Det hon ser är verkligt. Hennes rädsla är äkta, och den har ett mål.")],
  "Lady Astor": [
    L(
      "abilities.expression",
      2,
      "Uttryck",
      "Hon spelar fel i varannan takt med avsikt, för att se vem som märker det.",
    ),
  ],
  "Rosaura Rossellini": [
    auspex(1, "Andarna kring henne är trötta och rädda, men de stannar. Hon behandlar dem väl."),
  ],
  Neferu: [auspex(1, "Det går inte att se på hennes ljus länge. Det gör ont bakom ögonen.")],
  "Nora Ferraro": [
    L(
      "abilities.medicine",
      1,
      "Medicin",
      "Hon har förlorat mycket blod och tar det bättre än hon borde. Någon har gett henne något.",
    ),
    auspex(1, "Hennes ljus är varmt och rött, och i mitten en tunn tråd som leder bort, mot någon annan."),
  ],
  "Andreas Giovanni": [L("abilities.empathy", 2, "Empati", "Han är ensam. Det är därför han är grym.")],
  "Effie Feng": [auspex(1, "Hon ser dig se henne. Hon ler.")],
  "Teresa Powers": [
    L(
      "abilities.investigation",
      2,
      "Utredning",
      "Anteckningsboken är full av datum. Ditt står överst på en sida, understruket.",
    ),
  ],
  "Francis Milliner": [
    L(
      "abilities.empathy",
      2,
      "Empati",
      "Han är rädd för en enda sak: att familjens unga ska få veta vad han är.",
    ),
  ],
  Lillian: [L("abilities.empathy", 1, "Empati", "Hon tror på det hon säger. Det är det farliga.")],
  Kevin: [L("abilities.empathy", 1, "Empati", "Han vill hem. Han har bara glömt att han får.")],
};

/** Det som syns i en platsruta: grundtexten eller variant, och läsningar som rollen klarar. Samma för båda spelen. */
export function platsNote(
  p: Plats | undefined,
  meets: (c: Condition) => boolean,
  trait: (ref: string) => number,
): { namn: string; text: string; lasningar: { namn: string; text: string }[] } | null {
  if (!p) return null;
  const v = p.varianter?.find((x) => x.when.every(meets));
  return {
    namn: p.namn,
    text: v?.text ?? p.text,
    lasningar: (p.lasningar ?? [])
      .filter((l) => trait(l.ref) >= l.min)
      .map((l) => ({ namn: l.namn, text: l.text })),
  };
}

/** Det som syns i scenens platsruta i Giovannikrönikan. */
export function platsFor(
  storyId: string,
  meets: (c: Condition) => boolean,
  trait: (ref: string) => number,
): { namn: string; text: string; lasningar: { namn: string; text: string }[] } | null {
  return platsNote(PLATSER[storyId], meets, trait);
}

/** Röster för en nod: människans före förvandlingen, vampyrens efter. Högst två. */
export function rosterFor(
  storyId: string,
  nodeId: string,
  mortal: boolean,
  meets: (c: Condition) => boolean,
): { name: string; line: string }[] {
  return (ROSTER[`${storyId}/${nodeId}`] ?? [])
    .filter((r) => (mortal ? r.bara !== "vampyr" : r.bara !== "manniska"))
    .filter((r) => !(mortal && (r.rost === "Hungern" || r.rost === "Odjuret")))
    .filter((r) => (r.when ?? []).every(meets))
    .slice(0, 2)
    .map((r) => ({ name: r.rost, line: r.text }));
}

/** Det rollen kan läsa i en person med sina förmågor. */
export function lasningarFor(namn: string, trait: (ref: string) => number): { namn: string; text: string }[] {
  return (PERSONLASNINGAR[namn] ?? [])
    .filter((l) => trait(l.ref) >= l.min)
    .map((l) => ({ namn: l.namn, text: l.text }));
}
