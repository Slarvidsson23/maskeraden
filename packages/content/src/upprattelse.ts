/**
 * Upprättelse (korrigeringsplanen 12 december, P2). Den som har skadat någon kan försöka gottgöra det. Det tar tid och
 * kostar något, och den drabbade bestämmer själv: hen kan ta emot, eller säga nej. Ingenting nollställs. Mänskligheten
 * står kvar där den står, och följden står kvar i rollens minne; det som ändras är vad som händer härnäst mellan dem.
 *
 * Varje upprättelse öppnas av en skada (flaggan från effekten `affected`) och stängs när den är försökt. Den drabbade
 * säger nej när rollen har gjort det värre efteråt (`refusesIf`). Efter långt förfall (flaggan `forfall.kall`) hör
 * rollen själv hur orden låter.
 */
import type { Story } from "../../rules-engine/src/index.ts";

interface Amends {
  /** Skadans flagga, som öppnar upprättelsen. */
  harm: string;
  person: string;
  place: string;
  area: string;
  title: string;
  teaser: string;
  start: string;
  offer: string;
  /** Vad det kostar i kapital (hundradelar), utöver timmen. */
  cost: number;
  accepted: string;
  refused: string;
  /** Hen säger nej om någon av de här flaggorna är satt. */
  refusesIf: readonly string[];
}

const AMENDS: readonly Amends[] = [
  {
    harm: "hassan.svek",
    person: "Hassan",
    place: "nattkliniken",
    area: "farjelaget",
    title: "Det du är skyldig Hassan",
    teaser: "Hassan sitter vid lastporten med en kollega nu. Det finns något du kan göra, om han låter dig.",
    start:
      "Kollegan vid lastbryggan ser dig först och säger något till Hassan, som inte vänder sig om. Termosen står mellan hans fötter. Den andra muggen är borta.",
    offer: "Betala hans läkarbesök och säg att det inte kommer att hända igen.",
    cost: 100,
    accepted:
      "Han tar kuvertet utan att räkna. ”Det kommer inte att hända igen”, upprepar han, som för att höra hur det låter. Sedan nickar han åt kollegan, som går hem. Det är det enda tecknet. Det räcker inte, och det är mer än du hade räknat med.",
    refused:
      "Han ser på kuvertet och sedan på dig. ”Du kom tillbaka och frågade om bilen efteråt”, säger han. ”Jag vet vad det här är.” Han skjuter tillbaka det med två fingrar. Kollegan stannar till fyra.",
    refusesIf: ["hassan.anvand"],
  },
  {
    harm: "jonas.drack",
    person: "Jonas",
    place: "kaj-4",
    area: "kajerna",
    title: "Det du tog av Jonas",
    teaser: "Jonas tar extra pass för att ingen ska fråga varför han är blek.",
    start:
      "Trucken står stilla mellan två lyft. Jonas sitter kvar i hytten med motorn igång och ser dig komma i backspegeln.",
    offer: "Säg som det var den natten, så mycket du kan, och betala de pass han har tagit extra.",
    cost: 100,
    accepted:
      "Han lyssnar utan att avbryta. Du säger inte allt. Du säger tillräckligt. ”Så jag svimmade inte”, säger han till slut. Han tar pengarna och ser på dem länge. ”Jag tar ledigt i morgon. Första gången på en månad.”",
    refused:
      "”Du sa att jag tog fel på person”, säger han. ”Jag har sovit dåligt sedan dess för att jag trodde dig.” Han lägger i en växel och kör. Pengarna ligger kvar på asfalten tills du tar upp dem.",
    refusesIf: ["jonas.forneka"],
  },
  {
    harm: "kenneth.kon",
    person: "Leif",
    place: "nattkliniken",
    area: "farjelaget",
    title: "Leif på Nattkliniken",
    teaser: "Mannen som stod sist i matkön ligger på Nattkliniken med blodbrist.",
    start:
      "Leif ligger i en säng vid fönstret med dropp i armen och en plastpåse med allt han äger på stolen bredvid. Han känner inte igen dig. Det är det värsta, och det gör det möjligt.",
    offer: "Betala det försäkringen inte täcker, och be personalen säga att det kom från färjan.",
    cost: 200,
    accepted:
      "Sköterskan tar emot pengarna och skriver en lapp. Leif får veta att någon från färjan har betalat. Han ber att få tacka Kenneth. Du hör det från korridoren, och du går innan någon frågar vem du är.",
    refused:
      "Kenneth sitter redan vid sängen. Han ser dig i dörren och reser sig. ”Han behöver inget från dig”, säger han, lågt så att Leif inte vaknar. Han står kvar i dörren tills du har gått.",
    refusesIf: ["kenneth.leif"],
  },
  {
    harm: "brodet.granden",
    person: "Mannen med två par vantar",
    place: "sodra-torget",
    area: "soderport",
    title: "Vantarna vid bageriet",
    teaser: "Mannen som följde med dig ut i gränden står i brödkön igen, längst bak.",
    start:
      "Han står längst bak i kön och ser ner i marken. Mona har lagt undan en limpa åt honom, du ser den på hyllan bakom henne.",
    offer: "Ställ dig i kön bredvid honom och fråga vad han behöver, och ge det.",
    cost: 50,
    accepted:
      "Han behöver ett par skor som inte släpper in vatten. Han säger det som om det vore pinsamt. Ni går till nattöppna affären vid stationen. Han vet inte vem du är, och du säger det inte. Mona ser er gå, och hon räknar en till i kön i morgon.",
    refused:
      "Han tittar upp, och något i honom minns. Han kliver ur kön och ställer sig på andra sidan Mona. ”Han vill inte”, säger Mona. Hon säger det vänligt, och det är svårare att höra än om hon hade varit arg.",
    refusesIf: [],
  },
  {
    harm: "elsa.svikit",
    person: "Elsa",
    place: "hemma",
    area: "gamla-stan",
    title: "Elsa i trappan",
    teaser: "Elsa sitter i trappan och väntar på att Maja ska komma hem. Hon har slutat hälsa.",
    start:
      "Elsa sitter på trappsteget utanför dörren med en bok hon inte läser. Hon ser dig och tittar ner i boken igen.",
    offer: "Sätt dig ett trappsteg ner och säg förlåt, utan någon ursäkt efter.",
    cost: 0,
    accepted:
      "Hon läser vidare en stund. Sedan räcker hon dig boken och pekar på ett ställe. Du läser högt, för att hon vill det. När Maja kommer hem sitter ni fortfarande där. Maja säger ingenting, men hon låter dörren stå öppen.",
    refused:
      "”Mamma säger att man inte ska säga förlåt om man inte menar det”, säger Elsa, och går in och stänger dörren. Det är inte ditt att avgöra om hon har rätt.",
    refusesIf: ["band.narvaron"],
  },
  {
    harm: "viktor.utpekad",
    person: "Viktor",
    place: "kaj-4",
    area: "kajerna",
    title: "Viktor vid reservporten",
    teaser: "Viktor har slutat gå till porten. Hovet tror att han ljög, för att du sa det.",
    start:
      "Bänken vid reservporten är tom. Lampan surrar. Viktor står vid staketet längre bort och röker, fast han slutade för åtta år sedan.",
    offer: "Säg till honom att det var du som sa det, och att du tänker säga det igen, inför dem.",
    cost: 0,
    accepted:
      "Han röker färdigt innan han svarar. ”Gör det då”, säger han. ”Men inte för min skull. För att det är sant.” Han går och sätter sig på bänken. Efter en stund skjuter han den andra kaffekoppen mot dig.",
    refused:
      "”Du har redan sagt för mycket om mig”, säger han. Han trampar ut fimpen. ”Säg ingenting mer. Till någon.” Han går genom grinden mot containrarna, och lampan slocknar bakom honom.",
    refusesIf: ["viktor.namnd"],
  },
];

