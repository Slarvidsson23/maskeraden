/**
 * Fler stories för första kapitlet. Kortare än de tre första, men med verkliga följder:
 * nyheter, fördröjda följder, rykten och spår.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const NATTBUSSEN: Story = {
  id: "nattbussen",
  version: 1,
  title: "Sista nattbussen",
  teaser: "Föraren på linje 4 har slutat stanna vid Söderport. Passagerarna säger att det är för din skull.",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Hållplatsen vid Södra torget, tjugo i tre. Bussen saktar in, föraren ser dig i backspegeln och kör förbi. En flicka på bänken skrattar nervöst. ”Han säger att det står en död man här varje natt.”",
      choices: [
        {
          id: "talk",
          label: "Prata med flickan och få henne att glömma det.",
          roll: { pool: ["attributes.charisma", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon skrattar igen, nu åt sig själv. Historien blir en rolig anekdot om en tokig förare.",
              effects: [{ type: "exposure", amount: -1 }],
            },
            failure: {
              next: "END",
              text: "Hon tittar på dig lite för länge och tar fram telefonen.",
              effects: [
                { type: "trace", kind: "recording", severity: 1 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "driver",
          label: "Ta reda på var föraren bor.",
          roll: { pool: ["attributes.wits", "abilities.streetwise"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han heter Kent och bor ovanför bussdepån. Han har skrivit en anmälan som ännu ligger i hans väska.",
              effects: [{ type: "flag", key: "soderport.kent", value: true }],
            },
            failure: { next: "END", text: "Depån är stängd och vakten frågar vem du är." },
          },
        },
        {
          id: "leave",
          label: "Gå därifrån. Det är bara en buss.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går. Om några nätter står det något i tidningen.",
              effects: [
                {
                  type: "later",
                  nights: 3,
                  note: "Tidningen har skrivit om busschauffören på linje 4.",
                  effects: [
                    {
                      type: "news",
                      medium: "Vinterhamns Tidning",
                      headline: "Busschaufför vägrar stanna vid Södra torget",
                      body: "Föraren hänvisar till hot från en okänd man. Bolaget utreder.",
                    },
                  ],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VANTSALEN: Story = {
  id: "vantsalen",
  version: 1,
  title: "Väntsalen",
  teaser: "På Centralstationen sover en man som inte har ätit på tre dygn. Någon annan har också sett honom.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Väntsalen är nästan tom. En man sover under en tidning. Vid kiosken står en kvinna i dyr kappa och ser på honom som man ser på ett skyltfönster.",
      choices: [
        {
          id: "watch",
          label: "Se vad kvinnan tänker göra.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "her",
              text: "Hon andas inte. Hon är en av er, och hon har inte sett dig än.",
            },
            failure: { next: "her", text: "Hon vänder sig om och ser rakt på dig." },
          },
        },
        {
          id: "wake",
          label: "Väck mannen och skicka iväg honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han muttrar och går ut i kylan. Kvinnan vid kiosken ler mot dig, som om ni spelat ett parti schack.",
              effects: [
                {
                  type: "rumor",
                  claim: "Någon vaktar sina byten på Centralstationen och tycker inte om att bli störd.",
                  source: "något du såg själv",
                  teller: "din egen iakttagelse",
                },
              ],
            },
          },
        },
      ],
    },
    her: {
      id: "her",
      text: "Kvinnan går fram till dig. ”Det här är en allmänning”, säger hon. ”Men det betyder inte att den är din.”",
      choices: [
        {
          id: "bow",
          label: "Hälsa artigt och låt henne gå först.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar. Hon kommer att minnas att du kände till etiketten.",
              effects: [{ type: "flag", key: "centralen.damen", value: true }],
            },
          },
        },
        {
          id: "stand",
          label: "Säg att allmänningen är allas.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: { next: "END", text: "Hon skrattar till. ”Modigt.” Hon går därifrån utan mannen." },
            failure: {
              next: "END",
              text: "Hon tar mannen under armen och går. Det känns som att du förlorat något.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
      ],
    },
  },
};

export const VARVET: Story = {
  id: "varvet",
  version: 1,
  title: "Natten på varvet",
  teaser: "Nattskiftet på varvet har fått en ny förman. Arbetarna säger att han aldrig äter.",
  type: "job",
  area: "kajerna",
  themes: [],
  hours: 2,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Svetsarnas ljus blinkar över torrdockan. Förmannen står ovanpå en container och ser ut över skiftet. Han är blek och mycket stilla.",
      choices: [
        {
          id: "climb",
          label: "Klättra upp och tala med honom.",
          requires: [{ type: "trait", ref: "abilities.athletics", min: 1 }],
          showWhenUnavailable: true,
          outcomes: { auto: { next: "ghoul" } },
        },
        {
          id: "workers",
          label: "Fråga arbetarna om honom.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "ghoul",
              text: "Han heter Stig, kom för en månad sedan och betalar skiftet kontant ur egen ficka. En av svetsarna ropar hans namn upp mot containern och pekar på dig. Förmannen vänder sig om, klättrar ner utan brådska och kommer fram till dig.",
            },
            failure: { next: "END", text: "Ingen vill prata med en främling på varvet efter midnatt." },
          },
        },
      ],
    },
    ghoul: {
      id: "ghoul",
      text: "Stig blinkar inte i svetsljuset, och hans händer är för varma för en man som har stått ute hela natten. Han är någons, och någon har gett honom varvet. ”Min herre vill inte bli störd”, säger han.",
      choices: [
        {
          id: "who",
          label: "Fråga vem hans herre är.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "”Någon som kommer att äga hela Kajerna innan månen är ny.” Mer säger han inte.",
              effects: [
                {
                  type: "rumor",
                  claim: "Någon har placerat en ghoul som förman på varvet och vill ha hela Kajerna.",
                  source: "förmannen Stig",
                  teller: "Stig, förman på varvet",
                },
              ],
            },
            failure: { next: "END", text: "Han ler och kliver ner på andra sidan containern." },
          },
        },
        {
          id: "leave",
          label: "Lämna honom i fred.",
          outcomes: { auto: { next: "END", text: "Du lämnar varvet. Svetsljusen fortsätter blinka." } },
        },
      ],
    },
  },
};

export const ARKIVET: Story = {
  id: "stadsarkivet",
  version: 1,
  title: "Brevet i arkivet",
  teaser: "I Gamla stans arkiv ligger ett brev som ingen beställt fram på hundra år. Nu har någon gjort det.",
  type: "lore",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Arkivarien är en gammal man som inte frågar varför du kommer efter stängningsdags. Brevet ligger redan på bordet, framplockat av någon annan i går.",
      choices: [
        {
          id: "read",
          label: "Läs brevet.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Det är skrivet 1911 av en kvinna som undertecknar sig A. W. Hon ber stadens råd om rätten till hamnens nätter.",
              effects: [
                {
                  type: "lore",
                  id: "arkivet-1911",
                  title: "Brevet från 1911",
                  text: "År 1911 begärde någon som undertecknade sig A. W. rätten till hamnens nätter av stadens råd. Brevet besvarades aldrig.",
                },
              ],
            },
            failure: { next: "END", text: "Handstilen är svår och arkivarien vill stänga." },
          },
        },
        {
          id: "who",
          label: "Fråga vem som beställde fram det.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En lång man i grå rock”, säger arkivarien. ”Han betalade för att ingen annan skulle få se det.”",
              effects: [{ type: "flag", key: "arkivet.grarock", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FARJAN: Story = {
  id: "sista-farjan",
  version: 2,
  title: "Sista färjan",
  teaser:
    "En lastbil på Färjeläget ska ombord i natt. Föraren har fått betalt för att inte titta i lastutrymmet.",
  type: "job",
  area: "farjelaget",
  themes: [],
  hours: 2,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Kön till färjan ringlar längs kajen. En lastbil står lite vid sidan av, med motorn på. Föraren röker och tittar hela tiden på klockan.",
      choices: [
        {
          id: "look",
          label: "Ta dig in i lastutrymmet.",
          roll: { pool: ["attributes.dexterity", "abilities.larceny"], difficulty: 7 },
          outcomes: {
            success: {
              next: "cargo",
              text: "Låset ger efter utan ljud.",
            },
            failure: {
              next: "END",
              text: "Larmet tjuter. Föraren svär och ringer någon.",
              effects: [
                { type: "trace", kind: "witness", severity: 1 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "bribe",
          label: "Fråga föraren vad han kör.",
          intent: "Han har fått betalt för att inte veta. Kanske vill han säga det ändå.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            failure: {
              next: "END",
              text: "”Jag kör det jag får betalt för att köra.” Han kastar fimpen och sätter sig i hytten.",
            },
            success: {
              next: "END",
              text: "”Kylda lådor till Tallinn”, säger han. ”Blodbanker betalar bra för det som ingen räknar. Det står Nattkliniken på dem, om du undrar. Fraktsedeln är undertecknad av en Inez.”",
              effects: [
                {
                  type: "knowledge",
                  key: "farjan.blodlasten",
                  title: "Blodlasten på Färjeläget",
                  text: "En lastbil med kylboxar märkta Nattkliniken skulle med färjan till Tallinn. Fraktsedeln var undertecknad av Inez Sand. Föraren hade fått betalt för att inte titta i lastutrymmet.",
                  certainty: "trolig",
                },
                {
                  type: "rumor",
                  claim: "Inez Sand på Nattkliniken smugglar ut kylda blodpåsar med färjan från Färjeläget.",
                  source: "en lastbilschaufför",
                  teller: "en chaufför på Färjeläget",
                },
              ],
            },
          },
        },
      ],
    },
    cargo: {
      id: "cargo",
      text: "Lastutrymmet är kallt. Kylboxar, märkta med Nattklinikens logga. Blodpåsar, hundratals. I en plastficka på den översta boxen sitter fraktsedeln, undertecknad Inez Sand, med en handstil som är lite för noggrann.",
      choices: [
        {
          id: "take",
          label: "Ta några påsar.",
          requires: [{ type: "hungry" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Blodet är kallt men mättar. Någon kommer att räkna påsarna i Tallinn.",
              effects: [
                { type: "blood", amount: 3 },
                {
                  type: "later",
                  nights: 2,
                  note: "Någon har saknat påsar från en last som skulle till Tallinn.",
                  effects: [{ type: "trace", kind: "witness", severity: 1 }],
                },
              ],
            },
          },
        },
        {
          id: "report",
          label: "Lämna allt som det är, och ta med dig vad du såg.",
          intent: "Det här vill sheriffen veta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du stänger luckan och skriver upp registreringsnumret och namnet på fraktsedeln. Lastbilen rullar ombord tio minuter senare. Sheriffen tar emot tips från den som vet något, och namnet Inez Sand kommer att betyda något för henne.",
              effects: [
                { type: "flag", key: "farjan.blod", value: true },
                {
                  type: "knowledge",
                  key: "farjan.blodlasten",
                  title: "Blodlasten på Färjeläget",
                  text: "En lastbil med kylboxar märkta Nattkliniken skulle med färjan till Tallinn. Fraktsedeln var undertecknad Inez Sand. Om det var hon som skrev under är en annan fråga.",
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

export const KLUBBEN: Story = {
  id: "sista-skiftet-dorren",
  version: 1,
  title: "Dörren på Sista Skiftet",
  teaser: "Dörrvakten på Sista Skiftet släpper in en grupp unga som ingen av er känner. De är inte levande.",
  type: "street",
  area: "soderport",
  themes: ["violence"],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Basen går genom golvet. Tre unga kvinnor går förbi kön, och dörrvakten flyttar repet utan att säga något. Ingen av dem har presenterat sig vid hovet.",
      choices: [
        {
          id: "follow",
          label: "Gå efter dem in.",
          outcomes: { auto: { next: "inside" } },
        },
        {
          id: "tip",
          label: "Gå härifrån och berätta det för sheriffen.",
          intent: "Låt sheriffen avgöra vad som händer.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går innan någon av dem hinner se dig. Tre gäster utan pass i Söderport. Sheriffen tar emot tips från den som vet något.",
              effects: [
                { type: "flag", key: "klubben.anmalt", value: true },
                {
                  type: "knowledge",
                  key: "klubben.gasterna",
                  title: "Tre gäster utan pass",
                  text: "Tre unga vampyrer som inte har presenterat sig vid hovet släpptes in på Sista Skiftet av dörrvakten.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
    inside: {
      id: "inside",
      text: "Vid baren vänder sig en av dem mot dig. ”Ni är så många här”, säger hon. ”Var finns alla jaktmarker?”",
      choices: [
        {
          id: "teach",
          label: "Förklara Traditionerna och var allmänningarna ligger.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "De lyssnar. I morgon presenterar de sig vid hovet, och de vet vem som hjälpte dem.",
              effects: [{ type: "flag", key: "klubben.hjalpte", value: true }],
            },
            failure: {
              next: "END",
              text: "De skrattar och försvinner i folkmassan. I natt jagar de där de vill.",
              effects: [
                {
                  type: "later",
                  nights: 1,
                  note: "Tre okända vampyrer har jagat i Söderport.",
                  effects: [
                    { type: "trace", kind: "vessel_harmed", severity: 1 },
                    { type: "exposure", amount: 1 },
                  ],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const REGNET: Story = {
  id: "regnet-over-kajen",
  version: 1,
  title: "Regn över kajen",
  teaser: "Någon har lagt en ros på pollaren vid kaj 4. Den läggs dit varje natt.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Regnet slår mot betongen. På pollaren ligger en vit ros, färsk, inslagen i tidningspapper. Någon har skrivit ett datum i kanten: natten mot tisdag.",
      choices: [
        {
          id: "wait",
          label: "Vänta och se vem som kommer med nästa ros.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Strax före gryningen kommer en kvinna i sheriffens rock. Hon lägger rosen och står kvar en lång stund.",
              effects: [
                {
                  type: "rumor",
                  claim: "Sheriffen lägger en ros på pollaren vid kaj 4 varje natt.",
                  source: "något du såg själv",
                  teller: "din egen iakttagelse",
                },
              ],
            },
            failure: { next: "END", text: "Gryningen närmar sig. Du hinner inte vänta längre." },
          },
        },
        {
          id: "take",
          label: "Ta rosen med dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Rosen är kall i handen. I morgon ligger en ny där.",
              effects: [{ type: "flag", key: "kajen.rosen", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const MORE_STORIES: readonly Story[] = [
  NATTBUSSEN,
  VANTSALEN,
  VARVET,
  ARKIVET,
  FARJAN,
  KLUBBEN,
  REGNET,
];
