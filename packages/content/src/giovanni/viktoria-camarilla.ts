/**
 * Giovannikrönikan, del III, bok ett, Camarillans väg (G10). November 1848. Justitiarien Violetta tar emot rollen i
 * Paris efter junirevolten, förhör en fången Sabbatunge och ber henne resa till London, där prinsen Mithras har varit
 * borta i femtio år och hans kammarherre Valerius håller staden. I London tar Valerius emot henne mitt i en
 * bestraffning, och hon följer spåren efter Sabbat och Giovanni: till Toreador Hortense Holden och hans barn Victoria
 * Ash, till Tremere Pachard, och till kyrkan i Wandsworth där en Giovanni en gång var präst. Där väntar en varg.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { CAMARILLA, drommen, NY_AELDSTE, SER_DE_DODA } from "./viktoria-gemensamt.ts";

export const JUSTITIARIEN: Story = {
  id: "justitiarien",
  version: 1,
  era: "1848",
  locked: true,
  title: "Justitiarien",
  teaser: "Paris har släckt sina bränder. Violetta har en fånge, och en fråga.",
  type: "personal",
  register: "court",
  area: "paris",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [CAMARILLA, { type: "flag", key: "viktoria.paris", value: false }],
  entry: "drommen",
  nodes: {
    drommen: drommen(
      "elysiet",
      "Du vaknar i ett hyrt rum i Paris, och genom fönstret ser du stenarna från barrikaderna ligga i högar längs gatan.",
    ),
    elysiet: {
      id: "elysiet",
      present: ["Violetta"],
      text: "Det är sent i november 1848. Paris har släckt sina bränder efter junirevolten, och barrikaderna är rivna, men stenarna ligger kvar i högar. Justitiariens Elysium ligger vid Seine, utanför tullarna. Väggarna är fulla av en ny sorts målningar: ljus och vatten utan konturer, som om konstnären hade glömt sina glasögon. Violetta tar emot dig med gyllene bägare och ett lätt samtal om väder och teater, och du minns henne från London för två sekler sedan. Hon har inte åldrats, men hon har blivit vassare. Så blir hon allvarlig. Sabbat använde upproret som täckmantel. De gick mot Camarillans unga, inte mot de gamla. Hon har tagit en av angriparna levande, och hon vill att du ska höra honom.",
      variants: [
        {
          when: [NY_AELDSTE],
          text: "Det är sent i november 1848. Paris har släckt sina bränder efter junirevolten, och barrikaderna är rivna, men stenarna ligger kvar i högar. Justitiariens Elysium ligger vid Seine, utanför tullarna. Väggarna är fulla av en ny sorts målningar: ljus och vatten utan konturer. Toreadorjustitiarien Violetta har bett om dig särskilt, och du vet inte varför. Hon tar emot dig med gyllene bägare och ett lätt samtal om väder och teater. Så blir hon allvarlig. Sabbat använde upproret som täckmantel. De gick mot Camarillans unga, inte mot de gamla. Hon har tagit en av angriparna levande, och hon vill att du ska höra honom.",
        },
      ],
      choices: [
        {
          id: "bagaren",
          label: "Tacka för bägaren, och dricka.",
          intent: "Vara en god gäst först, och fråga sedan.",
          outcomes: {
            auto: {
              next: "marcel",
              text: "Blodet är ungt och varmt och har en eftersmak av champagne. Violetta ser på dig medan du dricker, som en värdinna ser på den som äter hennes mat. Sedan nickar hon till vakterna.",
              effects: [{ type: "blood", amount: 3 }],
            },
          },
        },
        {
          id: "fanga",
          label: "Be att få se fången genast.",
          intent: "Inte slösa natten på artigheter.",
          outcomes: {
            auto: {
              next: "marcel",
              text: "Violetta ler som om du har bekräftat något hon har hört om dig. Hon nickar till vakterna utan att ställa ner sin bägare.",
            },
          },
        },
      ],
    },
    marcel: {
      id: "marcel",
      present: ["Violetta", "Marcel"],
      text: "Vakterna leder in en kort, smutsig man med en hängande svart mustasch. Han är oskadd, men han är så rädd att det syns i hur han står. Han lyckas ändå hånle. Violetta talar mjukt till honom. Marcel, säger hon, du har brutit mot den här stadens herrars lagar och är dömd att dö. Men du är ung, och skapad som kanonmat av någon som inte bryr sig om dig. Tala fritt om din skapare, och om den här doktor Streck vars namn jag har hört de senaste nätterna. Marcel slår sig för bröstet. Jag är Sabbat, säger han, som om han läser det innantill. Vi viker oss inte. Violetta ser på dig och höjer ett ögonbryn: ser du vilka råskinn de använder? Det är en inbjudan att ta över.",
      choices: [
        {
          id: "varsamt",
          label: "Sätt dig ner med honom och fråga om hans liv innan han blev det här.",
          intent: "Få honom att tala för att han vill, inte för att han måste.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "berattelsen",
              text: "Han är ingen soldat. Han tittar på dig, sedan på golvet, och sedan börjar han tala, först stötvis och sedan som om det har väntat länge.",
              effects: [{ type: "legacy", key: "giovanni-3:lyssnade-pa-marcel" }],
            },
            failure: {
              next: "berattelsen",
              text: "Han spottar på golvet framför dig. Violetta suckar och tar över. Hon låter honom älska henne, det tar ett ögonblick, och sedan låter hon honom inte längre vilja något annat än att svara.",
            },
          },
        },
        {
          id: "dominera",
          label: "Se honom i ögonen och befall honom att tala.",
          intent: "Ta det han vet, snabbt.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: "berattelsen",
              text: "Blodsbandet till hans flock sitter i honom som en krok, och han vrider sig när din vilja drar åt andra hållet. Det gör ont. Men han talar, och han säger mer än han vet att han säger: flocken som skickade honom samlas i ett lagerhus i Agar Town, i London, när det är dags. Efteråt ser han inte på dig. Han kommer aldrig att hjälpa dig av egen vilja.",
              effects: [
                { type: "flag", key: "viktoria.marcel-tvingad", value: true },
                {
                  type: "affected",
                  person: "Marcel",
                  key: "viktoria.marcel-tvingad",
                  kind: "skada",
                  place: "elysiet-vid-seine",
                  note: "Marcel tvingades tala mot Vinculums band, och vred sig av smärta medan han gjorde det.",
                },
              ],
            },
          },
        },
        {
          id: "protokollet",
          label: "Skriv under på att Justitiarien dömer honom, och kräv hans protokoll som betalning.",
          intent: "Få officiellt underlag och Violettas stöd, på lagens sida.",
          binding: {
            confirm: "Skriv under",
            witnesses: "Violetta och hennes vakter ser din namnteckning. Marcel ser den också.",
          },
          outcomes: {
            auto: {
              next: "london",
              text: "Du skriver under. Violettas sekreterare ger dig en avskrift av allt han har sagt i förhör: namn, platser, och ett lagerhus i Agar Town i London där flocken möts. Marcel förs ut utan att se på dig. I morgon bitti ställs han i solen. Violetta ler mot dig som mot en kollega.",
              effects: [
                { type: "flag", key: "viktoria.marcel-protokoll", value: true },
                { type: "legacy", key: "giovanni-3:skrev-under-marcels-dom" },
                {
                  type: "affected",
                  person: "Marcel",
                  key: "viktoria.marcel-dom",
                  kind: "skada",
                  place: "elysiet-vid-seine",
                  note: "Marcel ställdes i solen efter en dom som en äldste hade skrivit under, mot hans protokoll.",
                },
              ],
            },
          },
        },
        {
          id: "violetta",
          label: "Låt Violetta sköta det. Det är hennes fånge.",
          intent: "Se hur Justitiarien arbetar.",
          outcomes: {
            auto: {
              next: "berattelsen",
              text: "Violetta låter honom älska henne. Det syns i hans ansikte när det händer: hånet rinner av honom som vatten. Sedan bryter hon hans vilja, lika lätt, och han talar för henne som ett barn som har gjort något dumt.",
            },
          },
        },
      ],
    },
    berattelsen: {
      id: "berattelsen",
      present: ["Violetta", "Marcel"],
      text: "Han var bonde, och han hatade kronan för skatterna. När uppbördsmannen kom för att ta gården slog han ihjäl honom i blind vrede och flydde. Myndigheterna tog hans hustru i hans ställe. Han höll sig undan i tre dagar. Tredje natten hittade en tysk vampyr honom och belönade hans uppror med Omfamningen. Han har varit vampyr i några månader. Han vet mindre om Sabbat än du. Hans uppdrag var att döda en ung Camarillavampyr, och han gjorde det med en yxa, och Justitiarien tog honom några minuter senare. Streck ledde upproret, säger han. Han har aldrig sett honom. Mot slutet blir hans röst bitter. Svin, säger han. De lovade mig hämnd och lämnade mig att ruttna.",
      choices: [
        {
          id: "be",
          label: "Be Violetta att få honom. Han kan vara till nytta.",
          intent: "Rädda honom från solen, och få en som känner Sabbat inifrån.",
          outcomes: {
            auto: {
              next: "london",
              text: "Violetta skrattar, men hon ger honom till dig som man ger bort en hund som inte går att lära något. Hon verkar road av att du har kvar så mycket medkänsla. Marcel ser på dig som om han inte förstår vad som har hänt.",
              effects: [
                { type: "flag", key: "viktoria.marcel", value: true },
                { type: "legacy", key: "giovanni-3:raddade-marcel" },
                {
                  type: "affected",
                  person: "Marcel",
                  key: "viktoria.marcel",
                  kind: "hjalp",
                  place: "elysiet-vid-seine",
                  note: "Marcel fick gå ut ur Justitiariens Elysium på natten i stället för att föras till solen.",
                },
              ],
            },
          },
        },
        {
          id: "hustrun",
          label: "Lova honom att du söker upp hans hustru, om han hjälper dig.",
          intent: "Få honom att tala av egen vilja, mot ett löfte du måste hålla.",
          requires: [{ type: "flag", key: "viktoria.marcel-tvingad", value: false }],
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "london",
              text: "Han tror dig. Det syns. Han berättar det han inte sa till Violetta: flocken som skickade honom har vänner i London, i ett lagerhus i Agar Town, och de unga som var med i Paris ska dit. Han säger hustruns namn, Jeanne, och vilket fängelse hon sitter i. Violetta ger ett tecken, och vakterna för ut honom. I dörren ser han sig om efter dig, och det är inte rädsla i blicken längre.",
              effects: [
                { type: "flag", key: "viktoria.marcel-kalla", value: true },
                { type: "legacy", key: "giovanni-3:lovade-marcels-hustru" },
                {
                  type: "affected",
                  person: "Marcel",
                  key: "viktoria.marcel-hustrun",
                  kind: "lofte",
                  place: "elysiet-vid-seine",
                  note: "Marcel fick löftet att någon skulle söka upp hans hustru Jeanne i fängelset.",
                },
              ],
            },
            failure: {
              next: "london",
              text: "Han tror dig inte. Varför skulle han? Han säger att han inte vet var hon är och att han har stått utanför murarna två nätter och lyssnat. Violetta ger ett tecken, och vakterna för ut honom.",
              effects: [{ type: "legacy", key: "giovanni-3:fragade-om-marcels-hustru" }],
            },
          },
        },
        {
          id: "solen",
          label: "Säg ingenting. Lagen är lagen.",
          intent: "Låta Justitiarien döma som hon redan har gjort.",
          outcomes: {
            auto: {
              next: "london",
              text: "Violetta ger ett tecken, och vakterna för ut honom. Han ska ställas i solen i morgon bitti. Du hör honom ropa något på vägen ut, men dörrarna är tjocka.",
            },
          },
        },
      ],
    },
    london: {
      id: "london",
      present: ["Violetta"],
      text: "När dörren har stängts säger Violetta det hon egentligen ville säga. London är moget för ett anfall nu när Mithras har varit borta i femtio år. Den här doktor Streck är inte en saga, vad salongerna än tror. Hennes agenter har dessutom sett Ambrogino Giovanni i London, och hon är rädd att Sabbat och Giovanni har funnit varandra. Hon vill att du reser dit. Det finns ett konklav i London snart, kallat för att ordna frågan om den försvunne prinsen, och det ger dig en anledning att vara där. Tala med Valerius, säger hon. Och Arkont Geoffrey Leigh, vår gamle vän från branden, kan söka upp dig. En Justitiarie i skuld till dig är ingen dålig sak.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:violettas-bundsforvant" }],
          text: "När dörren har stängts lägger Violetta sin hand på din, som hon gjorde en natt i London för länge sedan. London är moget för ett anfall nu när Mithras har varit borta i femtio år. Den här doktor Streck är inte en saga. Hennes agenter har dessutom sett Ambrogino Giovanni i London, och hon är rädd att Sabbat och Giovanni har funnit varandra. Du är den enda hon litar på med det här, säger hon, och du tror henne nästan. Det finns ett konklav i London snart. Tala med Valerius. Geoffrey Leigh kan söka upp dig.",
        },
      ],
      choices: [
        {
          id: "tjanst",
          label: "Säg ja, och nämn vad du vill ha tillbaka.",
          intent: "Göra det till en affär mellan äldste.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon kan sudda ut en fläck på ditt namn, eller stoppa en undersökning av dina affärer innan den börjar. Ni kommer överens utan att någon av er säger exakt vad. Hennes vagn väntar vid porten när du går, med ett pass till Calais.",
              effects: [
                { type: "flag", key: "viktoria.paris", value: true },
                { type: "legacy", key: "giovanni-3:violettas-skuld" },
                { type: "release" },
                {
                  type: "move",
                  place: "woolwich",
                  reason: "travel",
                  note: "Du kom till London med Justitiariens pass och Kammarherrens vagn som väntade vid kajen.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon ler och säger att Camarillan tackar dig. Det är allt hon lovar. Hennes vagn väntar vid porten med ett pass till Calais.",
              effects: [
                { type: "flag", key: "viktoria.paris", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "woolwich",
                  reason: "travel",
                  note: "Du kom till London med Justitiariens pass och Kammarherrens vagn som väntade vid kajen.",
                },
              ],
            },
          },
        },
        {
          id: "marianna",
          label: "Säg att du redan skulle resa. Någon väntar på dig i London.",
          intent: "Låta henne tro att det är hennes uppdrag, och följa ditt eget.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon frågar inte vem. Hon är för klok för det, eller så vet hon redan. Hennes vagn väntar vid porten med ett pass till Calais.",
              effects: [
                { type: "flag", key: "viktoria.paris", value: true },
                { type: "legacy", key: "giovanni-3:reste-for-marianna" },
                { type: "release" },
                {
                  type: "move",
                  place: "woolwich",
                  reason: "travel",
                  note: "Du kom till London med Justitiariens pass och Kammarherrens vagn som väntade vid kajen.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

const tillStaden = "staden";

export const KAMMARHERREN: Story = {
  id: "kammarherren",
  version: 1,
  era: "1848",
  locked: true,
  title: "Kammarherren",
  teaser: "Valerius håller London i prinsens ställe, och han tycker inte om tjuvar.",
  type: "personal",
  register: "court",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    CAMARILLA,
    { type: "flag", key: "viktoria.paris" },
    { type: "flag", key: "viktoria.spar", value: false },
  ],
  entry: "ankomsten",
  nodes: {
    ankomsten: {
      id: "ankomsten",
      present: ["Valerius", "Carlyle"],
      text: "Valerius tjänare Carlyle hämtar dig vid kajen i en täckt vagn och behandlar dig med största respekt. Herresätet i Woolwich ligger nära Militärakademien: rött tegel från förra seklet, höga murar med spjut på krönet och stora hundar som går längs muren i mörkret. Inne i biblioteket står Kammarherren med två irländska varghundar vid sidan och prygelstraffar två tjuvskyttar som togs på hans mark om dagen, en lång och en fet. Det syns att han bara använder en bråkdel av sin styrka, eftersom de fortfarande lever. Han svär åt dem på medelengelska. Den feta ber om nåd för sina hungriga barns skull och sträcker fram handen, och en av hundarna biter av honom två fingrar. Du säljer mina skinn på marknaden i Southwark för nog att försörja en hustru och en älskarinna, säger Valerius. Sedan ser han dig. Bra att du kom. Då behöver jag inte slösa min egen hjord på den där skotten på festen.",
      choices: [
        {
          id: "be",
          label: "Be för tjuvskyttarna.",
          intent: "Låta dem leva, utan att trampa Kammarherren på tårna i hans eget hus.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "samtalet",
              text: "Valerius ser på dig länge. Husets rätt är hans, och det vet ni båda. Men han låter dem leva, om de överlever greve Dunlops besök. Det är en nåd av det slag han har att ge.",
              effects: [
                { type: "flag", key: "viktoria.tjuvskyttarna", value: true },
                {
                  type: "affected",
                  person: "Tjuvskyttarna",
                  key: "viktoria.tjuvskyttarna",
                  kind: "hjalp",
                  place: "woolwich",
                  note: "De två tjuvskyttarna fick leva, åtminstone tills greve Dunlop hade druckit av dem.",
                },
              ],
            },
            failure: {
              next: "samtalet",
              text: "Han säger, inte ovänligt, att du är gäst i hans hus och att husets rätt är hans. Vakterna drar ut männen. Ingen av dem säger något mer.",
            },
          },
        },
        {
          id: "titta",
          label: "Vänta tills han är klar.",
          intent: "Respektera husets rätt, och se vem han är.",
          outcomes: {
            auto: {
              next: "samtalet",
              text: "Det tar inte lång tid. En liten rörelse med handen, och vakterna drar ut männen. Valerius torkar händerna och vänder sig till dig som om ingenting har hänt.",
            },
          },
        },
      ],
    },
    samtalet: {
      id: "samtalet",
      present: ["Valerius", "Lady Anne Bowesley", "Geoffrey Leigh"],
      text: "Hans barn Lady Anne Bowesley och Arkont Geoffrey Leigh är också i rummet. Valerius är av den gamla adeln, den från medeltiden, och mindre polerad än dagens herrar väntar sig. Han kallar artighet för sprättig tillgjordhet och menar det. Han berättar det han vet. Giovanni i London har legat nästan stilla i två sekler, men för femtio år sedan hade de ett intresse i kyrkan Vår fru av det heliga hjärtat i Wandsworth. Han har inte sett någon zigenerska. Han har hört rykten om att Marianna har synts i staden, men hon har aldrig presenterat sig. För en månad sedan angrep Sabbat en Toreador; Primogen Hortense Holden vet mer. Och han misstänker att Primogen försöker undergräva honom. Han ser på dig när han säger det, som om han undrar var du står.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:talade-med-mithras" }],
          text: "Hans barn Lady Anne Bowesley och Arkont Geoffrey Leigh är också i rummet. Valerius minns dig från natten då London brann; han tar din hand som en kollega och talar med prinsens röst. Giovanni i London har legat nästan stilla i två sekler, men för femtio år sedan hade de ett intresse i kyrkan Vår fru av det heliga hjärtat i Wandsworth. Han har hört rykten om att Marianna har synts i staden, men hon har aldrig presenterat sig. För en månad sedan angrep Sabbat en Toreador; Primogen Hortense Holden vet mer. Och Primogen försöker undergräva honom medan Mithras är borta. Han säger det rakt ut, som till någon han litar på.",
        },
      ],
      choices: [
        {
          id: "fragmentet",
          label: "Berätta om Mariannas brev och Sargonfragmentet.",
          intent: "Ge honom skäl att hjälpa dig.",
          outcomes: {
            auto: {
              next: "festen",
              text: "Valerius ber Lady Anne att lämna rummet innan du har sagt två meningar. Han lyssnar utan att avbryta. När du är klar säger han att han ska be sina ombud hålla utkik efter både Marianna och zigenerskan. Han säger inte vad han tänker om resten.",
              effects: [{ type: "legacy", key: "giovanni-3:berattade-for-valerius" }],
            },
          },
        },
        {
          id: "mandat",
          label: "Visa honom Mariannas brev, mot ett eget mandat från Kammarherren.",
          intent: "Få öppen passage i London och en källa, och låta honom veta mer än han borde.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "festen",
              text: "Han läser brevet två gånger. Sedan skriver han ett mandat med egen hand: bäraren talar för Kammarherren i ärenden som rör Giovanni. Han ger dig också ett namn, en stuveriarbetare i Southwark som heter Mullins och som ser allt som går över kajerna. Brevet ger han tillbaka. Han har läst var Marianna tänkte vänta, och han säger inte vad han tänker göra med det.",
              effects: [
                { type: "flag", key: "viktoria.valerius-mandat", value: true },
                { type: "legacy", key: "giovanni-3:valerius-mandat" },
              ],
            },
            failure: {
              next: "festen",
              text: "Han läser brevet, och han ger dig inget mandat. Det här är ett ärende för Kammarherren, säger han, inte för en gäst. Brevet får du tillbaka. Han har läst var Marianna tänkte vänta.",
              effects: [{ type: "flag", key: "viktoria.valerius-mandat", value: true }],
            },
          },
        },
        {
          id: "sabbat",
          label: "Fråga om Sabbats angrepp.",
          intent: "Förstå vad som redan har hänt.",
          outcomes: {
            auto: {
              next: "festen",
              text: "Han vet inte mycket. Två angripare, en Toreador död, och Holden som gärna berättar hur han ensam slog tillbaka dem. Valerius tror inte på den sista delen.",
            },
          },
        },
      ],
    },
    festen: {
      id: "festen",
      present: ["Valerius"],
      text: "Om några nätter håller Valerius en fest för greve Dunlop, en skotsk Gangrel som har kommit till konklavet. Dunlop är Mithras gamla rival. Valerius vill känna efter vad greven tänker, och sätta tryck på honom, innan konklavet börjar. Han vill ha så många vid bordet som möjligt. Det är en inbjudan, men inte en som går att säga nej till. Han föreslår också var du kan bo, om du inte har ett eget tillhåll i staden.",
      choices: [
        {
          id: "ja",
          label: "Tacka ja.",
          intent: "Stå vid Kammarherrens bord när greven kommer.",
          outcomes: {
            auto: {
              next: tillStaden,
              text: "Valerius nickar och ser för första gången nöjd ut. Carlyle visar dig ut. Natten är fortfarande ung, och London är stort.",
              effects: [{ type: "legacy", key: "giovanni-3:valerius-gast" }],
            },
          },
        },
      ],
    },
    staden: {
      id: "staden",
      text: "London 1848 är världens största stad, och det luktar som en. Gasljus på de breda gatorna, kolrök som lägger sig i dimman och fattigkvarter där ingen polis går in efter mörkret. Du har några nätter före festen. Vart börjar du?",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Med Japheths svepning ser du dem överallt: de döda som står i gathörnen och ser efter de levande. Det är fler här än i någon stad du har varit i.",
        },
      ],
      choices: [
        {
          id: "holden",
          label: "Hos Hortense Holden i Kensington, där Sabbat slog till.",
          intent: "Se platsen och höra Toreadorernas version.",
          requires: [{ type: "flag", key: "viktoria.c-holden", value: false }],
          lockedText: "Du har redan varit hos Holden.",
          outcomes: { auto: { next: "holden" } },
        },
        {
          id: "pachard",
          label: "Hos Tremere, i Monsieur Pachards kapellhus.",
          intent: "Höra om trollkarlarna också har blivit angripna.",
          requires: [{ type: "flag", key: "viktoria.c-pachard", value: false }],
          lockedText: "Du har redan varit hos Pachard.",
          outcomes: { auto: { next: "pachard" } },
        },
        {
          id: "kyrkan",
          label: "Till kyrkan i Wandsworth, Giovannis gamla intresse.",
          intent: "Följa spåret efter de döda.",
          outcomes: { auto: { next: "kyrkan" } },
        },
      ],
    },
    holden: {
      id: "holden",
      present: ["Hortense Holden", "Victoria Ash"],
      text: "Hortense Holden är lång, korpsvart och rör sig med en lätthet som skulle se tillgjord ut hos någon annan. Han håller ett modernt Elysium i sitt hem i Kensington och svarar villigt på frågor. Sabbat kom genom bakporten, berättar han. En Toreador dog. En annan blev förvanskad av inkräktarnas köttsmide. Holden dödade den ena angriparen och ställde den andra i solen efter att ha läst hans tankar. Liket av den första har han kvar i en murgrönsklädd krypta bakom gästhuset, om du vill se. Benutskott sticker ut ur händerna: Tzimisce. Och han nämner, i förbigående, att Tremere visst har råkat ut för något liknande.",
      choices: [
        {
          id: "lasa",
          label: "Läs platsen med Auspex, där det hände.",
          intent: "Se det Holden inte berättar.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "victoria",
              text: "Du ser dem komma in genom bakporten, två monster med människoansikten. Den ena tar en musiker bakifrån med en lie av ben som växer ur armen. Den andra driver två unga Toreador upp i ett torn. Mannen står stilla och ser på, fångad av rädsla och fascination, och dör så. Kvinnan vaknar och försöker fly, och slås ut genom ett fönster. Sedan kommer Holden med sitt följe, och då är det över fort. Det var inte Holden som slog dem. Det var antalet.",
              effects: [
                { type: "flag", key: "viktoria.c-holden", value: true },
                { type: "legacy", key: "giovanni-3:sag-angreppet-pa-holden" },
              ],
            },
            failure: {
              next: "victoria",
              text: "Platsen är för full av rädsla för att något ska gå att se. Det enda som står klart är fönstret i tornet, och någon som föll genom det.",
              effects: [{ type: "flag", key: "viktoria.c-holden", value: true }],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga vem som föll genom fönstret i tornet.",
          intent: "Höra om den som överlevde.",
          outcomes: {
            auto: {
              next: "victoria",
              text: "Holden ser bort ett ögonblick. Hans barn, Victoria Ash. Hon har inte riktigt hämtat sig, säger han, och hon är lite skör.",
              effects: [{ type: "flag", key: "viktoria.c-holden", value: true }],
            },
          },
        },
      ],
    },
    victoria: {
      id: "victoria",
      present: ["Victoria Ash", "Hortense Holden"],
      text: "Victoria Ash är ung, grönögd och rödhårig, förvandlad för knappt trettio år sedan, och hon är vacker på ett sätt som gör att äldste lägger märke till henne. Sedan fallet ser hon saker. Hennes älskare dog i tornet, och nu ser hon honom: i fönster, i speglar, i dimman. Hon säger att han lyser rött. Hon säger det lugnt, som en som har vant sig. Hon vill bli tagen på allvar. Holden står i dörren och ser på er.",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Hon har rätt. Det står någon i fönstret bakom henne. Men den har inte hennes älskares ansikte. Den har inget ansikte alls, bara en mun, och den ser inte på henne utan på dig.",
        },
      ],
      choices: [
        {
          id: "tro",
          label: "Säg att du tror henne.",
          intent: "Ge henne någon som lyssnar.",
          outcomes: {
            auto: {
              next: tillStaden,
              text: "Hon ser på dig som om du har gett henne något hon har letat efter. Om du ser något, säger du, kom och säg det. Hon lovar. Holden säger ingenting, men han är inte nöjd.",
              effects: [
                { type: "flag", key: "viktoria.victoria", value: true },
                { type: "legacy", key: "giovanni-3:trodde-victoria" },
              ],
            },
          },
        },
        {
          id: "holden",
          label: "Tacka Holden, och gå.",
          intent: "Inte lägga sig i en annan klans barn.",
          outcomes: {
            auto: {
              next: tillStaden,
              text: "Holden följer dig själv till porten. Hon har det svårt, säger han, och du förstår att han menar: lämna henne i fred.",
            },
          },
        },
        {
          id: "auspex",
          label: "Se det hon ser, i fönstret bakom henne.",
          intent: "Pröva om hennes spöke är ett spöke, eller något annat.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 8 },
          outcomes: {
            success: {
              next: "staden",
              text: "I glaset står en man som inte är hennes älskare. Hans ansikte är för magert och hans händer har tatueringar som en spiral. Han ser på henne, inte på dig, och sedan är han borta. Du vet nu att det hon ser är verkligt, och att det har ett ärende.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kammarherren-victoria-auspex" },
              ],
            },
            failure: {
              next: "staden",
              text: "I glaset står du själv, och bakom dig står något som har ditt ansikte och ler. Du vänder dig om. Det finns ingen där. Victoria frågar vad du såg, och du vet inte vad du ska säga.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    pachard: {
      id: "pachard",
      present: ["Monsieur Pachard"],
      text: "Tremere kapellhus är ett dystert stenhus, och mottagandet är frostigt om du säger att du kommer från Valerius. Monsieur Pachard är liten och intensiv, med vita hårtofsar som växer som gräs ur hans annars kala huvud. Det är något grodaktigt över honom, och händerna har simhud upp till första knogen. Han har ingen avsikt att gå på festen för Dunlop. Han förnekar att hans folk har blivit angripna, och drar samtidigt manteln om ena armen som om han döljer något. Men när du nämner Sargonfragmentet tänds något i honom. Om du hittar det, säger han, kan han översätta det.",
      choices: [
        {
          id: "lova",
          label: "Lova honom att få se fragmentet om du hittar det.",
          intent: "Ha en översättare när du behöver en.",
          outcomes: {
            auto: {
              next: tillStaden,
              text: "Han skakar din hand med sin kalla, hala hand. Det är ett löfte nu, och Tremere glömmer inga löften. Inte sina egna och inte andras.",
              effects: [
                { type: "flag", key: "viktoria.c-pachard", value: true },
                { type: "legacy", key: "giovanni-3:lovade-pachard" },
                {
                  type: "affected",
                  person: "Monsieur Pachard",
                  key: "viktoria.pachard-lofte",
                  kind: "lofte",
                  place: "woolwich",
                  note: "Pachard fick löftet att se Sargonfragmentet, om det hittas.",
                },
              ],
            },
          },
        },
        {
          id: "armen",
          label: "Se på hans arm medan han talar.",
          intent: "Se det han döljer.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: tillStaden,
              text: "Han rör armen försiktigt, som den som har ett sår som inte läker. Tremere har blivit angripna, och de är för få för att be om hjälp. I London håller trollkarlarna sig för sig själva och riskerar inte sina halsar för någon.",
              effects: [
                { type: "flag", key: "viktoria.c-pachard", value: true },
                { type: "legacy", key: "giovanni-3:sag-pachards-sar" },
              ],
            },
            failure: {
              next: tillStaden,
              text: "Han märker vart du tittar och drar manteln tätare. Samtalet tar slut fort.",
              effects: [{ type: "flag", key: "viktoria.c-pachard", value: true }],
            },
          },
        },
      ],
    },
    kyrkan: {
      id: "kyrkan",
      present: ["Fader Coughlin"],
      text: "Kyrkan ligger i Wandsworth, i ett nedgånget kvarter där gatorna ändå är rena. Julkransar på dörrarna och ljus i fönstren. Folk går här utan rädsla långt in på natten. Kyrkan har en kupol och står ensam på sin tomt, och tron sitter kvar i stenarna: du känner den som ett tryck mot huden. På en tavla i prästgården står kyrkans präster sedan grundandet 1685. Den senaste är fader Theodore Coughlin. Hans företrädare hette Marcus Giovanni.",
      choices: [
        {
          id: "coughlin",
          label: "Knacka på och väck fader Coughlin.",
          intent: "Fråga den som tog över efter Marcus.",
          outcomes: {
            auto: {
              next: "kyrkogarden",
              text: "Han är sur över att bli väckt men artig ändå. Fader Marcus var en god man, säger han, från en rik italiensk familj som han aldrig talade om. Han tog långa promenader på kyrkogården om nätterna, ända till slutet. Hans händer skakade de sista åren. Han skrev under det han blev ombedd att skriva under, av vänlighet.",
              effects: [{ type: "legacy", key: "giovanni-3:talade-med-coughlin" }],
            },
          },
        },
        {
          id: "papper",
          label: "Gå in tyst och läs det som ligger i sakristian.",
          intent: "Hitta det prästen inte vet att han vet.",
          roll: { pool: ["attributes.intelligence", "abilities.investigation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kyrkogarden",
              text: "Diakon Crandalls papper ligger i ordning. En lapp i en gammal räkenskapsbok: kyrkans mark i Nottingham Dale, såld för länge sedan till ett bryggeri i Southwark, med fader Marcus darriga namnteckning. Ingen har frågat varför ett bryggeri behövde kyrkans jord.",
              effects: [
                { type: "flag", key: "viktoria.nottingham", value: true },
                { type: "legacy", key: "giovanni-3:las-crandalls-papper" },
              ],
            },
            failure: {
              next: "kyrkogarden",
              text: "Du hittar räkenskaper, psalmnummer och en lista över vem som ska städa kyrkan i advent. Inget annat.",
            },
          },
        },
      ],
    },
    kyrkogarden: {
      id: "kyrkogarden",
      present: ["Alice Seymour"],
      text: "Kyrkogården är mycket äldre än kyrkan. En hög stenmur omger kullar och sänkor som är fulla av gravstenar av alla slag. När du står där en stund märker du en stor varg som hukar i skuggorna vid grinden. Den ser på dig. Sedan är den borta, ut på gatan.",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Med svepningen ser du något mer: en trasslig massa av närvaro som rör sig långsamt mellan gravarna. Någon har låtit de döda vakta det här stället.",
        },
      ],
      choices: [
        {
          id: "folja",
          label: "Följ vargen genom gatorna.",
          intent: "Hinna ikapp den innan den försvinner.",
          risk: "En varg i London om kvällen syns. Det gör den som jagar den också.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "alice",
              text: "Den springer genom folkmassor utanför omnibussarna, förbi kastanjeförsäljare och en blind tiggare, och en hästdroska skenar. Du följer i en takt som inte syns. Till slut hukar den i en återvändsgränd med röda ögon i mörkret.",
            },
            failure: {
              next: "alice",
              text: "Du följer den, men inte osynligt. Någon skriker, en häst stegrar sig, och två konstaplar börjar springa efter er båda. Ni skakar av er dem i en gränd, och där hukar vargen och väntar, nästan road.",
              effects: [{ type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "vanta",
          label: "Stå kvar. Den kommer tillbaka om den vill något.",
          intent: "Låta den komma till dig.",
          outcomes: {
            auto: {
              next: "alice",
              text: "Det dröjer en timme. Sedan står en kvinna vid grinden där vargen var, med lera på kjolfållen och ett leende som inte är helt uppriktigt.",
            },
          },
        },
      ],
    },
    alice: {
      id: "alice",
      present: ["Alice Seymour"],
      text: "Hon heter Alice Seymour, Gangrel och ancilla, och hon ber om ursäkt för leken på ett sätt som inte är helt menat. Hon berättar det Valerius inte vet. Greve Dunlop är redan här. Han har legat utanför staden i nästan en vecka. Hon följde hans spår till kyrkan för två nätter sedan, där han mötte två vampyrer, en man och en kvinna, som luktade grav. Hon tror att de var Tremere eller Giovanni. Hon har känt sig iakttagen sedan dess, och mest här. Hon följde dem efteråt, till ett bryggeri i Southwark. Dunsirns.",
      choices: [
        {
          id: "valerius",
          label: "Be henne följa med och berätta det för Valerius.",
          intent: "Ge Kammarherren det han behöver före festen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon gör en grimas men följer med. Valerius lyssnar med stenansikte. Han hade inte vetat att Dunlop var här. Det är något han kommer att minnas, både mot Dunlop och för dig.",
              effects: [
                { type: "flag", key: "viktoria.spar", value: true },
                { type: "legacy", key: "giovanni-3:varnade-valerius-for-dunlop" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "bryggeriet",
          label: "Tacka henne, och gå själv till Southwark.",
          intent: "Se bryggeriet innan någon annan hinner varna dem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, som om det var vad hon själv skulle ha gjort. Var försiktig, säger hon. Det är någonting som vaktar där. Hon vet inte vad.",
              effects: [
                { type: "flag", key: "viktoria.spar", value: true },
                { type: "legacy", key: "giovanni-3:gick-ensam-till-bryggeriet" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
