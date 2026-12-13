/**
 * Giovannikrönikan, del III, bok två, slutet (G10). Eldhovet är Setiternas hov under öknen, helgat åt Set och åt
 * fördärvet. Där prövas rollen i nätter: en fest med kryddat blod i guldbägare, ett schackparti med dömda slavar som
 * pjäser, och Duat, de dödas land, där hjärtat vägs mot en fjäder. Det som vinns är Marianna och rätten att gå till
 * Lasarus grav. Fördärvet följer med som arv (giovanni-3:fordarv), och del IV läser det.
 *
 * I graven ligger inte Lasarus utan Claudius Giovanni, dödad av sin egen far. Hans blod står i fyra skålar. Under
 * fresken av Kappadocius död finns en trappa till en sprucken stentavla: Anexhexeton, gudomens allvetande. Alexei
 * vill ha den. Marianna vill att ingen ska ha den. Del III slutar här, och arvet med prefixet giovanni-3: förseglas.
 *
 * Duats tortyrkammare skildras: dörrarna längs gången, fången som dömdes för ett leende och Alexeis bord. Prövningen
 * är fortfarande vågen, men rollen får se vad som väntar den som väger fel.
 */
import type { Effect, Story } from "../../../rules-engine/src/index.ts";
import { NY_AELDSTE, SABBAT } from "./viktoria-gemensamt.ts";

const fordarv: Effect = { type: "legacy", key: "giovanni-3:fordarv" };

