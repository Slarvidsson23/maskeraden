/**
 * Staden utan dig (steg 18): en lottad intrig per stad, perspektivscener och det som händer när rollen inte är där.
 *
 * **Intrigen.** Varje stad lottar tre saker när den byggs: vem som säljer blod ur Nattklinikens kylrum, vem som har
 * filmen från kaj 4 och vem som ljuger för fursten. För var och en lottas också ett falskt spår: någon som ser lika
 * skyldig ut. Lotten är källdata och stannar på spelservern (`game_private.intrigue`). Berättelserna här talar bara om
 * belägg av två slag, `culprit` och `decoy`; spelservern gör dem till bevis om rätt bifigur. Den som anklagar någon
 * inför hovet utan att ha prövat sina belägg kan ha fel.
 */
import type { IntrigueRole, Rng, Story } from "../../rules-engine/src/index.ts";

export interface IntrigueQuestion {
  role: IntrigueRole;
  /** Frågan, som rollen ställer den. */
  question: string;
  /** Anklagelsen, med {namn}. */
  accuse: string;
  candidates: readonly string[];
  /** Vad ett belägg om en kandidat säger. Samma text för den skyldige och för det falska spåret. */
  clue: Readonly<Record<string, string>>;
}

export const INTRIGUE: Readonly<Record<IntrigueRole, IntrigueQuestion>> = {
  seller: {
    role: "seller",
    question: "Vem säljer blod ur Nattklinikens kylrum?",
    accuse: "{namn} säljer blod ur Nattklinikens kylrum.",
    candidates: ["inez-sand", "bo-vik", "alva-hed"],
    clue: {
      "inez-sand":
        "En kvittens från kylrummet, signerad med Inez Sands initialer, för fyra påsar mer än det står i journalen.",
      "bo-vik":
        "Ett kylpaket med Nattklinikens etikett i en sopsäck bakom Bo Viks verkstad. Det var tomt och nyligen.",
      "alva-hed":
        "En chaufför som minns att han körde Alva Hed till Nattklinikens bakdörr två nätter i rad, efter stängning.",
    },
  },
  holder: {
    role: "holder",
    question: "Vem har filmen från kaj 4?",
    accuse: "{namn} har filmen från kaj 4.",
    candidates: ["annika-salo", "tove-svarte", "agnes-wrede"],
    clue: {
      "annika-salo":
        "Ett kvitto från en fotobutik på Hamngatan, med Annika Salos namn, för framkallning av en filmrulle natten efter kaj 4.",
      "tove-svarte":
        "En sida ur Tove Svartes bok, utriven: ”Kaj 4, en rulle, förvaras.” Resten är överstruket.",
      "agnes-wrede":
        "En kartong med Agnes Wredes sigill i hamnkontorets förråd. Den är tom, men det har legat en filmburk i den.",
    },
  },
  liar: {
    role: "liar",
    question: "Vem ljuger för fursten?",
    accuse: "{namn} ljuger för fursten.",
    candidates: ["carl-holm", "alva-hed", "agnes-wrede"],
    clue: {
      "carl-holm":
        "Två protokoll från samma möte, båda med Carl Holms handstil. I det ena sa sheriffen något som inte står i det andra.",
      "alva-hed":
        "Ett brev från Alva Hed till fursten om natten på kaj 4. Hon skriver att hon var hemma. Hon var det inte.",
      "agnes-wrede":
        "Agnes Wrede har berättat för fursten att hon aldrig träffat Viktor Ed. Hon har betalat hans hyra i två år.",
    },
  },
};

/** Lotten för en stad: den skyldige och ett falskt spår för varje fråga. */
export type IntrigueDraw = Readonly<Record<IntrigueRole, { culprit: string; decoy: string }>>;

export function drawIntrigue(rng: Rng): IntrigueDraw {
  const one = (q: IntrigueQuestion) => {
    const i = (rng.d10() - 1) % q.candidates.length;
    const j = (i + 1 + ((rng.d10() - 1) % (q.candidates.length - 1))) % q.candidates.length;
    return { culprit: q.candidates[i]!, decoy: q.candidates[j]! };
  };
  return { seller: one(INTRIGUE.seller), holder: one(INTRIGUE.holder), liar: one(INTRIGUE.liar) };
}

