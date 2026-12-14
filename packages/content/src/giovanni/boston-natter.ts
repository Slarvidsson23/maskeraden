/**
 * Giovannikrönikan, del IV: nätterna mellan huvudscenerna (en modigare krönika, 14 december). Boston 1929, 1959,
 * 1972 och 1999.
 *
 * Del IV har två perspektiv. Huvudrösten är rollen, ett av Isaks barn. Några nätter spelas i stället som Frankie
 * Callahan, en spritlangare som rollen väljer ut 1929 och gör beroende av sitt blod, så som Claudius en gång gjorde
 * med henne. Spelaren ser rollen utifrån. Det Frankie gör är hans val, och rollens samvete prövas inte av det.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { nightStory } from "./natter.ts";

const R = (key: string) => ({ type: "flag" as const, key: `boston.rykte.${key}`, value: true });

export const DE_TRE_DRYCKERNA: Story = nightStory("boston29", {
  id: "de-tre-dryckerna",
  version: 1,
  era: "1929",
  title: "De tre dryckerna",
  teaser: "Mellanscen. Du är Frankie Callahan, tjugotvå år, och du har just träffat någon som inte åldras.",
  type: "personal",
  register: "private",
  area: "boston",
  place: "roda-mattan",
  themes: ["compulsion", "sexual"],
  hours: 0,
  cooldown: "once",
  entry: "forsta",
  nodes: {
    forsta: {
      id: "forsta",
      text: "Du heter Frankie Callahan, du är tjugotvå år och du kör sprit från Kanada för vem som helst som betalar i kontanter. I natt sitter du i det bakre rummet på Röda mattan mittemot någon som har frågat efter dig vid namn. Hen är vacker på ett sätt som gör ont, och hen har inte druckit ur sitt glas på hela kvällen. Hen lutar sig fram och säger att du har bra händer, och sedan drar hen en nagel över sin egen handled så att det blir en röd linje, mörk som vin. ”Smaka”, säger hen. ”Bara en gång. Sedan bestämmer du själv.”",
      choices: [
        {
          id: "smaka",
          label: "Smaka.",
          intent: "Ta reda på vad det är. Du har aldrig sagt nej till något i ditt liv.",
          outcomes: { auto: { next: "andra" } },
        },
        {
          id: "neka",
          label: "Res dig och gå. Det är något fel på den här människan.",
          intent: "Lita på magen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går ut i regnet och ner mot hamnen med hjärtat i halsen. Du kommer att tänka på den röda linjen varje kväll i ett år, och sedan inte så ofta, och sedan bara när du är full. Du dör 1971, en gammal man i Quincy, och du har aldrig berättat det för någon.",
              effects: [{ type: "legacy", key: "giovanni-4:frankie-gick" }],
            },
          },
        },
      ],
    },
    andra: {
      id: "andra",
      text: "Det är som att svälja ett åskväder. I tre dagar sover du inte och behöver inte göra det. Du kan lyfta en spritlåda med en hand. Du ligger med din flickvän Agnes två gånger samma natt och hon skrattar och frågar vad som har hänt med dig. Sedan, den fjärde dagen, kommer abstinensen. Den sitter i tänderna. Den sitter i skrevet. Allt du äter smakar papper. På kvällen står du utanför Röda mattan igen utan att minnas att du gick dit.",
      choices: [
        {
          id: "in",
          label: "Gå in och be om mer.",
          intent: "Få det att sluta göra ont.",
          outcomes: { auto: { next: "tredje" } },
        },
        {
          id: "hem",
          label: "Gå hem till Agnes och lägg dig och vänta ut det.",
          intent: "Inte bli någons hund.",
          roll: { pool: ["attributes.stamina", "virtues.self_control"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Det tar nio dagar. Agnes sitter vid sängen och tror att det är spriten. Den tionde dagen äter du ett ägg och det smakar ägg. Du gifter dig med henne i juni. Ibland, när du ser någon blek i ett gathörn, går du över gatan.",
              effects: [{ type: "legacy", key: "giovanni-4:frankie-stod-emot" }],
            },
            failure: {
              next: "tredje",
              text: "Du håller i två dagar. Den tredje natten står du utanför Röda mattan igen, i bara skjortan, i regnet.",
            },
          },
        },
      ],
    },
    tredje: {
      id: "tredje",
      text: "Hen väntar i det bakre rummet, som om hen visste. Den här gången är det inget glas och ingen nagel; hen drar ner kragen och visar dig var. ”Den tredje gången binder”, säger hen. ”Efter det kommer du att älska mig mer än Agnes, mer än din mor, mer än Gud. Du kommer att göra vad jag ber om. Du kommer inte att åldras så länge jag ger dig av mig. Jag säger det för att du ska veta. Ingen sa det till mig.”",
      choices: [
        {
          id: "dricka",
          label: "Lägg munnen mot hens hals.",
          intent: "Bli något mer än en spritlangare från Southie.",
          themes: ["sexual"],
          outcomes: {
            auto: {
              next: "END",
              text: "Det finns inget du kan säga om det efteråt, för det finns inga ord för det. När du går ut i natten är staden skarpare, mörkare, vackrare, och den enda människa i den som betyder något sitter kvar i rummet bakom dig. Du kommer aldrig mer att åldras en dag. Agnes kommer att göra det.",
              effects: [
                { type: "legacy", key: "giovanni-4:frankie-bunden" },
                {
                  type: "affected",
                  person: "Frankie Callahan",
                  key: "boston.frankie",
                  kind: "mote",
                  place: "roda-mattan",
                  note: "Frankie Callahan drack tre gånger av samma blod och blev bunden för livet, vetande vad han gjorde.",
                },
              ],
            },
          },
        },
        {
          id: "nej",
          label: "Säg nej, nu när du vet. Gå medan du kan.",
          intent: "Behålla det som är ditt, också om det gör ont.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hen nickar, som om det var det svar hen hoppades på. ”Bra”, säger hen. ”Det är mer än jag fick.” Abstinensen tar tre veckor den här gången. Du överlever den.",
              effects: [{ type: "legacy", key: "giovanni-4:frankie-stod-emot" }],
            },
          },
        },
      ],
    },
  },
});

export const KRETSEN: Story = nightStory("boston29", {
  id: "kretsen",
  version: 1,
  era: "1929",
  title: "Kretsen",
  teaser: "En knytnävsmatch i en kolkällare i Charlestown. Pengarna är stora. Blodet i hörnet är ditt.",
  type: "street",
  register: "street",
  area: "boston",
  place: "roda-mattan",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "kallaren",
  nodes: {
    kallaren: {
      id: "kallaren",
      present: ["Eamon Walsh"],
      text: "Kolkällaren är full av rök och män i kavaj som skriker siffror. I ringen, som är en krets av sågspån, väntar två män med bara överkroppar och tejpade händer. Den ena är din: Eamon Walsh, hamnarbetare, tre barn hemma i Southie, och skyldig familjen Giovanni fyrahundra dollar. Den andra är Sal Benedetto från Providence, som har dödat en man i den här ringen förut. Eamon ser på dig från hörnet. Han vet vem som betalar för honom i kväll. Han vet inte vad du är.",
      choices: [
        {
          id: "blod",
          label: "Ge Eamon en droppe av ditt blod i vattnet han dricker mellan ronderna.",
          intent: "Låta honom vinna och överleva.",
          outcomes: {
            auto: {
              next: "matchen",
              effects: [{ type: "flag", key: "boston.eamon-fick-blod", value: true }],
            },
          },
        },
        {
          id: "ren",
          label: "Låt honom slåss som han är.",
          intent: "Inte göra honom till något han inte valt.",
          outcomes: { auto: { next: "matchen" } },
        },
      ],
    },
    matchen: {
      id: "matchen",
      text: "Sju ronder. I den femte ligger Sal på knä med blod i munnen, och Eamon står över honom med armarna hängande. Publiken skriker att han ska fortsätta. Domaren, som är betald av någon, säger ingenting. Eamon ser mot ditt hörn. Han väntar på vad du vill.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.eamon-fick-blod" }],
          text: "Sju ronder, fast det borde ha varit tre. Eamon slår med en kraft han aldrig har haft och tar slag som borde ha fällt honom, och han ler med trasiga läppar. I den femte ligger Sal på knä. Eamon står över honom, andfådd, ögonen svarta av något som inte är hans. Publiken skriker. Han ser mot ditt hörn och väntar.",
        },
      ],
      choices: [
        {
          id: "sluta",
          label: "Höj handen. Matchen är slut.",
          intent: "Låta Sal leva.",
          outcomes: {
            auto: {
              next: "END",
              text: "Eamon sänker armarna. Det buas. Familjen tjänar mindre på en vinst på poäng, och någon kommer att påpeka det. Sal Benedetto reser sig själv, och på väg ut ur källaren tar han Eamons hand.",
              effects: [
                { type: "legacy", key: "giovanni-4:kretsen-skonade" },
                {
                  type: "affected",
                  person: "Sal Benedetto",
                  key: "boston.sal",
                  kind: "hjalp",
                  place: "roda-mattan",
                  note: "Sal Benedetto fick resa sig ur ringen i Charlestown, för att någon höjde handen.",
                },
              ],
            },
          },
        },
        {
          id: "fortsatt",
          label: "Nicka. Publiken har betalt för att se det till slut.",
          intent: "Ge familjen och publiken det de vill ha.",
          sin: { level: 4, act: "Lät en man slås ihjäl i en ring för pengar." },
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar tre slag till. Sedan ligger Sal Benedetto stilla i sågspånet, och publiken tystnar en sekund innan den börjar räkna pengar. Eamon ser på sina händer. Han kommer att slåss igen nästa fredag, och nästa, för han är skyldig nu på ett annat sätt. Familjen är nöjd.",
              effects: [
                { type: "legacy", key: "giovanni-4:kretsen-dodade" },
                R("kretsen"),
                {
                  type: "affected",
                  person: "Sal Benedetto",
                  key: "boston.sal",
                  kind: "skada",
                  place: "roda-mattan",
                  note: "Sal Benedetto slogs ihjäl i en kolkällare i Charlestown inför tvåhundra betalande.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const AGNES_1959: Story = nightStory("boston59", {
  id: "agnes",
  version: 1,
  era: "1929",
  title: "Agnes",
  teaser: "Frankie Callahan är femtiotvå år och ser ut som tjugotvå. Hans fru har slutat tro att det är tur.",
  type: "personal",
  register: "private",
  area: "boston",
  place: "north-end",
  themes: ["compulsion"],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "legacy", key: "giovanni-4:frankie-bunden" }],
  entry: "koket",
  nodes: {
    koket: {
      id: "koket",
      present: ["Agnes Callahan"],
      text: "Agnes Callahan släpper in dig i köket på Prince Street, och hon vet vem du är fast ni aldrig har träffats. Hon är femtio år, med grått i håret och händer som har tvättat åt andra i trettio år. På väggen hänger ett bröllopsfoto från 1930. Mannen på bilden ser ut exakt som mannen som sover i rummet intill. ”Han säger att det är irländskt blod”, säger hon. ”Jag har slutat fråga. Jag vill bara veta en sak. Får jag också? Eller ska jag bli gammal medan han ser på?”",
      choices: [
        {
          id: "ge",
          label: "Ge henne ditt blod också.",
          intent: "Låta dem åldras inte alls, tillsammans.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon dricker från din handled vid köksbordet, under bröllopsfotot. Färgen kommer tillbaka i håret på en månad. Hon kommer att se ut som fyrtio i resten av sitt liv, och hon kommer att älska dig mer än sin man, och hon vet det, och hon tyckte att det var värt det.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-4:agnes-bunden" },
                {
                  type: "affected",
                  person: "Agnes Callahan",
                  key: "boston.agnes",
                  kind: "mote",
                  place: "north-end",
                  note: "Agnes Callahan bad om samma blod som hennes man, och fick det.",
                },
              ],
            },
          },
        },
        {
          id: "slappa",
          label: "Säg att du ska sluta ge honom av dig. Han får åldras med henne.",
          intent: "Ge henne mannen tillbaka, på det enda sätt det går.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon börjar gråta, för hon förstår vad det kostar honom. Abstinensen tar Frankie i sex veckor och tar sedan trettio år ifrån honom på ett år. Han ser ut som femtio när han är femtiotre. Han förlåter dig aldrig. Agnes skickar dig ett julkort varje år tills hon dör.",
              effects: [
                { type: "legacy", key: "giovanni-4:frankie-slappt" },
                {
                  type: "affected",
                  person: "Agnes Callahan",
                  key: "boston.agnes",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Agnes Callahan fick tillbaka en man som åldrades bredvid henne.",
                },
              ],
            },
          },
        },
        {
          id: "glomma",
          label: "Se henne i ögonen och säg åt henne att aldrig mer undra över det.",
          intent: "Låta allt vara som det är, utan frågor.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 2 }],
          themes: ["compulsion"],
          sin: { level: 8, act: "Tvingade en kvinna att sluta undra över sin egen man." },
          outcomes: {
            auto: {
              next: "END",
              text: "Hon blinkar, ser på fotot, ser på dig, och frågar om du vill ha kaffe. Hon kommer att bli gammal i det köket med en man som inte blir det, och hon kommer aldrig mer att tycka att det är konstigt. Grannarna kommer att tycka det åt henne.",
              effects: [
                { type: "legacy", key: "giovanni-4:agnes-glomde" },
                {
                  type: "affected",
                  person: "Agnes Callahan",
                  key: "boston.agnes",
                  kind: "skada",
                  place: "north-end",
                  note: "Agnes Callahan slutade undra över sin man, för att någon befallde henne.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const FORHORET_1972: Story = nightStory("boston72", {
  id: "forhoret-1972",
  version: 1,
  era: "1929",
  title: "Rum 4B",
  teaser: "Mellanscen. Du är Frankie Callahan igen, i ett förhörsrum hos FBI, och de har ett foto från 1929.",
  type: "personal",
  register: "private",
  area: "boston",
  place: "domstolen",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "legacy", key: "giovanni-4:frankie-bunden" },
        { type: "legacy", key: "giovanni-4:frankie-slappt" },
      ],
    },
  ],
  entry: "rummet",
  nodes: {
    rummet: {
      id: "rummet",
      text: "Rum 4B i federala byggnaden luktar cigaretter och kaffe som har stått sedan i går. Agenten heter Terrance Monk, och han lägger fram två fotografier på bordet framför dig. Det ena är från en razzia mot Röda mattan i maj 1929. Det andra är taget i förra veckan, utanför en bank på State Street. Samma man på båda. Du. ”Antingen har du en tvillingbror som har legat i frysen i fyrtio år”, säger Monk, ”eller så berättar du nu om vem som håller dig ung.”",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-4:frankie-slappt" }],
          text: "Rum 4B i federala byggnaden luktar cigaretter och kaffe som har stått sedan i går. Agenten heter Terrance Monk, och han lägger fram ett fotografi på bordet: en razzia mot Röda mattan i maj 1929, och du, tjugotvå år, med armen om någon blek. ”Du är sextiofem nu”, säger Monk. ”Den här personen ser likadan ut i dag. Vi har foton från i förra veckan. Berätta vem det är.”",
        },
      ],
      notices: [
        {
          when: [{ type: "count", prefix: "boston.rykte.", min: 2 }],
          text: "Monk har en mapp till på bordet, tjock, med ett namn du känner igen på fliken. Det är inte ditt.",
        },
      ],
      choices: [
        {
          id: "tiga",
          label: "Säg att du vill ha en advokat, och ingenting mer.",
          intent: "Skydda den du hör till.",
          outcomes: {
            auto: {
              next: "END",
              text: "De håller dig i trettiosex timmar. Du säger ingenting. När de släpper dig står en svart bil vid trottoaren, och i baksätet sitter någon som tar din hand och säger att du har varit modig, och det är det enda du har velat höra i fyrtio år.",
              effects: [{ type: "legacy", key: "giovanni-4:frankie-teg" }],
            },
          },
        },
        {
          id: "beratta",
          label: "Berätta allt. Om blodet, om Röda mattan, om vad som sover i källaren på Beacon Hill.",
          intent: "Bli fri, på det enda sätt som återstår.",
          outcomes: {
            auto: {
              next: "END",
              text: "Monk skriver i tre timmar. Han tror inte på hälften. Han tror på tillräckligt. Två veckor senare finns det en akt i Washington med ett namn och en adress, och en kvinna från Leopoldssällskapet som läser den med stor uppmärksamhet. Frankie Callahan får ett nytt namn och en lägenhet i Arizona, och han dör där av abstinensen på fyra månader.",
              effects: [
                { type: "legacy", key: "giovanni-4:frankie-angav" },
                { type: "legacy", key: "giovanni-4:leopold-har-akten" },
                R("frankie"),
              ],
            },
          },
        },
      ],
    },
  },
});

export const REGINALDS_SKUGGA: Story = nightStory("boston72", {
  id: "reginalds-skugga",
  version: 1,
  era: "1929",
  title: "Reginalds skugga",
  teaser: "Reginald kan försena rättegången. Men det är inte bara Reginald som svarar när du ropar.",
  type: "lore",
  register: "private",
  area: "boston",
  place: "domstolen",
  themes: ["compulsion"],
  hours: 0,
  cooldown: "once",
  entry: "trappan",
  nodes: {
    trappan: {
      id: "trappan",
      present: ["Reginald"],
      text: "Reginald sitter på trappan till domstolen med armarna om knäna, som han har suttit i fyrtiotre år. Han är fortfarande glad på sitt sätt; han tror att han arbetar av sin tid. Men när han talar kommer det ibland en annan röst under hans, mörkare och mer road, som en radio som tar in två stationer. ”Jag kan få vittnet att missa tåget”, säger Reginald. ”Jag kan få papperen att försvinna. Jag kan …” Och den andra rösten säger: ”Låt mig. Låt mig göra det ordentligt. Jag kan ta en av jurymedlemmarna. Hon heter Margaret Doyle och hon är ensam och hon skulle aldrig märka.”",
      choices: [
        {
          id: "reginald",
          label: "Be Reginald göra det han kan, på sitt sätt.",
          intent: "Få hjälp utan att släppa in det andra.",
          outcomes: {
            auto: {
              next: "END",
              text: "Vittnet missar tåget två gånger, och rättegången skjuts upp en månad. Reginald är stolt. Men varje gång han hjälper dig blir den andra rösten lite starkare, och när du går därifrån sitter han kvar på trappan och skrattar åt något du inte hörde.",
              effects: [{ type: "legacy", key: "giovanni-4:reginald-hjalpte" }],
            },
          },
        },
        {
          id: "skuggan",
          label: "Säg åt skuggan att göra det på sitt sätt. Margaret Doyle.",
          intent: "Vinna rättegången, vad det än kostar en främling.",
          sin: { level: 6, act: "Lät en ande ta över en levande kvinna." },
          outcomes: {
            auto: {
              next: "END",
              text: "Margaret Doyle, sextioåtta år, änka, kommer till domstolen varje dag i sju veckor och röstar för att fria på alla punkter. Efteråt går hon hem och lägger sig och vaknar inte förrän tre dagar senare, och då minns hon ingenting av sommaren. Reginald sitter inte längre på trappan. Någon annan sitter där, i hans kläder.",
              effects: [
                { type: "legacy", key: "giovanni-4:skuggan-tog-over" },
                {
                  type: "affected",
                  person: "Margaret Doyle",
                  key: "boston.margaret-doyle",
                  kind: "skada",
                  place: "domstolen",
                  note: "Margaret Doyle förlorade en sommar till något som använde hennes röst i juryn.",
                },
              ],
            },
          },
        },
        {
          id: "bannlys",
          label: "Säg den andra rösten emot. Kräv att den släpper Reginald.",
          intent: "Rädda Reginald från det som växer i honom.",
          roll: { pool: ["attributes.manipulation", "virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Det blir tyst under hans röst. Reginald ser förvånad ut, och sedan lättad, som någon som har haft huvudvärk så länge att han glömt att det kunde sluta. Han kan inte hjälpa dig med rättegången efter det; han är för svag. Men han är sig själv.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-4:raddade-reginald" },
              ],
            },
            failure: {
              next: "END",
              text: "Den andra rösten skrattar och tar Reginalds mun i besittning ett ögonblick för att säga ditt namn, det gamla, från 1444. Sedan är den borta. Den kommer tillbaka.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
      ],
    },
  },
});

export const DEN_GAMLA_I_NORTH_END: Story = nightStory("boston99", {
  id: "den-gamla-i-north-end",
  version: 1,
  era: "1929",
  title: "Den gamla i North End",
  teaser:
    "Rosa Bellini var cigarettflicka på Röda mattan 1929. Hon är nittio nu, och hon minns ditt ansikte.",
  type: "personal",
  register: "private",
  area: "boston",
  place: "north-end",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "boston.genevra" }],
  entry: "lagenheten",
  nodes: {
    lagenheten: {
      id: "lagenheten",
      present: ["Rosa Bellini"],
      text: "Rosa Bellini bor på fjärde våningen utan hiss på Hanover Street, med en tv som står på dygnet runt och en madonna i plast på fönsterbrädan. Hon är nittio år och nästan blind, men hon känner igen dig på rösten innan du har sagt mer än god kväll. ”Röda mattan”, säger hon. ”Maj 1929. Du gav mig en dollar i dricks och tittade på min hals.” Hon skrattar. Sedan blir hon allvarlig. ”Jag såg Francis Milliner gå in i rummet på baksidan med en kvinna som hette Genevra. Det var inte första gången och inte sista. I tidningen i förra veckan stod det att hon är död, och att polisen inte vet vem. Jag vet vem som kände henne bäst. Jag har ett fotografi. Ingen har frågat på sjuttio år.”",
      choices: [
        {
          id: "skydda",
          label: "Ta fotografiet och ordna så att Rosa flyttar till sin dotter i Florida i morgon.",
          intent: "Ha beviset, och se till att Milliner aldrig hittar henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon säger att Florida är för varmt och att hennes dotter pratar för mycket. Sedan säger hon ja. Fotografiet är suddigt och har en fläck av kaffe, men ansiktena syns. Rosa Bellini dör i Fort Lauderdale tre år senare, med havet utanför fönstret, och hon har ett vykort från dig på kylskåpet.",
              effects: [
                { type: "capital", amount: -1, note: "Rosa Bellinis flytt." },
                {
                  type: "item",
                  key: "rosas-fotografi",
                  name: "Rosas fotografi",
                  description:
                    "Ett suddigt kort från Röda mattan i maj 1929: Francis Milliner och Genevra på väg in i rummet på baksidan, sjuttio år innan hon dog.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-4:rosas-fotografi" },
                {
                  type: "affected",
                  person: "Rosa Bellini",
                  key: "boston.rosa",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Rosa Bellini gav bort sitt fotografi och fick bo vid havet sina sista år.",
                },
              ],
            },
          },
        },
        {
          id: "ta",
          label: "Ta fotografiet och gå. Hon har levt länge nog med det.",
          intent: "Få beviset utan omvägar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon räcker dig det utan att protestera. Tre nätter senare brinner det i en lägenhet på Hanover Street. Brandkåren säger att det var tv:n. Det var inte tv:n. Milliner har ögon i North End också.",
              effects: [
                {
                  type: "item",
                  key: "rosas-fotografi",
                  name: "Rosas fotografi",
                  description:
                    "Ett suddigt kort från Röda mattan i maj 1929: Francis Milliner och Genevra på väg in i rummet på baksidan, sjuttio år innan hon dog.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-4:rosas-fotografi" },
                {
                  type: "affected",
                  person: "Rosa Bellini",
                  key: "boston.rosa",
                  kind: "skada",
                  place: "north-end",
                  note: "Rosa Bellini dog i en brand tre nätter efter att hon gett bort sitt fotografi.",
                },
              ],
            },
          },
        },
        {
          id: "lyssna",
          label: "Sätt dig och låt henne berätta om 1929, allt hon minns, hela natten.",
          intent: "Låta någon minnas den tiden med dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon minns musiken, och vem som var kär i vem, och en natt då det snöade i maj. Hon minns dig bättre än du minns dig själv. När morgonen kommer ger hon dig fotografiet ändå, för att hon har bestämt sig, och säger att du var den enda av dem som någonsin sa tack.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "item",
                  key: "rosas-fotografi",
                  name: "Rosas fotografi",
                  description:
                    "Ett suddigt kort från Röda mattan i maj 1929: Francis Milliner och Genevra på väg in i rummet på baksidan, sjuttio år innan hon dog.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-4:rosas-fotografi" },
                { type: "legacy", key: "giovanni-4:lyssnade-pa-rosa" },
              ],
            },
          },
        },
      ],
    },
  },
});

export const LADORNA_I_HAMNEN: Story = nightStory("boston99", {
  id: "ladorna-i-hamnen",
  version: 1,
  era: "1929",
  title: "Lådorna i hamnen",
  teaser: "I ett tullager i East Boston står lådor från Alexandria som ingen har hämtat sedan 1959.",
  type: "lore",
  register: "street",
  area: "boston",
  place: "hamnen",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "lagret",
  nodes: {
    lagret: {
      id: "lagret",
      present: ["Hector Ramos"],
      text: "Tullagret i East Boston har inte bytt lås sedan Eisenhower. Nattvakten Hector Ramos sitter i sitt glasbås med en portabel tv och en termos, och han vet precis vilka lådor du menar: sex stycken, märkta Alexandria 1959, som ingen har betalt hyran för på fyrtio år och som ingen har vågat öppna. ”Det låter i dem”, säger han. ”Inte råttor. Något som sjunger.”",
      choices: [
        {
          id: "betala",
          label: "Betala fyrtio års hyra kontant, och be honom titta bort.",
          intent: "Ta det som är ditt utan att någon kommer till skada.",
          outcomes: {
            auto: {
              next: "kappan",
              effects: [{ type: "capital", amount: -2, note: "Fyrtio års lagerhyra." }],
            },
          },
        },
        {
          id: "dricka",
          label: "Gå in i båset och drick av Hector tills han somnar.",
          intent: "Få nycklarna och slippa vittnen.",
          sin: { level: 8, act: "Drack av en nattvakt för att komma åt hans nycklar." },
          outcomes: {
            auto: {
              next: "kappan",
              effects: [
                { type: "blood", amount: 2 },
                {
                  type: "affected",
                  person: "Hector Ramos",
                  key: "boston.hector",
                  kind: "skada",
                  place: "hamnen",
                  note: "Nattvakten Hector Ramos vaknade i sitt bås utan nycklar och med två sår på halsen, och sade upp sig.",
                },
              ],
            },
          },
        },
      ],
    },
    kappan: {
      id: "kappan",
      text: "De fem första lådorna innehåller det du väntar dig: krukor, papyrusfragment, en mumifierad katt, sand. Den sjätte är lättare. Inuti, invirad i tidningar från Kairo 1882, ligger en enkel munkkåpa av grovt linne, lappad och slitstark. Den luktar av rosorna i S:t Timoteus trädgård. Du vet vems den är innan du rör den. Japheth hade två. Den andra försvann i London 1848.",
      choices: [
        {
          id: "ta",
          label: "Ta på dig kappan.",
          intent: "Bära något av honom i det som kommer.",
          outcomes: {
            auto: {
              next: "END",
              text: "Den är för stor och den sitter som om den var gjord för dig. När du går ut i natten är vinden från hamnen inte kall längre, och någonstans långt borta, i de dödas land, vänder sig något som har väntat i femhundrafemtiofem år och ser åt ditt håll.",
              effects: [
                {
                  type: "item",
                  key: "japheths-kappa",
                  name: "Japheths kappa",
                  description:
                    "En lappad munkkåpa av grovt linne som luktar rosor. Den skyddade en gång en abbot som inte ville skyddas.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-4:japheths-kappa" },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Lägg tillbaka den. Den är inte din att bära.",
          intent: "Låta de döda behålla sitt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du spikar igen locket. Sången i lådan, som Hector hörde, tystnar. Ibland är det det man kan göra.",
              effects: [{ type: "legacy", key: "giovanni-4:lamnade-kappan" }],
            },
          },
        },
      ],
    },
  },
});

/** Nätterna i del IV, i fönstrens ordning. */
export const BOSTON_NATTER: readonly Story[] = [
  DE_TRE_DRYCKERNA,
  KRETSEN,
  AGNES_1959,
  FORHORET_1972,
  REGINALDS_SKUGGA,
  DEN_GAMLA_I_NORTH_END,
  LADORNA_I_HAMNEN,
];
