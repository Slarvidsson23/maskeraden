/**
 * Fler sidohistorier om mänskligheten (steg 8). Var och en prövar något annat: minnet av den man var, bandet till
 * en levande, och hungern när någon blöder framför en.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const FOTOGRAFIET: Story = {
  id: "fotografiet",
  version: 1,
  title: "Fotografiet",
  teaser:
    "I en låda med gamla foton på loppisen vid Södra torget ligger ett av dig. Du ser ut som du gjorde året innan.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Fem kronor styck, står det på lådan. Du står vid ett bord, med ett glas i handen, och skrattar åt något utanför bilden. Någon har skrivit på baksidan med blyerts, ett datum och ett ord: ”Äntligen.” Du minns inte vad det var som äntligen hade hänt. Kvinnan bakom bordet tittar på dig, och sedan på fotot, och sedan på dig igen.",
      choices: [
        {
          id: "buy",
          label: "Köp det och gå.",
          intent: "Behålla något av den du var.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tar emot femman utan att säga något. Hemma ställer du fotot mot spegeln, där du inte syns. Det är det enda i rummet som ser tillbaka.",
              effects: [
                {
                  type: "insight",
                  key: "fotografiet.akta",
                  title: "Äntligen",
                  text: "Någon gång var jag så lycklig att någon skrev det på baksidan av ett foto. Jag vet inte varför, men jag vet att det var sant.",
                },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga var lådan kommer ifrån.",
          intent: "Ta reda på vem som sparade det.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”Ett dödsbo i Gamla stan. En gammal dam som hette Britt.” Kvinnan rotar i lådan och hittar ett till: du och en kvinna i din ålder, på en trappa, med armarna om varandra. Du minns henne nu. Hon var din vän. Hon dog i våras, och ingen visste att du borde ha fått veta.",
              effects: [
                {
                  type: "insight",
                  key: "fotografiet.britt",
                  title: "Britt",
                  text: "Hon sparade mig i en låda i fyrtio år. Jag fick veta att hon fanns samma natt som jag fick veta att hon var borta.",
                },
                { type: "willpower", amount: -1 },
              ],
            },
            failure: {
              next: "END",
              text: "”Ingen aning, de kommer i kartonger.” Hon ser misstänksam ut nu. Du lägger tillbaka fotot och går, och vet att du aldrig kommer att hitta det igen.",
            },
          },
        },
        {
          id: "leave",
          label: "Lägg tillbaka det. Den personen finns inte längre.",
          intent: "Inte låta det förflutna få fäste.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger det med bilden nedåt. Kvinnan säger ”ha en bra kväll”, och du säger det tillbaka, och ingen av er menar något med det.",
              effects: [{ type: "humanity_check", reason: "Du vände bort ansiktet från den du var." }],
            },
          },
        },
      ],
    },
  },
};

export const BREVET: Story = {
  id: "brevet",
  version: 1,
  title: "Brevet",
  teaser: "Du har börjat på ett brev till {band} tre gånger. Det fjärde ligger framför dig nu.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  requires: [{ type: "tie", states: ["oroligt", "hotat"] }],
  nodes: {
    start: {
      id: "start",
      text: "Pappret är gult under lampan. Du skriver {band}s namn och sedan ingenting på länge. Det finns saker du inte kan skriva: var du är på dagarna, varför du aldrig svarar när solen är uppe, varför din hand är så kall när ni ses. Det finns saker du kan skriva. Frågan är vilka.",
      choices: [
        {
          id: "true",
          label: "Skriv något som är sant, även om det inte är allt.",
          intent: "Vara ärlig så långt det går.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver att du är sjuk på ett sätt som inte går över, och att du saknar {band}, och att det inte är {band}s fel att ni ses så sällan. Det sista är det svåraste. Du lägger brevet på lådan innan du hinner ångra dig.",
              effects: [
                { type: "tie", state: "tryggt", note: "{band} fick ditt brev och läste det två gånger." },
                { type: "flag", key: "brevet.skrivet", value: true },
                { type: "flag", key: "brevet.sant", value: true },
                {
                  type: "insight",
                  key: "brevet.sant",
                  title: "Det som gick att skriva",
                  text: "Jag kan inte säga allt, men jag kan säga det som är sant.",
                },
              ],
            },
          },
        },
        {
          id: "lie",
          label: "Skriv en god historia: nytt jobb, nattskift, en resa.",
          intent: "Skydda {band} med en lögn.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir ett bra brev. Det är roligt och lätt och fullt av saker som aldrig har hänt. {band} skriver tillbaka och frågar om resan. Du måste hitta på mer.",
              effects: [
                { type: "tie", state: "oroligt", note: "{band} tror på ditt nya liv, och frågar om det." },
                { type: "flag", key: "brevet.logn", value: true },
                { type: "flag", key: "brevet.skrivet", value: true },
              ],
            },
          },
        },
        {
          id: "burn",
          label: "Bränn det. Det är bäst om {band} glömmer dig.",
          intent: "Släppa taget, för {band}s skull.",
          risk: "Det finns inget band utan någon i andra änden.",
          outcomes: {
            auto: {
              next: "END",
              text: "Pappret krullar sig i diskhon. Askan är lätt och grå och luktar ingenting. {band} kommer att vänta på ett brev som aldrig kommer, och sedan sluta vänta.",
              effects: [
                {
                  type: "tie",
                  state: "hotat",
                  note: "{band} har inte hört av dig på länge och har börjat sluta vänta.",
                },
                { type: "humanity_check", reason: "Du lät den sista som väntade på dig sluta vänta." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const BLODET_PA_HALLPLATSEN: Story = {
  id: "blodet-pa-hallplatsen",
  version: 2,
  title: "Blodet på hållplatsen",
  teaser:
    "En ung kvinna sitter på hållplatsen vid Centralstationen med blod på händerna. Hon har fallit och skurit sig på en flaska.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det är inte mycket blod. Det räcker. Hon håller handen mot magen och skrattar skakigt. ”Vilken idiot jag är.” Glaset ligger i en pöl som luktar vin och järn. Hon ber dig om en näsduk. Du har en. Din mun har redan bestämt sig för något annat.",
      // Det inre livet (underlaget 12 december): hungern, vården och empatin står mot varandra.
      inner: [
        {
          voice: "Hungern",
          tier: "kontroll",
          when: [{ type: "hunger", max: 4 }],
          text: "Det är inte mycket blod. Det är precis tillräckligt.",
        },
        {
          voice: "Medicin",
          tier: "formaga",
          when: [{ type: "trait", ref: "abilities.medicine", min: 1 }],
          text: "Skärsåret är ytligt, men det sitter över en ven. Hon behöver tryck, högt, och någon som inte är du.",
        },
        {
          voice: "Empati",
          tier: "formaga",
          when: [
            { type: "trait", ref: "abilities.empathy", min: 2 },
            { type: "humanity", min: 6 },
          ],
          text: "Hon skrattar för att inte gråta inför en främling. Du känner igen det.",
        },
        {
          voice: "Empati",
          tier: "formaga",
          when: [
            { type: "trait", ref: "abilities.empathy", min: 2 },
            { type: "humanity", max: 5 },
          ],
          text: "Hon är rädd och skäms över det. Det gör henne lätt att leda.",
        },
        {
          voice: "Minnet",
          tier: "minne",
          when: [{ type: "concept", concepts: ["lakarstudenten", "sjukskoterskan"] }],
          text: "Du har lindat hundra händer. Du har aldrig behövt hålla andan förut.",
        },
      ],
      choices: [
        {
          id: "help",
          label: "Hjälp henne. Linda handen. Andas inte.",
          intent: "Vara den som hjälper, fast du är det sista hon borde be.",
          roll: { pool: ["virtues.self_control"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Du knyter näsduken hårt runt handflatan och håller den högt, som man ska. Hon säger att du har kalla händer. Du säger att det är vintern. När spårvagnen kommer hjälper du henne upp, och står kvar tills den har svängt runt hörnet.",
              effects: [
                {
                  type: "insight",
                  key: "hallplatsen.hjalpte",
                  title: "Näsduken",
                  text: "Det fanns blod och en människa, och jag valde människan.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Du kommer till dig själv på knä, med hennes hand mot munnen. Hon skriker inte. Hon har svimmat. Du torkar henne ren, ringer ambulans från hennes telefon och går innan den kommer. Hon kommer att minnas att någon var där. Hon kommer inte att minnas vem.",
              effects: [
                { type: "humanity_check", reason: "Du drack av en skadad människa som bad dig om hjälp." },
                { type: "blood", amount: 2 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "call",
          label: "Ring ambulans och gå därifrån innan den kommer.",
          intent: "Se till att hon får hjälp, utan att komma nära.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du säger adressen två gånger. Hon ropar efter dig när du går, något om näsduken. Du hör sirenerna tre kvarter bort och slutar inte gå förrän du inte känner lukten längre.",
            },
          },
        },
        {
          id: "walk",
          label: "Gå förbi. Någon annan hjälper henne.",
          intent: "Inte riskera något.",
          outcomes: {
            auto: {
              next: "END",
              text: "Någon annan hjälper henne. Eller inte. Du får aldrig veta, och det är meningen.",
              effects: [{ type: "humanity_check", reason: "Någon bad om hjälp och du gick förbi." }],
            },
          },
        },
      ],
    },
  },
};

export const MANNISKAN_II: readonly Story[] = [FOTOGRAFIET, BREVET, BLODET_PA_HALLPLATSEN];
