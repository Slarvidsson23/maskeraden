/**
 * Harpyorna (Björn, 12 december): Henrietta Löwe och Felix Ahlgren (Toreador), Oscar Rehn (ung Ventrue) och Margit
 * Sjöö, som säger sig vara Toreador men är Malkavian. De för hovets tal vidare, och det de säger blir statusmarkörer.
 * Två scener: salongen där rollen blir sedd, och dikten där Margits verkliga klan kan anas.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const SALONGEN: Story = {
  id: "salongen-pa-torsdag",
  version: 2,
  title: "Salongen på torsdag",
  teaser:
    "Henrietta Löwe har salong på torsdagar. Den som blir sedd där blir omtalad vid hovet veckan efter.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Våningen vid Domkyrkan har alla klockor stannade på kvart över tre. Henrietta Löwe tar emot vid dörren med ett glas hon aldrig dricker ur. Vid kaminen står Felix Ahlgren och pekar med silverkäppen på en tavla, som om han sålde den. Oscar Rehn, i en kostym skuren för någon äldre, står så nära Henrietta som han vågar. I fönstersmygen sitter Margit Sjöö med en fjäderboa och skrattar en sekund efter alla andra. ”Du är den nya”, säger Henrietta. ”Vi har pratat om dig. Nu får du bestämma vad vi ska säga.”",
      // Statusarna ändrar hur salongen tar emot rollen (Björn, 12 december).
      variants: [
        {
          when: [{ type: "status", statuses: ["i-onad", "utfryst:hovet"] }],
          text: "Våningen vid Domkyrkan har alla klockor stannade på kvart över tre. Henrietta Löwe står vid dörren med ett glas hon aldrig dricker ur, och hon flyttar sig inte när du kommer. ”Du är den nya”, säger hon, lagom högt. ”Vi har pratat om dig. Det var inte smickrande.” Bakom henne slutar Felix Ahlgren mitt i en mening. Oscar Rehn ser på Henrietta för att veta vad han ska tycka. Bara Margit Sjöö, i fönstersmygen, vinkar åt dig.",
        },
      ],
      present: ["Henrietta Löwe", "Felix Ahlgren", "Oscar Rehn", "Margit Sjöö"],
      choices: [
        {
          id: "vinna",
          label: "Be Henrietta om en kväll att visa att de har fel om dig.",
          intent: "Vinna tillbaka rummet, inför dem som för talet vidare.",
          risk: "Misslyckas du har de något nytt att säga.",
          requires: [{ type: "status", statuses: ["i-onad", "utfryst:hovet"] }],
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Henrietta ser på dig länge. Sedan räcker hon dig sitt glas, det hon aldrig dricker ur, och låter dig hålla det resten av kvällen. Alla ser det. Ingen säger något. Det är mer än nog.",
              effects: [
                {
                  type: "standing",
                  positive: true,
                  label: "Sedd i salongen",
                  event: "Bad Henrietta Löwe om en chans i hennes salong och fick den.",
                },
                { type: "npc", npc: "henrietta-lowe", delta: 1, note: "Gav dig en chans i salongen." },
              ],
            },
            failure: {
              next: "END",
              text: "”En kväll”, säger Henrietta, ”är precis vad du har haft.” Hon vänder sig till Felix och frågar om tavlan. Du står kvar med frågan i munnen tills du förstår att den inte kommer att besvaras.",
              effects: [
                {
                  type: "standing",
                  positive: false,
                  label: "Avvisad i salongen",
                  event: "Bad om en chans i Henrietta Löwes salong och blev avvisad inför alla.",
                },
              ],
            },
          },
        },
        {
          id: "fraga-favorit",
          label: "Fråga Henrietta, tyst, vad hovet säger om dig när du inte hör.",
          intent: "Använd att du står henne nära.",
          requires: [{ type: "status", statuses: ["favorit:Henrietta Löwe"] }],
          audience: "private",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon drar dig mot fönstret. ”De säger att du är min”, säger hon. ”Låt dem. Det skyddar dig så länge jag vill det.” Hon ler som om hon hade sagt något vänligt, och kanske hade hon det.",
              effects: [
                {
                  type: "knowledge",
                  key: "salongen.henriettas-gunst",
                  title: "Henriettas gunst",
                  text: "Hovet säger att du tillhör Henrietta Löwe. Det skyddar dig, så länge hon vill det.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "presentera",
          lockedText: "Henrietta presenterar inte den som hovet talar illa om.",
          showWhenUnavailable: true,
          requires: [{ type: "status", statuses: ["i-onad", "utfryst:hovet"], value: false }],
          label: "Låt Henrietta presentera dig för rummet.",
          intent: "Bli sedd av dem som för hovets tal vidare.",
          risk: "Det som sägs om dig här sägs i Elysium i morgon, och du styr inte orden.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Henrietta tar din arm som om ni hade känt varandra länge. Hon säger ditt namn till varje grupp och något om dig som inte är sant men låter bättre. Felix höjer sitt glas. Oscar skriver något i telefonen. Margit ser på dig länge, som på en rad i en dikt som inte riktigt håller.",
              effects: [
                {
                  type: "standing",
                  positive: true,
                  label: "Sedd i salongen",
                  event: "Presenterades av Henrietta Löwe i hennes salong.",
                },
                { type: "npc", npc: "henrietta-lowe", delta: 1, note: "Presenterade dig i salongen." },
                { type: "npc", npc: "felix-ahlgren", delta: 0, note: "Höjde glaset åt dig i salongen." },
                { type: "npc", npc: "oscar-rehn", delta: 0, note: "Skrev ner ditt namn i salongen." },
                { type: "npc", npc: "margit-sjoo", delta: 0, note: "Såg på dig länge i salongen." },
              ],
            },
          },
        },
        {
          id: "tavlan",
          label: "Fråga Felix vad tavlan över kaminen är värd.",
          intent: "Se om han säljer det han säger att han säljer.",
          roll: { pool: ["attributes.perception", "abilities.expression"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han nämner ett belopp som får Oscar att visla. Du ser på duken länge. Penseldragen i hörnet går åt fel håll, som om någon hade målat av en spegelbild. Felix ser att du ser det. ”Konst”, säger han, ”är det man kommer överens om.”",
              effects: [
                {
                  type: "knowledge",
                  key: "felix.kopian",
                  title: "Tavlan över kaminen",
                  text: "Tavlan som Felix Ahlgren värderar i Henriettas salong är en kopia, och han vet om det.",
                  certainty: "trolig",
                },
                {
                  type: "npc",
                  npc: "felix-ahlgren",
                  delta: -1,
                  note: "Såg att tavlan var en kopia.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Han nämner ett belopp och en målare du borde känna till. Du nickar. Han ler som någon som har sålt något.",
              effects: [
                { type: "npc", npc: "felix-ahlgren", delta: 1, note: "Lyssnade när han talade om tavlan." },
              ],
            },
          },
        },
        {
          id: "oscar",
          label: "Ställ dig bredvid Oscar och låt honom tala om affärer.",
          intent: "Lära känna den yngste harpyan innan han lär sig att inte berätta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han talar fort, om bolag och nattåg och vad hans sire tycker om räntor. Han säger ”tycker”, inte ”tyckte”. När du frågar när han såg henne senast tittar han på klockan som står still. ”Hon reser mycket”, säger han.",
              effects: [
                { type: "npc", npc: "oscar-rehn", delta: 1, note: "Lyssnade på honom i salongen." },
                {
                  type: "knowledge",
                  key: "oscar.reser",
                  title: "Oscars sire reser",
                  text: "Oscar Rehn talar om sin sire i presens, men säger att hon reser mycket. Ingen i salongen har sett henne på länge.",
                  certainty: "hörsägen",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Tacka nej till glaset och gå innan klockan slår.",
          intent: "Inte bli någons samtalsämne i kväll.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Henrietta följer dig till dörren. ”Klockorna slår inte här”, säger hon. ”Men jag förstår vad du menar.” När du går hör du någon skratta i salongen, en sekund efter de andra.",
              effects: [
                {
                  type: "standing",
                  positive: false,
                  label: "Gick tidigt från salongen",
                  event: "Lämnade Henrietta Löwes salong innan någon hade hunnit tala med henne.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const MARGITS_DIKT: Story = {
  id: "margits-dikt",
  version: 1,
  title: "Margits dikt",
  teaser:
    "Margit Sjöö läser en dikt i Elysium som ingen har bett om. Den handlar om något hon inte borde veta.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "npc", npc: "margit-sjoo", met: true }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Margit ställer sig på andra trappsteget i trapphallen utan att någon har bett henne. Tove Svarte suckar och skriver något i boken. Dikten handlar om en kvinna på isen som inte gråter och en vak som stängs. Den sista strofen handlar om en bänk under en lampa som surrar, och en kaffekopp som ingen rör. Du har suttit på den bänken. Du har inte berättat det för någon. När hon är klar skrattar hon, en sekund för sent, och bugar som en Toreador.",
      present: ["Margit Sjöö", "Tove Svarte"],
      choices: [
        {
          id: "se",
          label: "Se på henne med de andra sinnena.",
          intent: "Se vad som finns bakom poeten.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          showWhenUnavailable: true,
          lockedText: "Du har inte sinnena som ser igenom en maskering.",
          roll: { pool: ["attributes.perception", "abilities.awareness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hennes aura är inte en konstnärs. Den är sprucken som glas som har frusit, med färger som rör sig åt fel håll, och den är vacker på samma sätt som sprickorna i en isyta är vackra. Hon är inte Toreador. Hon ser upp, rakt på dig, och lägger ett finger mot läpparna.",
              effects: [
                {
                  type: "knowledge",
                  key: "margit.klanen",
                  title: "Margit är inte Toreador",
                  text: "Margit Sjöös aura är en Malkavians. Hon säger sig vara Toreador, och hovet tror henne.",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "margit-sjoo",
                  delta: 0,
                  note: "Såg vad hon är, och hon såg att du såg.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hennes aura flimrar som en låga i drag. Du får inte syn på färgerna innan hon har vänt sig bort.",
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga henne efteråt hur hon visste om bänken.",
          intent: "Förstå var orden kommer ifrån.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”Jag vet inte”, säger hon, och det är det första hon har sagt som låter sant. ”Jag vet aldrig. Det kommer, och jag skriver ner det innan det går.” Hon tar din hand. ”Säg inget till Henrietta. Hon tror att jag är som hon.”",
              effects: [
                {
                  type: "knowledge",
                  key: "margit.visste",
                  title: "Margit vet saker hon inte borde",
                  text: "Margit Sjöö skriver dikter om saker hon inte kan ha sett. Hon ber dig att inte säga det till Henrietta Löwe.",
                  certainty: "trolig",
                },
                {
                  type: "npc",
                  npc: "margit-sjoo",
                  delta: 1,
                  note: "Frågade henne om dikten utan att skratta.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Fantasi, älskling”, säger hon, och skrattar en sekund för sent. ”Det är det vi Toreador har.”",
            },
          },
        },
        {
          id: "applad",
          label: "Applådera med de andra.",
          intent: "Låta dikten vara en dikt.",
          audience: "public",
          outcomes: {
            auto: {
              next: "END",
              text: "Applåderna är artiga. Henrietta klappar två gånger. Margit bugar igen och ser på dig medan hon gör det, som om du var den enda som hade hört vad hon sa.",
              effects: [{ type: "npc", npc: "margit-sjoo", delta: 1, note: "Applåderade hennes dikt." }],
            },
          },
        },
      ],
    },
  },
};

export const HARPYORNA: readonly Story[] = [SALONGEN, MARGITS_DIKT];
