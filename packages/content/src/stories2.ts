/**
 * Fler stories för första kapitlet. Kortare än de tre första, men med verkliga följder:
 * nyheter, fördröjda följder, rykten och spår.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const NATTBUSSEN: Story = {
  id: "nattbussen",
  version: 2,
  title: "Hållplatsen vid Södra torget",
  teaser:
    "Föraren på linje 4 har slutat stanna vid Södra torget. Han säger att det står en död man där varje natt.",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Hållplatsen vid Södra torget, tjugo i tre. Bussen saktar in, föraren ser dig i backspegeln, och så gasar han och kör förbi med passagerarna stirrande genom rutorna. En flicka på bänken med en sportväska i knät skrattar för högt. ”Det är tredje natten”, säger hon. ”Han säger att det står en död man här. Jag har missat jobbet två gånger.”",
      choices: [
        {
          id: "talk",
          label: "Prata med flickan och få henne att glömma det.",
          roll: { pool: ["attributes.charisma", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du säger något om förare som jobbar dubbla pass, och hon skrattar igen, nu åt sig själv. När nästa buss kommer håller hon upp handen åt dig och kliver på. Historien blir en rolig anekdot om en tokig förare, och anekdoter dör av sig själva.",
              effects: [{ type: "exposure", amount: -1 }],
            },
            failure: {
              next: "END",
              text: "Hon tittar på dig lite för länge, på huden under gatlyktan, och tar fram telefonen. Hon tar ingen bild. Hon ringer någon och säger att hon står bredvid honom nu.",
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
              text: "Han heter Kent och bor ovanför bussdepån. Genom köksfönstret ser du honom sitta vid bordet med en anmälan han inte har skickat, och läsa den om och om igen.",
              effects: [{ type: "flag", key: "soderport.kent", value: true }],
            },
            failure: {
              next: "END",
              text: "Depån är stängd, och vakten frågar vem du är på ett sätt som betyder att han kommer att minnas svaret.",
            },
          },
        },
        {
          id: "leave",
          label: "Gå därifrån. Det är bara en buss.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går. Bakom dig sätter sig flickan på bänken igen för att vänta på en buss som inte kommer att stanna. Om några nätter står det något i tidningen.",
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
  version: 2,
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
      text: "Väntsalen är nästan tom och mycket kall. En man sover under en tidning med skorna i famnen. Vid kiosken står en kvinna i dyr kappa och ser på honom som man ser på ett skyltfönster: utan brådska, med ett pris i huvudet.",
      choices: [
        {
          id: "watch",
          label: "Se vad kvinnan tänker göra.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "her",
              text: "Det står ingen imma ur hennes mun, fast du ser din egen blåsa bort mot taket. Hon har inte sett dig än.",
            },
            failure: {
              next: "her",
              text: "Hon vänder sig om och ser rakt på dig, som om hon hade vetat hela tiden att du stod där.",
            },
          },
        },
        {
          id: "wake",
          label: "Väck mannen och skicka iväg honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han muttrar, drar på sig skorna och går ut i kylan utan att förstå varför. Kvinnan vid kiosken ler mot dig, som efter ett parti schack där hon har förlorat en bonde och inte bryr sig.",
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
      text: "Kvinnan går fram till dig och stannar lite för nära. Hon luktar snö och dyr parfym och ingenting annat. ”Det här är en allmänning”, säger hon. ”Men det betyder inte att den är din.”",
      choices: [
        {
          id: "bow",
          label: "Hälsa artigt och låt henne gå först.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, en enda gång, och går före dig mot mannen. Du hör inte vad hon säger till honom. Hon kommer att minnas att du kände till etiketten, och du kommer att minnas hur han såg på dig när de gick.",
              effects: [{ type: "flag", key: "centralen.damen", value: true }],
            },
          },
        },
        {
          id: "stand",
          label: "Säg att allmänningen är allas.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon skrattar till. ”Modigt”, säger hon, och det låter inte som beröm. Hon går därifrån utan mannen, som sover vidare och aldrig får veta.",
            },
            failure: {
              next: "END",
              text: "Hon tar mannen under armen som en dotter tar sin far, och han går med henne. Du står kvar i den tomma väntsalen och vet precis vad du förlorade, och att det inte var ditt.",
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
  version: 2,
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
              text: "Han heter Stig, kom för en månad sedan och betalar skiftet kontant ur egen ficka. ”Han har aldrig ätit med oss”, säger en svetsare. En annan ropar hans namn upp mot containern och pekar på dig. Förmannen vänder sig om, klättrar ner utan brådska och kommer fram till dig.",
            },
            failure: {
              next: "END",
              text: "Ingen vill prata med en främling på varvet efter midnatt. När du går har svetsarna slutat arbeta, och förmannen står kvar på containern och ser efter dig.",
            },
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
              text: "”Någon som kommer att äga hela Kajerna innan månen är ny.” Mer säger han inte. Men han säger det med stolthet, och när du går har han redan vänt sig mot svetsarna igen, som en man som vet vem han tjänar.",
              effects: [
                {
                  type: "rumor",
                  claim: "Någon har placerat en ghoul som förman på varvet och vill ha hela Kajerna.",
                  source: "förmannen Stig",
                  teller: "Stig, förman på varvet",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Han ler och kliver ner på andra sidan containern. När du går ut genom grinden står han där och håller upp den åt dig.",
            },
          },
        },
        {
          id: "leave",
          label: "Lämna honom i fred.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lämnar varvet. Svetsljusen fortsätter blinka bakom dig, och någon av dem kommer att arbeta för Stigs herre i morgon också.",
            },
          },
        },
      ],
    },
  },
};

export const ARKIVET: Story = {
  id: "stadsarkivet",
  version: 2,
  title: "Brevet i Stadsarkivet",
  teaser: "I Stadsarkivet ligger ett brev som ingen har beställt fram på hundra år. Nu har någon gjort det.",
  type: "lore",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Arkivarien är en gammal man med vantar utan fingrar som inte frågar varför du kommer efter stängningsdags. Brevet ligger redan på läsbordet, framplockat av någon annan i går, med ett bokmärke av tunt silver i vecket.",
      choices: [
        {
          id: "read",
          label: "Läs brevet.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Det är skrivet 1911 av en kvinna som undertecknar sig A. W., med en handstil som lutar framåt som om hon hade bråttom. Hon ber stadens råd om rätten till hamnens nätter. Svaret har aldrig kommit. Du vet vem som fortfarande väntar på det.",
              effects: [
                {
                  type: "lore",
                  id: "arkivet-1911",
                  title: "Brevet från 1911",
                  text: "År 1911 begärde någon som undertecknade sig A. W. rätten till hamnens nätter av stadens råd. Brevet besvarades aldrig.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Handstilen är svår och arkivarien vill stänga. Du hinner läsa två ord, isen och nätterna, innan han tar brevet ur dina händer.",
            },
          },
        },
        {
          id: "who",
          label: "Fråga vem som beställde fram det.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En lång man i grå rock”, säger arkivarien. ”Han betalade för att ingen annan skulle få se det.” Han ser på sedeln i sin hand och sedan på dig. ”Det ser ut som att han inte betalade nog.”",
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
              text: "Låset ger efter utan ljud. Kylan som slår emot dig är inte vinterns.",
            },
            failure: {
              next: "END",
              text: "Larmet tjuter. Föraren svär och ringer någon, och han säger ditt utseende i telefonen innan du har hunnit runt hörnet.",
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
              text: "”Jag kör det jag får betalt för att köra.” Han kastar fimpen och sätter sig i hytten. Lastbilen rullar ombord med det du aldrig fick se.",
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
              text: "Blodet är kallt och smakar plast, och det mättar. Någon kommer att räkna påsarna i Tallinn och komma fram till ett annat tal än det på fraktsedeln.",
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
  version: 2,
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
      text: "Basen går genom golvet. Tre unga kvinnor går förbi kön, och dörrvakten flyttar repet utan att säga något. Ingen av dem fryser i sina tunna jackor, och ingen av dem har stått i Tove Svartes bok.",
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
      text: "Vid baren vänder sig en av dem mot dig. Hon är kanske nitton, eller var det när det hände. ”Ni är så många här”, säger hon. ”Var finns alla jaktmarker?”",
      choices: [
        {
          id: "teach",
          label: "Förklara Traditionerna och var allmänningarna ligger.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "De lyssnar, och den yngsta skriver i telefonen. I morgon står deras namn i Tove Svartes bok, och de vet vem som hjälpte dem dit.",
              effects: [{ type: "flag", key: "klubben.hjalpte", value: true }],
            },
            failure: {
              next: "END",
              text: "De skrattar och försvinner i folkmassan. I natt jagar de där de vill, och i morgon får hela Söderport veta hur det gick.",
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
