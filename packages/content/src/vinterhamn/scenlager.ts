/**
 * Scenens lager i Vinterhamn (designgenomgången 14 december): platsens ruta, som Giovannikrönikan redan har. Rutan
 * säger hur platsen ser ut, låter och luktar, och den som har rätt förmåga eller färdighet ser mer.
 *
 * Nyckeln är platsens id i platskatalogen, så att varje berättelse på samma plats får samma ruta. Rösterna i
 * Vinterhamn kommer från det inre livet (inre-livet i regelmotorn), inte härifrån.
 */
import type { Lasning, Plats } from "../giovanni/scenlager.ts";

const L = (ref: string, min: number, namn: string, text: string): Lasning => ({ ref, min, namn, text });

export const VINTERHAMN_PLATSER: Readonly<Record<string, Plats>> = {
  "kaj-4": {
    namn: "Kaj 4",
    text: "Betong som aldrig torkar, pollare med rostränder och containrar staplade tre i höjd. Vinden kommer rakt från vattnet och bär diesel, tång och något sött som har ruttnat i en lastpall. Kranarna står stilla men lamporna på dem blinkar.",
    lasningar: [
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Kameran vid grinden pekar mot vattnet, inte mot vägen. Någon har vridit den, och ingen har vridit tillbaka.",
      ),
      L(
        "disciplines.auspex",
        1,
        "Auspex",
        "Under dieseln finns blod, gammalt och tvättat. Det har spolats bort med slang flera gånger på samma ställe.",
      ),
    ],
  },
  nattkliniken: {
    namn: "Nattkliniken",
    text: "Lysrör som surrar, plaststolar fastskruvade i golvet och en kaffeautomat som tar mynt men inte ger något. Det luktar handsprit och våta jackor. Någon i väntrummet hostar hela tiden, och ingen tittar upp.",
    lasningar: [
      L(
        "abilities.medicine",
        1,
        "Medicin",
        "Journalerna på disken har för få sidor. Den som skriver dem här skriver bara det som måste stå.",
      ),
      L(
        "abilities.empathy",
        2,
        "Empati",
        "Personalen är trött på ett sätt som inte går över med sömn. De har sett saker de inte får berätta.",
      ),
    ],
  },
  stadsmuseet: {
    namn: "Stadsmuseet",
    text: "Marmor, mässing och ett tak så högt att ljuset inte räcker upp. Vakternas steg ekar längre än de borde. I trapphallen står de som räknas, och de som vill räknas står ett trappsteg längre ner.",
    lasningar: [
      L(
        "abilities.etiquette",
        2,
        "Etikett",
        "Ingen står med ryggen mot den stora trappan. Det är inte artighet, det är en regel ingen har skrivit ner.",
      ),
      L(
        "disciplines.auspex",
        2,
        "Auspex",
        "Färgerna i rummet är dämpade och vaksamma. En enda aura brinner hett, och den tillhör någon som ler.",
      ),
    ],
  },
  "sista-skiftet": {
    namn: "Sista Skiftet",
    text: "En bar under järnvägsbron där tågen skakar glasen var tjugonde minut. Det luktar öl, ved och blöta hundar fast det inte finns några hundar. Bardisken är sliten blank av armbågar.",
    lasningar: [
      L(
        "abilities.streetwise",
        1,
        "Gatuvett",
        "Alla sitter så att de ser dörren. Utom en, som sitter så att han ser dig.",
      ),
      L(
        "abilities.awareness",
        2,
        "Förnimmelse",
        "Golvet bakom disken låter ihåligt när Nadja går över det. Det finns en källare som inte står på ritningarna.",
      ),
    ],
  },
  farjeterminalen: {
    namn: "Färjeterminalen",
    text: "En hall av glas och stål byggd för fler resenärer än som kommer. Utroparen läser upp avgångar för ingen. Ute på kajen slår vattnet mot pålarna, tungt och jämnt.",
    lasningar: [
      L(
        "abilities.investigation",
        2,
        "Utredning",
        "Samma bil har stått på korttidsparkeringen i tre veckor. Biljetten i rutan är förnyad varje dygn.",
      ),
    ],
  },
  stadsarkivet: {
    namn: "Stadsarkivet",
    text: "Hyllor som går längre in än huset borde räcka, och ett damm som lägger sig på tungan. Lampan över läsbordet tänds bara när någon rör sig, så mörkret flyttar efter dig.",
    lasningar: [
      L(
        "abilities.investigation",
        1,
        "Utredning",
        "Några lådor har nyare etiketter än de andra. Någon har gått igenom just de åren, och lagt tillbaka dem nästan rätt.",
      ),
      L(
        "abilities.occult",
        2,
        "Ockultism",
        "Ett av registren är skrivet i två händer. Den andra handen har levt längre än pappret.",
      ),
    ],
  },
  vantsalen: {
    namn: "Väntsalen",
    text: "Centralstationens gamla väntsal: träbänkar, en klocka som går en minut fel och ett golv i svart och vitt. Här väntar de som inte har någon annanstans att vara. De som jagar vet det.",
    lasningar: [
      L(
        "abilities.empathy",
        1,
        "Empati",
        "Kvinnan på bänken längst in väntar inte på ett tåg. Hon väntar på att någon ska fråga.",
      ),
      L(
        "disciplines.auspex",
        1,
        "Auspex",
        "En av resenärerna har ingen aura alls. Bara ett blekt grått, som en bild av en människa.",
      ),
    ],
  },
  varvet: {
    namn: "Varvet",
    text: "En torrdocka utan fartyg, och ett skrov som har stått halvfärdigt så länge att det har blivit en del av staden. Rosten luktar järn, nästan som blod. Det droppar överallt.",
    lasningar: [
      L(
        "abilities.survival",
        1,
        "Överlevnad",
        "Någon sover i skrovet. Det finns en filt, tomburkar och ett ljus som har brunnit ner till plåten.",
      ),
      L(
        "abilities.streetwise",
        2,
        "Gatuvett",
        "Stängslet är klippt på tre ställen, och lagat på två. Den som lagade det ville att du skulle ta det tredje.",
      ),
    ],
  },
  "sodra-torget": {
    namn: "Södra torget",
    text: "Kullersten, en kiosk med neddragen lucka och en klocka i ett torn som ingen längre ställer. Bageriet på hörnet tänder ugnarna klockan fyra. Det är det första som luktar morgon i hela Söderport.",
    lasningar: [
      L(
        "abilities.empathy",
        1,
        "Empati",
        "Folk här hälsar på varandra. De vet vilka som hör till, och de ser att du inte gör det än.",
      ),
    ],
  },
};
