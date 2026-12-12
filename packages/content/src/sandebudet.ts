/**
 * Säsong III: Vem äger natten? Camarillan har skickat en arkont, Ingrid Malm, för att se om furstinnan håller
 * Vinterhamn. Filmen från kaj 4, hamnens arrende och tiondet ligger alla på hennes bord. Frågan är vem som talar för
 * staden:
 *
 * - **Furstinnan själv** (`court`): Agnes Wrede svarar, och arkonten reser.
 * - **Rollen** (`player`): någon av natten talar för Vinterhamn, och arkonten skriver hennes namn i sin bok.
 * - **Arkonten** (`arkonten`): Camarillan sätter en egen förvaltare över staden. Carl Holm vill det, av egna skäl.
 *
 * Scenerna läser det som hände i säsong I och II: kaj 4, garanten och tiondet. Fursten avgör när kapitlet tar slut.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const SAND = "sandebudet";
const AKTIV = { type: "scenario", scenario: SAND, status: ["active", "resolution"] } as const;
const KAJ4 = "vittnet-fran-kaj-4";
const TIOND = "tiondet";

export const ARKONTEN: Story = {
  id: "sand-arkonten",
  version: 1,
  title: "Arkonten",
  teaser:
    "En kvinna från Stockholm tar emot i Elysium. Hon har inte presenterat sig för furstinnan. Furstinnan har presenterats för henne.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: SAND,
  requires: [AKTIV],
  brief: {
    question: "Vem talar för Vinterhamn inför Camarillan?",
    decides:
      "Furstinnan, när kapitlet tar slut, med det förslag som ligger. Arkonten har sista ordet om hon vill.",
    proposals: [
      { text: "Furstinnan talar för staden själv.", status: "Agnes Wrede har inte bett om hjälp. Än." },
      { text: "En av natten talar för staden.", status: "Arkonten har frågat efter namn." },
      { text: "Camarillan tar staden under förvaltning.", status: "Carl Holm har ätit middag med arkonten." },
    ],
    positions: [
      { who: "Agnes Wrede", stance: "Säger att Vinterhamn har klarat sig sedan 1709." },
      { who: "Carl Holm", stance: "Säger ingenting till någon. Det har aldrig betytt att han inte talar." },
      { who: "Ruth", stance: "Väntar på att bli kallad." },
    ],
    risks: [
      "Den som talar för staden svarar för den.",
      "Arkonten skriver ner allt, också det som inte sägs.",
    ],
  },
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Ingrid Malm, arkont", "Agnes Wrede, furste", "Carl Holm, seneschal", "hovet"],
      text: "Ingrid Malm är kortare än man väntar sig och klädd som en revisor. Hon sitter inte i trappan. Hon har ställt en stol mitt i hallen, så att alla måste gå runt henne. ”Camarillan har frågor om Vinterhamn”, säger hon. ”En film, en hamn och ett tionde. Jag stannar tills jag har fått svar på dem.”",
      notices: [
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["revoke"] }],
          text: "Hon nämner kaj 4 och säger att sheriffens mandat återkallades. Hon säger det som en fråga.",
        },
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["hamnen"] }],
          text: "Hon nämner att Vinterhamns tionde har betalat människor. Någon i hallen ler. Det är inte furstinnan.",
        },
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["player"] }],
          text: "Hon nämner att tiondet har en ny fogde, och ser sig om i hallen tills hon hittar dig.",
        },
      ],
      choices: [
        {
          id: "presentera",
          label: "Gå fram och presentera dig.",
          intent: "Bli ett namn i arkontens bok innan någon annan gör dig till ett.",
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon frågar vad du heter, vilken klan och sedan när. Hon skriver allt. Sist frågar hon vad du tycker om furstinnan. Hon skriver ner också att du tvekade.",
              effects: [
                { type: "flag", key: "sand.borjat", value: true },
                { type: "flag", key: "sand.presenterad", value: true },
                { type: "deed", deed: "sedd-i-salongen", circles: ["hovet"] },
              ],
            },
            failure: {
              next: "END",
              text: "Hon ser upp när du kommer, och sedan ner i sin bok. ”Vi talas vid”, säger hon. Hon har inte frågat vad du heter. Hon vet det redan.",
              effects: [{ type: "flag", key: "sand.borjat", value: true }],
            },
          },
        },
        {
          id: "se",
          label: "Se vem som går fram till henne först.",
          intent: "Veta vem i hovet som redan har valt sida.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ingen går fram. Sedan går Carl Holm fram, långsamt, och de talar tyst om något som får arkonten att skriva tre rader.",
              effects: [
                { type: "flag", key: "sand.borjat", value: true },
                {
                  type: "knowledge",
                  key: "sand.holm-forst",
                  title: "Carl Holm gick först",
                  text: "Seneschalen var den förste som talade med arkonten, inför hela hovet.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FORHORET: Story = {
  id: "sand-forhoret",
  version: 1,
  title: "Förhöret",
  teaser: "Arkonten vill tala med dig om kaj 4. Ensam, i ett rum utan fönster i Stadsmuseet.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SAND,
  requires: [AKTIV, { type: "flag", key: "sand.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Ingrid Malm, arkont"],
      text: "Rummet är ett gammalt magasin. Ingrid Malm har en stol och en bok. Du får stå. ”En kvinna sköts mellan containrarna på kaj 4”, säger hon. ”Hon reste sig och gick. Ett vittne såg det. Hovet har haft ett år på sig att avgöra vad som hände. Vad hände?”",
      notices: [
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["keep"] }],
          text: "Hon vet att filmen finns kvar. Hon vet inte var.",
        },
        {
          when: [{ type: "flag", key: "sand.presenterad" }],
          text: "Hon har din sida i boken uppslagen. Där står att du tvekade.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Berätta det du vet, så som det var.",
          intent: "Låta arkonten få veta sanningen av dig.",
          risk: "Sanningen om kaj 4 är inte bara din.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skriver inte medan du talar. Hon skriver efteråt, en enda rad, och vänder boken så att du inte kan läsa den.",
              effects: [
                { type: "flag", key: "sand.sanning", value: true },
                { type: "deed", deed: "talade-sanning" },
              ],
            },
          },
        },
        {
          id: "skydda",
          label: "Säg att hovet har avgjort saken och att den är stängd.",
          intent: "Skydda staden från en fråga som redan har kostat nog.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "”Stängd”, upprepar hon, och stänger boken. ”Bra. Då vet jag vem som står för den.”",
              effects: [
                { type: "flag", key: "sand.skyddade", value: true },
                { type: "deed", deed: "holl-tyst" },
              ],
            },
            failure: {
              next: "END",
              text: "Hon låter dig tala till punkt. Sedan säger hon: ”Ni ljuger för att skydda någon. Det är det första jag har lärt mig om Vinterhamn som jag tycker om.” Hon skriver något. Det är inte ditt namn.",
              effects: [{ type: "flag", key: "sand.skyddade", value: true }],
            },
          },
        },
        {
          id: "holm",
          label: "Säg att hon borde fråga seneschalen vem som äger Kajbolaget.",
          intent: "Låta arkonten se åt rätt håll.",
          risk: "Carl Holm får veta vem som pekade.",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "budg.holm-bakom" },
                { type: "knows", key: "tiond.andra-boken" },
                { type: "holds", key: "nattavtalet.bilagan" },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "END",
              text: "Ingrid Malm ser på dig länge. ”Det har han redan berättat”, säger hon. ”Han berättade det som om det vore någon annans fel. Tack.”",
              effects: [
                { type: "flag", key: "sand.pekade-holm", value: true },
                { type: "deed", deed: "avslojade-logn" },
                { type: "npc", npc: "carl-holm", delta: -1, note: "Pekade på honom inför arkonten." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FURSTINNANS_BEGARAN: Story = {
  id: "sand-agnes",
  version: 1,
  title: "Furstinnans begäran",
  teaser: "Agnes Wrede ber dig komma upp i trappan. Hon har aldrig bett någon om något inför hovet.",
  type: "personal",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SAND,
  requires: [AKTIV, { type: "flag", key: "sand.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Agnes Wrede, furste"],
      text: "Furstinnan står längst upp i trappan och ser ner på arkontens stol. ”Hon vill att någon annan än jag ska svara för Vinterhamn”, säger hon. ”Det är så de gör. De letar efter den som talar för staden när fursten inte gör det. Jag vill att det är någon jag har valt.”",
      notices: [
        {
          when: [{ type: "npc", npc: "agnes-wrede", believes: "diskret" }],
          text: "Hon vet att du kan tiga. Det är därför hon frågar dig.",
        },
        {
          when: [{ type: "flag", key: "sand.sanning" }],
          text: "Hon vet att du berättade sanningen om kaj 4 för arkonten. Hon säger inget om det. Hon frågar ändå.",
        },
      ],
      choices: [
        {
          id: "ja",
          label: "Säg att du talar för staden, om det behövs.",
          intent: "Stå bredvid furstinnan inför Camarillan.",
          risk: "Faller hon, faller du med henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, en gång. ”Säg det när härolden frågar”, säger hon. ”Inte förut.”",
              effects: [
                { type: "flag", key: "sand.agnes", value: true },
                { type: "npc", npc: "agnes-wrede", delta: 1, note: "Lovade att tala för staden." },
                { type: "deed", deed: "stod-bakom", circles: ["hovet"] },
              ],
            },
          },
        },
        {
          id: "sjalv",
          label: "Säg att staden behöver höra det av henne själv.",
          intent: "Låta den som äger staden svara för den.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Ni har rätt”, säger hon, ”och det var inte det jag ville höra.” Hon går ner för trappan, långsamt, mot arkontens stol.",
              effects: [{ type: "flag", key: "sand.agnes-sjalv", value: true }],
            },
          },
        },
        {
          id: "vanta",
          label: "Säg att du behöver tänka.",
          intent: "Inte lova något i trappan.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Tänk”, säger hon. ”Arkonten gör det också.”",
            },
          },
        },
      ],
    },
  },
};

export const SENESCHALENS_ERBJUDANDE: Story = {
  id: "sand-holm",
  version: 1,
  title: "Seneschalens erbjudande",
  teaser: "Carl Holm bjuder dig på ett glas i sin loge på Operan. Han dricker inte ur sitt.",
  type: "personal",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: SAND,
  requires: [AKTIV, { type: "flag", key: "sand.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Carl Holm, seneschal"],
      text: "”Furstinnan har suttit i trappan i hundra år”, säger Carl Holm. ”Det är länge för en stad. Camarillan kan sätta en förvaltare här tills vidare, och förvaltare behöver folk som vet hur staden fungerar. Jag vet det. Ni lär er. Säg till arkonten att Vinterhamn behöver hjälp, så har ni en plats när hjälpen kommer.”",
      notices: [
        {
          when: [{ type: "flag", key: "sand.pekade-holm" }],
          text: "Han vet att du pekade på honom inför arkonten. Han bjuder dig ändå. Det är hans sätt att säga att det inte spelade någon roll.",
        },
        {
          when: [{ type: "scenario", scenario: TIOND, outcome: ["hamnen", "player"] }],
          text: "Tiondet går inte längre genom hans bok. Han nämner det inte. Han behöver inte.",
        },
      ],
      choices: [
        {
          id: "ja",
          label: "Säg att du talar med arkonten.",
          intent: "Ha en plats när Camarillan tar över.",
          risk: "Det här är att svika furstinnan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han höjer glaset mot dig och ställer ner det igen, orört. ”Klokt”, säger han. ”Furstinnan kommer inte att förstå det. Det är därför det är klokt.”",
              effects: [
                { type: "flag", key: "sand.holm-avtal", value: true },
                { type: "npc", npc: "carl-holm", delta: 2, note: "Gick med på hans plan." },
              ],
            },
          },
        },
        {
          id: "nej",
          label: "Säg nej och gå.",
          intent: "Inte sälja staden för en plats i den.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Synd”, säger han. Han verkar mena det. När du går hör du honom hälla upp ett nytt glas som han inte kommer att dricka.",
              effects: [{ type: "npc", npc: "carl-holm", delta: -1, note: "Sa nej till hans plan." }],
            },
          },
        },
        {
          id: "beratta",
          label: "Gå raka vägen till furstinnan och berätta.",
          intent: "Låta furstinnan veta vad hennes seneschal planerar.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Agnes Wrede lyssnar utan att röra en muskel. ”Jag vet”, säger hon. ”Jag har vetat det i trettio år. Nu vet ni det också, och nu vet han att ni sa det.”",
              effects: [
                { type: "flag", key: "sand.varnade", value: true },
                { type: "npc", npc: "agnes-wrede", delta: 1, note: "Berättade om seneschalens plan." },
                { type: "npc", npc: "carl-holm", delta: -2, note: "Berättade för furstinnan." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VEM_TALAR: Story = {
  id: "sand-vem-talar",
  version: 1,
  title: "Vem talar för Vinterhamn?",
  teaser: "Sista natten innan arkonten reser. Härolden frågar hallen vem som talar för staden.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  scenario: SAND,
  requires: [AKTIV, { type: "flag", key: "sand.borjat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: [
        "Ingrid Malm, arkont",
        "Agnes Wrede, furste",
        "Carl Holm, seneschal",
        "Ruth, sheriff",
        "hovet",
      ],
      text: "Härolden ställer frågan så som arkonten har skrivit den: vem talar för Vinterhamn? Furstinnan står i trappan. Carl Holm står bredvid arkontens stol. Mellan dem finns hela hallen, och den är tyst.",
      notices: [
        {
          when: [{ type: "flag", key: "sand.agnes" }],
          text: "Furstinnan ser på dig. Hon har sagt att du ska säga det när härolden frågar. Nu frågar han.",
        },
        {
          when: [{ type: "flag", key: "sand.holm-avtal" }],
          text: "Carl Holm ser inte på dig. Han har redan sett.",
        },
        {
          when: [{ type: "flag", key: "sand.agnes-sjalv" }],
          text: "Furstinnan har gått ner tre steg i trappan. Hon har inte gjort det på hundra år.",
        },
        {
          when: [{ type: "flag", key: "sand.varnade" }],
          text: "Ruth står vid dörren, och vid dörren till Carl Holms loge står någon från hennes folk.",
        },
        {
          when: [{ type: "flag", key: "sand.skyddade" }],
          text: "Arkonten vet att du sa att kaj 4 var stängd. Hon ser ut att vilja veta om resten av staden också är det.",
        },
      ],
      choices: [
        {
          id: "jag",
          label: "Säg att du talar för Vinterhamn.",
          intent: "Svara för staden själv, inför Camarillan.",
          risk: "Det är ditt namn i hennes bok från och med nu.",
          audience: "public",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "sand.agnes" },
                { type: "flag", key: "sand.sanning" },
                { type: "scenario", scenario: TIOND, outcome: ["player"] },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "END",
              text: "Ingrid Malm skriver ditt namn och understryker det. ”Vinterhamn”, säger hon, som om hon provade ordet. Furstinnan sätter sig i trappan igen.",
              effects: [
                { type: "propose", scenario: SAND, outcome: "player" },
                { type: "contribution", scenario: SAND, note: "Talade för Vinterhamn inför arkonten." },
                {
                  type: "standing",
                  positive: true,
                  label: "Talade för staden",
                  event: "Talade för Vinterhamn inför Camarillans arkont.",
                },
              ],
            },
          },
        },
        {
          id: "agnes",
          label: "Säg att furstinnan talar för staden, och ingen annan.",
          intent: "Låta den som äger staden svara för den.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Agnes Wrede går ner för trappan, hela vägen, och ställer sig framför arkontens stol. ”Jag talar för Vinterhamn”, säger hon. ”Det har jag gjort sedan isen.”",
              effects: [
                { type: "propose", scenario: SAND, outcome: "court" },
                { type: "contribution", scenario: SAND, note: "Sa att furstinnan talar för staden." },
                { type: "deed", deed: "stod-bakom", circles: ["hovet"] },
              ],
            },
          },
        },
        {
          id: "hjalp",
          label: "Säg att Vinterhamn behöver Camarillans hjälp.",
          intent: "Låta arkonten sätta en förvaltare över staden.",
          risk: "Furstinnan glömmer det aldrig, om hon får chansen.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir så tyst att man hör arkontens penna. Carl Holm drar efter andan, som om han behövde den. Furstinnan ser på dig, och sedan på honom, och förstår.",
              effects: [
                { type: "propose", scenario: SAND, outcome: "arkonten" },
                { type: "contribution", scenario: SAND, note: "Bad Camarillan om en förvaltare." },
                { type: "npc", npc: "agnes-wrede", delta: -2, note: "Bad Camarillan ta staden." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const EFTER_ARKONTEN: Story = {
  id: "sand-efterat",
  version: 1,
  title: "När arkonten har rest",
  teaser: "Stolen mitt i hallen står kvar. Ingen vågar flytta den.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "scenario", scenario: SAND, status: ["epilogue", "archived"] }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Stolen mitt i hallen står kvar efter arkonten. Ingen har flyttat den.",
      variants: [
        {
          when: [{ type: "scenario", scenario: SAND, outcome: ["court"] }],
          text: "Stolen mitt i hallen står kvar efter arkonten. Furstinnan går förbi den varje natt på väg till trappan. En natt sätter hon sig i den, en minut, och reser sig sedan och går upp. Nästa natt är den borta.",
        },
        {
          when: [{ type: "scenario", scenario: SAND, outcome: ["player"] }],
          text: "Stolen mitt i hallen står kvar efter arkonten, och härolden har börjat kalla den din. Ingen sitter i den. Alla går runt den, som de gick runt henne.",
        },
        {
          when: [{ type: "scenario", scenario: SAND, outcome: ["arkonten"] }],
          text: "Stolen mitt i hallen står kvar efter arkonten, och nu sitter förvaltaren i den. Trappan är tom. Carl Holm står bredvid stolen, där han har stått hela tiden.",
        },
      ],
      choices: [
        {
          id: "trappan",
          label: "Gå upp i trappan och se ut över hallen.",
          intent: "Se staden från där furstinnan har sett den.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hallen ser mindre ut härifrån. Människorna där nere ser ut som någon som kan räknas. Du går ner igen innan du har börjat.",
              effects: [
                {
                  type: "insight",
                  key: "sand.trappan",
                  title: "Utsikten från trappan",
                  text: "Från trappan ser människor ut som något som går att räkna. Du gick ner innan du hann börja.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå ut i staden.",
          intent: "Vara någon annanstans än i hovet en natt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det snöar över hamnen. Grinden till kaj 4 står öppen, och ingen frågar varför.",
            },
          },
        },
      ],
    },
  },
};

export const SANDEBUDET: readonly Story[] = [
  ARKONTEN,
  FORHORET,
  FURSTINNANS_BEGARAN,
  SENESCHALENS_ERBJUDANDE,
  VEM_TALAR,
  EFTER_ARKONTEN,
];
