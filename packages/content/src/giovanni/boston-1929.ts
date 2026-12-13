/**
 * Giovannikrönikan, del IV, akt I: Boston 1929, förbudstiden. Bok IV:s första akt, "Första nattvarden", följer
 * några av Giovannis avlägsna släktingar som bjuds till en midnattsmässa och får familjens blod ur en kalk. Här ser
 * rollen samma natt från andra sidan: en av gästerna är Nora Ferraro, som bär rollens ansikte i en medaljong.
 *
 * Fyra berättelser. Sjukhuset, där Nora ropar rollens gamla namn (genomgångens öppning för del IV). Mässan i S:t
 * Leonard, där familjen ger sina nya tjänare blod. Röda mattan, King Solomons klubb som familjen tar över. Och mötet
 * på Columbia Trust, där familjen låter sina tjänare slå mot prinsens folk mitt på dagen, när ingen vampyr kan
 * ingripa, och där Andreas Giovanni sedan väljer vilka av dem som ska förvandlas.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { NORA_FRI, NORA_GHOUL, NORA_SLAKT, NY_I_BOSTON, SER_DODA_IV } from "./boston-gemensamt.ts";

const ute = (note: string) => [
  { type: "release" as const },
  { type: "move" as const, place: "north-end", reason: "travel" as const, note },
];

export const SJUKHUSET: Story = {
  id: "sjukhuset",
  version: 1,
  era: "1929",
  locked: true,
  title: "Ett gammalt namn",
  teaser: "En kvinna på Massachusetts General har ropat på dig med ett namn som ingen levande ska kunna.",
  type: "personal",
  register: "private",
  area: "boston",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "flag", key: "boston.sjukhuset", value: false }],
  entry: "avdelningen",
  nodes: {
    avdelningen: {
      id: "avdelningen",
      present: ["Nora Ferraro", "Doktor Abbott"],
      text: "Boston, april 1929. På avdelning C har man skjutit in en säng under den enda lampan som lyser. Kvinnan som ligger i den är kanske tjugofem, med ett blåmärke över kinden och sömmerskans nålstick i fingrarna. En bil körde på henne på Hanover Street i går kväll. I febern har hon ropat på dig, med ett namn som du bar innan du någonsin kallade dig gammal. I dörren väntar en ung läkare, doktor Abbott, med en journal under armen. Han vill veta om hon är släkt med dig. Någon måste skriva under för henne innan hon vaknar. På nattduksbordet ligger det hon hade i handväskan: ett kuvert förseglat med rött och svart vax, och en medaljong av silver.",
      variants: [
        {
          when: [NY_I_BOSTON],
          text: "Boston, april 1929. På avdelning C har man skjutit in en säng under den enda lampan som lyser. Kvinnan som ligger i den är kanske tjugofem, med ett blåmärke över kinden och sömmerskans nålstick i fingrarna. En bil körde på henne på Hanover Street i går kväll. I febern har hon ropat på dig, med det namn du hade när du levde. Ingen som lever nu har hört det namnet sägas. I dörren väntar en ung läkare, doktor Abbott, som vill veta om hon är släkt med dig. Någon måste skriva under för henne innan hon vaknar. På nattduksbordet ligger ett kuvert förseglat med rött och svart vax, och en medaljong av silver.",
        },
      ],
      notices: [
        {
          when: [SER_DODA_IV],
          text: "Vid fotändan av sängen står en man i trasiga kläder och en gammal hatt, genomskinlig som rök. Han ser på kvinnan som en hund ser på en dörr. När han märker att du ser honom lyfter han på hatten.",
        },
      ],
      choices: [
        {
          id: "slakt",
          label: "Säg att hon är din släkt, och skriv under.",
          intent: "Ta ansvar för henne inför vittnen, med allt det binder dig vid.",
          binding: {
            confirm: "Skriv under",
            witnesses: "Doktor Abbott och nattsköterskan ser dig skriva ditt namn under hennes.",
          },
          outcomes: {
            auto: {
              next: "vaknar",
              text: "Pennan är kall. Du skriver ett namn som duger, och under det, där det står relation, skriver du släkt. Doktor Abbott ser lättad ut. Nattsköterskan ser på dina händer, som inte har någon färg alls under lampan, och säger ingenting.",
              effects: [
                { type: "flag", key: "boston.nora-slakt", value: true },
                { type: "legacy", key: "giovanni-4:sa-att-nora-ar-slakt" },
                {
                  type: "affected",
                  person: "Nora Ferraro",
                  key: "boston.nora-sjukhuset",
                  kind: "lofte",
                  place: "sjukhuset",
                  note: "En främling skrev under för Nora Ferraro på Massachusetts General och kallade sig hennes släkt.",
                },
              ],
            },
          },
        },
        {
          id: "vem",
          label: "Fråga vem som skrev in henne.",
          intent: "Veta vem som redan har ett anspråk på henne, innan du gör ditt eget.",
          roll: { pool: ["attributes.wits", "abilities.investigation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "vaknar",
              text: "Inskrivningsboken ligger öppen på sköterskornas bord. En herre som skrev H. Rothenstein betalade för ett eget rum och sa att han kommer tillbaka på torsdag. Han lämnade inget annat. Men vaxet på kuvertet är familjen Giovannis färger, och genom papperet syns ett tryckt ord: Mässa.",
              effects: [
                { type: "flag", key: "boston.vet-om-massan", value: true },
                { type: "legacy", key: "giovanni-4:sag-hanks-namn" },
              ],
            },
            failure: {
              next: "vaknar",
              text: "Doktor Abbott säger bara att en herre betalade, kontant, och att han inte lämnade något namn som går att lita på. Han ser på klockan.",
            },
          },
        },
        {
          id: "annan",
          label: "Låt någon annan undersöka henne, någon som inte hör till sjukhuset.",
          intent:
            "Få veta vad som är fel på henne utan att själv röra hennes blod, och betala för det senare.",
          outcomes: {
            auto: {
              next: "vaknar",
              text: "Det finns en kvinna i Chinatown som de fattiga går till när läkarna ger upp. Hon kommer på en halvtimme, liten och klädd i svart siden, och säger att hon heter Effie Feng och att hon är galen. Hon lägger två fingrar på Noras handled och blundar. Ett gammalt blod, säger hon, så tunt att man nästan inte känner det, och det är ditt. Och någon annan har redan märkt henne. Sedan säger hon att du är skyldig henne en tjänst, och går.",
              effects: [
                { type: "flag", key: "boston.skuld-effie", value: true },
                { type: "legacy", key: "giovanni-4:skuld-till-effie" },
              ],
            },
          },
        },
        {
          id: "dominate",
          label: "Säg åt doktor Abbott att han redan har en underskrift.",
          intent: "Slippa ljuga på papper, och ta risken att han minns det fel.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "disciplines.dominate"], difficulty: 7 },
          outcomes: {
            success: {
              next: "vaknar",
              text: "Han ser i journalen och nickar, som om namnet redan stod där. Han går vidare till nästa säng. Någon kommer att hitta den tomma raden om en vecka och undra.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:sjukhuset-avdelningen-dominate" },
              ],
            },
            failure: {
              next: "vaknar",
              text: "Han ser på dig och sedan på journalen, och han skakar på huvudet som någon som skakar av sig en dröm. Han frågar igen, lite högre, och nattsköterskan ser upp.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    vaknar: {
      id: "vaknar",
      present: ["Nora Ferraro"],
      text: "Hon vaknar strax före gryningen och ser på dig utan rädsla, som om hon hade väntat. Hon heter Nora Ferraro och syr klänningar åt en firma på Salem Street. Hennes mors folk är kusiner till familjen Giovanni, på så långt håll att ingen räknar det. Hon öppnar medaljongen: inuti sitter ett litet porträtt, målat för länge sedan, och det är ditt ansikte. Det har gått i arv på hennes fars sida i fler led än någon kan räkna. Hon har sett det varje dag sedan hon var liten. Kuvertet är en inbjudan till midnattsmässa i S:t Leonards kyrka på torsdag. Det är en ära, säger hon. Mamma är skyldig dem pengar.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.vet-om-massan" }],
          text: "Hon vaknar strax före gryningen och ser på dig utan rädsla, som om hon hade väntat. Hon heter Nora Ferraro och syr klänningar åt en firma på Salem Street. Hennes mors folk är kusiner till familjen Giovanni, på så långt håll att ingen räknar det. Hon öppnar medaljongen: inuti sitter ett litet porträtt, målat för länge sedan, och det är ditt ansikte. Inbjudan i kuvertet säger det du redan vet: midnattsmässa i S:t Leonards kyrka, på torsdag. Herr Rothenstein lämnade den själv, säger hon. Han sa att familjen tar hand om de sina.",
        },
      ],
      choices: [
        {
          id: "varna",
          label: "Säg åt henne att inte gå till mässan.",
          intent: "Hålla henne borta från familjen, även om du inte kan säga varför.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skrattar, och sedan ser hon att du menar det. Hon kan inte låta bli, säger hon. Mamma har lånat av dem i tre år. Men hon lovar att sitta längst bak. Det är det enda hon kan lova.",
              effects: [
                { type: "flag", key: "boston.nora-varnad", value: true },
                { type: "flag", key: "boston.sjukhuset", value: true },
                ...ute("Du tog in på ett rum i North End, två gator från S:t Leonards kyrka."),
              ],
            },
          },
        },
        {
          id: "sanning",
          label: "Säg vem porträttet föreställer, och vad du är.",
          intent: "Låta henne veta vem som står vid sängen, och se om hon tror dig.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon lyssnar länge. Sedan stänger hon medaljongen och håller den i handen. Farmor sa att den i porträttet aldrig dog, säger hon. Alla trodde att hon var tokig. Hon frågar inte om du ska bita henne. Hon frågar om du kommer tillbaka.",
              effects: [
                { type: "flag", key: "boston.nora-vet", value: true },
                { type: "flag", key: "boston.sjukhuset", value: true },
                { type: "legacy", key: "giovanni-4:berattade-for-nora" },
                ...ute("Du tog in på ett rum i North End, två gator från S:t Leonards kyrka."),
              ],
            },
            failure: {
              next: "END",
              text: "Hon ler, som åt en feberdröm. {om:boston.nora-slakt|Hon tackar dig för att du skrev under.|Hon frågar vem som skrev under för henne, och du svarar inte.} När du går hör du henne be nattsköterskan om ett glas vatten och fråga om besökaren var verklig.",
              effects: [
                { type: "flag", key: "boston.sjukhuset", value: true },
                ...ute("Du tog in på ett rum i North End, två gator från S:t Leonards kyrka."),
              ],
            },
          },
        },
        {
          id: "medaljongen",
          label: "Be att få behålla medaljongen.",
          intent: "Ta bort det enda som binder ditt ansikte vid henne, innan familjen hittar det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tvekar länge. Sedan lägger hon den i din hand, och du ser att det kostar henne något. Den har hängt runt hennes hals sedan konfirmationen. Om familjen frågar har hon tappat den på Hanover Street.",
              effects: [
                {
                  type: "item",
                  key: "noras-medaljong",
                  name: "Noras medaljong",
                  description: "Silver, nött tunn, med ditt ansikte målat inuti långt innan Boston fanns.",
                  state: "dormant",
                },
                { type: "flag", key: "boston.sjukhuset", value: true },
                { type: "legacy", key: "giovanni-4:tog-noras-medaljong" },
                ...ute("Du tog in på ett rum i North End, två gator från S:t Leonards kyrka."),
              ],
            },
          },
        },
      ],
    },
  },
};

export const MASSAN: Story = {
  id: "massan",
  version: 1,
  era: "1929",
  locked: true,
  title: "Midnattsmässan",
  teaser: "S:t Leonards kyrka håller mässa vid midnatt, för gäster som inte vet vad de bjuds på.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.sjukhuset" },
    { type: "flag", key: "boston.massan", value: false },
  ],
  entry: "kyrkan",
  nodes: {
    kyrkan: {
      id: "kyrkan",
      present: ["Andreas Giovanni", "Stephano Giovanni", "Hank Rothenstein", "Nora Ferraro"],
      text: "Om dagen är S:t Leonard murgröna och färgat glas. Om natten ser kristusfiguren bakom altaret hungrig ut i ljuset underifrån, och såren i hans sidor glänser som nymålade. En liten man med vänligt ansikte, Hank Rothenstein, visar gästerna till främsta bänken: sju människor i söndagskläder, och Nora bland dem. Bakom dem sitter en herre i dyr svart kostym, Stephano Giovanni, och längre bak några hemlösa som ingen har bjudit. Prästen är inte församlingens präst; han har vilt hår och biter på naglarna. Han predikar på italienska om att alla är blodets människor, och att Gud bara föraktar de svaga. Sedan lyfter han en kalk av guld. En ung man med ett ansikte som en ängels går fram och dricker först, och dröjer länge vid kanten. Han dricker inte. Han blöder i den.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.nora-varnad" }],
          text: "Om dagen är S:t Leonard murgröna och färgat glas. Om natten ser kristusfiguren bakom altaret hungrig ut i ljuset underifrån. Hank Rothenstein visar gästerna till främsta bänken: sju människor i söndagskläder. Nora satte sig längst bak, som hon lovade, och Hank har just bett henne flytta fram. Hon ser sig om en gång, och hon ser dig. Prästen predikar på italienska om att alla är blodets människor, och att Gud bara föraktar de svaga. Sedan lyfter han en kalk av guld. En ung man med ett ansikte som en ängels går fram och dricker först, och dröjer länge vid kanten. Han dricker inte. Han blöder i den.",
        },
      ],
      notices: [
        {
          when: [NORA_SLAKT],
          text: "Hank Rothenstein har läst inskrivningsboken på Massachusetts General. Han nickar åt dig när du kommer in, som åt en släkting till en av gästerna.",
        },
        {
          when: [{ type: "flag", key: "boston.nora-vet" }],
          text: "Nora vet vad du är. Hon ser sig om efter dig innan hon sätter sig, och när hon hittar dig i mörkret ser hon lugnare ut.",
        },
        {
          when: [SER_DODA_IV],
          text: "På körläktaren, där ingen kör sjunger, står magra skuggor tätt. De ser på gästerna i främsta bänken som hundar ser på ett bord. En av dem, en man i trasig rock och gammal hatt, ser på dig i stället.",
        },
        {
          when: [{ type: "flag", key: "boston.skuld-effie" }],
          text: "Längst bak, i bänken vid dopfunten, sitter en liten kvinna i svart siden. Effie Feng ser inte på dig. Hon ser på kalken.",
        },
      ],
      choices: [
        {
          id: "kliv",
          label: "Kliv fram i mittgången och säg att kvinnan i främsta bänken står under ditt beskydd.",
          intent: "Ta Nora ur mässan inför alla, och låta familjen veta vem du är.",
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "trappan",
              text: "Ditt steg ekar i gången. Prästen stannar med kalken i händerna. Den unge mannen vid altaret, Andreas Giovanni, ser på dig länge, och sedan ler han som åt en gammal vän. Löftet från 1528, säger han högt: familjen lägger sig inte i de odödas angelägenheter. Han bugar sig. Hank leder ut Nora genom sidodörren, och hon har inte druckit.",
              effects: [
                { type: "flag", key: "boston.nora-fri", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
                { type: "legacy", key: "giovanni-4:tog-nora-ur-massan" },
              ],
            },
            failure: {
              next: "trappan",
              text: "Andreas ser på dig, och sedan på Nora. Han säger ett enda ord till henne, mjukt: Drick. Hon dricker. Hennes händer darrar inte. Det är det värsta.",
              effects: [
                { type: "flag", key: "boston.nora-ghoul", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
              ],
            },
          },
        },
        {
          id: "kalken",
          label: "Ta dig fram osedd och byt ut vinet innan kalken når henne.",
          intent: "Ge henne vanligt vin i stället för hans blod, utan att någon vet att du var där.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 8 },
          outcomes: {
            success: {
              next: "trappan",
              text: "Den andra kalken står på kredensbordet bakom en pelare, för gästerna längst bort. Du byter dem medan prästen läser. Nora dricker vin, rött och billigt, och ser förvånad ut när ingenting händer. De andra sex ser inte förvånade ut. De ser lyckliga ut.",
              effects: [
                { type: "flag", key: "boston.nora-fri", value: true },
                { type: "legacy", key: "giovanni-4:bytte-kalken" },
              ],
            },
            failure: {
              next: "trappan",
              text: "Hank Rothenstein står plötsligt bredvid dig med händerna i fickorna. Han säger ingenting, han bara står där tills kalken har gått förbi. Nora dricker. Sedan nickar han åt dig, som en man som vet vad han har sett.",
              effects: [
                { type: "flag", key: "boston.nora-ghoul", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
                { type: "legacy", key: "giovanni-4:hank-sag-dig" },
              ],
            },
          },
        },
        {
          id: "se",
          label: "Stå kvar i skuggan och se vad blodet gör med dem som dricker.",
          intent: "Veta exakt vad familjen gör, och låta det ske den här gången.",
          roll: { pool: ["attributes.perception", "abilities.occult"], difficulty: 6 },
          outcomes: {
            success: {
              next: "trappan",
              text: "De sju dricker, en efter en. Du ser deras pupiller vidgas och deras ryggar räta på sig, och du ser hur de vänder sig mot Andreas som blommor mot solen. Det är inget bandet än. Det är början. Tre nätter till, och de är hans. Nora dricker också. Hon ser mot honom som de andra.",
              effects: [
                { type: "flag", key: "boston.nora-ghoul", value: true },
                { type: "legacy", key: "giovanni-4:sag-forsta-nattvarden" },
              ],
            },
            failure: {
              next: "trappan",
              text: "De sju dricker, och sedan är mässan slut. Prästen säger att Gud ska förbarma sig över deras själar, och ler med blod på tänderna. Nora går ut med de andra, med blanka ögon.",
              effects: [{ type: "flag", key: "boston.nora-ghoul", value: true }],
            },
          },
        },
        {
          id: "anden",
          label: "Gå upp på körläktaren och tala med anden i den gamla hatten.",
          intent: "Få veta vad de döda vet om familjen, medan mässan pågår.",
          requires: [SER_DODA_IV],
          outcomes: {
            auto: {
              next: "trappan",
              text: "Han heter Reginald, och han frös ihjäl under en bro i fjol. Han tror att han är i skärselden och att han arbetar av sin tid, och det gör honom glad på ett sätt som ingen annan ande här är. Familjen håller de döda som tjänare, säger han. Han är bunden vid kvinnan i främsta bänken, så att familjen alltid vet var hon är. Medan ni talar dricker hon. Han ser på henne med sorg och säger att han ska hålla ett öga på henne. Och på dig.",
              effects: [
                { type: "flag", key: "boston.nora-ghoul", value: true },
                { type: "flag", key: "boston.reginald", value: true },
                { type: "legacy", key: "giovanni-4:talade-med-reginald" },
              ],
            },
          },
        },
        {
          id: "auspex",
          label: "Se kalken som en sak, och vad som är i den.",
          intent: "Veta vad Andreas ger dem innan någon har druckit.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 7 },
          outcomes: {
            success: {
              next: "trappan",
              text: "Vinet är vin. Men under vinet finns något tjockt och gammalt som rör sig mot ljuset, och det är inte Andreas eget. Det har gått genom fler än en innan det kom hit.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:massan-kyrkan-auspex" },
              ],
            },
            failure: {
              next: "trappan",
              text: "Du ser in i kalken och kalken ser tillbaka. Det är bara ett ögonblick. Sedan har den första redan druckit.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    trappan: {
      id: "trappan",
      present: ["Andreas Giovanni"],
      text: "Han kommer ut på kyrktrappan efter mässan, ensam, med handskarna i handen. Andreas Giovanni ser ut som tjugofem och har inte varit det på länge. Han vet vem du är, säger han. Familjen har ett långt minne, och en lång lista. Han tänder en cigarett som han inte röker och frågar vad en av de gamla vill med en sömmerska från Salem Street.",
      variants: [
        {
          when: [NORA_FRI, { type: "flag", key: "boston.andreas-vet", value: false }],
          text: "Han kommer ut på kyrktrappan efter mässan, ensam, med handskarna i handen. Andreas Giovanni ser ut som tjugofem och har inte varit det på länge. En av gästerna drack vin i kväll, säger han. Han vet inte hur det gick till, men han vet vem som står i skuggan under trappan, för familjen har ett långt minne och en lång lista. Han tänder en cigarett som han inte röker och frågar vad en av de gamla vill med en sömmerska från Salem Street.",
        },
      ],
      choices: [
        {
          id: "krav",
          label: "Säg att Nora är din, och att löftet från 1528 gäller henne också.",
          intent: "Göra anspråk på henne inför honom, och binda dig vid att försvara det.",
          binding: {
            confirm: "Gör anspråk",
            witnesses: "Andreas hör det, och Hank Rothenstein står i dörren bakom honom.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Han skrattar inte. Löftet gäller de odöda, säger han, inte deras släktingar, och inte de levande. Men han ska komma ihåg att du sa det. Det kan bli intressant att se hur långt en av de gamla går för en sömmerska.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.nora-ansprak", value: true },
                { type: "legacy", key: "giovanni-4:gjorde-ansprak-pa-nora" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "pris",
          label: "Fråga vad han vill ha för att lämna henne i fred.",
          intent: "Höra hans villkor innan du lovar något.",
          outcomes: {
            auto: {
              next: "villkoren",
              text: "Han tänker efter, länge, som en handlare som räknar på en vara han inte visste att han hade. Sedan säger han det, och han säger det högt nog för att Hank Rothenstein i dörren ska höra.",
            },
          },
        },
        {
          id: "lofte-1528",
          label: "Påminn honom om vad löftet från 1528 faktiskt säger.",
          intent: "Pröva om freden mellan de odöda räcker till att skydda henne.",
          roll: { pool: ["attributes.intelligence", "abilities.politics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Du citerar det, ord för ord, och du ser honom lyssna. Löftet förbjuder familjen att ta det som tillhör de andra odöda i deras närvaro. Inne i kyrkan backade han för att publiken var där; här ute finns ingen publik, bara du. Han kastar cigaretten. Freden gäller inte hennes liv, säger han, den gäller ditt och mitt. Men han ska inte göra något mot henne där du kan se det. Det är inte mycket, och det är mer än han ville ge.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.lofte-1528-nora", value: true },
                { type: "legacy", key: "giovanni-4:utmanade-lofte-1528" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han låter dig tala till slut. Sedan säger han att löftet är familjens, inte ditt, och att familjen avgör vad det betyder. Inne i kyrkan var det fred mellan odöda inför publik. Här ute är det bara en sömmerska och en främling som pratar för mycket.",
              effects: [{ type: "flag", key: "boston.massan", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "marianna",
          label: "Säg ingenting om henne. Fråga om Marianna.",
          intent:
            "Inte låta honom se att Nora betyder något, och få veta varför familjen bygger om sin kyrka.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han blinkar, en enda gång. Sedan säger han det: hon är i staden sedan ett år, och hon har dödat två av hans tjänare. Hon letar efter något som familjen har, eller som familjen ska få. Han ser på dig som om han undrar om du letar efter samma sak. Om Nora säger han ingenting mer, och det tar du som en seger.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.vet-om-marianna", value: true },
                { type: "legacy", key: "giovanni-4:fragade-andreas-om-marianna" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Marianna, säger han, som om han smakar på namnet. Han har hört talas om henne. Sedan ler han och säger god natt, och du vet att han har förstått precis vad du inte ville säga.",
              effects: [{ type: "flag", key: "boston.massan", value: true }, { type: "release" }],
            },
          },
        },
      ],
    },
    villkoren: {
      id: "villkoren",
      present: ["Andreas Giovanni", "Hank Rothenstein"],
      text: "Trettio år, säger han. Från i natt. Du håller dig utanför familjens affärer i Boston: du går inte till prinsen på Beacon Hill, du ställer dig inte mellan familjen och dem den köper, och du tar inte tillbaka någon som har druckit familjens blod. Gör du något av det är avtalet brutet, och då är Nora hans att göra vad han vill med. Håller du det får hon leva som hon själv väljer. Han räcker inte fram handen. Han behöver inte det, säger han; han vet var hon bor.",
      variants: [
        {
          when: [NORA_GHOUL],
          text: "Trettio år, säger han. Från i natt. Du håller dig utanför familjens affärer i Boston: inga besök på Beacon Hill, ingen hand mellan familjen och dem den köper, och ingen som tar tillbaka det familjen har gett. Hon har redan druckit, säger han. Det kan inte göras ogjort. Men håller du avtalet ber han henne inte om mer än hon klarar, och när de trettio åren är slut får hon gå om hon vill. Bryter du det är hon hans, helt. Han räcker inte fram handen.",
        },
      ],
      choices: [
        {
          id: "anta",
          label: "Säg ja till avtalet, som han har sagt det.",
          intent: "Köpa henne trettio år i fred, och binda dig själv vid att inte göra något.",
          binding: {
            confirm: "Ingå avtalet med Andreas",
            witnesses: "Andreas och Hank Rothenstein hör det. Familjen glömmer inte ett avtal.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar, en gång. Sedan går han nerför trappan utan att se sig om, och Hank håller upp bildörren åt honom. Det du just lovade gäller från och med nu.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.avtal-andreas", value: true },
                { type: "legacy", key: "giovanni-4:avtal-med-andreas" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "klausul",
          label: "Säg ja, men bara om Nora själv får be dig om hjälp utan att avtalet bryts.",
          intent: "Ge henne en dörr ut som inte hänger på dig.",
          roll: { pool: ["attributes.manipulation", "abilities.politics"], difficulty: 7 },
          binding: {
            confirm: "Ingå avtalet med Noras rätt att ringa",
            witnesses: "Andreas och Hank Rothenstein hör det, och det binder både dig och honom.",
          },
          outcomes: {
            success: {
              next: "END",
              text: "Han skrattar, kort, men han lyssnar. Om hon skriver först, säger han. Om hon ber dig, och inte du henne. Han lägger handen mot räcket, och Hank skriver något i en liten bok. Det är det närmaste ett kontrakt familjen ger en främling.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.avtal-andreas", value: true },
                { type: "flag", key: "boston.avtal-klausul", value: true },
                { type: "legacy", key: "giovanni-4:avtal-med-andreas" },
                { type: "legacy", key: "giovanni-4:avtal-noras-ratt" },
                { type: "release" },
              ],
            },
            failure: {
              next: "villkoren-utan",
              text: "Han skakar på huvudet. Ett avtal med villkor är en förhandling, säger han, och han förhandlar inte på en kyrktrappa. Men nu vet han att Nora kan ringa dig, och han ser ut att lägga det på minnet.",
              effects: [{ type: "flag", key: "boston.andreas-vet-om-telefonen", value: true }],
            },
          },
        },
        {
          id: "neka",
          label: "Säg nej. Fråga honom i stället vart han tror att hon vill gå.",
          intent:
            "Inte sälja trettio år av ditt liv, och inte låta honom tala om henne som om hon inte fanns.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han rycker på axlarna. Då har ni inget avtal, säger han, och då har han inget att hålla. Vart hon vill gå? Han ser ner mot gatan där Nora står under en lykta och väntar på en spårvagn. Ingen har frågat henne det på länge, säger han. Kanske är det du som ska göra det.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.avtal-nekat", value: true },
                { type: "legacy", key: "giovanni-4:nekade-andreas-avtal" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    "villkoren-utan": {
      id: "villkoren-utan",
      present: ["Andreas Giovanni"],
      text: "Avtalet står kvar som han sa det, utan dörr för henne. Han väntar, med cigaretten som brinner ner mellan fingrarna.",
      choices: [
        {
          id: "anta",
          label: "Ta avtalet som det är.",
          intent: "Hellre trettio år i fred utan dörr än ingenting.",
          binding: {
            confirm: "Ingå avtalet med Andreas",
            witnesses: "Andreas och Hank Rothenstein hör det.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar. Det gäller från och med nu, säger han, och sedan går han.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.avtal-andreas", value: true },
                { type: "legacy", key: "giovanni-4:avtal-med-andreas" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "neka",
          label: "Säg nej. Hon ska inte köpas av någon av er.",
          intent: "Låta henne välja själv, och ta det som kommer.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han säger god natt, artigt, och du vet att han nu har två saker att minnas om dig: att du brydde dig, och att du inte ville betala.",
              effects: [
                { type: "flag", key: "boston.massan", value: true },
                { type: "flag", key: "boston.avtal-nekat", value: true },
                { type: "legacy", key: "giovanni-4:nekade-andreas-avtal" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const RODA_MATTAN: Story = {
  id: "roda-mattan",
  version: 1,
  era: "1929",
  locked: true,
  title: "Röda mattan",
  teaser: "King Solomons klubb har jazz på övervåningen och en ring i källaren. Familjen vill ha båda.",
  type: "personal",
  register: "street",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.massan" },
    { type: "flag", key: "boston.roda-mattan", value: false },
  ],
  entry: "klubben",
  nodes: {
    klubben: {
      id: "klubben",
      present: ["Charles Solomon", "Effie Feng"],
      text: "Röda mattan är en social klubb, enligt skylten. Bakom den andra dörren spelar en kvartett från Harlem, och spriten kommer i tekoppar. Charles Solomon, som alla kallar King, sitter vid sitt bord längst in med två livvakter och en ung revisor. I källaren slåss två hamnarbetare med bara nävar inför en publik som satsar en månadslön på den ene. Och vid baren står tre av dem som drack ur kalken i S:t Leonard, med för blanka ögon. De är här för att ta över stället. King har inte förstått det än.",
      variants: [
        {
          when: [NORA_GHOUL],
          text: "Röda mattan är en social klubb, enligt skylten. Bakom den andra dörren spelar en kvartett från Harlem, och spriten kommer i tekoppar. Charles Solomon, som alla kallar King, sitter vid sitt bord längst in med två livvakter. I källaren slåss två hamnarbetare med bara nävar. Och vid baren står tre av dem som drack ur kalken i S:t Leonard, med för blanka ögon. Nora är en av dem. Hon har klippt håret kort och skrattar för högt, och hon har en pistol i handväskan. De är här för att ta över stället.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.reginald" }],
          text: "När du kliver över tröskeln slår dörren igen bakom dig av sig själv, och någon viskar i ditt öra: välj dina strider. Det är Reginald.",
        },
      ],
      choices: [
        {
          id: "king",
          label: "Sätt dig hos King Solomon och varna honom för vad som kommer.",
          intent: "Ge honom en chans att välja själv, och få veta vem han har bakom sig.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 7 },
          outcomes: {
            success: {
              next: "razzian",
              text: "Han lyssnar, vilket han inte brukar. Sedan säger han att han redan har vänner som är större än familjen Giovanni. Hans son Peter arbetar för herrarna på Beacon Hill nu, och de har lovat honom skydd. Han säger det med stolthet, och du ser att han inte vet vad herrarna på Beacon Hill är.",
              effects: [
                { type: "flag", key: "boston.king-varnad", value: true },
                { type: "legacy", key: "giovanni-4:varnade-king-solomon" },
              ],
            },
            failure: {
              next: "razzian",
              text: "Han skrattar, och livvakterna skrattar med honom. Ingen tar Röda mattan, säger han. Inte italienarna och inte polisen.",
            },
          },
        },
        {
          id: "ringen",
          label: "Gå ner i källaren och stoppa matchen innan någon dör.",
          intent: "Rädda hamnarbetaren som håller på att slås ihjäl för publikens skull.",
          roll: { pool: ["attributes.strength", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "razzian",
              text: "Den ene heter Tommy Doyle och har en flicka i Southie och en hyra som ska betalas. Den andre har slutat se någonting. Du går in i ringen och tar hans arm när han lyfter den igen, och han känner hur stark handen är och sänker armen. Publiken buar. Doyle lever. Någon har satsat stort på att han inte skulle göra det.",
              effects: [
                { type: "flag", key: "boston.doyle", value: true },
                {
                  type: "affected",
                  person: "Tommy Doyle",
                  key: "boston.doyle",
                  kind: "hjalp",
                  place: "roda-mattan",
                  note: "Tommy Doyle fick leva när en främling klev in i ringen i Röda mattans källare.",
                },
              ],
            },
            failure: {
              next: "razzian",
              text: "Två av Kings män tar dig i armarna innan du når ringen, och du väljer att inte göra mer av det inför hundra vittnen. Doyle bärs ut. Han andas, men han kommer inte att arbeta i hamnen igen.",
              effects: [{ type: "legacy", key: "giovanni-4:sag-doyle-falla" }],
            },
          },
        },
        {
          id: "effie",
          label: "Gå till kvinnan i svart siden som säger att hon är galen.",
          intent: "Få en bundsförvant i staden som inte hör till prinsen eller familjen.",
          outcomes: {
            auto: {
              next: "razzian",
              text: "Effie Feng bjuder dig på te som inte är te. Hon säger att hon är Malkavian, och det är en lögn, och hon vet att du vet det. Hon säljer saker: namn, adresser, vad de döda säger om de levande. Familjen köper av henne, och prinsen gör det också. Nu gör du det. Hon tar ingen betalning i kväll. Hon säger att hon vill ha något senare, när seklet är äldre.",
              effects: [
                { type: "flag", key: "boston.effie-kontakt", value: true },
                { type: "legacy", key: "giovanni-4:handlade-med-effie" },
              ],
            },
          },
        },
        {
          id: "nora",
          label: "Gå till Nora vid baren.",
          intent:
            "Se vad blodet har gjort med henne, och om hon fortfarande är den som vaknade på sjukhuset.",
          requires: [NORA_GHOUL],
          outcomes: {
            auto: {
              next: "razzian",
              text: "Hon känner igen dig och blir glad, för glad. Hon har aldrig mått så bra, säger hon. Hon ser i mörkret och hör vad folk viskar i andra änden av rummet, och herr Giovanni har sagt att hon är begåvad. Hon talar om honom som om han var Gud. När du nämner medaljongen ser hon förvirrad ut ett ögonblick, som någon som vaknar. Sedan är det borta.",
              effects: [
                { type: "flag", key: "boston.sag-nora-bunden", value: true },
                { type: "legacy", key: "giovanni-4:sag-nora-i-klubben" },
              ],
            },
          },
        },
        {
          id: "obfuscate",
          label: "Sätt dig vid baren bredvid familjens tjänare utan att de märker dig.",
          intent: "Höra vad de har blivit lovade innan de tar klubben.",
          requires: [{ type: "trait", ref: "disciplines.obfuscate", min: 1 }],
          roll: { pool: ["attributes.wits", "disciplines.obfuscate"], difficulty: 7 },
          outcomes: {
            success: {
              next: "razzian",
              text: "Ingen ser dig. Du hör den ena säga att herr Giovanni har lovat dem var sin bil, och den andra skratta åt att hon tror på det. Du hör också när de ska slå till.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:roda_mattan-klubben-obfuscate" },
              ],
            },
            failure: {
              next: "razzian",
              text: "Ingen ser dig tills bartendern ställer fram ett glas åt dig utan att du har beställt. Han ser rakt på dig och säger högt: Det vanliga? Familjens tjänare vänder sig om.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    razzian: {
      id: "razzian",
      present: ["Charles Solomon", "Hank Rothenstein"],
      text: "Strax efter ett slår familjens folk till. Det sker utan ett skott: Hank Rothenstein kommer in genom köket med ett papper från en domare, och tre poliser i civil står bakom honom. Kings licens för den sociala klubben är indragen. Kings livvakter drar sina vapen, och poliserna drar sina. De som drack ur kalken står redo vid baren. Musiken har slutat. Det är en sekund kvar innan någon skjuter.",
      choices: [
        {
          id: "koket",
          label: "Få ut gästerna genom köket innan det smäller.",
          intent: "Skydda dem som bara kom för musiken, oavsett vem som vinner klubben.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du öppnar bakdörren och visar vägen, och folk följer dig ut i gränden som får. Bakom er smäller det, två gånger, och sedan är det tyst. King Solomon lever, men Röda mattan är familjens. Musikerna från Harlem står i gränden med sina instrument och tackar dig på ett språk som bara är tack.",
              effects: [
                { type: "flag", key: "boston.roda-mattan", value: true },
                { type: "legacy", key: "giovanni-4:fick-ut-gasterna" },
                ...ute("Du gick hem genom North End, med jazzmusikerna bakom dig en bit av vägen."),
              ],
            },
          },
        },
        {
          id: "king",
          label: "Ställ dig bredvid King Solomon, så att poliserna ser vem som står där.",
          risk: "{om:boston.avtal-andreas|Det bryter avtalet med Andreas.|}",
          intent: "Göra det dyrt för familjen att ta klubben, och slå ett första slag mot dem.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Poliserna ser på dig, och något i dem vill inte vara här längre. De går. Hank går sist, och han lyfter på hatten åt dig. King behåller Röda mattan en månad till. Sedan brinner den, en natt när ingen är där, och familjen köper tomten.",
              effects: [
                { type: "flag", key: "boston.avtal-brutet", value: true },
                { type: "flag", key: "boston.roda-mattan", value: true },
                { type: "flag", key: "boston.slog-mot-familjen", value: true },
                { type: "legacy", key: "giovanni-4:stod-bredvid-king" },
                ...ute("Du gick hem genom North End, och någon följde efter dig halva vägen."),
              ],
            },
            failure: {
              next: "END",
              text: "Poliserna tvekar, men de har betalats för att inte tveka. Det smäller. King Solomon klarar sig, men en av hans livvakter ligger kvar på golvet. Klubben är familjens, och familjen vet var du stod.",
              effects: [
                { type: "flag", key: "boston.roda-mattan", value: true },
                { type: "flag", key: "boston.slog-mot-familjen", value: true },
                ...ute("Du gick hem genom North End, och någon följde efter dig halva vägen."),
              ],
            },
          },
        },
        {
          id: "familjen",
          label: "Säg åt Kings livvakter att lägga ner vapnen. Låt familjen ta klubben utan blod.",
          intent: "Spara liv i kväll, och låta familjen tro att du har gjort dem en tjänst.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Livvakterna ser på King, och King ser på dig. Sedan nickar han, och vapnen läggs på borden. Ingen dör. Röda mattan är familjens. Hank Rothenstein kommer fram till dig efteråt och säger att herr Giovanni kommer att höra om det här, och att herr Giovanni tycker om att stå i skuld till folk, för det gör dem lätta att hitta.",
              effects: [
                { type: "flag", key: "boston.roda-mattan", value: true },
                { type: "flag", key: "boston.hjalpte-familjen", value: true },
                { type: "legacy", key: "giovanni-4:lat-familjen-ta-klubben" },
                ...ute("Du gick hem genom North End, och för en gångs skull följde ingen efter."),
              ],
            },
            failure: {
              next: "END",
              text: "Ingen lyssnar. Det smäller, kort, och sedan är det över. Klubben är familjens. Du gick ut genom köket med de andra.",
              effects: [
                { type: "flag", key: "boston.roda-mattan", value: true },
                ...ute("Du gick hem genom North End."),
              ],
            },
          },
        },
      ],
    },
  },
};

export const BANKEN: Story = {
  id: "banken",
  version: 1,
  era: "1929",
  locked: true,
  title: "Mötet på Columbia Trust",
  teaser:
    "Klockan ett i morgon möts prinsens tjänare och mannen som sköter Kennedys affärer, på Columbia Trust. Familjen vet om det.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.roda-mattan" },
    { type: "flag", key: "boston.banken", value: false },
  ],
  entry: "natten",
  nodes: {
    natten: {
      id: "natten",
      present: ["Francis Milliner", "Peter Solomon"],
      text: "Det kommer till dig på tre vägar samma natt: ett rykte från hamnen, en lapp under dörren och en ande som inte vill gå. I morgon klockan ett möts tre män i konferensrummet på Columbia Trust. Peter Solomon, Kings son, som prinsen på Beacon Hill har gjort till sin tjänare. Edward Neary, som för Kennedys affärer i staden. Och en tyst man som heter Feng Lin och talar för prinsen. Mötet hålls mitt på dagen så att ingen av de odöda kan lägga sig i. Bankiren Francis Milliner har redan bett familjens nya tjänare att gå dit: Neary och Lin ska dö, och Peter ska föras till honom levande. Det är familjens sätt att slå mot prinsen utan att bryta löftet från 1528. Solen går upp om fem timmar.",
      variants: [
        {
          when: [NORA_GHOUL],
          text: "Det kommer till dig på tre vägar samma natt: ett rykte från hamnen, en lapp under dörren och en ande som inte vill gå. I morgon klockan ett möts tre män i konferensrummet på Columbia Trust: Peter Solomon, som prinsen har gjort till sin tjänare, Edward Neary, som för Kennedys affärer, och en tyst man som heter Feng Lin och talar för prinsen. Mötet hålls mitt på dagen så att ingen av de odöda kan lägga sig i. Bankiren Francis Milliner har bett familjens nya tjänare att gå dit och döda två av dem. Nora är en av tjänarna. Solen går upp om fem timmar.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.sag-nora-bunden" }],
          text: "Du har sett vad blodet har gjort med Nora i Röda mattan. Om hon går till Columbia Trust i morgon är det för att han har bett henne.",
        },
        {
          when: [{ type: "flag", key: "boston.king-varnad" }],
          text: "King Solomon kom ihåg din varning. Lappen under dörren är hans, skriven med darrig hand: de tänker ta min pojke.",
        },
        {
          when: [{ type: "flag", key: "boston.effie-kontakt" }],
          text: "Effie Feng skickade ett bud med ett enda namn på: Feng Lin. Han är min brorson, står det. Jag kan inte gå ut i solen, och inte du heller.",
        },
      ],
      choices: [
        {
          id: "prinsen",
          label: "Gå till Beacon Hill och varna prinsen, innan han skickar sina tjänare i döden.",
          risk: "{om:boston.avtal-andreas|Det bryter avtalet med Andreas.|}",
          intent: "Låta Camarillan flytta mötet, och visa prinsen att du är värd att lyssna på.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Quentin King tar emot dig i en sal full av rustningar och kallar dig Sir Gawain. Hans sex riddare ser på dig som på en främling vid Rundabordet. Men han lyssnar, och före gryningen springer budbärare genom staden. Mötet flyttas till ett hotell i Cambridge, och familjens tjänare hittar ett tomt rum.",
              effects: [
                { type: "flag", key: "boston.avtal-brutet", value: true },
                { type: "flag", key: "boston.peter-raddad", value: true },
                { type: "flag", key: "boston.prinsen-skuld", value: true },
                { type: "legacy", key: "giovanni-4:varnade-prinsen" },
              ],
            },
            failure: {
              next: "kvallen",
              text: "{om:giovanni-4:sekt-sabbat|Riddarna vet vad du är, och de låter dig vänta i en hall i tre timmar för att se om en fiende verkligen har kommit för att varna. När prinsen till slut tar emot dig är det för sent att skicka bud.|Riddarna tar dig för en spion och låter dig vänta i en hall i tre timmar. När prinsen till slut tar emot dig är det för sent att skicka bud.} Han tackar dig ändå, högtidligt, som en kung tackar en bonde.",
              effects: [
                { type: "flag", key: "boston.motet-sker", value: true },
                { type: "flag", key: "boston.motet-forsokte", value: true },
              ],
            },
          },
        },
        {
          id: "peter",
          label: "Hitta Peter Solomon i natt och få honom att stanna hemma.",
          risk: "{om:boston.avtal-andreas|Det bryter avtalet med Andreas.|}",
          intent: "Rädda Kings son, även om han inte vill bli räddad.",
          roll: { pool: ["attributes.manipulation", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Han sitter uppe i sin fars hus med en flaska och en pistol, och han är rädd, fast han inte vet varför. Du säger det han behöver höra. Han åker till Providence med första tåget och kommer inte tillbaka på ett år. Neary och Lin väntar förgäves i konferensrummet, och de lever.",
              effects: [
                { type: "flag", key: "boston.avtal-brutet", value: true },
                { type: "flag", key: "boston.peter-raddad", value: true },
                { type: "legacy", key: "giovanni-4:raddade-peter-solomon" },
                {
                  type: "affected",
                  person: "Peter Solomon",
                  key: "boston.peter",
                  kind: "hjalp",
                  place: "columbia-trust",
                  note: "Peter Solomon stannade inte till mötet på Columbia Trust, för någon fick honom att ta tåget till Providence.",
                },
              ],
            },
            failure: {
              next: "kvallen",
              text: "Han lyssnar, och sedan säger han att prinsen har lovat honom skydd. Han går till mötet. Han tar med sig pistolen.",
              effects: [
                { type: "flag", key: "boston.motet-forsokte", value: true },
                { type: "flag", key: "boston.motet-sker", value: true },
              ],
            },
          },
        },
        {
          id: "milliner",
          label: "Gå till Francis Milliner, som arbetar sent, och köp Nearys liv.",
          intent: "Låta familjen få sitt, men rädda den som har barn hemma, och veta vad bankiren säljer.",
          roll: { pool: ["attributes.manipulation", "abilities.finance"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Milliner sitter vid ett skrivbord stort som en båt och räknar. Han är familjens tjänare, och han tycker mer om pengar än om familjen. För en summa som får honom att le ändrar han ordern: Kennedys man får gå. Neary har tre barn och ett fjärde på väg, säger han, som om det var en kostnad i en kalkyl. Resten av mötet sker som planerat.",
              effects: [
                { type: "flag", key: "boston.motet-sker", value: true },
                { type: "flag", key: "boston.neary-lever", value: true },
                { type: "legacy", key: "giovanni-4:kopte-nearys-liv" },
                { type: "capital", amount: -2, note: "Francis Milliner, Columbia Trust." },
              ],
            },
            failure: {
              next: "kvallen",
              text: "Milliner tar emot dig artigt och säger att han inte förstår vad du talar om. När du går ser du att han lyfter telefonluren.",
              effects: [
                { type: "flag", key: "boston.motet-sker", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
              ],
            },
          },
        },
        {
          id: "lat",
          label: "Låt det ske. Det är prinsens strid, och dagen hör inte till dig.",
          intent: "Inte offra något för Camarillan i en stad där du är främling.",
          outcomes: {
            auto: {
              next: "kvallen",
              text: "Du ligger i ditt mörka rum medan solen går över staden, och du hör ingenting. Det är det som är dagen.",
              effects: [{ type: "flag", key: "boston.motet-sker", value: true }],
            },
          },
        },
        {
          id: "dominate",
          label: "Sök upp en av familjens nya tjänare och säg åt honom att sova över mötet.",
          intent: "Ta ett gevär ur mötet utan att någon vet varför det fattades.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "disciplines.dominate"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Han lägger sig på sin säng i North End mitt på eftermiddagen och sover till kvällen. Mötet blir ett gevär kortare. Det räcker inte för att stoppa det, men Feng Lin hinner ut genom köksdörren.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:banken-natten-dominate" },
              ],
            },
            failure: {
              next: "kvallen",
              text: "Han lyssnar, och sedan gör han det blodet i honom säger, och det är Andreas blod. Han berättar för Hank att någon försökte. Familjen vet att det finns en av de gamla som lägger sig i.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
        {
          id: "nora",
          label: "Hitta Nora i natt, innan hon tar på sig kappan och går till banken.",
          risk: "{om:boston.avtal-andreas|Det bryter avtalet med Andreas.|}",
          intent:
            "Hålla henne utanför det familjen har bett henne göra, utan att bryta det Andreas har lagt i henne.",
          requires: [NORA_GHOUL],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Hon sitter vid symaskinen med pistolen i knät och syr på en knapp som redan sitter fast. Du säger inte åt henne att stanna. Du frågar vad hennes mor skulle säga. Hon gråter, och sedan lägger hon pistolen i sylådan och stänger den. Hon säger till familjen att hon var sjuk. Andreas låtsas tro henne.",
              effects: [
                { type: "flag", key: "boston.nora-stannade-hemma", value: true },
                { type: "flag", key: "boston.avtal-brutet", value: true },
                { type: "legacy", key: "giovanni-4:holl-nora-fran-banken" },
              ],
            },
            failure: {
              next: "kvallen",
              text: "Hon lyssnar, och hon nickar, och sedan säger hon att herr Giovanni behöver henne. Hon går. Du står kvar i hennes rum och ser på den lediga stolen vid symaskinen.",
              effects: [{ type: "flag", key: "boston.nora-gick-till-banken", value: true }],
            },
          },
        },
      ],
    },
    kvallen: {
      id: "kvallen",
      present: ["Andreas Giovanni", "Hank Rothenstein"],
      text: "Nästa kväll står det i tidningen: skottlossning på Columbia Trust, två döda, en man saknad. Feng Lin och Edward Neary. Peter Solomon är borta. Samma kväll kommer Hank Rothenstein till din dörr med ett kort i guldkant. Herr Giovanni belönar sina tjänare i natt, i ett hus i North End, och han vill att en av de gamla ser det. Han vill att du vet vad familjen gör med dem som tjänar den väl.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.peter-raddad" }],
          text: "Nästa kväll står ingenting i tidningen. Familjens tjänare kom till ett tomt konferensrum. Hank Rothenstein kommer till din dörr med ett kort i guldkant, och han ser trött ut. Herr Giovanni belönar sina tjänare i natt ändå, i ett hus i North End, säger han. De gjorde vad de blev tillsagda. Det var någon annan som såg till att det inte räckte. Herr Giovanni vill att du ser vad familjen gör med dem som tjänar den väl.",
        },
        {
          when: [{ type: "flag", key: "boston.neary-lever" }],
          text: "Nästa kväll står det i tidningen: skottlossning på Columbia Trust, en död, en man saknad. Feng Lin. Edward Neary hittades i en garderob, bunden och oskadd. Peter Solomon är borta. Samma kväll kommer Hank Rothenstein till din dörr med ett kort i guldkant. Herr Giovanni belönar sina tjänare i natt, i ett hus i North End, och han vill att en av de gamla ser det.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.nora-gick-till-banken" }],
          text: "Nora var där. Hon sköt inte, säger Hank, hon stod bara i dörren med pistolen. Men hon var där, och familjen räknar det.",
        },
        {
          when: [{ type: "flag", key: "boston.nora-stannade-hemma" }],
          text: "Nora var inte på Columbia Trust. Hank säger det utan att se på dig: den lilla sömmerskan var sjuk. Han säger det som någon som vet att det inte var sant.",
        },
        {
          when: [
            { type: "flag", key: "boston.motet-sker" },
            { type: "flag", key: "boston.motet-forsokte", value: false },
          ],
          text: "Ingen hindrade mötet. Du låg i ditt rum medan solen gick över staden, och familjen fick sin dag.",
        },
        {
          when: [
            { type: "flag", key: "boston.motet-sker" },
            { type: "flag", key: "boston.motet-forsokte" },
          ],
          text: "Du försökte, och det räckte inte. När solen gick upp visste du redan hur det skulle sluta, och du låg i ditt rum och lyssnade på staden vakna.",
        },
        {
          when: [NORA_GHOUL],
          text: "Hank säger, som i förbigående, att den lilla sömmerskan inte är bland dem som belönas i natt. Hon är för ny. Han ser på dig när han säger det, som om han ville att du skulle veta att hon är kvar.",
        },
      ],
      choices: [
        {
          id: "se",
          label: "Gå dit, och se vad familjen gör med sina tjänare.",
          intent: "Veta vad Andreas är, med egna ögon, och låta honom tro att han har skrämt dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar två av tjänarna in i ett rum med sammetsgardiner, och han låter dig se. Han dricker den ene nästan tom, långsamt, och ger honom sitt eget blod ur tungan, och när den nyfödda vampyren vaknar med hungern pekar Andreas på den andre. Efteråt ger han den andre sitt blod också, ur handleden, för han tycker inte om att upprepa sig. Han tänder en cigarett och frågar vad du tyckte. Du har sett äldre göra värre saker. Du har sällan sett någon göra det så vackert.",
              effects: [
                { type: "flag", key: "boston.akt1", value: true },
                { type: "flag", key: "boston.banken", value: true },
                { type: "legacy", key: "giovanni-4:sag-andreas-famn" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "nora",
          label: "Gå till Nora i stället, medan Andreas är upptagen.",
          risk: "{om:boston.avtal-andreas|Det bryter avtalet med Andreas.|}",
          intent: "Ge henne ditt eget blod, för att bryta hans band innan det har satt sig.",
          requires: [NORA_GHOUL],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon bor i ett rum på Salem Street, och hon är ensam och hungrig efter honom som efter ett gift. Du skär upp din handled. Hon dricker, och sedan gråter hon, länge, och sedan ser hon på medaljongen eller på platsen där den hängde. Bandet är brutet. Blodet kommer hon att behöva ändå, hans eller ditt, för hennes kropp har lärt sig det. Men hon är sin egen igen, och hon vet att hon måste låtsas något annat.",
              effects: [
                { type: "flag", key: "boston.avtal-brutet", value: true },
                { type: "flag", key: "boston.akt1", value: true },
                { type: "flag", key: "boston.banken", value: true },
                { type: "flag", key: "boston.nora-band-brutet", value: true },
                { type: "legacy", key: "giovanni-4:brot-noras-band" },
                { type: "blood", amount: -2 },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Hon vill inte. Hon säger att herr Giovanni älskar henne, och att du är avundsjuk. När du skär upp din handled ändå vänder hon bort ansiktet. Hon ber dig gå innan han kommer.",
              effects: [
                { type: "flag", key: "boston.akt1", value: true },
                { type: "flag", key: "boston.banken", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "king",
          label: "Gå till King Solomon och berätta vad som hände hans son.",
          intent: "Ge en far sanningen, och familjen en fiende som inte glömmer.",
          requires: [{ type: "flag", key: "boston.peter-raddad", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar emot dig i köket i sitt hus i Brookline, i skjortärmarna. När du har berättat sitter han tyst länge. Sedan tackar han dig och visar dig ut. Fyra år senare skjuts han ihjäl på en nattklubb i Cocoanut Grove, och tidningarna skriver att han gick dit för att möta någon som visste var hans son var.",
              effects: [
                { type: "flag", key: "boston.akt1", value: true },
                { type: "flag", key: "boston.banken", value: true },
                { type: "legacy", key: "giovanni-4:berattade-for-king" },
                {
                  type: "affected",
                  person: "Charles Solomon",
                  key: "boston.king-sanningen",
                  kind: "mote",
                  place: "north-end",
                  note: "King Solomon fick veta av en främling vad familjen Giovanni hade gjort med hans son.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "resa",
          label: "Res bort från Boston ett tag, och låt staden glömma ditt ansikte.",
          intent: "Inte låta familjen se hur mycket du bryr dig om det de gör.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du tar nattåget till New York och sedan en båt. Det dröjer innan du kommer tillbaka. I oktober samma år rasar börsen, och sedan blir allt fattigare, utom familjen.",
              effects: [
                { type: "flag", key: "boston.akt1", value: true },
                { type: "flag", key: "boston.banken", value: true },
                { type: "legacy", key: "giovanni-4:lamnade-boston-1929" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
