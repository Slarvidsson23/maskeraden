/**
 * Platser som lever (steg 7). Den som står på en plats kan vänta och se: en timme, och något händer som hon inte har
 * sett förut. Händelserna är små. De flesta lämnar något efter sig: en kunskap, ett rykte, ett minne hos någon, en
 * tråd till ett uppdrag. Några är bara staden som andas. Ingen händelse upprepas för samma roll.
 */
import type { Condition, Effect } from "../../rules-engine/src/index.ts";

export interface PlaceEvent {
  key: string;
  text: string;
  requires?: readonly Condition[];
  effects?: readonly Effect[];
}

const know = (
  key: string,
  title: string,
  text: string,
  certainty: "säker" | "trolig" | "hörsägen" = "trolig",
): Effect => ({
  type: "knowledge",
  key,
  title,
  text,
  certainty,
});

export const PLACE_EVENTS: Readonly<Record<string, readonly PlaceEvent[]>> = {
  stadsmuseet: [
    {
      key: "stadsmuseet.trappan",
      text: "En vakt i grå uniform går sin runda med en ficklampa han inte tänder. När han passerar Tove Svarte nickar han, och hon nickar tillbaka. Han vet inte vad hon är. Han vet bara att det har varit lugnare på hans skift sedan hon började stå där.",
    },
    {
      key: "stadsmuseet.montern",
      text: "I montern vid trappan ligger en sigillring från 1600-talet. Skylten säger att den tillhörde en rådman som försvann. Någon har lagt ett visitkort lutat mot glaset, med ett enda ord på: ”Fortfarande.”",
      effects: [
        know(
          "plats.stadsmuseet.ringen",
          "Ringen i montern",
          "Någon i Elysium har lämnat ett kort vid en sigillring från 1600-talet: ”Fortfarande.” Ringens ägare försvann, enligt skylten.",
          "hörsägen",
        ),
      ],
    },
    {
      key: "stadsmuseet.alva",
      text: "Alva Hed korsar golvet med en kopp te hon inte dricker. Hon stannar vid dig precis länge nog för att säga: ”Seneschalen skriver ner allt. Också det man inte säger.” Sedan är hon borta i mängden igen, och du vet inte om det var en varning eller ett erbjudande.",
      effects: [{ type: "relation", npc: "alva-hed", trust: 1, note: "Gav dig ett råd i Elysium." }],
    },
  ],
  "sista-skiftet": [
    {
      key: "sista-skiftet.bryggan",
      text: "Två hamnarbetare grälar vid bardisken om vem som ska bjuda. Nadja ställer fram två glas utan att fråga och tar betalt av ingen av dem. ”Skulder”, säger hon till dig när de har gått. ”Alla i det här rummet är skyldiga någon. Det är det som gör dem lätta att tycka om.”",
    },
    {
      key: "sista-skiftet.toaletten",
      text: "På toaletten har någon skrivit ett telefonnummer med läppstift på spegeln, och under det: ”Om du har sett mannen med handskarna.” Numret är överstruket. Någon har skrivit ett nytt bredvid, med kulspetspenna.",
      effects: [
        know(
          "plats.sista-skiftet.spegeln",
          "Numret på spegeln",
          "Någon på Sista Skiftet letar efter mannen med handskarna och har lämnat ett nummer. Någon annan har strukit det och skrivit ett nytt.",
          "hörsägen",
        ),
      ],
    },
    {
      key: "sista-skiftet.lea",
      text: "Lea Nordin sitter i ett hörn med en öl och ett anteckningsblock. Hon skriver inte. Hon tittar på dörren varje gång den öppnas. När hon ser att du märkt det slår hon ihop blocket och låtsas läsa menyn.",
      requires: [{ type: "knows", key: "spår.redaktionen", value: false }],
      effects: [
        know(
          "plats.sista-skiftet.lea-vantar",
          "Lea väntar på någon",
          "Lea Nordin sitter på Sista Skiftet och tittar på dörren. Hon väntar på någon hon är rädd för, eller på någon som ska komma med pengar.",
        ),
      ],
    },
  ],
  "kaj-4": [
    {
      key: "kaj-4.bandet",
      text: "Avspärrningsbandet fladdrar i vinden. Någon har knutit en röd ros vid stolpen, och den är färsk. Det finns inga spår i snön runt den, som om den har lagts dit från andra sidan bandet.",
    },
    {
      key: "kaj-4.patrullen",
      text: "En polisbil glider förbi längs kajen med släckt blåljus. Den saktar in, och föraren ser rakt på dig genom rutan. Sedan kör den vidare. På kajen efter den ligger ett kvitto från en bensinmack i Söderport, daterat natten mot tisdag.",
      effects: [
        know(
          "plats.kaj-4.kvittot",
          "Kvittot från bensinmacken",
          "Någon tappade ett kvitto från en bensinmack i Söderport på kaj 4. Det är daterat natten mot tisdag. Det kan betyda allt eller ingenting.",
          "hörsägen",
        ),
      ],
    },
    {
      key: "kaj-4.annika",
      text: "Annika Salo står och röker vid containern med pärmen under armen. Hon pratar i telefon med någon som hon kallar ”gumman”, och hennes röst är helt annan än när hon pratar med dig. När hon lägger på ser hon på klockan och säger högt, till ingen: ”Sex timmar till.”",
      effects: [{ type: "npc", npc: "annika-salo", delta: 0, note: "Såg henne prata med sin dotter." }],
    },
  ],
  nattkliniken: [
    {
      key: "nattkliniken.vantrummet",
      text: "I väntrummet sitter en man med en handduk lindad runt handen. Det har blött igenom. Han har väntat i tre timmar, säger han, och han tänker vänta tre till. Lukten når dig innan orden gör det, och du märker att du har slutat lyssna på vad han säger.",
      requires: [{ type: "hungry" }],
    },
    {
      key: "nattkliniken.radion",
      text: "Radion i receptionen spelar en gammal schlager. Sjuksköterskan bakom glaset nynnar med, och tystnar när hon ser dig. Hon frågar inte vad du vill. Hon räcker fram en kölapp, nummer 14. Det står 9 på skärmen. Det har stått 9 sedan du kom in.",
    },
    {
      key: "nattkliniken.hassan",
      text: "Nattvakten Hassan går förbi med en termos och nickar åt dig som om ni har träffats förut. ”De har slutat ringa polisen nu”, säger han. ”Inez säger att det är löst. Det är inte löst.”",
      effects: [
        know(
          "plats.nattkliniken.hassan",
          "Det som inte är löst",
          "Nattvakten på Nattkliniken säger att blodet som försvann aldrig hittades, fast administratören säger att saken är löst.",
        ),
      ],
    },
  ],
  farjeterminalen: [
    {
      key: "farjeterminalen.skapen",
      text: "Bagageskåpen längs väggen har små gröna lampor. En av dem blinkar rött: skåpet har varit stängt för länge, och terminalen kommer att tömma det. Det är nummer 38. Bredvid, nummer 41, lyser grönt.",
    },
    {
      key: "farjeterminalen.utrop",
      text: "Högtalarna ropar ut en person som ska infinna sig vid informationsdisken. Namnet låter som Viktor Ed, men utroparen läser fel. Ingen kommer. Efter en stund ropar hon ut namnet igen, rätt den här gången, och fortfarande kommer ingen.",
      effects: [
        know(
          "plats.farjeterminalen.utropet",
          "Någon letar efter Viktor",
          "Färjeterminalen ropade ut Viktor Ed till informationsdisken. Han kom inte. Någon vill få tag på honom och vet att han rör sig här.",
        ),
      ],
    },
    {
      key: "farjeterminalen.handskarna",
      text: "En lång man i grå rock står vid biljettautomaten och läser tidtabellen. När han vänder sig om ser du att han inte har handskar. Hans händer är helt vanliga. Han går ut genom glasdörrarna, och du står kvar och känner dig dum.",
    },
  ],
  stadsarkivet: [
    {
      key: "stadsarkivet.lampan",
      text: "En skrivbordslampa lyser i läsesalens bortre hörn, men stolen framför den är tom. På bordet ligger ett registerkort med ett namn som någon har strukit över så hårt att pennan har gått igenom papperet.",
    },
    {
      key: "stadsarkivet.carl",
      text: "Carl Holm sitter vid ett av långborden med en bok som inte är hovets protokoll. Han ser upp när du kommer in och stänger den inte. ”De flesta som kommer hit på natten letar efter sig själva”, säger han. ”De hittar sällan det de letar efter. De hittar vad andra skrev om dem.”",
      requires: [{ type: "npc", npc: "carl-holm", met: true }],
      effects: [
        { type: "relation", npc: "carl-holm", trust: 1, note: "Talade med dig i arkivet, utan protokoll." },
      ],
    },
    {
      key: "stadsarkivet.lanekortet",
      text: "Vid personalingången ligger ett lånekort som någon har tappat. Det är Lea Nordins. Det sista stämpeldatumet är i går, och avdelningen är ”Bolagsregister, 1940-tal”.",
      effects: [
        know(
          "plats.stadsarkivet.lanekortet",
          "Leas lånekort",
          "Lea Nordin har lånat ur bolagsregistret från 1940-talet i Stadsarkivet, senast i går.",
          "säker",
        ),
      ],
    },
  ],
  vantsalen: [
    {
      key: "vantsalen.bankarna",
      text: "En kvinna sover sittande med en barnvagn bredvid sig. Vagnen är full av plastpåsar, inte av ett barn. En väktare går förbi, ser på henne och låter henne vara. När han ser på dig gör han inte det.",
    },
    {
      key: "vantsalen.tidningen",
      text: "Någon har lämnat en av morgondagens tidningar på bänken, fortfarande med bandet från tryckeriet runt sig. Första sidan handlar om hamnen. Det är inte Lea Nordins byline. Det är ingen byline alls.",
    },
    {
      key: "vantsalen.korsordet",
      text: "Mannen i Pressbyråns kiosk löser korsord mellan kunderna. Han frågar om du vet ett ord på sju bokstäver för ”den som inte syns på dagen”. Han väntar på svaret, och han ler inte.",
      effects: [
        {
          type: "rumor",
          claim: "Mannen i Pressbyrån vid Centralstationen vet mer om nattfolket än han låtsas.",
          source: "Pressbyrån i Väntsalen",
          teller: "en korsordslösare",
        },
      ],
    },
  ],
  varvet: [
    {
      key: "varvet.containern",
      text: "Containern längst ut har fått gardiner, och någon har ställt en kruka med en död pelargon på taket. Dörren är låst med ett hänglås som är nyare än allt annat på varvet. Det luktar kaffe.",
    },
    {
      key: "varvet.ruth",
      text: "Ruth sitter på sin båt och ser ut över vattnet. Hon säger ingenting när du kommer, och du säger ingenting tillbaka. Efter en lång stund räcker hon dig en termoskopp som är tom. Det är, förstår du, det närmaste hon kommer en inbjudan.",
      requires: [{ type: "npc", npc: "ruth", met: true }],
      effects: [
        { type: "relation", npc: "ruth", trust: 1, note: "Satt med henne på varvet utan att säga något." },
      ],
    },
    {
      key: "varvet.kranen",
      text: "En av de stora kranarna har en lampa tänd högst upp i hytten. Ingen har arbetat här på åtta år. Lampan släcks när du ser på den, och tänds igen när du vänder bort blicken.",
    },
  ],
  "sodra-torget": [
    {
      key: "sodra-torget.korvvagnen",
      text: "Mannen i korvvagnen har stängt luckan till hälften och räknar dagens kassa. Han säger att han slutar i morgon. Han har sålt korv här i tjugo år, och nu har någon köpt platsen. ”Ett bolag”, säger han. ”De vill ha en blomsterkiosk. Vem köper blommor klockan tre på natten?”",
      effects: [
        know(
          "plats.sodra-torget.kiosken",
          "Blomsterkiosken på Södra torget",
          "Ett bolag har köpt korvvagnens plats på Södra torget för en blomsterkiosk som ska ha öppet på natten.",
          "hörsägen",
        ),
      ],
    },
    {
      key: "sodra-torget.bussen",
      text: "Nattbussen kommer, stannar, öppnar dörrarna. Ingen kliver av, ingen kliver på. Föraren ser rakt fram. Dörrarna stängs, och bussen kör vidare. Den här gången stannade han.",
    },
    {
      key: "sodra-torget.elin",
      text: "Elin i kiosken byter tidningar i stället och lägger de gamla i en kartong. Hon lägger undan ett exemplar och skriver ett namn på det med tuschpenna. ”Det är till en som alltid kommer klockan fyra”, säger hon. ”Hon har ingen telefon. Hon läser nyheterna i stället.”",
      effects: [
        know(
          "plats.sodra-torget.elin",
          "Den som kommer klockan fyra",
          "Elin i kiosken på Södra torget lägger undan en tidning varje natt åt en ung kvinna utan telefon som kommer klockan fyra.",
        ),
      ],
    },
  ],
};

/** Händelserna på en plats som rollen inte har sett. */
export function unseenEvents(place: string, seen: readonly string[]): readonly PlaceEvent[] {
  return (PLACE_EVENTS[place] ?? []).filter((e) => !seen.includes(e.key));
}