function amendsStory(a: Amends): Story {
  const id = `upprattelse-${a.harm.replace(/\./g, "-")}`;
  const done = `${a.harm}.upprattelse`;
  const refused = a.refusesIf.map((f) => ({ type: "flag" as const, key: f }));
  const effectsFor = (ok: boolean) => [
    { type: "flag" as const, key: done, value: true },
    ...(a.cost > 0 ? [{ type: "capital" as const, amount: -a.cost, note: `Till ${a.person}` }] : []),
    {
      type: "affected" as const,
      person: a.person,
      key: ok ? `${a.harm}.tog-emot` : `${a.harm}.sa-nej`,
      kind: ok ? ("hjalp" as const) : ("mote" as const),
      place: a.place,
      note: ok
        ? "Tog emot det du kunde ge. Det som hände står kvar, men nu finns det något efter."
        : "Sa nej. Hen bestämmer själv om det finns en väg tillbaka, och den här gången fanns det ingen.",
    },
  ];
  return {
    id,
    version: 1,
    title: a.title,
    teaser: a.teaser,
    type: "personal",
    register: "private",
    area: a.area,
    themes: [],
    hours: 1,
    cooldown: "once",
    requires: [
      { type: "flag", key: a.harm },
      { type: "flag", key: done, value: false },
    ],
    entry: "start",
    nodes: {
      start: {
        id: "start",
        text: a.start,
        variants: [
          {
            when: [{ type: "flag", key: "forfall.kall" }],
            text: `${a.start} Du har övat på vad du ska säga. När du hör det i huvudet låter det som någon annans röst.`,
          },
        ],
        choices: [
          // Samma erbjudande; vad hen svarar beror på vad rollen har gjort sedan.
          {
            id: "gottgor",
            label: a.offer,
            intent: "Försöka gottgöra det, och låta hen bestämma.",
            risk: "Hen kan säga nej. Det du gjorde står kvar i alla fall.",
            ...(refused.length ? { requires: refused.map((r) => ({ ...r, value: false })) } : {}),
            outcomes: { auto: { next: "END", text: a.accepted, effects: effectsFor(true) } },
          },
          ...(refused.length
            ? [
                {
                  id: "gottgor-nej",
                  label: a.offer,
                  intent: "Försöka gottgöra det, och låta hen bestämma.",
                  risk: "Hen kan säga nej. Det du gjorde står kvar i alla fall.",
                  requires: [{ type: "any" as const, of: refused }],
                  outcomes: { auto: { next: "END" as const, text: a.refused, effects: effectsFor(false) } },
                },
              ]
            : []),
          {
            id: "lat-vara",
            label: "Låt det vara. Gå därifrån.",
            intent: "Inte tvinga på hen något hen inte har bett om.",
            outcomes: {
              auto: {
                next: "END",
                text: "Du går. Det som hände står kvar, och hen vet inte att du var här.",
              },
            },
          },
        ],
      },
    },
  };
}

export const UPPRATTELSER: readonly Story[] = AMENDS.map(amendsStory);
