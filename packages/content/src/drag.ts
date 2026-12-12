/**
 * Bifigurernas egna drag (det som var kvar efter steg 12, och "När du inte var där" från Förvaltningen). Medan rollen
 * sover gör människorna i staden saker utan henne: de skriver till henne, de pratar om henne, de hämnas eller hjälper.
 * Varje drag har villkor på vad bifiguren minns och tror, och händer en gång per rollperson. Spelservern väljer högst två
 * drag per natt.
 */
import type { Condition, Effect } from "../../rules-engine/src/index.ts";

export interface NpcMove {
  key: string;
  npc: string;
  requires: readonly Condition[];
  /** Det rollen får veta när hon vaknar, i Sedan sist. */
  text: string;
  /** Ett meddelande i telefonen från bifiguren, om hen skriver. */
  sms?: string;
  effects?: readonly Effect[];
}

export const NPC_MOVES: readonly NpcMove[] = [
  {
    key: "drag.nadja.lappen",
    npc: "nadja",
    requires: [{ type: "npc", npc: "nadja", min: 1 }],
    text: "Nadja har lämnat en lapp under din dörr: en adress i Söderport och ordet ”Fredag”. Ingen förklaring.",
    sms: "Fredag. Kom efter tre. Ta inte med någon.",
  },
  {
    key: "drag.ruth.kollar",
    npc: "ruth",
    requires: [{ type: "npc", npc: "ruth", met: true, trustMin: 1 }, { type: "haven" }],
    text: "Ruth gick förbi ditt tillhåll i gryningen. Hon knackade inte. Hon ville bara se att du var där du sa att du skulle vara.",
    effects: [
      {
        type: "relation",
        npc: "ruth",
        trust: 1,
        note: "Gick förbi ditt tillhåll och såg att allt var som det skulle.",
      },
    ],
  },
  {
    key: "drag.ruth.misstro",
    npc: "ruth",
    requires: [{ type: "npc", npc: "ruth", met: true, trustMax: -1 }, { type: "haven" }],
    text: "Någon har sett Ruth i trapphuset där du bor. Hon frågade grannen när du brukar komma hem.",
  },
  {
    key: "drag.lea.fragar",
    npc: "lea-nordin",
    requires: [{ type: "npc", npc: "lea-nordin", met: true }],
    text: "Lea Nordin har ringt din gamla arbetsplats och frågat efter dig. Hon sa att hon skriver om nattlivet i hamnen.",
    sms: "Hej! Lea på Vinterhamns Tidning. Har du fem minuter någon natt? Det gäller hamnen. Off the record om du vill.",
  },
  {
    key: "drag.lea.tack",
    npc: "lea-nordin",
    requires: [{ type: "npc", npc: "lea-nordin", believes: "hjälper mig" }],
    text: "Lea har skickat en bild från redaktionen: en kaka med texten ”TACK” i spritsad glasyr. Den ser oätlig ut.",
    sms: "Jag vet inte vad du gjorde. Men tack. Den här är till dig, symboliskt.",
  },
  {
    key: "drag.bo.skuld",
    npc: "bo-vik",
    requires: [{ type: "npc", npc: "bo-vik", mark: "pressad" }],
    text: "Bo Vik var inte på kaj 4 i natt. Han ringde in sjuk. Kollegorna säger att han har börjat spela igen.",
  },
  {
    key: "drag.bo.varnar",
    npc: "bo-vik",
    requires: [{ type: "npc", npc: "bo-vik", trustMin: 1 }],
    text: "När du inte var där frågade en man med handskar efter dig vid reservporten. Bo sa att han aldrig hade hört ditt namn.",
    sms: "Nån frågade efter dig vid porten. Jag sa inget. Var försiktig.",
    effects: [{ type: "relation", npc: "bo-vik", trust: 1, note: "Teg om dig när en främling frågade." }],
  },
  {
    key: "drag.inez.paket",
    npc: "inez-sand",
    requires: [{ type: "npc", npc: "inez-sand", met: true, trustMin: 0 }],
    text: "Ett kylpaket står utanför din dörr när du vaknar. Inget kort. Två påsar, rätt blodgrupp för din smak.",
    effects: [{ type: "blood", amount: 2 }],
  },
  {
    key: "drag.inez.anger",
    npc: "inez-sand",
    requires: [{ type: "npc", npc: "inez-sand", believes: "angivare" }],
    text: "När du inte var där sa Inez Sand till sin arbetsgivare att du har frågat om blodet. Du vet inte vem arbetsgivaren är. Han vet nu vem du är.",
    effects: [{ type: "exposure", amount: 1 }],
  },
  {
    key: "drag.alva.inbjudan",
    npc: "alva-hed",
    requires: [{ type: "npc", npc: "alva-hed", met: true, min: 0 }],
    text: "Ett kuvert med Alva Heds sigill ligger i din brevlåda: en inbjudan till en salong ”för dem som vill bli sedda”.",
    effects: [
      {
        type: "knowledge",
        key: "drag.alva.salong",
        title: "Alvas salong",
        text: "Alva Hed bjuder in till en salong på Stora Teatern. Hon samlar dem hon vill ha på sin sida när fursten utser en härold.",
        certainty: "säker",
      },
    ],
  },
  {
    key: "drag.carl.protokoll",
    npc: "carl-holm",
    requires: [{ type: "npc", npc: "carl-holm", met: true }],
    text: "När du inte var där läste Carl Holm upp ditt namn vid hovet, i en lista över ”de nya som ännu inte visat vad de vill”. Någon skrattade. Fursten gjorde det inte.",
  },
  {
    key: "drag.carl.anteckning",
    npc: "carl-holm",
    requires: [{ type: "npc", npc: "carl-holm", trustMin: 1 }],
    text: "Carl Holm har skickat en avskrift ur protokollet. En rad om dig är understruken: ”Förefaller pålitlig. Följs upp.”",
    effects: [
      {
        type: "relation",
        npc: "carl-holm",
        trust: 0,
        belief: "pålitlig",
        note: "Skrev att du förefaller pålitlig.",
      },
    ],
  },
  {
    key: "drag.agnes.blick",
    npc: "agnes-wrede",
    requires: [{ type: "npc", npc: "agnes-wrede", met: true, min: 1 }],
    text: "Furstinnan nämnde ditt namn för Tove Svarte i natt. Bara namnet, och sedan ingenting. Tove berättade det för dig som om det var en gåva.",
  },
  {
    key: "drag.tove.boken",
    npc: "tove-svarte",
    requires: [{ type: "npc", npc: "tove-svarte", met: true }],
    text: "Tove Svarte har skrivit ditt namn i den svarta boken. Du vet inte varför. Hon säger att alla står där förr eller senare.",
  },
  {
    key: "drag.viktor.radd",
    npc: "viktor",
    requires: [{ type: "npc", npc: "viktor", met: true }],
    text: "Viktor har sovit hos sin syster igen. Han ringde dig tre gånger mellan fyra och fem, och lade på innan det gick fram.",
    sms: "Förlåt. Jag vet inte vem annars jag ska ringa.",
  },
  {
    key: "drag.annika.dottern",
    npc: "annika-salo",
    requires: [{ type: "npc", npc: "annika-salo", met: true }],
    text: "Annika Salos dotter har sjungit i skolans luciatåg. Annika har lagt upp en film. Hon ser lycklig ut, för en gångs skull.",
  },
  // När du inte var där: staden utan dig, sedd från någon annans sida.
  {
    key: "borta.carl.protokollet",
    npc: "carl-holm",
    requires: [
      { type: "flag", key: "fn.6" },
      { type: "npc", npc: "carl-holm", met: true },
    ],
    text: "När du inte var där: Carl Holm satt kvar i trapphallen efter att alla gått och skrev om ett protokoll. Tove Svarte såg honom bränna det första.",
  },
  {
    key: "borta.agnes.hyran",
    npc: "agnes-wrede",
    requires: [
      { type: "flag", key: "fn.6" },
      { type: "npc", npc: "viktor", met: true },
    ],
    text: "När du inte var där: en kvinna i pälskappa lämnade ett kuvert hos Viktors hyresvärd. Hyresvärden säger att det inte var första gången.",
  },
  {
    key: "borta.inez.kylrummet",
    npc: "inez-sand",
    requires: [{ type: "flag", key: "intrig.belagg" }],
    text: "När du inte var där: någon bytte låset till Nattklinikens kylrum. Inez Sand fick en ny nyckel. Ingen annan fick det.",
  },
  {
    key: "borta.tove.boken",
    npc: "tove-svarte",
    requires: [{ type: "flag", key: "intrig.belagg.holder" }],
    text: "När du inte var där: Tove Svarte bad om en ny bok. Den gamla, säger hon, blev full. Det var bara halva sidorna som var skrivna.",
  },
  {
    key: "borta.ruth.bilen",
    npc: "ruth",
    requires: [
      { type: "flag", key: "fn.6" },
      { type: "npc", npc: "ruth", met: true },
    ],
    text: "När du inte var där: Ruths bil stod vid kaj 4 hela natten, med motorn avstängd. Hon satt i den till gryningen.",
  },
  {
    key: "borta.alva.brevet",
    npc: "alva-hed",
    requires: [{ type: "flag", key: "intrig.belagg.liar" }],
    text: "När du inte var där: Alva Hed skickade ett brev till fursten, och ett till seneschalen. Kuverten var likadana. Breven var det inte.",
  },
];

/** Dragen en bifigur kan göra nu, i den ordning de står. */
export function movesFor(npc: string): readonly NpcMove[] {
  return NPC_MOVES.filter((m) => m.npc === npc);
}
