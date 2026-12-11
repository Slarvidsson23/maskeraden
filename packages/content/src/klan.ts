/**
 * Klanen i berättelserna (Björn, 7 december). Samma scen läses olika av en Ventrue, en Brujah, en Toreador och en
 * Nosferatu: var och en lägger märke till något eget. Raderna läggs till scenens iakttagelser (`notices`) och syns
 * bara för den klanen.
 */
import { lead, type Choice, type Story, type StoryNode } from "../../rules-engine/src/index.ts";

export type ClanLines = Partial<Record<"ventrue" | "brujah" | "toreador" | "nosferatu", string>>;

/** Lägg klanens iakttagelser till en scen i en berättelse. */
export function withClanNotices(story: Story, node: string, lines: ClanLines): Story {
  const n = story.nodes[node];
  if (!n) return story;
  const notices = [
    ...(n.notices ?? []),
    ...Object.entries(lines).map(([clan, text]) => ({
      when: [{ type: "clan" as const, clans: [clan] }],
      text: text!,
    })),
  ];
  const next: StoryNode = { ...n, notices };
  return { ...story, nodes: { ...story.nodes, [node]: next } };
}

/** Iakttagelser per berättelse och scen: [berättelsens id, scenens id, raderna]. */
export const CLAN_LINES: readonly [string, string, ClanLines][] = [
  [
    "kylrummet",
    "start",
    {
      ventrue:
        "Lastporten står öppen utan larm. Någon har köpt sig förbi både kliniken och försäkringsbolaget.",
      brujah:
        "Hassan har en fackföreningsnål på jackan. Han är någon som har slutat vänta på att chefen ska lyssna.",
      toreador:
        "Ljuset är för vitt för klockslaget, och Hassans termos har en rad ritade blommor på locket. Någon han älskar gav honom den.",
      nosferatu:
        "Du känner lukten av gammalt blod ur ventilen över porten. Kulverten under er leder hit, rakt in i kylrummet.",
    },
  ],
  [
    "kvinnan-klockan-fyra",
    "start",
    {
      ventrue:
        "Hon håller påsen som man håller något man inte har råd med. Någon har lärt henne att blod kostar.",
      brujah: "Hon har ett plåster över knogarna. Hon har slagits för något nyligen, och förlorat.",
      toreador:
        "Hon har målat naglarna, en och en, i olika färger. Det är det enda hon har gjort för sin egen skull på länge.",
      nosferatu: "Du har sett henne förut, i kulverten under färjeläget. Hon trodde att hon var ensam där.",
    },
  ],
  [
    "inez-raknar",
    "start",
    {
      ventrue: "Hennes rock är dyrare än lönen räcker till. Någon betalar Inez mer än kliniken gör.",
      brujah: "Hon räknar högt för att inte höra sig själv tänka. Du har gjort samma sak på nattskift.",
      toreador:
        "Hon har ett fotografi tejpat innanför skåpdörren, av ett barn i en blå mössa. Hon tittar inte på det.",
      nosferatu:
        "Hon luktar av samma blod som du har smakat på någon annan i staden. Hon är någons, och du vet nästan vems.",
    },
  ],
  [
    "ruth-pa-varvet",
    "start",
    {
      ventrue: "Ruth tittar på dina handskar innan hon tittar på dig. Hon har haft Ventrue över sig förut.",
      brujah: "Ruth flyttar sig för att du ska få plats på båten. Hon gör det inte för vem som helst.",
      toreador: "Hon har en ny reva i rocken som ingen har lagat. Ingen har frågat henne om den.",
      nosferatu: "Ruth tittar inte bort när hon ser ditt ansikte. Det är mer än de flesta orkar.",
    },
  ],
  [
    "signes-forsta-gryning",
    "start",
    {
      ventrue: "Hennes sire hade råd med ett hotell och ett badkar. Det säger något om vem han var.",
      brujah: "Hon har packat som någon som har flyttat förut, ofta och fort.",
      toreador: "Fotot av hunden är det enda i väskan som är omsorgsfullt inslaget.",
      nosferatu: "Du vet en plats under staden där hon skulle kunna sova. Ingen annan vet om den.",
    },
  ],
  [
    "redaktionen",
    "start",
    {
      ventrue:
        "Tidningens ägare sitter i samma styrelse som en av furstens bolag. Det vet du, och Lea vet det inte.",
      brujah:
        "Hon har ett foto från strejken på kajerna fastnålat på väggen. Du står längst till vänster i bild.",
      toreador: "Hon skriver bra. Första meningen är så bra att du blir avundsjuk innan du blir orolig.",
      nosferatu: "Du har läst hennes mejl förut. Hon skriver till sin mamma varje natt, och skickar sällan.",
    },
  ],
  [
    "torsdagens-kortspel",
    "start",
    {
      ventrue:
        "Kvinnan som delar ut korten bär en ring du har sett i en styrelsesal. Hon är inte här för pengarnas skull.",
      brujah: "Du har suttit vid det här bordet förut, när du levde. Du vann en gång och förlorade resten.",
      toreador: "Mannen med blocket skriver med en reservoarpenna. Det är det vackraste i hela lagret.",
      nosferatu:
        "Du har stått bakom den här väggen och lyssnat förut. Mannen med blocket ringer samma nummer varje torsdag.",
    },
  ],
  [
    "inkassot",
    "start",
    {
      ventrue: "Pärmen har rederiets logotyp. Du vet vem som sitter i rederiets styrelse.",
      brujah: "Basebollträt är en markering, inte ett vapen. De vill att du ska se det.",
      toreador: "Blommorna i fönstret är pelargoner. Någon pratar med dem när hon vattnar.",
      nosferatu:
        "Bilens registreringsnummer finns i dina anteckningar. Den har stått utanför kliniken också.",
    },
  ],
  [
    "arkivet",
    "start",
    {
      ventrue: "Registreringsbevisen från fyrtiotalet har din klans sigill i hörnet, på fler än ett.",
      brujah: "Carl Holm sitter som någon som har väntat på att bli avbruten i femtio år.",
      toreador:
        "Gatlyktornas ljus faller i ränder över Leas ansikte. Det ser ut som en målning du har sett i museets förråd.",
      nosferatu:
        "Arkivet är ditt. Du vet att Carl Holm har en egen nyckel till rummet längst in, och att den inte är kopierad.",
    },
  ],
  [
    "artikeln",
    "start",
    {
      ventrue: "Om artikeln går i tryck kommer någon i din klan att fråga vem som visste.",
      brujah: "Hon har skrivit det du har sagt i tio år, bara bättre och med fakta.",
      toreador: "Rubriken är bra. Den är så bra att du förstår varför hon inte vill stryka den.",
      nosferatu: "Du har sett utkastet förut, i hennes papperskorg. Det här är den sjunde versionen.",
    },
  ],
  [
    "lampan-i-kranen",
    "start",
    {
      ventrue: "Rederiet som ägde varvet gick i konkurs vintern 1987. Det står i familjens böcker.",
      brujah: "Hänglåset är uppbrutet med ett verktyg, inte med kraft. Någon hade nyckeln en gång.",
      toreador:
        "Lampan i hytten har en skärm av grönt glas. Någon har burit upp den fyrtio meter för att den är vacker.",
      nosferatu: "Den som bor i hytten luktar som någon mycket gammal. Äldre än fursten.",
    },
  ],
  [
    "gamla-tidningar",
    "start",
    {
      ventrue:
        "Femhundralappen har ett porträtt av en kung. Det var pengar som din familj räknade med en gång.",
      brujah: "Biträdet tar hand om sin kund. Han skulle inte säga något till någon med makt.",
      toreador: "Mannen beskriver kunden med en ömhet han inte märker själv.",
      nosferatu: "Du vet vem kunden är. Ni har gått förbi varandra i kulvertarna och nickat.",
    },
  ],
  [
    "isvintern",
    "start",
    {
      ventrue:
        "Rederiet Wrede finns kvar i registret, vilande sedan 1987. Ägaren är formellt saknad, inte död.",
      brujah:
        "Hamnarbetarna som gick ut på isen den vintern fick aldrig ersättning. Det står i en notis längst ner.",
      toreador: "Fotot av Agnes på tidningssidan är taget bakifrån. Hon vände sig inte om för kameran.",
      nosferatu:
        "Någon har lånat volymen före dig, och lämnat den med blyertsmarkeringar. Handstilen känner du igen från kranen.",
    },
  ],
  [
    "den-gamle-pa-farjan",
    "start",
    {
      ventrue: "Han sitter som en man som har styrt något stort. Han har bara glömt att det är över.",
      brujah:
        "Han har schackbrädet uppställt som ett gammalt hamnlag ställde upp sina kort: snabbt, utan att titta.",
      toreador: "Pjäserna är handsnidade. Någon har gjort dem till honom, och han har aldrig lånat ut dem.",
      nosferatu:
        "Han ser rakt på ditt ansikte och ler. ”Du är från kulvertarna”, säger han. ”Bra. Då lyssnar du.”",
    },
  ],
  [
    "vad-fursten-inte-vet",
    "start",
    {
      ventrue: "Klanens äldsta står närmast trappan. Om du talar med furstinnan nu talar du med klanen.",
      brujah: "Ruth står vid dörren och tittar på dig. Hon vet att du vet något.",
      toreador: "Agnes har bytt pärlorna mot granater i kväll. Hon klär sig för ett minne.",
      nosferatu: "Du hör vad Carl Holm viskar till furstinnan. Han vet redan att någon vet något.",
    },
  ],
];