export const ELDHOVET: Story = {
  id: "eldhovet",
  version: 1,
  era: "1848",
  locked: true,
  title: "Eldhovet",
  teaser: "Setiternas hov under öknen. Allt går att vinna, och allt har ett pris.",
  type: "personal",
  register: "court",
  area: "egypten",
  themes: ["violence", "torture", "body_horror"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.luxor" },
    { type: "flag", key: "viktoria.eldhovet", value: false },
    { type: "flag", key: "viktoria.bakdorren", value: false },
  ],
  entry: "tronsalen",
  nodes: {
    tronsalen: {
      id: "tronsalen",
      present: ["Sobek", "Neferu", "Rosaura Rossellini", "Baldesar Rossellini", "Marianna"],
      text: "Gången slutar i en väldig sal huggen ur sandsten. Sex statyer av män och kvinnor med ormar lindade om sig bär taket, och deras ansikten är i extas eller plåga. Taket är täckt av snidade ormar, och riktiga ormar slingrar sig över golvet. Mitt i salen brinner en eld i en grop med en spöklikt grön låga som luktar berusande. Bakom den står en tron under en kobra av sten med utspänd nacke. Framför tronen står en skallig man i grön och guld visirsdräkt: Sobek. På tronen sitter Neferu. Hennes ansikte har ingen ålder, hennes ögon är äldre än pyramiderna, och hennes skönhet letar sig in i tankarna som ett ljud. Längs väggarna står fler än trettio vakter och slavar. Rossellinisyskonen står på andra sidan elden. Och i en järnbur vid tronens fot sitter Marianna och ser på dig med bitter ironi: hon är priset.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-3:tagen-till-eldhovet" }],
          text: "Du vaknar i en väldig sal huggen ur sandsten när någon tar av dig huvan. Sex statyer av män och kvinnor med ormar lindade om sig bär taket, och riktiga ormar slingrar sig över golvet. Mitt i salen brinner en grön eld. Bakom den står en tron under en kobra av sten. Framför tronen står en skallig man i grön och guld visirsdräkt: Sobek. På tronen sitter Neferu, med ett ansikte utan ålder och ögon äldre än pyramiderna. Rossellinisyskonen står på andra sidan elden, fria. Du är det inte. Och i en järnbur vid tronens fot sitter Marianna och ser på dig med bitter ironi: hon är priset.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.marianna-villkor" }],
          text: "Sobek nickar mot buren innan han säger något annat. Villkoret är godtaget, säger han. Marianna får tala med dig, fritt, så länge hon vill. Han hatar det.",
        },
      ],
      choices: [
        {
          id: "proven",
          label: "Lyssna på reglerna.",
          intent: "Förstå vad som vinns, och vad det kostar.",
          outcomes: {
            auto: {
              next: "forsta",
              text: "Sobek förklarar. Den som kom frivilligt får gå när hon vill. Den som stannar prövas, natt för natt, och den som vinner får det hon bad om: Marianna, kunskap om Lasarus grav, rätten att gräva där. Den som vägrar ett prov förlorar det provet. Rossellini tävlar om samma pris. Den första natten är förberedelse, enligt Sets sed. Han ler. Det finns inget pris för den.",
            },
          },
        },
        {
          id: "marianna",
          label: "Gå fram till buren och tala med Marianna.",
          intent: "Höra vad hon vet innan något annat händer.",
          outcomes: {
            auto: {
              next: "forsta",
              text: "Vakterna låter dig. Hon talar lågt och snabbt. Hon tog papper om Lasarus från en trollkarl i Barcelona 1847. Hon skrev brevet. Ambrogino jagade henne ut ur London innan ni kunde mötas, och i Kairo dödade Ghiberti hennes följeslagare. Hon hämnades och flydde till Luxor, och Setiterna tog henne. Lasarus levde i århundraden i ett koptiskt kloster på mark som Setiterna gör anspråk på, säger hon. Han kom tillbaka dit nyligen. Hon drömde det: en svart fågel med as i näbben som flög till klostret. Lita inte på dem, säger hon. Inte på någon av dem.",
              effects: [
                { type: "flag", key: "viktoria.talade-med-marianna", value: true },
                { type: "legacy", key: "giovanni-3:talade-med-marianna-i-buren" },
              ],
            },
          },
        },
      ],
    },
    forsta: {
      id: "forsta",
      text: "Gästrummen är byggda för att man ska glömma att de är en fängelsecell: våningar av sandsten kring en sal med en guldstaty av en man med schakalhuvud, eldar i skålar och en källa som luktar myrra. Ormar glider in och ut genom hål i väggarna, och ingen här bryr sig om dem. Hieroglyferna på väggarna berättar om offer. En slav kommer in utan att lyfta blicken. Hans rygg är full av ärr, gamla och nya, och han bär blod i en guldbägare. Det är varmt. Det har en kryddig eftersmak, och du vet att det tappades ur någon för en timme sedan.",
      notices: [
        {
          when: [{ type: "trait", ref: "disciplines.thaumaturgy", min: 3 }],
          text: "Hieroglyferna är inte utsmyckning. De är en ritual, och den verkar på den som bor här. Den böjer viljan, sakta, natt för natt.",
        },
      ],
      choices: [
        {
          id: "dricka",
          label: "Drick ur guldbägaren.",
          intent: "Hålla kraften uppe inför proven.",
          outcomes: {
            auto: {
              next: "schacket",
              text: "Det är det bästa blodet du har druckit på år. Det stannar i dig som värme, och under värmen finns något annat, som en tanke som någon annan har tänkt.",
              effects: [{ type: "blood", amount: 5 }, fordarv],
            },
          },
        },
        {
          id: "avsta",
          label: "Låt bägaren stå.",
          intent: "Inte ta emot något här som du inte vet vad det är.",
          roll: { pool: ["attributes.stamina", "virtues.self_control"], difficulty: 7 },
          outcomes: {
            success: {
              next: "schacket",
              text: "Hungern sitter i dig hela natten. Du låter den sitta. Slaven bär ut bägaren igen när det ljusnar ovanför jorden, och han ser för första gången upp, som om han är förvånad.",
              effects: [{ type: "legacy", key: "giovanni-3:avstod-eldhovets-blod" }],
            },
            failure: {
              next: "schacket",
              text: "Hungern sitter i dig hela natten, och mot gryningen står du med bägaren i handen utan att minnas att du tog den. Du ställer ner den. Det kostar mer än du trodde att du hade.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
        {
          id: "spilla",
          label: "Häll ut bägaren vid statyns fötter, som ett offer åt guden och inte åt värden.",
          intent: "Avböja gästfriheten utan att förolämpa guden, och se om värden förstår skillnaden.",
          roll: { pool: ["attributes.wits", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "schacket",
              text: "Blodet rinner ner över schakalens fötter och in i en ränna du inte hade sett. Slaven stelnar, och sedan bugar han, djupare än förut. När Sobek senare hälsar på dig vet han redan vad du gjorde, och han kallar dig en gäst som förstår hus.",
              effects: [{ type: "legacy", key: "giovanni-3:offrade-eldhovets-blod" }],
            },
            failure: {
              next: "schacket",
              text: "Blodet rinner ner över golvet, och slaven ser på det som på en förolämpning han inte vågar säga högt. Hungern sitter i dig resten av natten.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-3:spillde-eldhovets-blod" },
              ],
            },
          },
        },
      ],
    },
    schacket: {
      id: "schacket",
      present: ["Sobek", "Rosaura Rossellini"],
      text: "En slav hämtar dig till en fyrkantig teater med läktare och en låg scen av röd sten, delad i sextiofyra rutor. Trettiotvå trasiga slavar står i rädda rader. De flesta ser egyptiska ut, två är européer. Var och en bär en fetisch som säger vilken pjäs hon är, och var och en har en kort dolk. Sobek ler. Ni i Camarillan är ju kända taktiker, säger han. De här stackarna har stulit från oss eller skändat våra tempel, och de är dömda till döden. Ni ska hjälpa till att verkställa domen. Den pjäs som tas dör.",
      variants: [
        {
          when: [SABBAT],
          text: "En slav hämtar dig till en fyrkantig teater med läktare och en låg scen av röd sten, delad i sextiofyra rutor. Trettiotvå trasiga slavar står i rädda rader, med fetischer som säger vilken pjäs de är och korta dolkar i händerna. Sobek ler. Ni i Sabbat ryggar ju inte för sådant här, säger han. De här stackarna är dömda till döden. Ni ska hjälpa till att verkställa domen. Den pjäs som tas dör.",
        },
      ],
      choices: [
        {
          id: "spela",
          label: "Sätt dig och spela.",
          intent: "Vinna provet, och priset.",
          sin: {
            level: 4,
            act: "Spelade schack med dömda människor som pjäser, där varje tagen pjäs dödades.",
          },
          roll: { pool: ["attributes.intelligence", "attributes.wits"], difficulty: 7 },
          outcomes: {
            success: {
              next: "duat",
              sin: {
                level: 4,
                act: "Spelade schack med dömda människor som pjäser, där varje tagen pjäs dödades.",
              },
              text: "Du spelar som du har levt: tålmodigt, och med offer där offer behövs. Varje gång en pjäs tas ser du den dö. Sobek förlorar i trettioförsta draget. De som står kvar på brädet får leva, säger han, och han håller det.",
              effects: [
                { type: "flag", key: "viktoria.vann-schacket", value: true },
                fordarv,
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet i Eldhovet dog en efter en när deras pjäs togs. De som stod kvar fick leva.",
                },
              ],
            },
            failure: {
              next: "duat",
              sin: {
                level: 4,
                act: "Spelade schack med dömda människor som pjäser, där varje tagen pjäs dödades.",
              },
              text: "Sobek är bättre. Han tar dina pjäser en efter en och ser på dig varje gång någon dör. När det är över står bara hans pjäser kvar.",
              effects: [
                fordarv,
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet i Eldhovet dog när deras pjäs togs, i ett parti som Sobek vann.",
                },
              ],
            },
          },
        },
        {
          id: "pjasen",
          label: "Spela, men för att vinna friheten åt en namngiven pjäs: den unge européen på kungens ruta.",
          intent: "Rädda en, och veta vilka andra du sätter i fara för det.",
          sin: {
            level: 4,
            act: "Spelade schack med dömda människor som pjäser, för att vinna en av dem fri.",
          },
          roll: { pool: ["attributes.intelligence", "attributes.wits"], difficulty: 6 },
          outcomes: {
            success: {
              next: "duat",
              sin: {
                level: 4,
                act: "Spelade schack med dömda människor som pjäser, för att vinna en av dem fri.",
              },
              text: "Han heter Edmund, säger han när du frågar, och han kan schack. Han viskar drag till dig mellan raderna, och han vet att varje drag han ger dig kostar någon annan. Ni vinner. Edmund går fri, och han vet vad det kostade. Han kommer att kräva en del av det du vann.",
              effects: [
                { type: "flag", key: "viktoria.vann-schacket", value: true },
                { type: "legacy", key: "giovanni-3:vann-edmund-fri" },
                fordarv,
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet dog när deras pjäs togs, i ett parti som spelades för att en av dem, Edmund, skulle gå fri.",
                },
              ],
            },
            failure: {
              next: "duat",
              sin: {
                level: 4,
                act: "Spelade schack med dömda människor som pjäser, för att vinna en av dem fri.",
              },
              text: "Ni förlorar. Edmund är den sista pjäsen som tas.",
              effects: [
                fordarv,
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet dog i ett parti som spelades för att en av dem skulle gå fri, och som förlorades.",
                },
              ],
            },
          },
        },
        {
          id: "insats",
          label: "Vägra spela, och erbjud dig själv som insats i stället: ett förhör, inför hovet.",
          intent: "Köpa fångarnas liv med din egen utsatthet.",
          roll: { pool: ["virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "duat",
              text: "Sobek tycker om det. Fångarna leds ut levande, och du sitter i en stol mitt på brädet medan hovet frågar. Du svarar på allt, utom en sak. Det de fick veta om dig vet de nu. Det du inte sa vet de att du inte sa.",
              effects: [
                { type: "legacy", key: "giovanni-3:forhordes-for-fangarnas-skull" },
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "hjalp",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet leddes ut levande, för att en gäst satte sig själv i förhör i deras ställe.",
                },
              ],
            },
            failure: {
              next: "duat",
              text: "Sobek tar emot erbjudandet och förhör dig, länge. Du säger mer än du ville. Fångarna leds ut, och du får aldrig veta om de fick leva.",
              effects: [{ type: "legacy", key: "giovanni-3:forhordes-for-fangarnas-skull" }, fordarv],
            },
          },
        },
        {
          id: "vagra",
          label: "Res dig och säg att du inte spelar med människors liv.",
          intent: "Inte bli bödel för Setiterna, vad det än kostar.",
          outcomes: {
            auto: {
              next: "duat",
              text: "Sobek gör ett storsint motbud: de som överlever partiet får leva. Du säger nej igen. Han väser och förbannar dig för dina falska anspråk på mänsklighet och hånar dig med priset du just gav upp. Slavarna leds ut. Du får aldrig veta vad som hände dem.",
              effects: [{ type: "legacy", key: "giovanni-3:vagrade-schacket" }],
            },
          },
        },
        {
          id: "rosaura",
          label: "Låt Rosaura spela i ditt ställe, som hon erbjuder.",
          intent: "Låta någon annan smutsa händerna.",
          sin: { level: 5, act: "Lät Rosaura Rossellini spela schack med dömda människor i sitt ställe." },
          outcomes: {
            auto: {
              next: "duat",
              text: "Hon spelar bra och kallt. Hon vinner. Men hon har ställt ett villkor: vinsten är frihet för henne och hennes bror, inte för dig. Hon tackar dig med ett leende när hon går.",
              effects: [
                { type: "flag", key: "viktoria.rossellini-fria", value: true },
                {
                  type: "affected",
                  person: "Slavarna i Eldhovet",
                  key: "viktoria.schacket",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Slavarna på schackbrädet i Eldhovet dog i ett parti som Rosaura Rossellini spelade och vann.",
                },
              ],
            },
          },
        },
        {
          id: "auspex",
          label: "Läs Sobeks nästa drag i hans händer innan han gör det.",
          intent: "Vinna partiet med något annat än schack.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.wits", "disciplines.auspex"], difficulty: 8 },
          outcomes: {
            success: {
              next: "duat",
              text: "Hans händer vet vad han vill innan han vet det själv. Du ser den vita löparen innan han rör den, och du har redan svaret. Han ser på dig med något som liknar respekt, och med något som liknar oro.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:eldhovet-schacket-auspex" },
              ],
            },
            failure: {
              next: "duat",
              text: "Hans händer vet vad han vill, men han vet att du ser. Han flyttar en annan pjäs än den han tänkte, och du förlorar ett torn. Neferu skrattar på sin tron.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    duat: {
      id: "duat",
      present: ["Alexei"],
      text: "Den fjärde natten tar de dig ner i Duat, de dödas land, som Setiterna har byggt under sitt hov. Det är Alexeis rike. Det finns dörrar längs gången, en del med galler. Bakom ett av dem hänger en man i en ställning som drar honom isär en tum i taget, och en skrivare sitter bredvid och för protokoll över vad han säger. I en kista med lufthål ligger en ung tempelslav som dömdes till en månads plåga och sedan döden, för att han log i Sobeks närvaro. Han log inte. Han hade ont i en tand. Allt luktar järn och myrra, och flugorna här nere är stora som tummar. Gången slutar i ett runt rum av grovhuggen sten. Från taket hänger en väldig våg. I den ena skålen ligger en stor vit fjäder. Den andra skålen är tom och väntar på dig. Det är Maats våg, säger Alexei. Hjärtat vägs mot sanningen. Den som är tyngre faller.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.rossellini-fria", value: false }],
          text: "Den fjärde natten tar de dig ner i Duat, de dödas land, som Setiterna har byggt under sitt hov. Det är Alexeis rike. Baldesar Rossellini har redan kastats hit av Sobek, för att han förolämpade hovet; du hör hans röst bakom en av dörrarna, och du väljer att inte tänka på vad den gör. Gången slutar i ett runt rum med en väldig våg som hänger från taket. I den ena skålen ligger en stor vit fjäder. Den andra skålen är tom och väntar på dig. Det är Maats våg, säger Alexei. Hjärtat vägs mot sanningen.",
        },
      ],
      choices: [
        {
          id: "vagen",
          label: "Kliv upp i den tomma skålen.",
          intent: "Låta ditt hjärta vägas, och stå för det.",
          roll: { pool: ["virtues.conscience", "virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "priset",
              text: "Skålen sjunker, och stannar. Fjädern väger lika mycket som du, eller du lika lite som den. Alexei ser på vågen länge, med en vetenskapsmans intresse. Han hade inte väntat sig det, säger han, av någon som har levt så länge.",
              effects: [{ type: "legacy", key: "giovanni-3:hjartat-vagde-lika" }],
            },
            failure: {
              next: "priset",
              text: "Skålen sjunker till golvet, och golvet ger efter. Du vaknar fastspänd på ett bord av sten, och Alexei arbetar med dig som en bildhuggare arbetar med marmor. Han formar inte för att skada. Han formar för att se: en revben som böjs utåt, huden över bröstet som dras isär och läggs tillbaka, ditt ansikte som han tar av och sätter på igen, lite fel. Han förklarar hela tiden vad han gör, vänligt, som en lärare. Mot gryningen lägger han tillbaka allt där det satt. Det mesta. När du vaknar nästa natt sitter han bredvid dig och antecknar. Du klarade provet, säger han. Ingen sa att man klarar det genom att väga lätt.",
              effects: [fordarv, { type: "blood", amount: -3 }],
            },
          },
        },
        {
          id: "avtal",
          label: "Föreslå Alexei ett avtal i stället: din hjälp med graven, mot att slippa vågen.",
          intent: "Köpa dig förbi provet med en skuld.",
          risk: "En Tzimisce glömmer inte ett avtal, och han tolkar det själv.",
          outcomes: {
            auto: {
              next: "priset",
              text: "Han ler som en man som har fått det han ville ha utan att be om det. Ni är överens: när du går till graven går han med. Han ska få se det som finns där. Sedan tar han dig tillbaka upp, förbi dörrarna, och du hör inget bakom dem den här gången.",
              effects: [
                { type: "flag", key: "viktoria.alexei-avtal", value: true },
                { type: "legacy", key: "giovanni-3:avtal-med-alexei" },
              ],
            },
          },
        },
        {
          id: "slaven",
          label: "Stanna vid kistan och lägg handen på locket.",
          intent: "Göra något för pojken som log, fast det inte ändrar någonting för dig själv.",
          requires: [{ type: "flag", key: "viktoria.trostade-slaven", value: false }],
          outcomes: {
            auto: {
              next: "duat",
              text: "Han hör dig och slutar andas av rädsla. Du talar till honom genom lufthålen, länge, om vad som helst: floden, en stad där ingen behöver le på rätt sätt. Alexei låter dig hålla på. När du reser dig säger han att pojken nu kommer att vara rädd för vänlighet också, resten av den månad han har kvar. Det är det mest intressanta du har gjort hittills, säger han.",
              effects: [
                { type: "flag", key: "viktoria.trostade-slaven", value: true },
                { type: "legacy", key: "giovanni-3:trostade-tempelslaven" },
              ],
            },
          },
        },
      ],
    },
    priset: {
      id: "priset",
      present: ["Sobek", "Neferu", "Marianna"],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.vann-schacket" }],
          text: "Sobek nämner schackpartiet först, och han säger det med respekt. Hovet minns den som slog honom.",
        },
      ],
      text: "Den femte natten står du i tronsalen igen. Sobek räknar upp vad du har gjort, inför hela hovet, som en köpman räknar en affär. Tre järnkistor med guld bärs in och ställs vid dina fötter, med löfte om mer om du stannar en natt till. Neferu ser på dig från tronen. Du har vunnit ditt pris, säger Sobek. Men du är kanske inte närmare ditt mål än när du kom.",
      choices: [
        {
          id: "marianna",
          label: "Kräv Marianna, och rätten att gå till graven.",
          intent: "Ta det du kom för, och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Buren öppnas. Marianna kliver ut och ställer sig bredvid dig utan ett ord. Sobek bugar sig. Ni leds upp genom gångarna med huvor över huvudet, och järndörren slår igen bakom er. Guldet ligger kvar i salen. Ingen av er vänder sig om.",
              effects: [
                { type: "flag", key: "viktoria.eldhovet", value: true },
                { type: "flag", key: "viktoria.marianna-fri", value: true },
                { type: "legacy", key: "giovanni-3:befriade-marianna" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "viktoria.marianna-fri",
                  kind: "hjalp",
                  place: "eldhovet",
                  note: "Marianna fick kliva ut ur Setiternas bur i Eldhovet, och gick ut genom järndörren bredvid den som vann henne.",
                },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du gick genom öknen med Marianna till en korsformad kulle där inga andar finns.",
                },
              ],
            },
          },
        },
        {
          id: "guldet",
          label: "Ta guldet, och lämna Marianna där hon är.",
          intent: "Inte lämna något bord odukat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Marianna ser på dig när kistorna lastas på kamelerna, och hon säger ingenting. Guldet är tungt. Det tar två nätter längre att komma fram, och varje gryning gräver ni ner er i sanden bredvid det. Setiterna ler när ni går. De har fått det de ville.",
              effects: [
                { type: "flag", key: "viktoria.eldhovet", value: true },
                { type: "flag", key: "viktoria.marianna-fri", value: true },
                { type: "legacy", key: "giovanni-3:tog-setiternas-guld" },
                fordarv,
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du gick genom öknen med Marianna och tre kistor guld till en korsformad kulle där inga andar finns.",
                },
              ],
            },
          },
        },
        {
          id: "ensam",
          label: "Lämna Marianna i buren. Kunskapen räcker.",
          intent: "Inte ta med någon som Giovanni jagar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Marianna säger ingenting när du går. Hon ser bara på dig, och sedan bort. Sobek ler och ger dig en karta. Rosaura Rossellini köper henne nästa natt, hör du senare, för ett pris du aldrig får veta.",
              effects: [
                { type: "flag", key: "viktoria.eldhovet", value: true },
                { type: "legacy", key: "giovanni-3:lamnade-marianna-i-buren" },
                fordarv,
                {
                  type: "affected",
                  person: "Marianna",
                  key: "viktoria.marianna-buren",
                  kind: "skada",
                  place: "eldhovet",
                  note: "Marianna lämnades kvar i Setiternas bur när den som kunde ha vunnit henne gick.",
                },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du gick genom öknen ensam till en korsformad kulle där inga andar finns.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

const slutet = (extra: readonly Effect[]): Effect[] => [
  ...extra,
  { type: "flag", key: "viktoria.del3-slut", value: true },
  { type: "legacy", key: "giovanni-3:del-iii-slut" },
  { type: "legacy_seal", part: 3 },
  { type: "release" },
];

export const LASARUS_GRAV: Story = {
  id: "lasarus-grav",
  version: 1,
  era: "1848",
  locked: true,
  title: "Lasarus grav",
  teaser: "En korsformad kulle på en slätt där inga andar finns.",
  type: "personal",
  register: "private",
  area: "egypten",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "flag", key: "viktoria.eldhovet" },
        { type: "flag", key: "viktoria.bakdorren" },
      ],
    },
    { type: "flag", key: "viktoria.del3-slut", value: false },
  ],
  entry: "slatten",
  nodes: {
    slatten: {
      id: "slatten",
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.talade-med-marianna" }],
          text: "Det Marianna sa i buren stämmer: ett koptiskt kloster på mark som Setiterna gör anspråk på. Det här är det.",
        },
      ],
      text: "Sex timmars marsch genom hård öken. Sanddyner utan ett enda hus, sedan en klippig platå som ser ut som om något förstört den för länge sedan. Det blir så tyst att dina egna steg låter avlägsna. Sedan en vid, platt, rund slätt, fri från bråte som om den sparats: ett öga i stormen. Luften är laddad. Mitt på slätten reser sig en enda kulle, korsformad, och på den ligger ruinerna av en koptisk kyrka från niohundratalet. Det finns långa brännmärken i stengolvet, som efter en stor strid. En stor platt sten täcker en trappa ner.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.forst-i-graven" }],
          text: "Du är först. Bakdörren under sanden leder in i den norra korsarmen av en koptisk kyrka från niohundratalet, på en korsformad kulle mitt på en rund slätt där inga andar finns. Det är så tyst att dina egna steg låter avlägsna. Ingen har varit här på sekler. Någonstans bakom dig, i öknen, gräver syskonen Rossellini på fel ställe, och i Eldhovet sitter Marianna i en bur. Du valde det här.",
        },
        {
          when: [{ type: "flag", key: "viktoria.med-rosaura" }],
          text: "Rosaura går bredvid dig, med lampan lågt. Bakdörren under sanden leder in i den norra korsarmen av en koptisk kyrka från niohundratalet, på en korsformad kulle där inga andar finns. Hennes egna andar har stannat utanför; de vill inte in. Hennes bror går sist. Ingen av er vänder ryggen åt den andra.",
        },
        {
          when: [{ type: "flag", key: "viktoria.bakdorren" }],
          text: "Bakom bakdörren är det kallt, som i en källare som aldrig har sett sol. Gången under sanden lutar uppåt och slutar i den norra korsarmen av en koptisk kyrka från niohundratalet, på en korsformad kulle mitt på en rund slätt där inga andar finns. Det är så tyst att dina egna steg låter avlägsna. I golvet framför dig, där tvärskeppet möts, täcker en stor platt sten en trappa ner. Någon har gått här före dig, men det var länge sedan: sanden har hunnit lägga sig i deras fotspår.",
        },
        {
          when: [{ type: "flag", key: "viktoria.marianna-fri" }],
          text: "Marianna går före dig genom öknen. Hon har varit här förut, nästan; hon vet var man gräver ner sig när gryningen kommer. Sex timmar genom hård öken, sedan en klippig platå, och sedan en vid, rund slätt, fri från bråte som ett öga i stormen. Mitt på slätten reser sig en korsformad kulle med ruinerna av en koptisk kyrka från niohundratalet. Långa brännmärken i stengolvet. En stor platt sten täcker en trappa ner. Marianna lägger handen på den och ser på dig.",
        },
      ],
      choices: [
        {
          id: "lyfta",
          label: "Lyft stenen och gå ner.",
          intent: "Se vad Camden ville att någon skulle se.",
          outcomes: { auto: { next: "kyrkan" } },
        },
      ],
    },
    kyrkan: {
      id: "kyrkan",
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.ritade-kartan" }],
          text: "Du känner igen allt från stjärnkartan: pelarna, trappan i hörnet och tvärskeppet. Du vet vart du ska gå innan du har tänt lyktan.",
        },
      ],
      text: "En brant trappa slingrar sig ner i mörkret, till ett väldigt komplex fullt av pelare som en skog. Det är kyrkan på Camdens karta. Mosaiker längs väggarna visar bibliska scener inom arabiska bårder, och ingenting verkar ha rörts på sekler. I sidorummen står två tomma sarkofager, ett litet tempel med målade glasfönster och ruttnande gobelänger, och ett rum med tomma bokhyllor och möbler från elvahundratalet. I änden av tvärskeppet, där kartan lyste starkast, sitter en mosaik av Apokalypsens fyra ryttare.",
      choices: [
        {
          id: "ogonen",
          label: "Sök i mosaiken, där ljuset var.",
          intent: "Hitta det Camden pekade på.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kupolen",
              text: "Två stenar i ögonen på en av ryttarna sitter inte riktigt som de andra. Du trycker, och det klingar i hela kyrkan. Stenarna glider åt sidan.",
            },
            failure: {
              next: "kupolen",
              text: "Du hittar ingenting. Till slut slår du in muren. Det dånar i hela kyrkan, och bakom stenarna finns en öppning.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    kupolen: {
      id: "kupolen",
      text: "Bakom väggen ligger ett stort runt rum. Kupolen i taket är en fresk av Kappadocius död, förbluffande exakt: Augustus Giovanni med munnen över guden som ville bli Gud, och runt dem några skrämda gestalter. De liknar dig och dem som var med dig den natten. Väggarna är täckta av taumaturgiska formler och kaldeisk skrift. Det luktar kardborre och örter. Mitt i rummet står en stenbår med en uttorkad kropp, naken och tatuerad med en spiral. Fem dopfuntar står runt den. Fyra är fulla av tjockt svart blod. Ovanför kroppen står en alkemisk destillationsapparat av glas och brons, som en spindel. Kroppens ansikte är krossat och skallen kluven, och i den finns ett torrt svart pulver. Du känner knappt igen honom. Det är er vänlige värd från herresätet. Claudius Giovanni.",
      variants: [
        {
          when: [NY_AELDSTE],
          text: "Bakom väggen ligger ett stort runt rum. Kupolen i taket är en fresk av Kappadocius död: Augustus Giovanni med munnen över guden som ville bli Gud, och runt dem några skrämda främlingar. Väggarna är täckta av taumaturgiska formler och kaldeisk skrift. Mitt i rummet står en stenbår med en uttorkad kropp, naken och tatuerad med en spiral. Fem dopfuntar står runt den. Fyra är fulla av tjockt svart blod. Ovanför kroppen står en alkemisk destillationsapparat av glas och brons, som en spindel. Kroppens ansikte är krossat. Marianna säger namnet åt dig: Claudius Giovanni, Augustus son. Inte Lasarus.",
        },
      ],
      notices: [
        {
          when: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          text: "Du rör vid båren och ser hans sista ögonblick: hans fars rasande ansikte när Augustus krossar hans skalle. Och sedan en gestalt i kåpa som tålmodigt tatuerar den döda kroppen, natt efter natt. Ansiktet under kåpan är magert som svält, och det är samma ansikte som i Durga Syns dröm.",
        },
      ],
      choices: [
        {
          id: "rora",
          label: "Rör vid kroppen.",
          intent: "Se om något av honom är kvar.",
          outcomes: {
            auto: {
              next: "trappan",
              text: "De trasiga tänderna skallrar. Ur kroppen kommer ett raspande skrik, högt som en härs, och sedan faller den ihop till damm på båren. Det är tyst. Blodet i skålarna rör sig inte.",
              effects: [{ type: "legacy", key: "giovanni-3:rorde-vid-claudius" }],
            },
          },
        },
        {
          id: "leta",
          label: "Låt honom ligga, och leta efter fler rum.",
          intent: "Hitta det Camden egentligen gömde.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 8 },
          outcomes: {
            success: {
              next: "trappan",
              text: "En sten i golvet rakt under Kappadocius i fresken ligger en aning lägre än de andra. Du trycker, och den reser sig med ett malande ljud.",
            },
            failure: {
              next: "trappan",
              text: "Du letar tills du nästan ger upp. {om:viktoria.marianna-fri|Det är Marianna som hittar den, med handflatan platt mot golvet som om hon lyssnade|Till slut är det något i dig som minns fresken bättre än ögonen gör}: en sten i golvet rakt under Kappadocius. Den reser sig med ett malande ljud.",
            },
          },
        },
      ],
    },
    trappan: {
      id: "trappan",
      present: ["Alexei", "Marianna"],
      text: "En brant trappa genom fast berg, bara plats för en i taget. Längst ner ett mycket litet kubiskt rum med en upphöjd stenplatta. På plattan ligger en sprucken stentavla med talmystik och kaldeiska ord huggna i ytan. Den som kan taumaturgi förstår vad det är: Anexhexeton, gudomens allvetande. Den del av Sargonfragmentet som Mallotte aldrig läste innan elden tog honom. När du kommer upp står Alexei i den runda salen och ser på dig med ett vetenskapsmans ögon. Han vill ha tavlan. Han erbjuder en allians i utbyte, och han menar det: en Tzimisce av hans storlek är en vän i hela Europa. Han tar den med våld om han måste.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.alexei-avtal" }],
          text: "En brant trappa genom fast berg. Längst ner ett litet kubiskt rum med en sprucken stentavla full av talmystik och kaldeiska ord: Anexhexeton, gudomens allvetande, den del av Sargonfragmentet som Mallotte aldrig läste. När du kommer upp står Alexei i den runda salen. Du lovade honom att han skulle få se det som fanns här. Han frågar inte om du tänker bryta det. Han frågar om du har förstått att han tänker ta det.",
        },
      ],
      choices: [
        {
          id: "krossa",
          label: "Krossa tavlan mot golvet.",
          intent: "Se till att ingen blir gud av den, inte du heller.",
          outcomes: {
            auto: {
              next: "blodet",
              text: "Den går sönder i tusen bitar. Alexeis vrede är tyst och snabb. Han lägger händerna på dig, och ditt kött rör sig under hans fingrar som lera. När han släpper har ditt ansikte ett drag som inte var där förut, och det går inte att få bort. Sedan går han.",
              effects: [
                { type: "flag", key: "viktoria.tavlan-krossad", value: true },
                { type: "legacy", key: "giovanni-3:krossade-anexhexeton" },
                { type: "legacy", key: "giovanni-3:formad-av-alexei" },
              ],
            },
          },
        },
        {
          id: "marianna",
          label: "Låt Marianna göra det hon har kommit för.",
          intent: "Lämna beslutet till den som har jagats längst för det.",
          requires: [{ type: "flag", key: "viktoria.marianna-fri" }],
          outcomes: {
            auto: {
              next: "blodet",
              text: "Hon tar tavlan ur dina händer och slår den mot stenbåren. Den går sönder. Alexei vänder sig mot henne, och hon ser på honom utan rädsla. Han går. Det var det enda sättet, säger hon. Den som har den blir det Augustus är.",
              effects: [
                { type: "flag", key: "viktoria.tavlan-krossad", value: true },
                { type: "legacy", key: "giovanni-3:marianna-krossade-tavlan" },
              ],
            },
          },
        },
        {
          id: "behalla",
          label: "Behåll tavlan. Ingen annan ska bestämma vad den är värd.",
          intent: "Ta med dig kunskapen och studera den själv.",
          roll: { pool: ["attributes.wits", "abilities.melee"], difficulty: 8 },
          outcomes: {
            success: {
              next: "blodet",
              text: "Alexei prövar dig, och du står emot. Han backar till slut, med ett leende som om han redan vet hur det här slutar. Tavlan är din. Det kommer att ta årtionden att förstå den, och något saknas i den. Men du vet mer om vägen till gudomen än någon annan levande, utom en.",
              effects: [
                {
                  type: "item",
                  key: "anexhexeton",
                  name: "Anexhexeton",
                  description:
                    "En sprucken stentavla med talmystik och kaldeiska ord: en väg till gudomen, utan sista steget.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:behollt-anexhexeton" },
                fordarv,
              ],
            },
            failure: {
              next: "blodet",
              text: "Han är starkare än du. När det är över ligger du på golvet, och han står med tavlan under armen. Tack, säger han, och han menar det. Sedan är han borta.",
              effects: [
                { type: "legacy", key: "giovanni-3:alexei-tog-anexhexeton" },
                { type: "blood", amount: -3 },
              ],
            },
          },
        },
        {
          id: "ge",
          label: "Ge den till Alexei, mot alliansen.",
          intent: "Få en vän i Sabbats högsta krets, och låta honom bära risken.",
          outcomes: {
            auto: {
              next: "blodet",
              text: "Han tar emot den som en präst tar emot ett barn vid dopet. Han lovar att du ska ha en vän i honom, i hela Europa, och du vet att han håller det. Det är just det som oroar dig.",
              effects: [{ type: "legacy", key: "giovanni-3:gav-alexei-anexhexeton" }, fordarv],
            },
          },
        },
      ],
    },
    blodet: {
      id: "blodet",
      present: ["Marianna"],
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-3:lamnade-marianna-i-buren" }],
          text: "I gryningen står någon i dörröppningen till kupolen, med sand i håret och blod på händerna efter ett galler som inte längre finns. Det är Marianna. Hon har tagit sig ut ur Eldhovet själv. Hon ser på dig, och på skålarna, och hon säger bara: Du valde det här framför mig. Jag ville se vad det var värt.",
        },
        {
          when: [{ type: "flag", key: "viktoria.tavlan-krossad" }],
          text: "Bitarna av tavlan ligger utspridda över golvet. Ingen kommer att lägga ihop dem igen.",
        },
      ],
      text: "Kvar i den runda salen står fyra skålar med Claudius Giovannis blod. Det är gammalt, och det är starkt; lukten av det får blodet i dig att röra sig. Det är floden ur Durga Syns syn. Marianna håller händerna vid sidan av skålarna så att ingen kan säga att hon redan har tagit en. ”Jag har haft tre sekler på mig att tänka ut vad jag skulle säga om någon erbjöd mig det här”, säger hon. ”Det svåra är att jag också har haft tre sekler på mig att bestämma vad jag skulle säga om någon försökte ta det ifrån mig.”",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.med-rosaura" }],
          text: "Kvar i den runda salen står fyra skålar med Claudius Giovannis blod. Det är gammalt och starkt; lukten av det får blodet i dig att röra sig. Rosaura ser på skålarna och sedan på dig. Hon har rätt att välja ett fynd, enligt ert avtal. Hon har redan valt. Hennes bror står i trappan och väntar på vad du gör.",
        },
        {
          when: [{ type: "flag", key: "viktoria.marianna-fri", value: false }],
          text: "Kvar i den runda salen står fyra skålar med Claudius Giovannis blod. Det är gammalt och starkt; lukten av det får blodet i dig att röra sig. Det är floden ur Durga Syns syn. Du är ensam med det. I trappan bakom dig hörs steg, och en röst som säger ditt namn på italienska. Rossellini har hittat hit.",
        },
      ],
      choices: [
        {
          id: "dela",
          label: "Ge henne en skål, men be henne säga vem hon tänker använda den mot.",
          intent: "Dela makten, och ansvaret för hur den används.",
          requires: [{ type: "flag", key: "viktoria.marianna-fri" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon säger det: Augustus, och ingen annan. Hon säger det som ett löfte, och du hör att hon menar det. Hon tar skålen i båda händerna och säger att hon är din bundsförvant nu, och att hon står i skuld till dig. Sedan öppnar hon luften bakom sig, grå och kall, och går in i skuggvärlden med blodet. Du bär de tre andra ut i natten. Solen har gått ner över Egypten. Det är 1882, och du har levt i över fyra hundra år, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:marianna-allierad" },
                { type: "legacy", key: "giovanni-3:marianna-lovade-bara-augustus" },
                {
                  type: "item",
                  key: "claudius-blod",
                  name: "Claudius blod",
                  description:
                    "Tre förseglade krus med blod från Augustus Giovannis son, gammalt och starkt.",
                  state: "dormant",
                },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "viktoria.marianna-blodet",
                  kind: "lofte",
                  place: "lasarus-kyrka",
                  note: "Marianna fick en skål av Claudius blod mot löftet att bara använda den mot Augustus.",
                },
              ]),
            },
          },
        },
        {
          id: "forstora",
          label: "Be henne hjälpa dig förstöra allt blodet, era delar också.",
          intent: "Se till att ingen blir det Augustus är, inte hon och inte du.",
          requires: [{ type: "flag", key: "viktoria.marianna-fri" }],
          roll: { pool: ["attributes.charisma", "virtues.conscience"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon ser länge på dig. Sedan häller hon ut den första skålen över stenbåren själv. Ni häller ut alla fyra. Blodet sjunker in i stenen och lämnar ingenting. Hon säger att hon inte trodde att någon av vårt slag skulle göra så, och att hon kommer att minnas det. Ni går ut i natten tomhänta. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:forstorde-claudius-blod" },
                { type: "legacy", key: "giovanni-3:marianna-allierad" },
              ]),
            },
            failure: {
              next: "END",
              text: "Ni häller ut tre av skålarna. Den fjärde har hon redan i händerna när du vänder dig om. Hon säger förlåt, och hon menar det, och sedan öppnar hon luften bakom sig och går in i skuggvärlden med den. Du går ut i natten tomhänt. Solen har gått ner över Egypten. Det är 1882.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:forstorde-claudius-blod" },
                { type: "legacy", key: "giovanni-3:marianna-tog-en-skal" },
              ]),
            },
          },
        },
        {
          id: "vagra",
          label: "Ge henne din del också, och låt henne gå före dig.",
          intent: "Låta henne göra det du själv har avstått från.",
          requires: [{ type: "flag", key: "viktoria.marianna-fri" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tar alla fyra. Hon förseglar dem en efter en med vax från lamporna, och du hjälper henne bära dem upp genom kyrkan. Ute på slätten säger hon tack, och sedan säger hon ditt namn, som du sa hennes en gång. Hon går före dig ut i öknen. Det du gav bort kommer du inte att ha när du behöver det. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:gav-marianna-allt-blodet" },
                { type: "legacy", key: "giovanni-3:marianna-allierad" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "viktoria.marianna-blodet",
                  kind: "hjalp",
                  place: "lasarus-kyrka",
                  note: "Marianna fick bära ut allt Claudius blod ur Lasarus kyrka, för att någon gav henne sin del.",
                },
              ]),
            },
          },
        },
        {
          id: "byte",
          label: "Ropa till Rossellini att de får en skål, mot fri väg ut.",
          intent: "Köpa dig ut med en del, och behålla resten.",
          requires: [
            { type: "flag", key: "viktoria.marianna-fri", value: false },
            { type: "flag", key: "viktoria.med-rosaura", value: false },
          ],
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst i trappan. Sedan svarar Rosaura: en skål, och ni går åt varsitt håll. Du ställer den på det översta trappsteget och backar. Hon tar den utan att se på dig. Du bär de tre andra ut i natten. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:kopte-fri-vag-med-en-skal" },
                { type: "legacy", key: "giovanni-3:ambrogino-fick-en-skal" },
                {
                  type: "item",
                  key: "claudius-blod",
                  name: "Claudius blod",
                  description:
                    "Tre förseglade krus med blod från Augustus Giovannis son, gammalt och starkt.",
                  state: "dormant",
                },
              ]),
            },
          },
        },
        {
          id: "avtalet",
          label: "Låt Rosaura ta sin skål, som ni kom överens om.",
          intent: "Hålla avtalet med en fiende, också när det kostar.",
          requires: [{ type: "flag", key: "viktoria.med-rosaura" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tar en skål och dricker inte. Hon försluter den med vax och ger den till sin bror. Ambrogino får den, säger hon, och han kommer att veta vem som lät henne ta den. Sedan går de, utan att ha vänt ryggen åt dig en enda gång. Du bär de tre andra ut i natten. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:holl-avtalet-med-rosaura" },
                { type: "legacy", key: "giovanni-3:ambrogino-fick-en-skal" },
                {
                  type: "item",
                  key: "claudius-blod",
                  name: "Claudius blod",
                  description:
                    "Tre förseglade krus med blod från Augustus Giovannis son, gammalt och starkt.",
                  state: "dormant",
                },
              ]),
            },
          },
        },
        {
          id: "slass",
          label: "Möt Rossellini i trappan.",
          intent: "Inte låta Giovanni få det som är deras eget blod.",
          requires: [
            { type: "flag", key: "viktoria.marianna-fri", value: false },
            { type: "flag", key: "viktoria.med-rosaura", value: false },
          ],
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "De är två och du är en, men trappan är smal. När det är över ligger Baldesar i torpor och Rosaura är borta i skuggvärlden. Du bär skålarna ut i natten. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:slog-rossellini-i-graven" },
                {
                  type: "item",
                  key: "claudius-blod",
                  name: "Claudius blod",
                  description:
                    "Fyra förseglade krus med blod från Augustus Giovannis son, gammalt och starkt.",
                  state: "dormant",
                },
              ]),
            },
            failure: {
              next: "END",
              text: "De dricker innan du hinner hindra dem, girigt, med händerna. Det är för mycket för dem. De faller båda i torpor på golvet, med blod runt munnen. Du lämnar dem där åt Setiterna och går ut i natten med det som är kvar. Solen har gått ner över Egypten. Det är 1882, och det är början på något du inte ser slutet på.",
              effects: slutet([
                { type: "legacy", key: "giovanni-3:rossellini-drack-claudius" },
                { type: "blood", amount: -3 },
              ]),
            },
          },
        },
        {
          id: "lamna",
          label: "Lämna blodet där det står, och gå.",
          intent: "Inte ta mer från den här graven.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går upp genom kyrkan och ut på slätten. Bakom dig hörs steg i trappan, och sedan ingenting. Solen har gått ner över Egypten. Det är 1882, och du har levt i över fyra hundra år, och det är början på något du inte ser slutet på.",
              effects: slutet([{ type: "legacy", key: "giovanni-3:lamnade-blodet" }]),
            },
          },
        },
      ],
    },
  },
};
