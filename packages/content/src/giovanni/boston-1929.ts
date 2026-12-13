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
              text: "Hon ler, som åt en feberdröm, och tackar dig för att du skrev under. När du går hör du henne be nattsköterskan om ett glas vatten och fråga om mannen var verklig.",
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
                  description: "Silver, nött tunn, med ditt ansikte målat inuti för fem hundra år sedan.",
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
              text: "Ditt steg ekar i gången. Prästen stannar med kalken i händerna. Den unge mannen vid altaret, Andreas Giovanni, ser på dig länge, och sedan ler han som åt en gammal vän. Löftet från 1528, säger han högt: familjen lägger sig inte i de ödas angelägenheter. Han bugar sig. Hank leder ut Nora genom sidodörren, och hon har inte druckit.",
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
          intent: "Köpa hennes frihet, och få veta vad han värderar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tänker efter, länge, som en handlare. Tid, säger han sedan. Han vill att du håller dig borta från familjens affärer i Boston i trettio år. Inga prinsar, inga sekter, inga gamla vänner. Då får hon leva som hon vill. Ni skakar inte hand. Han säger att han inte behöver det, för han vet var hon bor.",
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
          intent: "Göra det dyrt för familjen att ta klubben, och slå ett första slag mot dem.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Poliserna ser på dig, och något i dem vill inte vara här längre. De går. Hank går sist, och han lyfter på hatten åt dig. King behåller Röda mattan en månad till. Sedan brinner den, en natt när ingen är där, och familjen köper tomten.",
              effects: [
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
  teaser: "Klockan ett i morgon möts prinsens tjänare och en Kennedys man i en bank. Familjen vet om det.",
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
          intent: "Låta Camarillan flytta mötet, och visa prinsen att du är värd att lyssna på.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Quentin King tar emot dig i en sal full av rustningar och kallar dig Sir Gawain. Hans sex riddare ser på dig som på en främling vid Rundabordet. Men han lyssnar, och före gryningen springer budbärare genom staden. Mötet flyttas till ett hotell i Cambridge, och familjens tjänare hittar ett tomt rum.",
              effects: [
                { type: "flag", key: "boston.peter-raddad", value: true },
                { type: "flag", key: "boston.prinsen-skuld", value: true },
                { type: "legacy", key: "giovanni-4:varnade-prinsen" },
              ],
            },
            failure: {
              next: "kvallen",
              text: "Riddarna tar dig för en spion från Sabbat och låter dig vänta i en hall i tre timmar. När prinsen till slut tar emot dig är det för sent att skicka bud. Han tackar dig ändå, högtidligt, som en kung tackar en bonde.",
              effects: [{ type: "flag", key: "boston.motet-sker", value: true }],
            },
          },
        },
        {
          id: "peter",
          label: "Hitta Peter Solomon i natt och få honom att stanna hemma.",
          intent: "Rädda Kings son, även om han inte vill bli räddad.",
          roll: { pool: ["attributes.manipulation", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kvallen",
              text: "Han sitter uppe i sin fars hus med en flaska och en pistol, och han är rädd, fast han inte vet varför. Du säger det han behöver höra. Han åker till Providence med första tåget och kommer inte tillbaka på ett år. Neary och Lin väntar förgäves i konferensrummet, och de lever.",
              effects: [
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
              effects: [{ type: "flag", key: "boston.motet-sker", value: true }],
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
          when: [{ type: "flag", key: "boston.motet-sker" }],
          text: "Ingen hindrade mötet. Du låg i ditt rum medan solen gick över staden, och familjen fick sin dag.",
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
          intent: "Ge henne ditt eget blod, för att bryta hans band innan det har satt sig.",
          requires: [NORA_GHOUL],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon bor i ett rum på Salem Street, och hon är ensam och hungrig efter honom som efter ett gift. Du skär upp din handled. Hon dricker, och sedan gråter hon, länge, och sedan ser hon på medaljongen eller på platsen där den hängde. Bandet är brutet. Blodet kommer hon att behöva ändå, hans eller ditt, för hennes kropp har lärt sig det. Men hon är sin egen igen, och hon vet att hon måste låtsas något annat.",
              effects: [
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