export const evidenceKey = (role: IntrigueRole, npc: string) => `intrig.belagg.${role}.${npc}`;

const NAME: Record<string, string> = {
  "inez-sand": "Inez Sand",
  "bo-vik": "Bo Vik",
  "alva-hed": "Alva Hed",
  "annika-salo": "Annika Salo",
  "tove-svarte": "Tove Svarte",
  "agnes-wrede": "Agnes Wrede",
  "carl-holm": "Carl Holm",
};
export const intrigueName = (slug: string) => NAME[slug] ?? slug;

// ---------------------------------------------------------------------------------------------------------------
// Det som inte stämmer: rollen letar belägg. Den lätta vägen leder till ett falskt spår, den svåra till sanningen,
// och den som prövar sina belägg får veta om de håller.
// ---------------------------------------------------------------------------------------------------------------

const ROLES: readonly IntrigueRole[] = ["seller", "holder", "liar"];

const SPOT: Record<
  IntrigueRole,
  { easy: string; easyText: string; hard: string; hardText: string; area: string }
> = {
  seller: {
    easy: "Fråga runt bland dem som köper blod av fel folk.",
    easyText:
      "Det tar inte lång tid. Alla har ett namn, och de flesta har samma. Någon har sett något, och det ser ut som ett belägg.",
    hard: "Gå igenom Nattklinikens journaler, natt för natt.",
    hardText:
      "Siffrorna stämmer nästan. Där de inte gör det finns ett mönster, och mönstret har en signatur.",
    area: "centralstationen",
  },
  holder: {
    easy: "Fråga Tove Svartes bokhållare vad som har förvarats sedan kaj 4.",
    easyText:
      "Bokhållaren pratar gärna. Det han säger låter som sanningen, och han säger det till alla som frågar.",
    hard: "Följ filmrullen: från kajen, via framkallningen, till den som hämtade den.",
    hardText: "Det tar hela natten. Fotobutiken har kvitton, och kvittona har namn.",
    area: "kajerna",
  },
  liar: {
    easy: "Lyssna på vad folk i trapphallen säger om vem som ljuger.",
    easyText:
      "Alla i trapphallen vet vem som ljuger. Det är samma person som alla tyckte illa om redan innan.",
    hard: "Lägg protokollen och breven till fursten bredvid varandra.",
    hardText:
      "Det är tråkigt arbete. Sedan är det inte tråkigt längre: två texter om samma natt säger olika saker.",
    area: "gamla-stan",
  },
};

export const DET_SOM_INTE_STAMMER: Story = {
  id: "det-som-inte-stammer",
  version: 1,
  title: "Det som inte stämmer",
  teaser:
    "Någon säljer blod, någon har filmen och någon ljuger för fursten. Staden har svaren, om du letar på rätt ställe.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  requires: [{ type: "flag", key: "fn.6" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Tre saker i staden stämmer inte. Blod försvinner ur Nattklinikens kylrum. Filmen från kaj 4 är inte där Ruth säger att den är. Och någon har berättat något för fursten som inte är sant. Du har en natt. Vad tar du reda på?",
      choices: [
        ...ROLES.map((r) => ({
          id: r,
          label: INTRIGUE[r].question,
          intent: "Leta belägg.",
          outcomes: { auto: { next: r } },
        })),
        { id: "inte", label: "Låt det vara i natt.", outcomes: { auto: { next: "END" } } },
      ],
    },
    ...Object.fromEntries(
      ROLES.map((r) => [
        r,
        {
          id: r,
          text: INTRIGUE[r].question + " Det finns en snabb väg och en lång.",
          choices: [
            {
              id: "latt",
              label: SPOT[r].easy,
              intent: "Få ett namn i natt.",
              risk: "Det som är lätt att hitta har någon kanske lagt där.",
              outcomes: {
                auto: {
                  next: "END",
                  text: SPOT[r].easyText,
                  effects: [{ type: "intrigue_clue", role: r, kind: "decoy" }],
                },
              },
            },
            {
              id: "svar",
              label: SPOT[r].hard,
              intent: "Få det som håller.",
              risk: "Det kan ta hela natten och ge ingenting.",
              roll: { pool: ["attributes.intelligence", "abilities.investigation"], difficulty: 7 },
              outcomes: {
                success: {
                  next: "END",
                  text: SPOT[r].hardText,
                  effects: [{ type: "intrigue_clue", role: r, kind: "culprit" }],
                },
                failure: {
                  next: "END",
                  text: "Gryningen kommer innan du hittar något som håller. Du vet var du ska leta nästa gång.",
                },
              },
            },
            {
              id: "prova",
              label: "Pröva de belägg du redan har.",
              intent: "Veta om du kan lita på det du hittat.",
              requires: [{ type: "flag", key: `intrig.belagg.${r}` }],
              showWhenUnavailable: true,
              lockedText: "Du har inga belägg om det här än.",
              roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 6 },
              outcomes: {
                success: {
                  next: "END",
                  text: "Du går tillbaka till var och en som gav dig något, och frågar en gång till, på ett annat sätt.",
                  effects: [{ type: "intrigue_clue", role: r, kind: "verify" }],
                },
                failure: {
                  next: "END",
                  text: "Alla säger samma sak som förra gången. Det betyder ingenting.",
                },
              },
            },
          ],
        },
      ]),
    ),
  },
};

