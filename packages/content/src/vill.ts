/**
 * Vad den berörda själv vill (manusinventeringen, korrigeringsplanen 12 december). Ett utkast av Claude ur
 * berättelserna och korrigeringsplanen, för författaren att skriva om. Visas i inventeringens kolumn Vill, så att
 * varje val kan prövas mot vad människan på andra sidan har för egen sak.
 */
import { NPCS } from "./npcs.ts";

export const WANTS: Readonly<Record<string, string>> = {
  // Giovannikrönikan, del I: nätterna mellan huvudscenerna (14 december).
  "Fader Mihai":
    "Att hans församling klarar sig genom vintern, och att Gud ännu hör den som ber för de förlorade.",
  Anca: "Att någon kommer tillbaka till henne för hennes egen skull, och att hon får veta sanningen.",
  Ferenc: "Att få sina pengar, och att byn ser honom som en hederlig man.",
  Dorottya: "Att komma hem till sin döde mans grav levande, och slippa bordet hon har drömt om.",
  "Byn under Deverick": "Att borgen ovanför ska låta dem vara, och att de som försvinner ska komma tillbaka.",
  "Broder Clement": "Att djävulen i Karpaterna ska ställas inför Gud, och att någon ska tro honom.",
  "Fader Dominic": "Att få rätt inför Rom, och att elden ska rena det han har sett.",
  "Garvaren i Deverick": "Att komma hem från krogen utan att frun märker hur mycket han har druckit.",
  Zsófia: "Att slippa sin mans händer, och att ingen i byn ska se blåmärkena.",
  Rozália: "Att hennes man ska överleva febern, och att hennes syskon ska finna frid var det än är.",
  // Giovannikrönikan, del II: nätterna i Rom, Alperna och London (14 december).
  "Lady Dimitra": "Att springa fri, och att ha någon att springa med som inte är rädd.",
  "Mistress Fanchon": "Att binda till sig dem som kan bli användbara, och att aldrig behöva be om något.",
  Ugo: "Att påvens garde aldrig hittar honom, och att någon annan gör det smutsiga arbetet.",
  "Samuel Corcos": "Att komma hem till sin familj innan gardet tröttnar på att leka.",
  "Gardisten vid grinden": "Att ha roligt på någon annans bekostnad en natt till, utan följder.",
  "Gardisten Matteo": "Att få sin lön och sin pension, och att ingen frågar vad han har sett i katakomberna.",
  Marchettus:
    "Att få det att ta slut, på ett eller annat sätt, och att någon ser honom som något annat än en hund.",
  "Lady Theophana": "Att komma ut ur cellen och se om hennes drömmar stämmer.",
  "Giacomo Pinti": "Att få betalt för sitt arbete och slippa veta vad han binder in.",
  "Broder Anselm": "Att ingen resande ska frysa ihjäl i passet medan han har vakten.",
  "De döende vid Finsbury": "Att någon ska märka att de fortfarande lever.",
  "John Gaunt": "Att hans fru ska slippa dö ensam, och att han själv ska få leva.",
  // Giovannikrönikan, del III: nätterna i London och Egypten (14 december).
  "Skärvan i askan": "Att få gå vidare, eller åtminstone tillhöra någon som minns vem den var.",
  "Claudius tjänsteflicka": "Att få lämna huset på Isle of Dogs innan hon inte längre vill det.",
  "Ezra Holloway": "Att skriva något som överlever honom, och att få betalt för det medan han lever.",
  "Henrietta i grönt siden": "Att musiken ska fortsätta.",
  "Mr Ashby": "Att tjäna nog i Kairo för att aldrig behöva åka hem till Leeds.",
  "Prästinnan Nefret": "Att Lilims barn ska överleva Giovanni, och att ingen ska få äga dem.",
  Yusuf: "Att få fram karavanen och alla i den, och skratta åt det efteråt.",
  // Giovannikrönikan, del IV: Boston 1929–1999.
  "Frankie Callahan":
    "Att bli något mer än en spritlangare från Southie, och att få välja själv vad det kostar.",
  "Eamon Walsh": "Att betala av skulden till familjen och komma hem till sina barn med båda ögonen kvar.",
  Reginald:
    "Att arbeta av sin tid i skärselden, och att det mörka under hans röst aldrig får tala för honom.",
  "Sal Benedetto": "Att komma levande ur ringen och åka hem till Providence med pengarna.",
  "Agnes Callahan": "Att inte bli gammal ensam bredvid en man som inte blir det.",
  "Margaret Doyle": "Att göra sin plikt i juryn och komma hem till sin katt.",
  "Rosa Bellini": "Att någon äntligen frågar, och att hon får dö i sin egen säng.",
  "Hector Ramos": "Att ta sig igenom natten utan att behöva öppna lådorna.",
  "Nora Ferraro":
    "Att få veta vem mannen eller kvinnan i medaljongen är, och att få leva sitt eget liv i stället för någon annans.",
  "Doktor Abbott": "Att någon skriver under, så att han kan gå hem före gryningen.",
  "Andreas Giovanni":
    "Att förstå vad som blir kvar av en människa när blodet har tagit allt, och att aldrig själv bli rädd.",
  "Stephano Giovanni": "Att familjen i Boston blir hans, med respekt från dem som står under honom.",
  "Hank Rothenstein":
    "Att kunna skaffa allt åt alla och slippa förvandlingen, och att någon är vänlig mot honom ibland.",
  "Charles Solomon": "Att behålla sin klubb och sin son, och att ingen italienare tar det han har byggt.",
  "Effie Feng": "Att ingen av hennes egna hittar henne, och att den nya staden står i skuld till henne.",
  "Tommy Doyle": "Att komma levande ur ringen och betala hyran.",
  "Francis Milliner": "Pengar, och att Kennedys aldrig får det som borde ha varit hans.",
  "Peter Solomon": "Att bli något större än sin far, och att herrarna på Beacon Hill håller vad de lovade.",
  "Teresa Powers": "Att skriva den sanna historien om maffian i New England, och att någon vill höra den.",
  "Jason Milliner": "Makt inom familjen, mer än hans farbror bryr sig om.",
  "Micky Patriarca": "Att vinna matchen och komma hem till Providence.",
  "William Halbert": "Att döma familjen Giovanni, vad det än kostar honom.",
  "Terrance Monk":
    "Att få sina vittnen till domstolen levande, och slippa förstå sådant han inte kan förklara.",
  Genevra: "Att sälja det hon vet dyrt, och överleva familjen en gång till.",
  Lillian: "Att döden ska bli en dörr, och att hennes barn väntar på andra sidan.",
  Kevin: "Att höra till något, och att hans mor slutar gråta.",
  "Danny Russo": "Att förstå vad Marianna gav honom, och att familjen slutar se på honom som en kniv.",
  "Paul DiCarlo": "Att alla kommer hem i kväll, också de han inte tycker om.",
  "Familjens tjänare":
    "Att komma levande ur kyrkan, och att någon säger dem vad de är skyldiga och till vem.",
  Polisteknikern: "Att få betalt för ett fingeravtryck och sedan glömma bort det.",
  "Max Lowell": "Boston, åt Sabbat och åt honom själv.",
  "Quentin King": "Att Rundabordet håller, och att ingen ser att kungen är rädd.",
  Bostonborna: "Att komma hem i natt, utan att veta vad som gick förbi dem på gatan.",
  // Giovannikrönikan, del I: källardörren (redaktionella genomgången 13 december).
  "Matrosen Dick": "Att komma hem till Dover levande, och att någon tror på det han hörde.",
  Anna: "Att få veta var hennes mor är, och att slippa bli nästa på torget.",
  Gerold: "Att komma bort från slottet där herrarna dricker av sitt folk, och aldrig mer höra ett jakthorn.",
  Silas: "Att komma levande ur kryptan, och slippa en herre som lämnar honom kvar.",
  Ilona: "Att komma ut ur kedjorna med tungan kvar, och att ingen annan betalar för det.",
  "De märkta på Ludgate": "Att komma över floden innan pöbeln hittar deras dörr.",
  Tjänsteflickan: "Att få gå ur rummet innan någon ber henne om något hon inte kan säga nej till.",
  Paul: "Att komma hem till sin mor med båda benen, och att aldrig behöva hålla en dörr mot någon igen.",
  // Giovannikrönikan, del III (G10).
  Marcel: "Hämnd på dem som lämnade honom, och att få veta vad som hände med hans hustru.",
  Carlyle: "Att hans herre har vad han behöver innan han vet att han behöver det.",
  "Lady Anne Bowesley":
    "Att skaparen håller London, och att hon själv inte står i vägen när han inte gör det.",
  Tjuvskyttarna: "Att få gå hem till sina familjer med alla fingrar kvar.",
  "Hortense Holden":
    "Att London tror att han slog tillbaka Sabbat ensam, och att hans barn inte gör honom till åtlöje.",
  "Victoria Ash": "Att bli tagen på allvar, och att slippa se sin döde älskare i varje fönster.",
  "Monsieur Pachard": "Att Tremere slipper be Ventrue om något, och att få läsa Sargonfragmentet.",
  "Fader Coughlin": "Att få sova, och att hans företrädare får vila i det goda namn han förtjänar.",
  "Alice Seymour": "Att se greve Dunlop falla, och att ha lite roligt medan det händer.",
  "Lady Astor": "Att London faller för Sabbat när hon har byggt färdigt, inte en dag förr.",
  "Doktor Streck": "Att de unga lämnar sina äldste, och att han inte är där när räkningen kommer.",
  Marron: "En publik som skrattar, och en pjäs som ingen glömmer.",
  "Skådespelaren i Råttslottet": "Att komma ner från scenen levande.",
  "Catherine Baker": "Att siffrorna går ihop, och att hennes arbetsgivare är den goda man hon tror.",
  "Lucretia Giovanni": "En motståndare som kan hålla en klinga, och sin herres tacksamhet.",
  "John Dunsirn": "Att Ambrogino får det han söker, och att Dunsirns får behålla sitt bryggeri.",
  "Greve Dunlop": "Att Mithras hus faller, och att London till sist är fritt för en skotte.",
  "Fångarna i blodhusen": "Att komma ut.",
  "Ambrogino Giovanni": "Gudomen, och att ingen förstår vad han gör förrän det är gjort.",
  "Mukhtar Bey":
    "Att Kairo förblir en stad där alla som håller hans lagar får leva, och att Setiterna stannar på andra stranden.",
  "Hank Biggs": "Pengar, en drink, och att ingen frågar varför han lämnade England.",
  "Rosaura Rossellini":
    "Att hitta Marianna innan Ambrogino tröttnar på att vänta, och att hennes bror överlever det.",
  "Baldesar Rossellini": "Att komma hem till Italien, och att syster slutar säga åt honom vad han ska göra.",
  "Kenneth Stahl": "Att romarna reser hem igen och lämnar hans affärer i fred.",
  Ionna: "Att hennes hov får drömma ostört, och att ingen ljuger för henne under hennes eget tak.",
  Antonius: "Att föra rätt gäster till prinsessan, och fel gäster ut ur labyrinten.",
  Omega: "Att Giovanni betalar för Lamias död, och att kulten får finnas kvar utan att ormarna ser den.",
  "Jocalos budbärare":
    "Att föra fram sin herres ord, och att främlingarna kommer till Eldhovet av egen vilja.",
  Glycon: "Att se främlingarna falla, en liten bit i taget.",
  Alexei: "Att förstå vad som gör en vampyr till en gud, och att äga den förståelsen ensam.",
  Sobek: "Att hovets gäster lämnar det fattigare i själen än de kom, och att det ser ut som deras eget val.",
  Neferu: "Att allt som är gammalt i Egypten förblir Sets, och att främlingarna lär sig det.",
  "Slavarna i Eldhovet": "Att stå kvar på brädet när partiet är slut.",
  // Giovannikrönikan, del II (G9).
  Bernini: "Att bli förvandlad, och att få visa de högfärdiga herrarna att han alltid var värd det.",
  Lucinda: "Att överleva Rom ett år till utan att någon märker att hon har börjat hata det hon gör.",
  "Alfonse D'Sarcina":
    "Att sälja det förbjudna till de mäktiga och ha dem i fickan, utan att någon av dem kommer för nära.",
  Sigismundo: "Att farbror Alfonse inte blir arg, och att ljuden i huset slutar.",
  "Toby Entwhistle": "Pengar nog att slippa vägen, och att inte supa ihjäl sig i en gränd i Rom.",
  "Tomas Frascatore": "Sin femtedel av varje anställning, och lugn i krogen.",
  "Adonijah ben Reuven":
    "Att golemen blir klar innan den behövs, och att de dödas barn hjälper till mot ormen.",
  "Madame Kloak": "Att veta mer än alla andra, och att få se de fina herrarna be.",
  "Mario Giovanni": "Att kusinen Ambrogino misslyckas, och att det ser ut som någon annans förtjänst.",
  "Dieter Frankel":
    "Att få vara i fred med sina språk, och att ingen drar in honom i det som händer på berget.",
  "Manfred von Schorr":
    "Att hålla tolv vampyrer vid liv i en stad som bränner häxor, och vargarna utanför murarna.",
  "Lady Meridie de Chancie":
    "Att hitta en väg för vårt slag att leva med Besten, och att få andra att välja den fritt.",
  "Lord Alexandre": "Att Sabbat blir en familj av fria, och att ingen gör Vinculum till en boja.",
  "Master Frazier": "Att hans handelshus vinner, vilken sekt som än gör det.",
  "Lady Melisande": "Njutning, skönhet och att få skapa sina änglar utan att någon säger att det är ont.",
  Intisar: "Att Setiterna fördärvas inifrån, och att ingen ser vad hon har bjudit in för att göra det.",
  Veradis: "Att Kains barn blir värdiga att samlas igen, och att hennes egna slutar vara får.",
  Theron: "Att galenskapen får vara fri, och att någon förstår innan natten kommer.",
  "Julian Sanders": "Spänning, ett byte som jagar tillbaka, och en väg som låter Besten leka.",
  Vadislava: "Att den som förstår sitt blod kommer hem, och att de gamla monstren får betala.",
  Haakon: "Frid med Besten, som vargen har, och någon att springa i skogen med.",
  "Lord Mendel": "Att få studera fritt, och att få sällskap av någon som läser.",
  "Mateusz Gryzbowsky": "Att veta mer än alla andra i huset, och att få betalt för det.",
  "Sångaren från Basel": "Att få gå hem till Basel, och att få sjunga igen.",
  "Kapten Burr": "Att få skeppet över Kanalen helt, och att hans herre får tillbaka det han förlorade.",
  "Lester Vance":
    "Att hinna fram till London i tid, och att skriva en dikt som ingen behöver läsa för att förstå.",
  "Charles Robin": "Delägare till sitt värdshus, och att herrskapet trivs.",
  "Joseph Gaiman":
    "Att Vance kommer fram och att Rose klarar sig; två sekler senare, att Ventrue fortfarande håller London.",
  "Prins Mithras": "Fred i sin stad, Maskeraden hel och Tremere under kontroll.",
  Valerius: "Prinsens förtroende, och smuts på hertigparet Amber.",
  "Geoffrey Leigh": "En rak jakt, Violetta och vildmarken.",
  Violetta: "Att Camarillan står, och att hennes egen sak går vidare utan att någon ser den.",
  Rose: "Att häxjägaren får betala för hennes far.",
  "Dr Hopkins": "Nya syndare att hänga, och pengarna som kommer med dem.",
  Gillespi: "Att Ambrogino lämnar London, och att hans egna affärer överlever det.",
  Catherine: "Att aldrig bli lämnad igen, och att ingen får veta vad de gjorde.",
  "Tobias Leveler": "Att hans vänner klarar sig, och att tyrannerna får betala.",
  Snee: "Att mardrömmarna slutar, och att England är som det var.",
  "Andre Mallotte":
    "Att äntligen få den storhet han alltid förtjänat, och att Grundarna aldrig hittar honom.",
  Freia: "En jakt som slutar med ett skrik.",
  Frigga: "En jakt som slutar med ett skrik.",
  "Greve Jocalo": "Skrifterna, eller den som håller dem.",
  // Giovannikrönikan, del I (G4).
  Hardestadt: "Att de fredlösa brinner, och att äran för det blir hans och ingen annans.",
  "Mästarinnan Fanchon":
    "Att inget som går att använda slösas bort, och att det som används binds till henne.",
  "Josef von Bauren": "Att Grundarnas förbund håller, och att ingen ser för noga på hur.",
  "Rafael de Corazón": "Att människorna aldrig får veta, så att ingen av Kains barn hamnar på bålet.",
  "Milov Petrenkov": "Att förrädare dör, fort, innan de hinner förråda igen.",
  Camilla: "Att kvällen inte blir tråkig.",
  "Adana de Sforza": "Att se åt vilket håll de andra lutar innan hon säger något.",
  "Durga Syn": "Att de tretton får spela den roll hon har sett i blodet, vad den än är.",
  "en gammal kvinna": "Att de tretton får spela den roll hon har sett i blodet, vad den än är.",
  Roderigo: "Att så många som möjligt överlever, och att ingen frågar vem han egentligen tjänar.",
  "Claudius Giovanni": "Att Cappadocius själ blir hans, och att ingen hinner hejda honom.",
  Lothar: "Att herren Giovanni får det han vill, och att ingen tar hans plats vid herrens sida.",
  "din skapare": "Att barnet hen gjorde i panik inte blir ett hot.",
  Japheth: "Att hans fader inte går i fällan, eller att han själv får ett skäl att förlåta.",
  Cappadocius: "Att få veta vad döden är, också om det kostar honom livet.",
  "Lady Jadviga Almanov":
    "Att få äran för att ha fällt Claudius, och att Hardestadt inte tar den ifrån henne.",
  Marianna: "Att aldrig mer sitta vid ett bord där hon är maten, och att få veta vad hon är nu.",
  Stråtrövaren:
    "Att få gå hem med livet i behåll, och att aldrig mer ta betalt av en man med ärr i ansiktet.",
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
