/**
 * Vinterhamnstrilogin, säsong I, akt 1: kortberättelser knutna till scenariot Vittnet från kaj 4.
 * De följer principen att ensamspelet ger insatser, inte avgöranden: ett bevis, en kunskap, en bifigur som
 * minns och en öppning som andra spelare kan svara på. Avgörandet sker vid hovet.
 * Underlag: Vinterhamnstrilogin – anpassad för Maskeraden.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const SCENARIO = "vittnet-fran-kaj-4";

export const GARDEROBSKVITTOT: Story = {
  id: "garderobskvittot",
  version: 1,
  title: "Garderobskvittot",
  teaser:
    "I Sista Skiftets stängda garderob hänger en arbetsjacka som ingen har hämtat sedan natten mot tisdag.",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Garderoben bakom baren är stängd för kvällen. På en krok hänger en reflexjacka med hamnbolagets märke. I bröstfickan ligger ett vikt garderobskvitto. Numret är bortnött, men någon har skrivit ett telefonnummer på baksidan, och under det: ”betalt – C.H.”",
      variants: [
        {
          when: [{ type: "npc_vouched", npc: "viktor" }],
          text: "Garderoben bakom baren är stängd för kvällen. Du vet vems jackan är, för någon du känner har pratat med honom: Viktor Ed, nattarbetaren från kaj 4. I bröstfickan ligger ett vikt garderobskvitto med ett telefonnummer på baksidan, och under det: ”betalt – C.H.”",
        },
      ],
      choices: [
        {
          id: "take",
          label: "Ta kvittot.",
          outcomes: {
            auto: {
              next: "number",
              text: "Du stoppar kvittot i fickan. Det är papper, men det är också någons tystnad.",
              effects: [
                {
                  type: "evidence",
                  key: "kaj4.garderobskvittot",
                  title: "Garderobskvittot",
                  text: "Ett garderobskvitto från Sista Skiftet med Viktor Eds nummer. På baksidan: ”betalt – C.H.” Någon betalade för vittnets tystnad.",
                  pointsTo: "carl-holm",
                  copy: {
                    title: "Någon har redan tagit kvittot",
                    text: "Kroken där Viktors jacka hängde är tom. Nadja säger att någon tog ett kvitto ur fickan för ett par nätter sedan.",
                  },
                },
                { type: "contribution", scenario: SCENARIO, note: "Hittade garderobskvittot." },
              ],
            },
          },
        },
        {
          id: "nadja",
          label: "Fråga Nadja i baren vem som hängde jackan där.",
          requires: [{ type: "flag", key: "kaj4.fragade-nadja", value: false }],
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "start",
              text: "”Viktor Ed. Han jobbar natt vid reservporten. En man i fin rock betalade hans nota och sa att han kunde gå hem.”",
              effects: [
                { type: "flag", key: "kaj4.fragade-nadja", value: true },
                {
                  type: "knowledge",
                  key: "kaj4.viktors-nota",
                  title: "Någon betalade Viktors nota",
                  text: "En man i fin rock betalade Viktor Eds nota på Sista Skiftet natten efter kaj 4 och sa åt honom att gå hem.",
                  certainty: "trolig",
                },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  note: "Frågade om Viktors jacka utan att ställa till något.",
                },
              ],
            },
            failure: {
              next: "start",
              text: "Nadja ler och torkar bänken. ”Jag minns inte jackor.”",
              effects: [{ type: "flag", key: "kaj4.fragade-nadja", value: true }],
            },
            botch: {
              next: "start",
              text: "Nadja slutar le. ”Varför frågar alla om just den jackan?”",
              effects: [
                { type: "flag", key: "kaj4.fragade-nadja", value: true },
                { type: "npc", npc: "nadja", delta: -1, note: "Frågade för mycket om Viktors jacka." },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Låt jackan hänga.",
          outcomes: {
            auto: { next: "END", text: "Du stänger garderoben. Någon annan kommer att hitta den." },
          },
        },
      ],
    },
    number: {
      id: "number",
      text: "Numret på baksidan går till en mobil. Klockan är kvart över två.",
      choices: [
        {
          id: "call",
          label: "Ring och fråga hur han mår.",
          outcomes: {
            auto: {
              next: "END",
              text: "Viktor svarar efter sju signaler. Han säger inte mycket, men han frågar vad färjan kostar och tackar för att du ringde.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "ringde",
                  note: "Ringde efter garderobskvittot och frågade hur han mådde.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.viktor-vill-ga",
                  title: "Viktor vill lämna staden",
                  text: "Viktor Ed tänker ta färjan till sin syster. Han vill att sambon får förklaringen av honom själv.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Spara numret till senare.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sparar numret. Kvittot är värt mer i rätt händer: hos sheriffen, eller hos den som vill veta vem C.H. är.",
            },
          },
        },
      ],
    },
  },
};

export const TVA_KOPPAR_KVAR: Story = {
  id: "tva-koppar-kvar",
  version: 1,
  title: "Två koppar kvar",
  teaser: "Disa i nattköket har hittat ett brev under den enda reserverade platsen.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kocken har redan hällt ut kaffet när du kommer in. Disa tar fram två koppar. ”Du kan välja vem jag sparade den åt.” Under den reserverade platsen låg ett brev till den som brukar betala en äldre kvinnas mat. Den personen har just blivit uppsagd från reservporten.",
      variants: [
        {
          when: [{ type: "npc", npc: "disa", min: 1 }],
          text: "Disa känner igen dig och häller upp utan att fråga. ”Du igen. Bra.” Under den reserverade platsen låg ett brev till den som brukar betala en äldre kvinnas mat. Den personen har just blivit uppsagd från reservporten.",
        },
      ],
      choices: [
        {
          id: "pass",
          label: "Låt Disa ge brevet vidare, utan ditt namn.",
          outcomes: {
            auto: {
              next: "END",
              text: "Disa nickar och stoppar brevet i förklädet. ”Hen vill inte synas. Det respekterar jag.”",
              effects: [
                {
                  type: "npc",
                  npc: "disa",
                  delta: 1,
                  mark: "bar-brevet",
                  note: "Lät brevet gå vidare utan att kräva tack.",
                },
              ],
            },
          },
        },
        {
          id: "help",
          label: "Erbjud hjälp i eget namn.",
          outcomes: {
            auto: {
              next: "END",
              text: "Disa ser på dig en lång stund. ”Då vet du det här: det är inte bara hen. Tre skift vid reservporten har inte fått lön sedan kajen stängdes. Jag behöver någon som kan ordna mat till dem i natt.”",
              effects: [
                {
                  type: "npc",
                  npc: "disa",
                  delta: 1,
                  mark: "erbjod-hjalp",
                  note: "Erbjöd hjälp i eget namn till de uppsagda vid reservporten.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.lonerna",
                  title: "Lönerna vid reservporten",
                  text: "Tre skift vid reservporten har inte fått lön sedan kaj 4 stängdes. Disa i nattköket vet vilka de är.",
                  certainty: "säker",
                },
                {
                  type: "opening",
                  key: "kaj4.disa-maten",
                  from: "Disa i nattköket",
                  npc: "disa",
                  title: "Mat till ett inställt skift",
                  text: "Disa behöver någon som kan ordna mat till tre skift som inte fått lön. Samtalet kostar inga timmar. Disa kommer att veta vem som hjälpte till.",
                  audience: "everyone",
                  nights: 3,
                  scenario: SCENARIO,
                  thanks:
                    "Någon har svarat Disa. Skiftet vid reservporten får mat i natt, och det var du som fick saken att börja röra sig.",
                },
              ],
            },
          },
        },
        {
          id: "employer",
          label: "Sök upp arbetsgivaren och fråga om de uteblivna lönerna.",
          requires: [{ type: "flag", key: "kaj4.skiftledaren", value: false }],
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Skiftledaren vid reservporten visar listan. Lönerna är stoppade på order från hamnbolaget i väntan på ”utredningen av kaj 4”.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.lonestoppet",
                  title: "Lönestoppet",
                  text: "Hamnbolaget har stoppat lönerna vid reservporten i väntan på utredningen av kaj 4. Någon vill att skiften ska tystna.",
                  certainty: "säker",
                },
                { type: "flag", key: "kaj4.skiftledaren", value: true },
                {
                  type: "contribution",
                  scenario: SCENARIO,
                  note: "Tog reda på varför lönerna vid reservporten stoppats.",
                },
              ],
            },
            failure: {
              next: "start",
              text: "Skiftledaren har inget att säga till en främling. Disa skakar på huvudet när du kommer tillbaka. ”Börja med maten.”",
              effects: [{ type: "flag", key: "kaj4.skiftledaren", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FORE_FORSTA_BUSSEN: Story = {
  id: "fore-forsta-bussen",
  version: 1,
  title: "En timme före första bussen",
  teaser: "På en bänk vid Centralstationen ligger en vante virad runt ett passerkort.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SCENARIO,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Hållplatsen har ljus men ingen tidtabell. På bänken ligger en enda vante, virad runt ett passerkort till hamnen. Namnet på kortet är Bo Vik, nattchef vid reservporten.",
      choices: [
        {
          id: "return",
          label: "Lämna tillbaka kortet till Bo Vik.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bo Vik tar emot kortet vid grinden. Han vill bara hem. Innan han går säger han att porten var öppen längre än den skulle natten mot tisdag, och att det inte var hans kort som öppnade den.",
              effects: [
                {
                  type: "npc",
                  npc: "bo-vik",
                  delta: 2,
                  mark: "lamnade-kortet",
                  note: "Lämnade tillbaka hans passerkort utan att fråga något.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.porten",
                  title: "Reservporten stod öppen",
                  text: "Reservporten var öppen längre än den skulle natten mot tisdag. Nattchefen Bo Vik säger att det inte var hans kort som öppnade den.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Behåll kortet. Det visar vem som kom in.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kortet är ett av få som öppnade reservporten den natten. Någon kommer att sakna det.",
              effects: [
                {
                  type: "evidence",
                  key: "kaj4.passerkortet",
                  title: "Bo Viks passerkort",
                  text: "Nattchefen Bo Viks passerkort till reservporten. Passageloggen kan visa när det användes natten mot tisdag.",
                  copy: {
                    title: "Ett passerkort har försvunnit",
                    text: "Bänken är tom. En väktare säger att nattchefen letar efter sitt passerkort och att någon tog det.",
                  },
                },
                { type: "npc", npc: "bo-vik", delta: -1, note: "Tog hans passerkort." },
                { type: "trace", kind: "witness", severity: 1 },
              ],
            },
          },
        },
      ],
    },
  },
};

export const TRILOGI_STORIES: readonly Story[] = [GARDEROBSKVITTOT, TVA_KOPPAR_KVAR, FORE_FORSTA_BUSSEN];