/** Anklagelsen: inför hovet, med de belägg rollen har. */
export const ANKLAGELSEN: Story = {
  id: "anklagelsen",
  version: 1,
  title: "Anklagelsen",
  teaser: "Du har belägg. Hovet sammanträder i trapphallen, och den som har något att säga får ordet.",
  type: "lore",
  register: "court",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "intrig.belagg" }],
  brief: {
    question: "Har någon något att anmäla inför fursten?",
    decides: "Fursten, efter seneschalens protokoll.",
    proposals: [{ text: "Den som har belägg lägger fram dem.", status: "Öppet för alla." }],
    positions: [
      { who: "Carl Holm", stance: "Vill ha belägg på papper." },
      { who: "Ruth", stance: "Lyssnar. Hon har egna." },
    ],
    risks: [
      "En anklagelse kan inte tas tillbaka.",
      "Den som anklagar fel har gjort sig en fiende och förlorat hovets öra.",
      "Ett belägg du inte har prövat kan vara ett falskt spår.",
    ],
  },
  entry: "start",
  nodes: {
    start: {
      id: "start",
      present: ["Carl Holm, seneschal", "Ruth, sheriff", "Tove Svarte", "hovet"],
      text: "Carl Holm frågar, som han gör varje gång, om någon har något att anmäla inför fursten. Det brukar vara tyst. I natt ser han på dig, som om han redan visste.",
      choices: [
        ...ROLES.flatMap((r) =>
          INTRIGUE[r].candidates.map((npc) => ({
            id: `${r}-${npc}`,
            label: INTRIGUE[r].accuse.replace("{namn}", intrigueName(npc)),
            intent: "Lägga fram ditt belägg inför hovet.",
            risk: "Har du fel är det du som blir ihågkommen.",
            audience: "public" as const,
            requires: [{ type: "holds" as const, key: evidenceKey(r, npc) }],
            outcomes: {
              auto: {
                next: "END",
                text: "Du lägger fram det du har. Ingen säger något. Carl Holm läser, långsamt, och skriver.",
                effects: [{ type: "intrigue_accuse" as const, role: r, npc }],
                minutes: {
                  decision: `Det har anmälts inför hovet att ${INTRIGUE[r].accuse.replace("{namn}", intrigueName(npc)).replace(/^./, (x) => x.toLowerCase())}`,
                  owner: "Seneschalen",
                  deadline: "före nästa sammanträde",
                },
              },
            },
          })),
        ),
        {
          id: "tyst",
          label: "Säg ingenting.",
          intent: "Behålla det du vet för dig själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm väntar ett ögonblick för länge. Sedan går han vidare.",
              effects: [{ type: "flag", key: "intrig.tyst", value: true }],
              minutes: { decision: "Ingen anmälan.", owner: "Seneschalen" },
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Perspektivscener: i natt är du någon annan.
// ---------------------------------------------------------------------------------------------------------------

export const PERSPEKTIV_RUTH: Story = {
  id: "perspektiv-ruth",
  version: 1,
  title: "Ruth, en natt",
  teaser: "Du är Ruth i natt. Bilen står vid kaj 4, och telefonen ligger på passagerarsätet.",
  type: "personal",
  register: "private",
  perspective: { npc: "ruth", name: "Ruth" },
  area: "kajerna",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "npc", npc: "ruth", met: true },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Du är Ruth. Motorn är avstängd och rutorna har börjat imma igen. Kaj 4 ligger tom framför dig. Fursten har ringt två gånger i natt. Du har inte svarat. I handskfacket ligger ett kuvert du inte har öppnat, med seneschalens sigill.",
      choices: [
        {
          id: "ring",
          label: "Ring fursten tillbaka och säg att allt är under kontroll.",
          intent: "Köpa tid.",
          outcomes: {
            auto: {
              next: "efter",
              text: "Fursten lyssnar. ”Bra”, säger hon. Hon tror dig inte, och du vet att hon inte gör det.",
              effects: [
                {
                  type: "knowledge",
                  key: "perspektiv.ruth.kopte-tid",
                  title: "Ruth köpte tid hos fursten",
                  text: "En natt satt Ruth i bilen vid kaj 4 och sa till fursten att allt var under kontroll. Det var det inte.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "kuvert",
          label: "Öppna seneschalens kuvert.",
          intent: "Veta vad Carl Holm vill.",
          outcomes: {
            auto: {
              next: "efter",
              text: "Ett enda papper. En lista med tre namn, och ditt eget överst. Ingen förklaring. Carl Holms handstil.",
              effects: [
                {
                  type: "knowledge",
                  key: "perspektiv.ruth.listan",
                  title: "Carl Holms lista",
                  text: "Seneschalen skickade Ruth en lista med tre namn, hennes eget överst. Hon vet inte vad den betyder. Inte du heller.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
    efter: {
      id: "efter",
      text: "Du startar bilen. I backspegeln, vid containrarna, står någon och ser på dig. När du vänder dig om är det ingen där. Natten tar slut som den brukar, och du är dig själv igen.",
      choices: [{ id: "slut", label: "Vakna som dig själv.", outcomes: { auto: { next: "END" } } }],
    },
  },
};

export const PERSPEKTIV_VIKTOR: Story = {
  id: "perspektiv-viktor",
  version: 1,
  title: "Viktor, en natt",
  teaser: "Du är Viktor Ed i natt. Du kan inte sova, och du vet varför.",
  type: "personal",
  register: "private",
  perspective: { npc: "viktor", name: "Viktor Ed" },
  area: "kajerna",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "npc", npc: "viktor", met: true },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Du är Viktor Ed. Klockan är tre, och du har legat vaken sedan ett. Det du såg på kaj 4 kommer tillbaka när du blundar: regnet, kvinnan som jagade någon mellan containrarna, mannen i grå rock som höjde armen, smällen, och kvinnan som låg stilla en hel minut medan du räknade. Sedan reste hon sig och gick genom grinden, två gånger, som om hon glömt något. Du vet inte om hon såg dig.",
      choices: [
        {
          id: "skriv",
          label: "Skriv ner allt, medan du minns det.",
          intent: "Göra det till något som finns utanför ditt huvud.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver tre sidor. Sedan läser du dem, och river ut den tredje. Den handlade om minuten när kvinnan låg stilla och inte andades.",
              effects: [
                {
                  type: "knowledge",
                  key: "perspektiv.viktor.tredje-sidan",
                  title: "Viktors tredje sida",
                  text: "Viktor skrev ner vad han såg på kaj 4 och rev ut sidan om minuten när kvinnan låg stilla och inte andades.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Gå ner till kajen och se efter.",
          intent: "Inte ligga här och vänta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Kajen är tom. Vid reservporten ligger ett cigarettpaket av ett märke ingen röker längre. Du tar det med dig. Du vet inte varför.",
              effects: [
                {
                  type: "knowledge",
                  key: "perspektiv.viktor.paketet",
                  title: "Paketet vid reservporten",
                  text: "Viktor hittade ett gammalt cigarettpaket vid reservporten på kaj 4, en natt när han inte kunde sova. Han behöll det.",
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

export const STADEN_UTAN_DIG: readonly Story[] = [
  DET_SOM_INTE_STAMMER,
  ANKLAGELSEN,
  PERSPEKTIV_RUTH,
  PERSPEKTIV_VIKTOR,
];