/**
 * Klanens egna val: en väg som bara den klanen har, och som leder vidare i väven på sitt eget sätt. [berättelse, scen,
 * valet]. Valet visas bara för klanen.
 */
export const CLAN_CHOICES: readonly [string, string, Choice][] = [
  [
    "kylrummet",
    "start",
    {
      id: "kulverten",
      label: "Gå ner i kulverten under lastporten.",
      intent: "Se vem som har gått samma väg före dig.",
      requires: [{ type: "clan", clans: ["nosferatu"] }],
      outcomes: {
        auto: {
          next: "END",
          text: "I kulverten ligger tomma blodpåsar i en prydlig rad längs väggen, som om någon har skämts över dem. Längst bort, där kulverten går upp mot färjeläget, sitter en ung kvinna och sover med huvan över ansiktet. Hon vaknar inte. Du vet var hon kommer att vara klockan fyra.",
          effects: [
            lead(
              "kvinnan-klockan-fyra",
              "Kvinnan i kulverten",
              "En ung kvinna sover i kulverten under färjeläget och går upp mot Nattkliniken klockan fyra.",
            ),
          ],
        },
      },
    },
  ],
  [
    "redaktionen",
    "start",
    {
      id: "las-henne",
      label: "Läs Lea genom texten: vad är hon rädd för?",
      intent: "Förstå varför hon skriver det här just nu.",
      requires: [{ type: "clan", clans: ["toreador"] }],
      roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 5 },
      outcomes: {
        success: {
          next: "END",
          text: "Det är inte en text om hamnen. Det är en text skriven av någon som är skyldig pengar och tror att en stor artikel ska rädda henne. Varje mening lutar mot en summa. Du hittar den till slut, i en marginal: 70 000, och ett telefonnummer som inte är hennes mammas.",
          effects: [
            lead(
              "inkassot",
              "Leas skuld",
              "Lea Nordin är skyldig 70 000 kronor till någon som har börjat ringa hennes mamma.",
            ),
          ],
        },
        failure: {
          next: "END",
          text: "Texten är för bra för att läsa igenom. Du fastnar i den. Men du ser lappen på skärmen när du går, och telefonnumret på den.",
          effects: [
            lead(
              "inkassot",
              "Någon ringer Leas mamma",
              "Två män har börjat ringa Lea Nordins mamma om pengar.",
            ),
          ],
        },
      },
    },
  ],
  [
    "torsdagens-kortspel",
    "start",
    {
      id: "kollega",
      label: "Sätt dig bredvid Bo som en gammal arbetskamrat.",
      intent: "Få honom att prata som han pratade på skiftet.",
      requires: [{ type: "clan", clans: ["brujah"] }],
      outcomes: {
        auto: {
          next: "END",
          text: "– Fan, säger Bo. Du. Han flyttar på sig. Ni spelar tre händer under tystnad, och sedan börjar han prata som han gjorde i fikarummet på kaj 4. Om kortet han lånade ut. Om mannen med blocket. Om att han för bok åt någon som har ett eget rum i Stadsarkivet.",
          effects: [
            lead(
              "arkivet",
              "Rummet i arkivet",
              "Mannen med blocket för bok åt någon med ett eget rum i Stadsarkivet.",
            ),
            {
              type: "relation",
              npc: "bo-vik",
              trust: 1,
              belief: "en av oss",
              note: "Satt bredvid honom som förr.",
            },
          ],
        },
      },
    },
  ],
  [
    "inkassot",
    "start",
    {
      id: "styrelsen",
      label: "Ring rederiets styrelseordförande och fråga om deras inkassometoder.",
      intent: "Låta pengarna tala med pengar.",
      requires: [{ type: "clan", clans: ["ventrue"] }],
      outcomes: {
        auto: {
          next: "END",
          text: "Han svarar på andra signalen, trots klockslaget. Han känner igen ditt efternamn. Fem minuter senare ringer telefonen i Volvon, och den kör därifrån. Det kostar dig ingenting i kväll. Han kommer att ringa en dag och be om något, och det vet ni båda.",
          effects: [
            lead(
              "artikeln",
              "Artikeln går i tryck",
              "Lea Nordins artikel om hamnen går i tryck i morgon natt. Hon sitter på redaktionen och skriver om slutet.",
            ),
            {
              type: "relation",
              npc: "lea-nordin",
              trust: 1,
              belief: "hjälper mig",
              note: "Volvon försvann en natt.",
            },
          ],
        },
      },
    },
  ],
];

/** Lägg klanens val till en scen. */
export function withClanChoice(story: Story, node: string, choice: Choice): Story {
  const n = story.nodes[node];
  if (!n || n.choices.some((c) => c.id === choice.id)) return story;
  return { ...story, nodes: { ...story.nodes, [node]: { ...n, choices: [...n.choices, choice] } } };
}

/** Berättelserna med klanens iakttagelser och val tillagda. */
export function withClans(stories: readonly Story[]): Story[] {
  return stories.map((s) => {
    const withLines = CLAN_LINES.filter(([id]) => id === s.id).reduce(
      (acc, [, node, lines]) => withClanNotices(acc, node, lines),
      s,
    );
    return CLAN_CHOICES.filter(([id]) => id === s.id).reduce(
      (acc, [, node, choice]) => withClanChoice(acc, node, choice),
      withLines,
    );
  });
}
