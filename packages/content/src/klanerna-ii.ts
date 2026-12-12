/**
 * Säsong II: klanerna som kommer till staden, en per kapitel (steg 9). Varje berättelse öppnas när tidningen har
 * skrivit om klanen, och den som själv tillhör klanen får ett val som bara hennes discipliner gör möjligt.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const VARGARNA_VID_FARJELAGET: Story = {
  id: "vargarna-vid-farjelaget",
  version: 1,
  title: "Vargarna vid Färjeläget",
  teaser: "Tidningen skriver om vargar vid terminalen. Hundarna i Färjeläget har slutat skälla om nätterna.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "clan_open", clan: "gangrel" }],
  nodes: {
    start: {
      id: "start",
      text: "Det blåser från hamninloppet och luktar diesel och tång. Vid den sista pollaren sitter en kvinna i en sliten skinnjacka med ryggen mot vinden, som om kylan inte angick henne. Tre hundar ligger vid hennes fötter. När du kommer närmare lyfter alla fyra huvudet samtidigt.",
      choices: [
        {
          id: "speak",
          label: "Hälsa på henne som man hälsar på en främling i någon annans domän.",
          intent: "Visa att du kan seden.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon nickar, långsamt. ”Ylva. Jag stannar så länge hamnen tål mig.” Hon har sett Hovet i Trapphallen från taket, säger hon, och tycker att det luktar instängt. Men hon vet att man presenterar sig, och hon tänker göra det, när det passar henne.",
              effects: [
                {
                  type: "insight",
                  key: "gangrel.ylva",
                  title: "Ylva vid pollaren",
                  text: "Gangrel har kommit till hamnen. Hon som kom först heter Ylva och har inte presenterat sig för fursten än.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon svarar inte. En av hundarna reser sig och ställer sig mellan er. Du går därifrån och känner hennes blick i nacken hela vägen till spårvagnen.",
            },
          },
        },
        {
          id: "beasts",
          label: "Tala med hundarna i stället.",
          intent: "Fråga djuren vad de har sett.",
          requires: [{ type: "trait", ref: "disciplines.animalism", min: 1 }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hundarna kommer till dig, inte till henne, och kvinnan skrattar till. De har sett henne äta ur en sjöman som inte märkte det. De har sett en man i grå rock följa henne från bron. De tycker om henne.",
              effects: [
                {
                  type: "insight",
                  key: "gangrel.gra-rocken",
                  title: "Mannen i grå rock",
                  text: "Någon följer Gangrel som kom till hamnen. Hundarna vet inte vem det är, bara att han luktar papper och kyrka.",
                },
              ],
            },
          },
        },
        {
          id: "claws",
          label: "Låt naglarna växa, så att hon ser vad du är.",
          intent: "Tala hennes språk.",
          requires: [{ type: "trait", ref: "disciplines.protean", min: 2 }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser på dina händer och sedan på dig, och det är första gången hon ler. ”Då är vi två.” Hon berättar att fler är på väg, längs kusten, och att de inte tänker be om lov.",
              effects: [
                { type: "blood", amount: -1 },
                {
                  type: "insight",
                  key: "gangrel.fler",
                  title: "Fler längs kusten",
                  text: "Ylva är inte ensam. Fler Gangrel kommer till Vinterhamn, och de tänker inte be fursten om lov.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KVINNAN_I_VANTSALEN: Story = {
  id: "kvinnan-i-vantsalen",
  version: 2,
  title: "Kvinnan i väntsalen",
  teaser:
    "Hon som förutsade olyckan sover på samma bänk i Centralstationen varje natt. Hon har sparat en plats åt dig.",
  type: "personal",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "clan_open", clan: "malkavian" }],
  nodes: {
    start: {
      id: "start",
      text: "Väntsalen är tom så när som på en städare och en kvinna i en kappa som en gång var dyr. Hon har lagt sin handväska på bänken bredvid sig, och när du kommer flyttar hon den utan att titta upp. ”Du är sen”, säger hon. ”Tåget till Malmö har redan gått tre gånger i natt.”",
      choices: [
        {
          id: "listen",
          label: "Sätt dig och lyssna.",
          intent: "Låta henne tala till punkt.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon pratar om tåg och om sin dotter och om en kyrka med fönster som har klistrats igen. Mitt i allt säger hon något om Trapphallen som bara den som har varit där kan veta. Sedan ser hon på dig, helt klar. ”Min dotter bor på Söderport. Hon tror att jag dog i olyckan, och det gjorde jag. Säg till fursten att Edith hälsar. Och om du går förbi Söderport: säg till Maria att jag fortfarande kommer ihåg hennes skor.”",
              effects: [
                {
                  type: "insight",
                  key: "malkavian.edith",
                  title: "Edith i väntsalen",
                  text: "Malkavian har kommit till Centralstationen. Hon kallar sig Edith och vet saker hon inte borde veta.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Du förstår ingenting av det hon säger, och efter en stund slutar hon prata och somnar. När du går är du inte längre säker på vilken dag det är.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
        {
          id: "madness",
          label: "Svara henne i samma ton.",
          intent: "Följa hennes logik i stället för din egen.",
          requires: [{ type: "trait", ref: "disciplines.dementation", min: 1 }],
          outcomes: {
            auto: {
              next: "END",
              text: "Ni pratar i en timme om tåg som inte finns. Städaren går hem. När hon reser sig för att gå lägger hon en biljett i din hand, stämplad i morgon, till en station som las ner för trettio år sedan. Du förstår precis vad hon menar.",
              effects: [
                {
                  type: "insight",
                  key: "malkavian.biljetten",
                  title: "Biljetten till den nedlagda stationen",
                  text: "Edith gav mig en biljett till en station som inte finns. Hon vill att jag ska veta att Tremere kommer härnäst, och att de redan har köpt ett hus.",
                },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Gå. Det här är inte ditt problem.",
          intent: "Hålla avstånd.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det är det nu”, säger hon till din rygg. Du hör henne skratta hela vägen ut på perrongen.",
            },
          },
        },
      ],
    },
  },
};

export const KAPELLET_I_GAMLA_STAN: Story = {
  id: "kapellet-i-gamla-stan",
  version: 1,
  title: "Kapellet i Gamla stan",
  teaser:
    "Det gamla stiftsbiblioteket har fått nya ägare. Ljuset brinner bakom de igentapetserade fönstren hela natten.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "clan_open", clan: "tremere" }],
  nodes: {
    start: {
      id: "start",
      text: "Porten är ny, i ek, med ett lås som inte hör hemma i Vinterhamn. Ovanför den har någon satt upp en mässingsskylt med en stiftelses namn och ingenting mer. Det luktar järn och vax. När du lägger handen på porten är den varm.",
      choices: [
        {
          id: "knock",
          label: "Knacka.",
          intent: "Låta dem veta att staden har sett dem.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "En ung man öppnar, i skjorta och väst. Han presenterar sig som Konrad, stiftelsens sekreterare, och säger att regenten tar emot efter nyår. Han har redan en lista över Hovet. Ditt namn står på den, med en fråga efter.",
              effects: [
                {
                  type: "insight",
                  key: "tremere.konrad",
                  title: "Stiftelsens sekreterare",
                  text: "Tremere har köpt stiftsbiblioteket och gjort det till ett kapell. Deras regent tar emot efter nyår. De har redan en lista över Hovet.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Ingen öppnar. Men när du vänder dig om står det en man på andra sidan gatan och skriver något i en anteckningsbok. Han går innan du hinner fram.",
              effects: [{ type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "taste",
          label: "Smaka på blodet som har torkat i låset.",
          intent: "Ta reda på vem som har varit här.",
          requires: [{ type: "trait", ref: "disciplines.thaumaturgy", min: 1 }],
          outcomes: {
            auto: {
              next: "END",
              text: "Det är inte mycket, en rost i nyckelhålet. Men du känner det: långt från Kain, och ett band som inte är brutet. Den som stängde porten har druckit av sin regent tre gånger.",
              effects: [
                {
                  type: "insight",
                  key: "tremere.bandet",
                  title: "Blodet i låset",
                  text: "Den som vaktar kapellet är bunden till sin regent. Det de säger till staden har regenten bestämt.",
                },
              ],
            },
          },
        },
        {
          id: "inside",
          label: "Låt blodet tjockna i dig, så att den bakom porten känner det.",
          intent: "Visa att du kan deras konst.",
          requires: [{ type: "trait", ref: "disciplines.thaumaturgy", min: 3 }],
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst bakom porten, den sortens tystnad som uppstår när någon håller andan. Sedan öppnas den. Mannen i dörren ser på dig med något som liknar respekt. ”Regenten vill träffa dig. Inte efter nyår. Nu.”",
              effects: [
                { type: "blood", amount: -1 },
                {
                  type: "insight",
                  key: "tremere.regenten",
                  title: "Regentens inbjudan",
                  text: "Regenten i kapellet vill träffa mig. Jag var den första som knackade på hennes sätt.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KLANERNA_II: readonly Story[] = [
  VARGARNA_VID_FARJELAGET,
  KVINNAN_I_VANTSALEN,
  KAPELLET_I_GAMLA_STAN,
];
