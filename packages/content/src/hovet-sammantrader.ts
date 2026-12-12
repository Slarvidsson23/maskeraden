/**
 * Hovet sammanträder: ett möte i trapphallen medan kaj 4 pågår. Alla ser samma sak: Ruth avbryter sig när
 * Annika Salo kommer in. Vad man lägger märke till därutöver beror på vem man känner. Den som känner Ruth hör att
 * hon säger Annikas efternamn för första gången. Den som har talat med Tove Svarte vid dörren vet att Annika fick
 * vänta utanför fast hon var väntad.
 *
 * Valen har en publik: att fråga Ruth om filmen inför hovet är en annan handling än att be henne om ett enskilt
 * ord. Ett löfte inför vittnen är bindande, och orden sparas så att någon kan hålla rollen till dem. Den som stannar
 * och lyssnar får något som de som talar inte får.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const KAJ4 = "vittnet-fran-kaj-4";

export const HOVET_SAMMANTRADER: Story = {
  id: "hovet-sammantrader",
  version: 1,
  title: "Hovet sammanträder",
  teaser: "Hovet samlas i trapphallen. Sheriffen ska tala om kaj 4, och alla vill höra vad hon inte säger.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "chapter",
  scenario: KAJ4,
  brief: {
    question: "Vad vet hovet om kaj 4, och vem bär ansvaret för filmen?",
    decides: "Fursten, genom sheriffen Ruth. Seneschalen Carl Holm för protokollet.",
    proposals: [
      { text: "Sheriffen redogör för kaj 4.", status: "På dagordningen." },
      {
        text: "Filmen stannar i staden tills fursten har sett den.",
        status: "Inte väckt. Någon behöver säga det.",
      },
    ],
    positions: [
      { who: "Ruth", stance: "Säger så lite som möjligt inför hovet." },
      { who: "Carl Holm", stance: "Talar sist. Vill att mötet går lugnt." },
      { who: "Tove Svarte", stance: "Skriver ner allt. Bestämmer vem som kommer in och när." },
    ],
    risks: [
      "Det som sägs inför hovet går inte att ta tillbaka.",
      "Den som frågar sheriffen öppet blir ihågkommen för det.",
      "Är du hungrig kan Odjuret tala åt dig.",
    ],
  },
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Ruth, sheriff", "Carl Holm, seneschal", "Tove Svarte", "Annika Salo", "ett tjugotal till"],
      text: "Trapphallen är fullare än vanligt. Ruth står nedanför trappan och talar om kaj 4 med samma röst som hon använder om väder. Mitt i en mening tystnar hon. Annika Salo har kommit in, i hamninspektörens jacka, och stannar innanför dörren. Ruth fortsätter efter ett ögonblick, som om ingenting hänt. Det har alla sett.",
      notices: [
        {
          when: [{ type: "npc", npc: "ruth", min: 1 }],
          text: "Du känner Ruth. Hon säger ”fru Salo”, inte ”Annika”. Det har hon aldrig gjort förut. Hon håller avstånd, och hon vill att det syns.",
        },
        {
          when: [{ type: "npc", npc: "tove-svarte", met: true }],
          text: "Du såg Tove Svarte vid dörren när du kom. Annika stod utanför i tjugo minuter, fast hennes namn stod i boken. Någon ville att hon skulle komma in mitt i Ruths tal.",
        },
        {
          when: [{ type: "npc", npc: "tove-svarte", mark: "riven-sida" }],
          text: "Tove Svarte ser på dig när du går förbi dörren, och sedan på sin bok. Sidan du rev ut har hon inte skrivit om. Hon vill att du ska se att hon inte har det.",
        },
        {
          when: [{ type: "knows", key: "kaj4.viktors-vittnesmal" }],
          text: "Du har hört Viktors berättelse. Ruth nämner inte att det fanns ett vittne. Hon säger ”ingen såg något”.",
        },
      ],
      choices: [
        {
          id: "public",
          label: "Fråga Ruth om filmen, högt, så att hovet hör.",
          intent: "Tvinga fram ett svar inför alla.",
          risk: "Ruth glömmer inte vem som frågade. Hovet glömmer inte hur hon svarade.",
          audience: "public",
          beast: {
            label: "Väs åt Ruth att hon ljuger, och visa tänderna medan du säger det.",
            outcome: {
              next: "after",
              text: "Orden kommer innan du hinner välja dem. Någon drar efter andan. Ruth rör sig inte, men handen hon har på ledstången vitnar. ”Seneschalen”, säger hon, mycket lugnt, ”skriv att den nya inte kunde hålla sig.” Carl Holm skriver. Ingen ser på dig när mötet upplöses.",
              minutes: {
                decision:
                  "En av de nya visade tänderna mot sheriffen inför hovet. Saken lämnas till sheriffen.",
                owner: "Sheriffen",
                deadline: "före nästa sammanträde",
              },
              effects: [
                {
                  type: "standing",
                  positive: true,
                  label: "Frågar högt",
                  event: "Frågade sheriffen om filmen så att hela hovet hörde.",
                },
                {
                  type: "npc",
                  npc: "ruth",
                  delta: -2,
                  mark: "hotad-inför-hovet",
                  note: "Visade tänderna mot henne inför hovet.",
                },
                {
                  type: "relation",
                  npc: "carl-holm",
                  respect: -1,
                  note: "Kunde inte hålla sig inför hovet.",
                },
                {
                  type: "rumor",
                  claim: "En av de nya tappade masken inför hovet och visade tänderna mot sheriffen.",
                  source: "något du hörde på Elysium",
                  teller: "en röst i trapphallen",
                },
              ],
            },
          },
          outcomes: {
            auto: {
              next: "after",
              text: "Det blir tyst. Ruth ser på dig länge. ”Filmen är i säkert förvar”, säger hon. ”Mer än så säger jag inte inför hovet.” Carl Holm skriver något. Annika Salo går.",
              minutes: {
                decision:
                  "Sheriffen förklarar filmen från kaj 4 vara i säkert förvar. Frågan ställdes inför hovet.",
                owner: "Sheriffen",
                deadline: "när fursten begär att se filmen",
              },
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: -1,
                  mark: "frågade-inför-hovet",
                  note: "Frågade om filmen inför hovet.",
                },
                {
                  type: "knowledge",
                  key: "hovet.ruth-sakert-forvar",
                  title: "Ruth: filmen i säkert förvar",
                  text: "Inför hovet sa Ruth att filmen är i säkert förvar, och att hon inte säger mer. Seneschalen Carl Holm skrev ner det.",
                  certainty: "säker",
                },
                {
                  type: "rumor",
                  claim:
                    "Någon frågade sheriffen om filmen från kaj 4 rakt ut inför hovet. Hon svarade inte.",
                  source: "något du hörde på Elysium",
                  teller: "en röst i trapphallen",
                },
                { type: "contribution", scenario: KAJ4, note: "Frågade om filmen inför hovet." },
              ],
            },
          },
        },
        {
          id: "private",
          label: "Vänta tills mötet är slut och be Ruth om ett enskilt ord.",
          intent: "Få ett ärligare svar, utan publik.",
          risk: "Ingen annan får veta vad hon sa. Inte heller att du frågade.",
          audience: "private",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "after",
              text: "Ruth tar dig åt sidan vid garderoben. ”Filmen är inte hos mig”, säger hon lågt. ”Och den som har den vet inte vad den har.” Hon ser mot dörren där Annika stod. ”Fråga inte henne. Hon har frågat nog.”",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "enskilt-ord",
                  note: "Bad om ett enskilt ord efter mötet.",
                },
                {
                  type: "knowledge",
                  key: "hovet.ruth-inte-hos-mig",
                  title: "Ruth har inte filmen",
                  text: "Enskilt sa Ruth att filmen inte är hos henne, och att den som har den inte vet vad den har. Inför hovet sa hon något annat.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "after",
              text: "”Inte i kväll”, säger Ruth, och går förbi dig.",
            },
          },
        },
        {
          id: "salo",
          label: "Säg till Annika, när hon går, att Ruth aldrig förr har kallat henne fru Salo.",
          intent: "Använda det bara du hörde.",
          risk: "Det du säger kan komma tillbaka till Ruth.",
          audience: "private",
          requires: [{ type: "npc", npc: "ruth", min: 1 }],
          showWhenUnavailable: true,
          lockedText: "Du känner inte Ruth tillräckligt för att höra skillnaden.",
          outcomes: {
            auto: {
              next: "after",
              text: "Annika stannar på trappan. ”Jag vet”, säger hon. ”Hon gjorde det för min skull. Då vet ingen att vi känner varandra.” Hon ser på dig som om hon försökte avgöra om du är en av dem som inte borde veta det heller.",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: 1,
                  note: "Sa vad hon hört Ruth säga i trapphallen.",
                },
                {
                  type: "knowledge",
                  key: "hovet.ruth-och-annika",
                  title: "Ruth och Annika känner varandra",
                  text: "Ruth och Annika Salo känner varandra. Ruth kallade henne fru Salo i trapphallen för att ingen skulle förstå det.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "door",
          label: "Fråga Tove Svarte vem som bad henne låta Annika vänta.",
          intent: "Använda det du såg vid dörren.",
          risk: "Tove skriver ner att du frågade.",
          audience: "private",
          requires: [{ type: "npc", npc: "tove-svarte", met: true }],
          showWhenUnavailable: true,
          lockedText: "Du har inte träffat Tove Svarte vid dörren.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "after",
              text: "Tove Svarte bläddrar en sida bakåt i sin bok. ”Seneschalen ville att hon skulle höra sheriffen tala”, säger hon. ”Han sa att det var en artighet.” Hon stänger boken. ”Det sa han inte inför hovet.”",
              effects: [
                {
                  type: "knowledge",
                  key: "hovet.holm-dorren",
                  title: "Carl Holm höll Annika vid dörren",
                  text: "Enligt Tove Svarte bad seneschalen Carl Holm att Annika Salo skulle vänta utanför trapphallen, så att hon kom in mitt i Ruths tal.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "after",
              text: "”Dörren är min sak”, säger Tove Svarte. Hon skriver ditt namn i boken.",
            },
          },
        },
        {
          id: "witness",
          label: "Säg högt att det fanns ett vittne på kaj 4, och att han såg mer än en båt.",
          intent: "Använda Viktors berättelse inför hovet.",
          risk: "Viktor blir någon hovet vet om. Det kan han inte ta tillbaka.",
          audience: "public",
          requires: [{ type: "knows", key: "kaj4.viktors-vittnesmal" }],
          showWhenUnavailable: true,
          lockedText: "Du vet inte vad som hände på kaj 4.",
          outcomes: {
            auto: {
              next: "after",
              text: "Ruth avbryter sig inte den här gången. Hon låter dig tala till punkt och säger sedan: ”Vittnet är känt för mig.” Carl Holm skriver långsammare än förut. Från dörren ser Tove Svarte på dig som man ser på någon man ska komma ihåg.",
              minutes: {
                decision:
                  "Det har uppgetts inför hovet att det fanns ett vittne på kaj 4. Sheriffen säger att vittnet är känt.",
                owner: "Sheriffen",
                deadline: "före nästa sammanträde",
              },
              effects: [
                {
                  type: "standing",
                  positive: true,
                  label: "Har ett vittne",
                  event: "Sa inför hovet att det fanns ett vittne på kaj 4.",
                },
                {
                  type: "affected",
                  person: "Viktor",
                  key: "viktor.namnd",
                  kind: "skada",
                  place: "kaj-4",
                  note: "Hovet vet nu att det finns ett vittne. Någon kommer att fråga vem.",
                },
                {
                  type: "relation",
                  npc: "ruth",
                  trust: -1,
                  respect: 1,
                  note: "Talade om vittnet inför hovet.",
                },
                { type: "relation", npc: "carl-holm", respect: 1, note: "Visste om vittnet på kaj 4." },
                { type: "npc", npc: "viktor", delta: -1, note: "Du gjorde honom till någon hovet vet om." },
                { type: "contribution", scenario: KAJ4, note: "Talade om vittnet inför hovet." },
              ],
            },
          },
        },
        {
          id: "promise",
          label: "Lova inför hovet att filmen inte lämnar Vinterhamn.",
          intent: "Ställa dig bakom Ruth, eller binda henne vid ditt ord.",
          risk: "Lämnar filmen staden är det ditt löfte som bröts.",
          audience: "public",
          binding: {
            confirm: "Lova inför hovet att filmen inte lämnar staden",
            witnesses:
              "Alla i trapphallen hör dig: Ruth, seneschalen Carl Holm, Tove Svarte och ett tjugotal till. Tove skriver ner dina ord som du säger dem.",
          },
          outcomes: {
            auto: {
              next: "after",
              minutes: {
                decision:
                  "Filmen från kaj 4 lämnar inte Vinterhamn. Löftet gavs inför hovet och skrevs ner ordagrant.",
                owner: "Den som lovade",
                deadline: "så länge kaj 4 är olöst",
              },
              text: "Du säger det högt. Ruth vänder sig om. Carl Holm ler, som åt något han redan räknat med. Tove Svarte skriver, och läser sedan upp det hon skrev: ”Filmen lämnar inte Vinterhamn. Det har jag lovat inför hovet.”",
              effects: [
                {
                  type: "standing",
                  positive: true,
                  label: "Lovade inför hovet",
                  event: "Lovade inför hovet att filmen inte lämnar Vinterhamn.",
                },
                {
                  type: "knowledge",
                  key: "hovet.loftet-om-filmen",
                  title: "Ditt löfte inför hovet",
                  text: "Du lovade inför hovet, med Tove Svarte som skrev ner det: ”Filmen lämnar inte Vinterhamn. Det har jag lovat inför hovet.”",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "lovade-inför-hovet",
                  note: "Lovade inför hovet att filmen stannar i staden.",
                },
                {
                  type: "rumor",
                  claim:
                    "En av de nya lovade inför hovet att filmen från kaj 4 inte lämnar staden. Tove Svarte skrev ner det ordagrant.",
                  source: "något du hörde på Elysium",
                  teller: "en röst i trapphallen",
                },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Lovade inför hovet att filmen stannar i staden.",
                },
              ],
            },
          },
        },
        {
          id: "listen",
          label: "Säg ingenting. Stanna kvar och lyssna på vem som talar först.",
          intent: "Låta andra visa sina kort.",
          outcomes: { auto: { next: "listened" } },
        },
      ],
    },
    listened: {
      id: "listened",
      text: "Du säger ingenting. Det gör inte Carl Holm heller, förrän alla andra har talat. Sedan säger han, lätt: ”Ett vittne som ändrar sig är inget vittne.” Ingen har sagt att vittnet ändrat sig. Ruth ser på honom. Han ser inte tillbaka.",
      choices: [
        {
          id: "go",
          label: "Gå därifrån med det du hörde.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går står Annika Salo kvar på trappan, som om hon väntade på att någon skulle fråga henne något.",
              minutes: {
                decision: "Sheriffen redogjorde för kaj 4. Inga frågor ställdes. Inget beslut fattades.",
                owner: "Sheriffen",
              },
              effects: [
                {
                  type: "knowledge",
                  key: "hovet.holm-vet-for-mycket",
                  title: "Carl Holm visste för mycket",
                  text: "I trapphallen sa seneschalen Carl Holm att ”ett vittne som ändrar sig är inget vittne”, innan någon hade sagt att vittnet ändrat sig.",
                  certainty: "säker",
                },
                {
                  type: "insight",
                  key: "hovet.lat-andra-tala",
                  title: "Du lät andra tala först",
                  text: "I trapphallen sa du ingenting. Den som talade sist sa mest.",
                },
              ],
            },
          },
        },
      ],
    },
    after: {
      id: "after",
      text: "Mötet upplöses. Folk går två och två och talar lågt. Någon har redan börjat berätta om kvällen på sitt eget sätt.",
      choices: [
        {
          id: "go",
          label: "Gå ut i natten.",
          outcomes: {
            auto: {
              next: "END",
              minutes: { decision: "Sheriffen redogjorde för kaj 4. Mötet upplöstes.", owner: "Sheriffen" },
            },
          },
        },
      ],
    },
  },
};
