/**
 * Giovannikrönikan, del IV, akt III: Boston 1972. Bok IV:s tredje akt, "Trons prövning", är en rättegång enligt
 * den nya lagen mot organiserad brottslighet. Familjens tjänare grips, Isaks barn har läckt till FBI, och de
 * tjänare som vill vittna mot familjen förs till en lada på landet där de gamla förhör dem. Akten slutar i S:t
 * Leonards kyrka natten efter domen: Marianna försöker döda Andreas Giovanni, Leopoldsällskapet gör kyrkan till
 * helig mark, och Marianna dör. Med sin sista kraft förvandlar hon en döende tjänare.
 *
 * Här är rollen den äldste i ladan, och den som står i kyrkan när Marianna dör. Om Nora fortfarande är familjens
 * tjänare kan det vara hon som får Mariannas sista kyss.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { MARIANNA_LAMNAD, MARIANNAS_VAN, NORA_FRI, NORA_GHOUL, SER_DODA_IV } from "./boston-gemensamt.ts";

const BRUTET = { type: "flag" as const, key: "boston.nora-band-brutet" };

export const RATTEGANGEN: Story = {
  id: "rattegangen",
  version: 1,
  era: "1929",
  locked: true,
  title: "Trons prövning",
  teaser: "1972. Familjens tjänare står inför rätta, och de som vill vittna förs till dig.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.akt2" },
    { type: "flag", key: "boston.ladan-klar", value: false },
  ],
  entry: "aren",
  nodes: {
    aren: {
      id: "aren",
      present: ["William Halbert", "Terrance Monk"],
      text: "Tretton år går. En president skjuts i Dallas, en människa går på månen, och unga män kommer hem från Vietnam i lådor. 1970 får Amerika en ny lag: den som tillhör en organisation som begår brott kan dömas för organisationens brott. FBI har en agent i Boston, Terrance Monk, och en åklagare, William Halbert, som ingen har lyckats köpa. Det de saknar är bevis från tiden innan familjens tjänare lärde sig vara försiktiga. Bevis som bara någon som har sett familjen i fyrtio år kan ha.",
      notices: [
        {
          when: [{ type: "flag", key: "boston.nora-riskerade" }],
          text: "Andreas räknade aldrig lådorna själv. Nora fick aldrig frågan om den tolfte. Hon har levt med den i tretton år.",
        },
        {
          when: [{ type: "flag", key: "boston.andreas-lovade-prinsen" }],
          text: "Andreas höll sitt löfte till prinsen: lådan från Alexandria har inte öppnats. Den står i Milliners valv, och han ser på den varje natt.",
        },
        {
          when: [{ type: "flag", key: "boston.teresa-vet" }],
          text: "Teresa Powers boken blev aldrig utgiven. Men hon har kvar anteckningarna, och hon har ringt till FBI.",
        },
        {
          when: [{ type: "flag", key: "boston.teresa-skyddad" }],
          text: "Ett brev kommer från Chicago, från en kvinna du räddade 1959. Hon undervisar i historia nu. Hon har läst om rättegången, och hon undrar om hon var den enda som kom undan.",
        },
        {
          when: [NORA_GHOUL],
          text: "Nora Ferraro ser fortfarande ut som tjugofem. Hennes namn står på FBI:s lista, som bokhållare för tre av familjens bolag.",
        },
        {
          when: [NORA_FRI],
          text: "Nora Ferraro är sextiosju, änka, och mormor. Hennes dotter Lucia arbetar som sekreterare på en advokatbyrå på State Street, den byrå som försvarar familjen.",
        },
      ],
      choices: [
        {
          id: "lacka",
          label: "Ge FBI det du har samlat på dig om familjen i fyrtio år.",
          intent: "Låta människornas lag slå mot familjen, där löftet från 1528 hindrar de odöda.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "ladan",
              text: "Monk får ett kuvert utan avsändare med datum, namn och fotografier. Han förstår inte hur någon kan ha fotografier från 1929 av män som ser ut som de gör nu. Han bestämmer sig för att inte förstå. Två veckor senare grips sex av familjens tjänare. Andreas Giovanni kan inte röra dig utan att bryta löftet, och han vet att det var du.",
              effects: [
                { type: "flag", key: "boston.lackte", value: true },
                { type: "flag", key: "boston.andreas-vet", value: true },
                { type: "legacy", key: "giovanni-4:lackte-till-fbi" },
              ],
            },
            failure: {
              next: "ladan",
              text: "Monk får kuvertet, och han tror inte på det. Fotografierna är för gamla och ansiktena för unga. Men Halbert läser det, och Halbert tror på allt. Gripandena kommer ändå, långsammare.",
              effects: [{ type: "flag", key: "boston.lackte", value: true }],
            },
          },
        },
        {
          id: "teresa",
          label: "Låt Teresa Powers ge dem det. Hennes namn håller i en domstol.",
          intent: "Ge bevisen ett mänskligt ansikte, och lägga risken på någon som har valt den.",
          requires: [{ type: "flag", key: "boston.teresa-vet" }],
          outcomes: {
            auto: {
              next: "ladan",
              text: "Hon har väntat i tretton år på att någon skulle vilja höra. Hon vittnar för storjuryn i tre dagar. Sedan lever hon under FBI:s skydd i ett motellrum i Quincy, och hon säger till Monk att hon aldrig har varit lyckligare.",
              effects: [
                { type: "flag", key: "boston.teresa-vittnar", value: true },
                {
                  type: "affected",
                  person: "Teresa Powers",
                  key: "boston.teresa-vittnet",
                  kind: "mote",
                  place: "domstolen",
                  note: "Teresa Powers vittnade mot familjen Giovanni med det hon hade samlat sedan 1959.",
                },
              ],
            },
          },
        },
        {
          id: "halla",
          label: "Håll dig utanför. Människornas domstolar har aldrig dömt en Giovanni.",
          intent: "Inte lägga din egen säkerhet i händerna på en åklagare.",
          outcomes: {
            auto: {
              next: "ladan",
              text: "Rättegången kommer ändå. Halbert har vittnen nog utan dig, och familjens tjänare har inte alltid varit försiktiga. Sex av dem grips en morgon i juni, när deras herrar ligger i jorden och inte kan hjälpa dem.",
              effects: [{ type: "legacy", key: "giovanni-4:holl-sig-utanfor-rattegangen" }],
            },
          },
        },
        {
          id: "lucia",
          label: "Sök upp Noras dotter Lucia på advokatbyrån på State Street.",
          intent: "Höra vad familjens försvarare vet, från någon som har din väns händer.",
          requires: [NORA_FRI],
          outcomes: {
            auto: {
              next: "ladan",
              text: "Lucia är fyrtio och har sin mors händer och sin fars tålamod. Hon känner igen dig från fotografiet i sin mors byrålåda. Hon säger ingenting om familjens försvar, för det får hon inte. Men hon säger vilken dag åklagarens vittnen ska flyttas, och hon säger det som om hon pratade om vädret. Sedan frågar hon om du var den som räddade hennes mor 1929. Du säger ja. Hon säger att mamma aldrig har slutat vänta på att du ska ringa.",
              effects: [
                { type: "flag", key: "boston.talade-med-lucia", value: true },
                { type: "legacy", key: "giovanni-4:talade-med-lucia" },
              ],
            },
          },
        },
        {
          id: "halbert",
          label: "Ta emot åklagaren William Halbert, som har bett om att få träffa dig en natt utan vittnen.",
          intent: "Höra vad en man som inte går att köpa vill veta om fotografierna från 1929.",
          roll: { pool: ["attributes.manipulation", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "ladan",
              text: "Han kommer ensam till ett kafé i Back Bay och lägger två fotografier på bordet: Röda mattan 1929 och domstolstrappan förra veckan. Samma ansikte. Han vill inte gripa dig, säger han. Han vill förstå vad familjen är, för han har börjat drömma om dem. Du säger tillräckligt för att han ska förstå att han har rätt att vara rädd, och inte så mycket att han slutar. När han går lämnar han ett krucifix på bordet. Det är av silver.",
              effects: [{ type: "legacy", key: "giovanni-4:talade-med-halbert" }],
            },
            failure: {
              next: "ladan",
              text: "Han kommer ensam och lägger två fotografier på bordet, och han ser dig rakt i ögonen hela tiden. Du försöker läsa honom, och han märker det. Han säger att han vet när någon försöker få honom att tro något, och att han har bestämt sig för att lita på sin rädsla i stället. Han går utan att ha druckit sitt kaffe.",
              effects: [{ type: "legacy", key: "giovanni-4:halbert-misstror-dig" }],
            },
          },
        },
      ],
    },
    ladan: {
      id: "ladan",
      present: ["Terrance Monk"],
      text: "Tre av de gripna har tagit emot åklagarens erbjudande. De ska vittna mot familjen och få skydd för resten av livet. FBI:s skåpbil kör dem inte till Boston. Den kör två timmar ut på landet, till en övergiven lada som Marianna en gång visade dig, och där väntar du. Under ladan öppnar sig de dödas värld som ett hål, och ingen av familjens andar kan komma nära. Agenterna står vid dörren. De tre sitter fastkedjade vid varandra på en bänk. De har ingen aning om vem du är.",
      variants: [
        {
          when: [NORA_GHOUL, BRUTET],
          text: "Tre av de gripna har tagit emot åklagarens erbjudande. De ska vittna mot familjen och få skydd för resten av livet. FBI:s skåpbil kör dem till en övergiven lada två timmar ut på landet, där ingen av familjens andar kan komma nära, och där väntar du. De tre sitter fastkedjade vid varandra på en bänk. Den i mitten är Nora. Hon har ljugit för Andreas i fyrtiotre år, och det här är första gången hon har vågat göra något annat. Hon ser på dig och nickar, som om ni hade bestämt det här tillsammans.",
        },
        {
          when: [NORA_GHOUL],
          text: "Tre av de gripna har tagit emot åklagarens erbjudande. De ska vittna mot familjen och få skydd för resten av livet. FBI:s skåpbil kör dem inte till Boston. Den kör två timmar ut på landet, till en övergiven lada där ingen av familjens andar kan komma nära, och där väntar du. Agenterna står vid dörren. De tre sitter fastkedjade vid varandra på en bänk. Den i mitten är Nora. Hon känner igen dig, och hon börjar skratta, och sedan gråter hon.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.talade-med-lucia" }],
          text: "Du visste att de skulle köras hit i natt. Det var Lucia som sa det, utan att säga det.",
        },
        {
          when: [{ type: "flag", key: "boston.tavlan-i-ladan" }],
          text: "Under golvplankorna, där du står, ligger lådan från Alexandria. Ingen av dem vet det.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Förhör dem utan att röra deras sinnen, och låt dem gå tillbaka till familjen efteråt.",
          intent: "Få sanningen om familjen, och ge dem livet tillbaka mot den.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du rör inte deras sinnen. Andreas kan ha lagt något där som spränger dem inifrån, du har sett det hända förr. Du frågar och de svarar, en i taget, hela natten. Domare, poliser, senatorer, kyrkor. När gryningen närmar sig vet du mer om familjen i Boston än Andreas själv. Du lovar dem att anklagelserna läggs ner. Du håller det. Men Halbert går inte att köpa, och rättegången fortsätter ändå.",
              effects: [
                { type: "flag", key: "boston.ladan-klar", value: true },
                { type: "flag", key: "boston.vittnena-skonade", value: true },
                { type: "legacy", key: "giovanni-4:forhorde-i-ladan" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "De är för rädda. Den ene talar men ljuger, den andre talar inte alls. Du får nog för att veta var du ska leta, men inte nog för att vara säker. Du skickar tillbaka dem.",
              effects: [{ type: "flag", key: "boston.ladan-klar", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "marianna",
          label: "Låt dem köpa sin frihet från familjen med det enda familjen vill ha: Marianna.",
          intent: "Ge Andreas Marianna, för att få hans tjänare och hans nåd.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är ett pris som de gamla har betalat förr, för mindre. Du ger dem en plats och en natt: S:t Leonards kyrka, natten efter domen. Den som för det budet till Andreas blir förlåten. De tre ser på varandra, och sedan på dig, och du ser att de förstår vad du är nu.",
              effects: [
                { type: "flag", key: "boston.ladan-klar", value: true },
                { type: "flag", key: "boston.salde-marianna", value: true },
                { type: "legacy", key: "giovanni-4:salde-marianna" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "boston.marianna-sald",
                  kind: "skada",
                  place: "ladan",
                  note: "En av de gamla gav familjen Giovanni platsen och tiden där Marianna skulle vara, natten efter domen.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "blod",
          label: "Erbjud den som vill ditt blod, för att bryta Andreas band.",
          intent: "Ge dem en väg ut ur familjen som ingen domstol kan ge, och ta deras beroende på dig.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Två av dem dricker. Den tredje vägrar och spottar. De två som drack gråter som Nora grät på Salem Street en gång, och sedan ser de på varandra som om de vaknar efter en lång sjukdom. De är inte fria. De behöver blodet. Men det är ditt nu, inte hans.",
              effects: [
                { type: "flag", key: "boston.ladan-klar", value: true },
                { type: "flag", key: "boston.brot-banden-1972", value: true },
                { type: "legacy", key: "giovanni-4:brot-band-i-ladan" },
                { type: "blood", amount: -2 },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Ingen av dem vågar. Andreas har sagt till dem vad som händer med den som dricker någon annans blod, och de tror honom. Du skickar tillbaka dem.",
              effects: [{ type: "flag", key: "boston.ladan-klar", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "skicka",
          label: "Säg till agenterna att köra dem tillbaka, utan en enda fråga.",
          intent: "Inte bli ännu en herre som de måste välja mellan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Agenterna ser på dig som om du var galen. Du säger det en gång till. De tre förs tillbaka till Boston utan att ha sagt ett ord, och nästa dag tar två av dem tillbaka sitt erbjudande och står inför rätta med de andra. Nyheten om att de förhördes har redan nått Andreas, och han kommer aldrig att lita på dem igen.",
              effects: [
                { type: "flag", key: "boston.ladan-klar", value: true },
                { type: "legacy", key: "giovanni-4:skickade-tillbaka-vittnena" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KYRKAN: Story = {
  id: "kyrkan",
  version: 1,
  era: "1929",
  locked: true,
  title: "Mariannas sista natt",
  teaser: "Natten efter domen. Andreas Giovanni väntar i S:t Leonard, och någon annan gör det också.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.ladan-klar" },
    { type: "flag", key: "boston.akt3", value: false },
  ],
  entry: "trappan",
  nodes: {
    trappan: {
      id: "trappan",
      present: ["Paul DiCarlo", "Marianna"],
      text: "S:t Leonard har förfallit sedan 1929. Murgrönan är bortriven, stenen målad och klottrad och målad igen, och ljusen inne är elektriska utom de tända ljusen vid Marias staty. Natten efter domen står en vänlig man i grå kostym på trappan, Paul DiCarlo, och frågar vad du vill. Andreas har bett dig komma, säger han, för att se hur familjen belönar lojalitet och straffar svek. Medan han talar ser du en gestalt glida in genom den öppna dörren bakom honom. Ett ögonblick senare hörs ett skrik inifrån kyrkan.",
      variants: [
        {
          when: [MARIANNAS_VAN, { type: "flag", key: "boston.salde-marianna" }],
          text: "S:t Leonard har förfallit sedan 1929. Murgrönan är bortriven, och ljusen inne är elektriska utom de tända ljusen vid Marias staty. Marianna bad dig möta henne här, som en vän ber en vän. Du gav samma plats och samma natt till familjen. På trappan står Paul DiCarlo, vänlig och grå, och tackar dig för att du kom. Medan han talar ser du henne glida in genom den öppna dörren bakom honom. Hon ser dig. Hon vet inte än vad du har gjort, och det är det värsta. Ett ögonblick senare hörs ett skrik inifrån kyrkan.",
        },
        {
          when: [MARIANNAS_VAN],
          text: "S:t Leonard har förfallit sedan 1929. Murgrönan är bortriven, och ljusen inne är elektriska utom de tända ljusen vid Marias staty. Marianna bad dig möta henne här, utanför, natten efter domen. I stället står en vänlig man i grå kostym på trappan, Paul DiCarlo, och frågar vad du vill. Medan han talar ser du henne glida in genom den öppna dörren bakom honom, och du förstår att hon inte tänkte möta dig. Hon tänkte döda Andreas. Ett ögonblick senare hörs ett skrik inifrån kyrkan.",
        },
        {
          when: [{ type: "flag", key: "boston.salde-marianna" }],
          text: "S:t Leonard har förfallit sedan 1929. Murgrönan är bortriven, och ljusen inne är elektriska utom de tända ljusen vid Marias staty. Det här är platsen och natten du gav familjen. På trappan står Paul DiCarlo, vänlig och grå, och tackar dig för att du kom. Herr Giovanni väntar inne, säger han. Medan han talar ser du en gestalt glida in genom den öppna dörren bakom honom. Hon kom. Ett ögonblick senare hörs ett skrik inifrån kyrkan.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.marianna-lejd" }],
          text: "Prinsens lejd från 1959 gäller fortfarande, på papper. Familjen har hållit den i tretton år genom att aldrig jaga henne där någon riddare kunde se. Det här är en kyrka i North End. Här ser inga riddare.",
        },
        {
          when: [{ type: "flag", key: "boston.lackte" }],
          text: "Paul DiCarlo vet vem som gav FBI kuvertet. Han säger det inte. Han säger bara att herr Giovanni har sett fram emot att träffa dig.",
        },
        {
          when: [{ type: "flag", key: "boston.teresa-vittnar" }],
          text: "Teresa Powers vittnade i dag, säger Paul, och åklagaren fick sin dom. Han säger det utan bitterhet, som man talar om vädret.",
        },
      ],
      choices: [
        {
          id: "in",
          label: "Gå förbi honom och in.",
          intent: "Se vad som händer, och inte låta en vänlig man i grå kostym hålla dig kvar.",
          outcomes: { auto: { next: "kyrkan" } },
        },
        {
          id: "varna",
          label: "Ropa hennes namn in genom dörren innan du går in.",
          intent: "Varna Marianna, och låta Paul och alla inne höra vems sida du står på.",
          outcomes: {
            auto: {
              next: "kyrkan",
              text: "Ditt rop ekar mellan pelarna. Paul DiCarlo tar ett steg bakåt och lägger handen i kavajen, men han drar inget. Inne i kyrkan blir det tyst en sekund för länge.",
              effects: [
                { type: "flag", key: "boston.ropade-marianna", value: true },
                { type: "legacy", key: "giovanni-4:varnade-marianna-1972" },
              ],
            },
          },
        },
        {
          id: "ljug",
          label: "Säg att du har kommit för att se Andreas belöna sina trogna, precis som han bad.",
          intent: "Låta Paul tro att du är på familjens sida, och komma in utan att någon ser upp.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kyrkan",
              text: "Han ler och håller upp dörren. Ingen vänder sig om när du kommer in. Du står i mörkret längst bak, och det är du som ser först.",
              effects: [{ type: "flag", key: "boston.kom-in-osedd", value: true }],
            },
            failure: {
              next: "kyrkan",
              text: "Han ler och håller upp dörren, och sedan säger han högt, så att det hörs ända fram till altaret, att den gamla gästen har kommit. Alla vet var du står.",
            },
          },
        },
      ],
    },
    kyrkan: {
      id: "kyrkan",
      present: ["Andreas Giovanni", "Stephano Giovanni", "Marianna", "William Halbert"],
      text: "Stephano Giovanni ligger över altaret med bröstet öppnat i ett snett hugg, i dvala och i smärta. Andreas står bakom altaret med en pistol i varje hand och kavajen sönderskuren över axeln. Marianna syns inte. Hon talar från mörkret mellan bänkarna, lugnt: Jag var en flicka innan ni stal mig. Andreas skrattar och säger att hon tänker som en piga från femtonhundratalet. Då öppnas dörren, och åklagaren William Halbert står i den med ett krucifix i en silverkedja. Han trycker Andreas bakåt in i kyrkan med det och låser. Utanför läser en pojkröst latin. Smärtan kommer genom fötterna: kyrkan är helig mark nu, och ingen av de odöda kommer härifrån före gryningen. Andreas ser på dig, och för första gången ser han rädd ut.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-4:talade-med-halbert" }],
          text: "Krucifixet Halbert bär är tvillingen till det han lämnade på kaféet. Han ser dig i dörren och nickar, en gång, som till någon han har bestämt sig för att lita på.",
        },
        {
          when: [{ type: "flag", key: "boston.ropade-marianna" }],
          text: "Hon hörde ditt rop. Hon står inte längre där Andreas siktar; hon har flyttat sig två bänkar närmare dörren, närmare dig.",
        },
        {
          when: [{ type: "flag", key: "boston.kom-in-osedd" }],
          text: "Ingen av dem vet att du står här. Det ger dig en enda sekund, och du vet redan vad du vill göra med den.",
        },
        {
          when: [{ type: "flag", key: "boston.vittnena-skonade" }],
          text: "Två av dem du förhörde i ladan står vid dopfunten. De känner igen dig, och de ser bort, som man ser bort från någon man är skyldig.",
        },
        {
          when: [NORA_GHOUL],
          text: "Längst bak, vid dopfunten, står Nora och två av de andra tjänarna, med Halberts män bakom sig. De fördes hit för att belönas eller straffas. Nu är de instängda med resten.",
        },
        {
          when: [SER_DODA_IV, { type: "flag", key: "boston.reginald" }],
          text: "Kyrkan är full av andar som virvlar som löv i en storm. Någon av dem är Reginald, och han ropar något till dig som du inte hör.",
        },
        {
          when: [SER_DODA_IV, { type: "flag", key: "boston.reginald", value: false }],
          text: "Kyrkan är full av andar som virvlar som löv i en storm. En av dem, en man i sliten hatt, försöker säga något till dig. Du hör det inte genom vinden.",
        },
        {
          when: [MARIANNA_LAMNAD],
          text: "Hennes röst hittar dig i mörkret: Du lämnade mig i en bur en gång. Står du här nu för att se mig dö?",
        },
      ],
      choices: [
        {
          id: "marianna",
          label: "Slåss på Mariannas sida mot Andreas.",
          intent: "Göra slut på Andreas Giovanni, här, med henne.",
          sin: { level: 3, act: "Förintade Andreas Giovanni i S:t Leonards kyrka." },
          outcomes: {
            auto: {
              next: "kyssen",
              sin: { level: 3, act: "Förintade Andreas Giovanni i S:t Leonards kyrka." },
              text: "Det går fort, för Andreas är rädd och ni är två. När han ligger på golvet med båda pistolerna tomma tar han en liten svart kula ur ärmen och kastar den till Marianna. Hon fångar den av ren reflex. Hon skriker. Andarna i kyrkan vänder sig mot henne som en enda storm, och hennes hud börjar lösas upp. Andreas dör skrattande. Marianna faller.",
              effects: [
                { type: "flag", key: "boston.andreas-dod", value: true },
                { type: "legacy", key: "giovanni-4:forintade-andreas" },
                {
                  type: "affected",
                  person: "Andreas Giovanni",
                  key: "boston.andreas-dod",
                  kind: "skada",
                  place: "st-leonard",
                  note: "Andreas Giovanni förintades i S:t Leonards kyrka natten efter domen, av Marianna och en av de gamla.",
                },
              ],
            },
          },
        },
        {
          id: "andreas",
          label: "Slåss på Andreas sida mot Marianna.",
          intent: "Köpa familjens tacksamhet med hennes liv.",
          sin: { level: 3, act: "Hjälpte Andreas Giovanni att förinta Marianna." },
          outcomes: {
            auto: {
              next: "kyssen",
              sin: { level: 3, act: "Hjälpte Andreas Giovanni att förinta Marianna." },
              text: "Hon är fem hundra år gammal och har jagats hela livet, och hon tar mycket av dig innan hon faller. När hon ligger på golvet ser hon på dig, och hennes blick säger ingenting du inte redan vet. Andreas står över henne, nästan i dvala själv, och han ler.",
              effects: [
                { type: "flag", key: "boston.hjalpte-andreas-1972", value: true },
                { type: "legacy", key: "giovanni-4:hjalpte-andreas-mot-marianna" },
                { type: "blood", amount: -3 },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "boston.marianna-dod",
                  kind: "skada",
                  place: "st-leonard",
                  note: "Marianna förintades i S:t Leonards kyrka 1972 av Andreas Giovanni och en av de gamla som hon en gång hade räddat.",
                },
              ],
            },
          },
        },
        {
          id: "tala",
          label: "Tala med henne i mörkret, och be henne gå medan hon kan.",
          intent: "Ge henne en väg ut, eller åtminstone ett sista ord som inte är hat.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kyssen",
              text: "Hon tystnar. Sedan kommer hon fram ur mörkret, och hon är så trött. Hon kan inte gå, säger hon; ingen av er kan, förrän solen går upp, och då är inkvisitionen här. Men hon trycker ett hopvikt papper i din hand, med sin handstil, och säger att det är för Cappadocius, om han någonsin kommer tillbaka. Sedan vänder hon sig mot Andreas. Andreas har en liten svart kula i handen, och han kastar den.",
              effects: [
                { type: "flag", key: "boston.mariannas-ritual", value: true },
                { type: "legacy", key: "giovanni-4:fick-mariannas-ritual" },
              ],
            },
            failure: {
              next: "kyssen",
              text: "Hon svarar inte. Hon är redan i rörelse. När du ser henne igen står hon framför Andreas, och han har en liten svart kula i handen, och han kastar den.",
            },
          },
        },
        {
          id: "levande",
          label: "Gå till de levande vid dopfunten och få ut dem genom sakristian.",
          intent:
            "Rädda familjens tjänare ur en strid som inte är deras, och lämna Marianna och Andreas åt varandra.",
          roll: { pool: ["attributes.wits", "virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "kyssen",
              text: "Smärtan i fötterna är som glödande kol, men du går. Sakristians dörr är låst, och du bryter den. De levande springer ut i natten, rakt förbi Halberts män som inte väntade sig någon den vägen. När du vänder dig om har Andreas en liten svart kula i handen, och han kastar den till Marianna.",
              effects: [
                { type: "flag", key: "boston.fick-ut-de-levande", value: true },
                { type: "legacy", key: "giovanni-4:raddade-tjanarna-i-kyrkan" },
                {
                  type: "affected",
                  person: "Familjens tjänare",
                  key: "boston.tjanarna-1972",
                  kind: "hjalp",
                  place: "st-leonard",
                  note: "Familjens tjänare kom ut genom sakristian i S:t Leonard innan striden och inkvisitionen tog dem.",
                },
              ],
            },
            failure: {
              next: "kyssen",
              text: "Du når dörren, men smärtan tar dig på vägen och du faller på knä. När du ser upp har Andreas en liten svart kula i handen, och han kastar den till Marianna.",
            },
          },
        },
        {
          id: "celerity",
          label: "Var mellan Andreas och Marianna innan han hinner skjuta.",
          intent: "Köpa ett ögonblick åt henne, och betala med din egen kropp.",
          requires: [{ type: "trait", ref: "disciplines.celerity", min: 1 }],
          roll: { pool: ["attributes.dexterity", "disciplines.celerity"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kyssen",
              text: "Du är där. Kulan tar dig i axeln i stället för henne, och den gör ont på ett sätt du hade glömt. Marianna ser på dig, en enda gång, som hon såg på dig vid middagen för fem hundra år sedan.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kyrkan-kyrkan-celerity" },
              ],
            },
            failure: {
              next: "kyssen",
              text: "Du är snabb, men han har väntat på henne i fyrtio år. Kulan tar henne innan du är framme. Du fångar henne när hon faller.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
      ],
    },
    kyssen: {
      id: "kyssen",
      present: ["Marianna"],
      text: "Marianna ligger på golvet framför altaret och löses upp, långsamt, som socker i vatten. Hon är inte död än. Hon ser på dig och viskar något om att barnet alltid ska resa sig mot sin skapare. Bredvid henne ligger en av familjens unga tjänare, en pojke som heter Danny Russo, med en kula i bröstet från Andreas pistol. Han andas fortfarande. Marianna ser på honom.",
      variants: [
        {
          when: [NORA_GHOUL],
          text: "Marianna ligger på golvet framför altaret och löses upp, långsamt, som socker i vatten. Hon är inte död än. Hon ser på dig och viskar något om att barnet alltid ska resa sig mot sin skapare. Bredvid henne ligger en av familjens unga tjänare, en pojke som heter Danny Russo, med en kula i bröstet. Och vid dopfunten ligger Nora, träffad av samma salva. Hon andas fortfarande, svagt. Marianna har kraft kvar för en av dem. Hon ser på pojken bredvid sig, och sedan på dig.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.brot-banden-1972" }],
          text: "En av dem som drack ditt blod i ladan kniper ihop munnen och kryper fram över golvet till dig. Han är din nu, inte Andreas, och han vill inte dö i en kyrka.",
        },
      ],
      choices: [
        {
          id: "nora",
          label: "Bär Nora till Marianna.",
          intent: "Låta Marianna ge henne det enda som kan rädda henne nu.",
          requires: [NORA_GHOUL],
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger henne bredvid Marianna. Marianna drar henne till sig och kysser henne, och kyssen är stilla och mild, som från en flicka som har levt i fem hundra år utan att låta sig älska någon annan än Gud. Ett vitt ljus väller upp ur golvet och {om:boston.andreas-dod|släcker vartenda ljus i kyrkan|kastar Andreas bakåt}, och när det lägger sig är Marianna borta. Nora ligger kvar och skakar i förvandlingens smärta. Hon är Mariannas sista barn, och blodet i henne är äldre än något i familjen i Boston. Utanför tror inkvisitionen att den har sett ett mirakel, och den går hem.",
              effects: [
                { type: "flag", key: "boston.akt3", value: true },
                { type: "flag", key: "boston.nora-mariannas-barn", value: true },
                { type: "legacy", key: "giovanni-4:marianna-dog" },
                { type: "legacy", key: "giovanni-4:nora-blev-mariannas-barn" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "hand",
          label: "Håll hennes hand tills det är över.",
          intent: "Låta henne inte dö ensam, efter fem hundra år ensam.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hennes hand är kall och lätt som papper. Hon drar till sig den döende tjänaren med den andra handen och kysser honom, milt, och ett vitt ljus väller upp ur golvet och {om:boston.andreas-dod|släcker vartenda ljus i kyrkan|kastar Andreas bakåt}. När det lägger sig håller du ingenting. Tjänaren ligger och skakar i förvandlingens smärta, Mariannas sista barn. Utanför tror inkvisitionen att den har sett ett mirakel, och den går hem.",
              effects: [
                { type: "flag", key: "boston.akt3", value: true },
                { type: "flag", key: "boston.holl-mariannas-hand", value: true },
                { type: "legacy", key: "giovanni-4:marianna-dog" },
                { type: "legacy", key: "giovanni-4:holl-mariannas-hand" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "papperen",
          label: "Fråga henne vad hon vet om Cappadocius, medan hon kan svara.",
          intent: "Ta vara på det hon har lärt sig i fem hundra år, innan det försvinner med henne.",
          roll: { pool: ["attributes.wits", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon förstår frågan. Hon säger tre meningar, och de handlar om en ritual, en fjättra och en röst. Du skriver dem i minnet. Sedan drar hon till sig den döende tjänaren och kysser honom, och det vita ljuset väller upp ur golvet. När det lägger sig är hon borta, och tjänaren skakar i förvandlingens smärta, hennes sista barn.",
              effects: [
                { type: "flag", key: "boston.akt3", value: true },
                { type: "flag", key: "boston.mariannas-ritual", value: true },
                { type: "legacy", key: "giovanni-4:marianna-dog" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Hon har inte kraft att svara. Hon drar till sig den döende tjänaren och kysser honom, och det vita ljuset väller upp ur golvet. När det lägger sig är hon borta, och tjänaren skakar i förvandlingens smärta, hennes sista barn.",
              effects: [
                { type: "flag", key: "boston.akt3", value: true },
                { type: "legacy", key: "giovanni-4:marianna-dog" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Vänd dig bort och vänta på gryningen vid väggen.",
          intent: "Inte se det. Du har sett nog av hennes död i fem hundra år av drömmar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du hör det ändå: en kyss, en suck, och sedan ett ljus så vitt att det syns genom dina slutna ögonlock. När du ser upp är hon borta. En av familjens unga tjänare skakar på golvet, förvandlad. Utanför tror inkvisitionen att den har sett ett mirakel, och den går hem. Du går ut i gryningens första grå och hinner precis.",
              effects: [
                { type: "flag", key: "boston.akt3", value: true },
                { type: "legacy", key: "giovanni-4:marianna-dog" },
                { type: "legacy", key: "giovanni-4:vande-sig-bort" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
