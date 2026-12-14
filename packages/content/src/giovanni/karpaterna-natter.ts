/**
 * Giovannikrönikan, del I: nätterna mellan huvudscenerna (en modigare krönika, 14 december). Dagarna före middagen
 * medan rollen ännu är människa, nätterna i Hardestadts borg efter förhöret, och veckan före offret i klostret.
 *
 * Varje scen tar en natt i sitt fönster (natter.ts), och nätterna är färre än scenerna. Det rollen gör lämnar arv
 * till senare delar. Texten är skriven ny, nära bokens personer och platser men inte dess meningar. Inga barn är
 * offer; de vuxna som drabbas har namn och en egen vilja (vill.ts).
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { nightStory } from "./natter.ts";

const R = (key: string) => ({ type: "flag" as const, key: `karpaterna.rykte.${key}`, value: true });

/* ------------------------------------------------------------------ */
/* Dagarna före middagen: rollen är fortfarande människa.              */
/* ------------------------------------------------------------------ */

export const SISTA_DAGSLJUSET: Story = nightStory("lammet", {
  id: "det-sista-dagsljuset",
  version: 1,
  era: "1444",
  title: "Det sista dagsljuset",
  teaser: "En morgon hemma, med inbjudan på bordet. Du vet inte att det är den sista.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["sexual"],
  hours: 0,
  cooldown: "once",
  entry: "morgon",
  nodes: {
    morgon: {
      id: "morgon",
      text: "Solen kommer över åsen och lägger sig på bordet, på det parfymerade kortet med herr Giovannis sigill. Det luktar fortfarande rosor, fast det har legat här i fjorton dagar. Om två dagar ska du vara på Röda lammet. Huset är tyst. Byn har redan börjat sitt arbete utanför: en yxa i ved, en ko som vill bli mjölkad, prästens klocka som slår för sent som vanligt. Det finns tre saker du har skjutit upp hela våren.",
      choices: [
        {
          id: "bikt",
          label: "Gå till fader Mihai och bikta det du aldrig har sagt till någon.",
          intent: "Resa med ett rent samvete.",
          outcomes: { auto: { next: "bikten" } },
        },
        {
          id: "anca",
          label: "Gå till Anca och stanna hos henne hela morgonen.",
          intent: "Få en morgon som är din egen innan du ger dig av.",
          themes: ["sexual"],
          outcomes: { auto: { next: "anca" } },
        },
        {
          id: "skulden",
          label: "Gå till mjölnaren Ferenc och gör upp om skulden.",
          intent: "Inte lämna något ogjort efter dig.",
          outcomes: { auto: { next: "skulden" } },
        },
      ],
    },
    bikten: {
      id: "bikten",
      present: ["Fader Mihai"],
      text: "Biktstolen är en bräda och ett skynke i kyrkans kalla hörn. Fader Mihai andas genom näsan när du talar, och du hör att han lyssnar på riktigt. Du säger det. Det du gjorde, eller det du ville göra, eller det du lät hända. Det tar längre tid än du trodde, och när du är klar är det tyst länge. ”Gud har hört värre”, säger han till slut. ”Men den här herren som har bjudit in dig. Jag har hört om honom från prästen i Sankt Gellért. Folk som går upp till hans hus kommer tillbaka magrare, om de kommer tillbaka.”",
      choices: [
        {
          id: "absolution",
          label: "Ta emot förlåtelsen och tacka honom.",
          intent: "Lämna det bakom dig.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Han lägger handen på ditt huvud. Den är varm och torr och luktar vax. Det är sista gången en präst rör vid dig på det viset.",
              effects: [{ type: "legacy", key: "giovanni-1:sista-dagen:bikt" }],
            },
          },
        },
        {
          id: "lamna-brevet",
          label: "Ge honom inbjudan och be honom spara den, om du inte kommer tillbaka.",
          intent: "Lämna ett spår efter dig, ifall något händer.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Han viker kortet två gånger och stoppar det innanför kåpan. ”Jag ber för dig varje söndag tills du är hemma”, säger han. Han vet var du gick. Det kommer att betyda något, för honom och för dig.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:bikt" },
                { type: "legacy", key: "giovanni-1:prasten-har-brevet" },
              ],
            },
          },
        },
      ],
    },
    anca: {
      id: "anca",
      present: ["Anca"],
      text: "Anca öppnar innan du har knackat färdigt. Hon har mjöl på underarmarna och sömn kvar i ögonen, och hon drar in dig och stänger dörren med höften. Ni har inte mycket tid och ni använder den väl. Efteråt ligger ni i hennes säng med solen i ett avlångt fält över era ben, och hon följer ärren på din kropp med ett finger, ett i taget, som om hon räknade dem. ”Du kommer att bli rik där uppe”, säger hon. ”Och glömma bort mig.”",
      choices: [
        {
          id: "lova",
          label: "Lova att du kommer tillbaka till henne före midsommar.",
          intent: "Ge henne något att vänta på.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Hon säger att hon inte tror på dig. Sedan kysser hon dig som om hon gjorde det.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:anca" },
                { type: "legacy", key: "giovanni-1:lovade-anca" },
              ],
            },
          },
        },
        {
          id: "sanningen",
          label: "Säg som det är: att du inte vet vad som väntar där uppe.",
          intent: "Inte ljuga för den enda som skulle märka det.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Hon blir tyst. Sedan tar hon din hand och lägger den platt mot sitt bröst, där hjärtat slår, som om hon ville att du skulle minnas hur det känns. Du kommer att göra det.",
              effects: [{ type: "legacy", key: "giovanni-1:sista-dagen:anca" }],
            },
          },
        },
        {
          id: "smyga",
          label: "Vänta tills hon somnar, och gå utan att säga adjö.",
          intent: "Slippa se hennes ansikte när du går.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Hon andas tungt med kinden mot din arm. Det tar en evighet att dra den undan utan att väcka henne. Dörren gnisslar. Hon vaknar inte, eller låtsas att hon inte gör det.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:anca" },
                { type: "legacy", key: "giovanni-1:lamnade-anca-sovande" },
              ],
            },
          },
        },
      ],
    },
    skulden: {
      id: "skulden",
      present: ["Ferenc"],
      text: "Kvarnen dånar så att golvet skakar. Ferenc torkar händerna på förklädet och tar fram räkenskapsboken utan att du har bett om den. Tre gyllen, plus det som har lagts på sedan vintern. Han vet om inbjudan; hela byn vet. ”Du kommer tillbaka med fickorna fulla”, säger han. ”Eller inte alls. Jag vill ha mitt innan du går, eller något som är värt lika mycket.”",
      choices: [
        {
          id: "betala",
          label: "Betala allt, med det du hade sparat till resan.",
          intent: "Gå därifrån utan skuld.",
          outcomes: {
            auto: {
              next: "solen",
              text: "Han räknar mynten två gånger och stryker sedan över raden med ett stadigt streck. Du går till herr Giovanni med tom börs, men ingen i byn kan säga något ont om dig.",
              effects: [
                { type: "capital", amount: -1, note: "Skulden till mjölnaren Ferenc." },
                { type: "legacy", key: "giovanni-1:sista-dagen:skuld" },
              ],
            },
          },
        },
        {
          id: "anstand",
          label: "Be om anstånd, och lova dubbelt när du kommer tillbaka.",
          intent: "Behålla pengarna till resan.",
          roll: { pool: ["attributes.manipulation", "abilities.expression"], difficulty: 6 },
          outcomes: {
            success: {
              next: "solen",
              text: "Han skriver ett nytt belopp i boken, dubbelt så stort, och låter dig sätta ditt märke under det. ”Jag väntar”, säger han. Han kommer att vänta länge.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:skuld" },
                { type: "legacy", key: "giovanni-1:skuld-till-ferenc" },
              ],
            },
            failure: {
              next: "solen",
              text: "Han skrattar inte ens. Han tar din kappa från kroken i stället, den goda, och säger att du kan få den tillbaka med pengarna. Du går till ditt livs fest i din gamla.",
              effects: [{ type: "legacy", key: "giovanni-1:sista-dagen:skuld" }],
            },
          },
        },
        {
          id: "riva",
          label: "Vänta tills han går ut till säckarna, och riv bladet ur hans bok.",
          intent: "Göra sig fri från skulden på riktigt.",
          sin: { level: 7, act: "Stal mjölnarens räkenskaper och skulden med dem." },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "solen",
              sin: { level: 7, act: "Stal mjölnarens räkenskaper och skulden med dem." },
              text: "Bladet går av med ett ljud som dränks i kvarnens dån. Du har det i barmen innan han kommer tillbaka och undrar varför du står så nära bänken. Senare, ute på vägen, bränner du det. Han kommer att leta i flera veckor och till slut skylla på drängen.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:skuld" },
                { type: "legacy", key: "giovanni-1:stal-ferencs-blad" },
                {
                  type: "affected",
                  person: "Ferenc",
                  key: "karpaterna.ferenc-bladet",
                  kind: "skada",
                  place: "hemma",
                  note: "Mjölnaren Ferenc förlorade en skuld som ingen kunde bevisa, och skyllde på sin dräng.",
                },
              ],
            },
            failure: {
              next: "solen",
              sin: null,
              text: "Han kommer tillbaka för tidigt. Han ser på bladet i din hand och på dig, länge, och sedan tar han det ifrån dig utan ett ord. Ryktet är i byn före middagsklockan.",
              effects: [
                { type: "legacy", key: "giovanni-1:sista-dagen:skuld" },
                R("ferenc"),
                {
                  type: "affected",
                  person: "Ferenc",
                  key: "karpaterna.ferenc-bladet",
                  kind: "skada",
                  place: "hemma",
                  note: "Mjölnaren Ferenc tog någon han litat på med handen i hans bok.",
                },
              ],
            },
          },
        },
      ],
    },
    solen: {
      id: "solen",
      text: "Mot kvällen sitter du på stenmuren bakom huset när solen går ned bakom bergen. Den har gått ned varje kväll i hela ditt liv, och du har aldrig tittat på den särskilt länge. Det är ingenting som säger att i kväll är annorlunda. Ändå blir du sittande.",
      choices: [
        {
          id: "se",
          label: "Se på solen tills den är helt borta, utan att blinka.",
          intent: "Minnas hur den ser ut.",
          outcomes: {
            auto: {
              next: "END",
              text: "Den blir orange, sedan röd, sedan en tunn rand som slocknar som en glöd. Ögonen rinner. Du kommer att minnas det i femhundra år, och färgen kommer att bli fel i minnet för varje sekel som går.",
              effects: [{ type: "legacy", key: "giovanni-1:sag-solen-sist" }],
            },
          },
        },
        {
          id: "ga-in",
          label: "Gå in och packa. Den går ned i morgon också.",
          intent: "Göra det som behöver göras.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du packar den goda skjortan, kniven och ett bröd. Bakom dig blir rummet mörkt medan du står med ryggen mot fönstret.",
            },
          },
        },
      ],
    },
  },
});

export const SKUGGAN_AV_EN_GAST: Story = nightStory("lammet", {
  id: "skuggan-av-en-gast",
  version: 1,
  era: "1444",
  title: "Skuggan av en annan gäst",
  teaser: "En av de inbjudna har ångrat sig. Hon försöker komma bort i natt.",
  type: "street",
  register: "street",
  area: "karpaterna",
  place: "roda-lammet",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "stallet",
  nodes: {
    stallet: {
      id: "stallet",

      text: "Du är en dag för tidigt på Röda lammet, och du är inte den enda. Mitt i natten hör du någon i stallet. Det är änkan i svart, Dorottya, som har samma brev i fickan som du. Hon försöker få stalldrängen att sadla en häst, och hon har lagt sin vigselring i hans hand. ”Jag drömde om bordet”, viskar hon när hon ser dig. ”Jag drömde att det var jag som låg på det.”",
      choices: [
        {
          id: "hjalpa",
          label: "Hjälp henne. Håll lyktan och tala med drängen.",
          intent: "Få iväg henne innan någon märker det.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "skogen",
            },
            failure: {
              next: "skogen",
              text: "Drängen tar ringen men vägrar sadla. Dorottya går till fots, och du går med henne till vägskälet.",
            },
          },
        },
        {
          id: "folja",
          label: "Gå med henne. Du har också drömt om bordet, fast du inte har sagt det.",
          intent: "Komma undan själv, medan det fortfarande går.",
          outcomes: {
            auto: {
              next: "skogen",
              effects: [{ type: "flag", key: "karpaterna.foljde-dorottya", value: true }],
            },
          },
        },
        {
          id: "ange",
          label: "Gå upp och väck mannen med ärret, förvaltaren som ska hämta er.",
          intent: "Visa herr Giovannis folk att du går att lita på.",
          sin: { level: 7, act: "Angav en flyende kvinna för Lothar." },
          outcomes: {
            auto: {
              next: "angiven",
              effects: [
                {
                  type: "affected",
                  person: "Dorottya",
                  key: "karpaterna.dorottya",
                  kind: "skada",
                  place: "roda-lammet",
                  note: "Dorottya hämtades tillbaka från skogen för att en annan gäst angav henne.",
                },
              ],
            },
          },
        },
        {
          id: "sova",
          label: "Låtsas att du inte såg något, och gå och lägg dig.",
          intent: "Inte blanda dig i.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du ligger vaken och lyssnar. Hovar på gården, sedan ingenting. I gryningen hör du dem komma tillbaka, och en kvinna som gråter så tyst att det knappt hörs.",
              effects: [{ type: "legacy", key: "giovanni-1:dorottya:sov" }],
            },
          },
        },
      ],
    },
    skogen: {
      id: "skogen",
      present: ["Lothar"],
      text: "Ni hinner till granskogen innan ni hör hästarna. Det är inte många, bara tre, men de vet vart de ska. Lothar sitter av utan brådska. Ärret drar i hans ansikte när han ler. Han tar Dorottyas hand, vänder den och luktar på handleden, länge, som en hästhandlare som känner på ett föl. ”Ingen lämnar herr Giovannis bord innan maten är serverad”, säger han. Sedan vänder han sig mot dig.",
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.foljde-dorottya" }],
          text: "Ni hinner till granskogen innan ni hör hästarna. Lothar sitter av utan brådska. Han tar Dorottyas hand och luktar på handleden. Sedan tar han din. ”Två som har bråttom härifrån”, säger han. ”Och båda av sällsynt smak. Det är synd att ni inte förstår vilken ära det är.”",
        },
      ],
      choices: [
        {
          id: "sta-for",
          label: "Ställ dig mellan honom och henne.",
          intent: "Ta det som kommer i stället för henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han slår dig med handen, inte med knytnäven, som man slår en hund som har gjort fel. Sedan slår han dig igen. Dorottya ser på medan de binder hennes händer. På vägen tillbaka säger hon ditt namn, en gång, som för att lära sig det. Vid bordet i morgon kväll kommer hon att veta vem du är.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:dorottya:hjalpte" },
                { type: "legacy", key: "giovanni-1:lothar-minns-dig" },
                R("dorottya"),
                {
                  type: "affected",
                  person: "Dorottya",
                  key: "karpaterna.dorottya",
                  kind: "hjalp",
                  place: "roda-lammet",
                  note: "Dorottya försökte fly före middagen, och någon tog Lothars slag i hennes ställe.",
                },
              ],
            },
          },
        },
        {
          id: "forhandla",
          label: "Säg till Lothar att ni bara ville se soluppgången över passet.",
          intent: "Få det att se ofarligt ut.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han tror dig inte. Men han gillar att du ljuger bra, och han säger det. Ingen blir slagen. Dorottya rider tillbaka framför honom på hästen, med hans arm om midjan.",
              effects: [
                { type: "legacy", key: "giovanni-1:dorottya:hjalpte" },
                {
                  type: "affected",
                  person: "Dorottya",
                  key: "karpaterna.dorottya",
                  kind: "hjalp",
                  place: "roda-lammet",
                  note: "Dorottya fördes tillbaka till värdshuset utan slag, för att någon ljög för Lothar.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Soluppgången”, säger han, och skrattar så att hästarna blir oroliga. Det är Dorottya han slår, inte dig. Han vet att det gör ondare så.",
              effects: [
                { type: "legacy", key: "giovanni-1:dorottya:hjalpte" },
                { type: "legacy", key: "giovanni-1:lothar-minns-dig" },
                R("dorottya"),
                {
                  type: "affected",
                  person: "Dorottya",
                  key: "karpaterna.dorottya",
                  kind: "skada",
                  place: "roda-lammet",
                  note: "Dorottya blev slagen av Lothar i skogen, för en lögn som någon annan sa.",
                },
              ],
            },
          },
        },
      ],
    },
    angiven: {
      id: "angiven",
      present: ["Lothar"],
      text: "Lothar sover inte. Han sitter i skänkrummet med en kanna vin och sina händer i knät, och han lyssnar på dig utan att avbryta. När du är klar reser han sig, tar din hand och luktar på den. ”Lojalitet”, säger han. ”Det luktar man inte. Men det smakar.” Han lägger ett mynt i din handflata och sluter dina fingrar om det. En timme senare kommer de tillbaka från skogen. Dorottya ser upp mot ditt fönster när de leder henne över gården.",
      choices: [
        {
          id: "behalla",
          label: "Behåll myntet.",
          intent: "Det är redan gjort.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är varmt av hans hand. Du stoppar det i fickan, och det väger mer än ett mynt borde.",
              effects: [
                { type: "legacy", key: "giovanni-1:dorottya:angav" },
                { type: "legacy", key: "giovanni-1:tog-lothars-mynt" },
              ],
            },
          },
        },
        {
          id: "kasta",
          label: "Kasta myntet i elden när han har gått.",
          intent: "Inte ta betalt för det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Myntet blir svart i glöden. Det ändrar ingenting för henne, och du vet det.",
              effects: [{ type: "legacy", key: "giovanni-1:dorottya:angav" }],
            },
          },
        },
      ],
    },
  },
});

/* ------------------------------------------------------------------ */
/* Nätterna i Deverick: nyfödd, med Grundarnas order över sig.         */
/* ------------------------------------------------------------------ */

export const FORSTA_HUNGERN: Story = nightStory("deverick", {
  id: "forsta-hungern",
  version: 1,
  era: "1444",
  title: "Första hungern",
  teaser: "Roderigo säger att du måste lära dig jaga. Byn nedanför borgen sover.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  place: "borgen",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  entry: "byn",
  nodes: {
    byn: {
      id: "byn",
      present: ["Roderigo"],
      text: "Hungern är inte som hunger. Den sitter inte i magen utan överallt, i tandköttet, bakom ögonen, i fingertopparna, och den har en röst som låter som din egen. Roderigo följer dig ner till byn under borgen och stannar vid den sista stenmuren. ”Jag går inte längre”, säger han. ”Det här måste ni lära er själva, och jag vill inte se det.” Tre fönster lyser. En garvare vinglar hem från krogen. Vid brunnen står en kvinna och hämtar vatten i mörkret, för att slippa grannarnas ögon. I fårfållan sover herden under sin kappa.",
      choices: [
        {
          id: "garvaren",
          label: "Följ garvaren. Han är full och kommer inte att minnas något.",
          intent: "Ta det som är lättast.",
          sin: { level: 8, act: "Drack av en berusad man utan hans vetskap." },
          outcomes: {
            auto: {
              next: "drickandet",
              effects: [
                {
                  type: "affected",
                  person: "Garvaren i Deverick",
                  key: "karpaterna.garvaren",
                  kind: "skada",
                  place: "borgen",
                  note: "Garvaren vaknade i diket med två sår på halsen och trodde att han hade slagits.",
                },
              ],
            },
          },
        },
        {
          id: "kvinnan",
          label: "Gå fram till kvinnan vid brunnen och tala med henne först.",
          intent: "Låta henne vara en människa, också nu.",
          sin: { level: 8, act: "Drack av en kvinna som inte visste vad hon gick med på." },
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "drickandet",
              sin: { level: 8, act: "Drack av en kvinna som inte visste vad hon gick med på." },
              text: "Hon heter Zsófia. Hon hämtar vatten om natten för att hennes man slår henne om dagen, och hon vill inte att någon ska se blåmärkena. Hon låter dig hålla hennes handled. Hon tror att du är någon annan.",
              effects: [
                {
                  type: "affected",
                  person: "Zsófia",
                  key: "karpaterna.zsofia",
                  kind: "skada",
                  place: "borgen",
                  note: "Zsófia vid brunnen lät en främling hålla hennes handled, och vaknade svag och ensam.",
                },
              ],
            },
            failure: {
              next: "drickandet",
              sin: { level: 7, act: "Tog en rädd kvinna med våld vid brunnen." },
              text: "Hon blir rädd och tappar hinken. Du hinner före henne till grinden. Det går fort, och efteråt kan du inte minnas om hon skrek.",
              effects: [
                R("brunnen"),
                {
                  type: "affected",
                  person: "Zsófia",
                  key: "karpaterna.zsofia",
                  kind: "skada",
                  place: "borgen",
                  note: "Zsófia vid brunnen blev överfallen i mörkret och visste inte av vad.",
                },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Gå tillbaka uppför stigen, hungrig.",
          intent: "Inte röra någon i natt, hur det än känns.",
          outcomes: {
            auto: {
              next: "END",
              text: "Roderigo säger ingenting när du går förbi honom vid muren. Halvvägs upp till borgen slutar du känna fötterna, och resten av natten ligger du på britsen och lyssnar på din egen hunger som en annan människas andning. Den kommer tillbaka i morgon, starkare.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:forsta-hungern:avstod" },
              ],
            },
          },
        },
        {
          id: "faren",
          label: "Gå till fårfållan, och ta ett av fåren i stället.",
          intent: "Mätta odjuret utan att röra en människa.",
          roll: { pool: ["attributes.dexterity", "abilities.animal_ken"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Fåret skriker inte. Det står stilla när du tar det, som om det visste. Blodet är tunt och smakar av gräs och skräck, och det räcker knappt. Men herden sover kvar, och du går tillbaka upp till borgen med händerna rena nog.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-1:forsta-hungern:djur" },
              ],
            },
            failure: {
              next: "END",
              text: "Fåren rusar, herden vaknar och ropar på hunden. Du flyr upp genom skogen med ingenting i munnen utom ditt eget skrik. Hungern följer med dig hela vägen.",
              effects: [{ type: "legacy", key: "giovanni-1:forsta-hungern:djur" }, R("fallan")],
            },
          },
        },
      ],
    },
    drickandet: {
      id: "drickandet",
      text: "Det första du märker är värmen. Sedan smaken, som inte liknar något, som är salt och järn och ändå söt som honung, och som fyller dig från munnen och utåt tills det inte finns något annat. Hjärtat under din mun slår snabbare, sedan långsammare. Du vet att du ska sluta nu. Du vet det mycket väl. Det spelar ingen roll vad du vet.",
      choices: [
        {
          id: "sluta",
          label: "Slit dig loss.",
          intent: "Låta människan leva.",
          roll: { pool: ["virtues.self_control"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Det är det svåraste du har gjort. Du lutar dig mot muren och skakar, med blodet varmt i kroppen, och lyssnar på andetagen bredvid dig. De är svaga men de fortsätter. Ingen dog i natt. Du kommer att vara stolt över det i flera veckor, och sedan kommer du att sluta räkna.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-1:forsta-hungern:slutade" },
              ],
            },
            failure: {
              next: "doden",
              sin: { level: 6, act: "Drack en människa till döds i sin första hunger." },
              effects: [
                { type: "blood", amount: 5 },
                {
                  type: "affected",
                  person: "Byn under Deverick",
                  key: "karpaterna.forsta-offret",
                  kind: "skada",
                  place: "borgen",
                  note: "En människa i byn under Hardestadts borg dog en natt, tömd på blod.",
                },
              ],
            },
            botch: {
              next: "doden",
              sin: { level: 6, act: "Drack en människa till döds i sin första hunger." },
              effects: [
                { type: "blood", amount: 5 },
                {
                  type: "affected",
                  person: "Byn under Deverick",
                  key: "karpaterna.forsta-offret",
                  kind: "skada",
                  place: "borgen",
                  note: "En människa i byn under Hardestadts borg dog en natt, tömd på blod.",
                },
              ],
            },
          },
        },
      ],
    },
    doden: {
      id: "doden",
      text: "När du kommer till dig själv är det tyst. Kroppen i dina armar är lätt, som en tom säck. Ansiktet har fått en färg som du inte har sett förut, och ögonen är öppna. Det är fortfarande varmt runt munnen. Uppe vid stenmuren står Roderigo med ryggen mot dig och ber.",
      choices: [
        {
          id: "begrava",
          label: "Bär kroppen till skogen och gräv med händerna.",
          intent: "Ge den döda en grav, och dölja det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Jorden är frusen under granbarren. Det tar resten av natten. Roderigo hjälper dig med de sista spadtagen och säger inget, och när ni går tillbaka uppför stigen lägger han en hand på din axel en gång.",
              effects: [{ type: "legacy", key: "giovanni-1:forsta-hungern:dodade" }],
            },
          },
        },
        {
          id: "lamna",
          label: "Lämna kroppen där den ligger, och gå.",
          intent: "Inte se på det mer.",
          outcomes: {
            auto: {
              next: "END",
              text: "De hittar den i gryningen. Byn vet vad det betyder; byar under borgar vet alltid. Klockan ringer i tre dagar, och på den fjärde spikar någon upp ett kors av rönn på borgens port.",
              effects: [{ type: "legacy", key: "giovanni-1:forsta-hungern:dodade" }, R("byn-under-borgen")],
            },
          },
        },
      ],
    },
  },
});

export const RODERIGO_I_STALLET: Story = nightStory("deverick", {
  id: "roderigo-i-stallet",
  version: 1,
  era: "1444",
  title: "Roderigo i stallet",
  teaser: "Kusken sköter hästarna om natten, för att de inte tål honom om dagen längre.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  place: "borgen",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "stallet",
  nodes: {
    stallet: {
      id: "stallet",
      present: ["Roderigo"],
      text: "Roderigo borstar en grå sto i skenet från en enda lykta. Hästarna i spiltorna intill trampar oroligt när du kommer in, och han pratar lugnt med dem utan att vända sig om. ”De känner er på lukten”, säger han. ”Mig också, numera. Femtio år sedan jag smakade mitt första blod av en herre, och hästarna har aldrig förlåtit mig.” Han lägger ner borsten. ”Ni har frågor. Alla har det, de första nätterna.”",
      choices: [
        {
          id: "varfor",
          label: "Fråga varför han hjälper Grundarna, när han körde vagnen till middagen.",
          intent: "Förstå vems han är.",
          outcomes: { auto: { next: "berattelsen" } },
        },
        {
          id: "hastarna",
          label: "Be honom lära dig att gå bland hästarna utan att de skyggar.",
          intent: "Ta tillbaka något från livet innan.",
          roll: { pool: ["attributes.manipulation", "abilities.animal_ken"], difficulty: 7 },
          outcomes: {
            success: {
              next: "fragan",
              text: "Det tar halva natten. Du står stilla med handen utsträckt tills stoet slutar darra, och till slut lägger hon mulen i din handflata. Roderigo ler, för första gången sedan du träffade honom.",
              effects: [{ type: "legacy", key: "giovanni-1:roderigo:hastarna" }],
            },
            failure: {
              next: "fragan",
              text: "Stoet sparkar mot spiltans vägg tills det dånar. Roderigo får lugna henne i en timme. ”Det kommer”, säger han. Han låter inte som om han tror det.",
            },
          },
        },
      ],
    },
    berattelsen: {
      id: "berattelsen",
      present: ["Roderigo"],
      text: "Han berättar medan han sköter hovarna. Herr Augustus tog honom som pojke ur en stallbacke i Venedig, gav honom blod och en livré och lät honom köra vagnen i femtio år. Han har sett vad som serveras vid bordet. Han har burit ut vad som blev kvar. När Hardestadts folk kom till honom en natt för två år sedan med ett erbjudande sa han ja innan de hade talat färdigt. ”Jag förråder ingen jag tycker om”, säger han. ”Jag har bara aldrig tyckt om dem.”",
      choices: [
        {
          id: "vidare",
          label: "Säg att du förstår.",
          intent: "Låta honom tala färdigt.",
          outcomes: { auto: { next: "fragan" } },
        },
      ],
    },
    fragan: {
      id: "fragan",
      present: ["Roderigo"],
      text: "Han ser på dig över hästens rygg. ”En sak vill jag fråga”, säger han. ”Om de bad er. Grundarna, eller någon annan, en natt när ni är äldre. Om de bad er göra mig till en av er. Skulle ni göra det?” Han frågar inte som någon som hoppas.",
      choices: [
        {
          id: "aldrig",
          label: "Lova honom att du aldrig skulle göra det, vem som än ber.",
          intent: "Ge honom det han ber Gud om.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar och vänder sig mot hästen igen. ”Då ber jag för er”, säger han. ”Fast jag vet inte om det hjälper längre.”",
              effects: [
                { type: "legacy", key: "giovanni-1:lovade-roderigo" },
                { type: "legacy", key: "giovanni-1:roderigo:van" },
                {
                  type: "affected",
                  person: "Roderigo",
                  key: "karpaterna.roderigo-loftet",
                  kind: "lofte",
                  place: "borgen",
                  note: "Roderigo fick ett löfte om att aldrig bli förvandlad, av en som själv just blivit det.",
                },
              ],
            },
          },
        },
        {
          id: "radda",
          label: "Säg att du skulle göra det om det var enda sättet att rädda hans liv.",
          intent: "Vara ärlig om vad du skulle göra.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tänker länge. ”Det är ett ärligt svar”, säger han. ”Det är därför jag inte tycker om det.” Men när du går ut ur stallet ropar han efter dig att stoet heter Bella, ifall du vill veta.",
              effects: [{ type: "legacy", key: "giovanni-1:roderigo:van" }],
            },
          },
        },
        {
          id: "svara-inte",
          label: "Svara inte. Ta lyktan och gå.",
          intent: "Inte lova något du inte vet om du kan hålla.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han säger ingenting. Hästarna blir lugnare när du har gått.",
            },
          },
        },
      ],
    },
  },
});

/* ------------------------------------------------------------------ */
/* Veckan före offret.                                                 */
/* ------------------------------------------------------------------ */

export const HEMMA: Story = nightStory("veckan", {
  id: "hemma",
  version: 1,
  era: "1444",
  title: "Hemma",
  teaser: "Det är en natts ritt till byn där du växte upp. Ingen där vet vad du är.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  themes: ["violence", "sexual", "compulsion"],
  hours: 0,
  cooldown: "once",
  entry: "byn",
  nodes: {
    byn: {
      id: "byn",
      text: "Byn ser mindre ut än för tre veckor sedan. Det är samma tak och samma kyrka och samma hund som skäller vid Ferencs kvarn, men allt är som en målning av sig självt. Du hör människorna sova bakom väggarna. Du hör deras hjärtan. Någon har satt ett ljus i ditt gamla fönster, som man gör för den som är på resa.",
      choices: [
        {
          id: "anca",
          label: "Gå till Ancas dörr.",
          intent: "Se henne igen.",
          requires: [{ type: "legacy", key: "giovanni-1:sista-dagen:anca" }],
          outcomes: { auto: { next: "anca" } },
        },
        {
          id: "mihai",
          label: "Gå till prästgården och väck fader Mihai.",
          intent: "Få veta om Gud fortfarande hör dig.",
          outcomes: { auto: { next: "mihai" } },
        },
        {
          id: "rozalia",
          label: "Gå till din syster Rozálias hus.",
          intent: "Säga farväl till den som är kvar av familjen.",
          outcomes: { auto: { next: "rozalia" } },
        },
      ],
    },
    anca: {
      id: "anca",
      present: ["Anca"],
      text: "Hon öppnar i linnet med en kniv i handen, för det är mitt i natten och ingen bra människa knackar då. Sedan ser hon vem det är, och kniven sjunker. Hon drar in dig. Hon säger att du är kall som en sten, att du måste ha ridit hela natten, och hon lägger dina händer mot sin hals för att värma dem. Det är det värsta hon kunde ha gjort. Pulsen slår mot dina fingrar som någon som knackar på en dörr.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:lamnade-anca-sovande" }],
          text: "Hon öppnar i linnet med en kniv i handen. När hon ser vem det är sänker hon den inte. ”Du gick medan jag sov”, säger hon. ”Jag vaknade och sängen var kall. Den är fortfarande kall, när jag tänker på det.” Hon släpper in dig ändå. Hon säger att du ser sjuk ut, och hon tar dina händer för att se om de är varma. Pulsen i hennes handleder slår mot dina fingrar.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Berätta vad som har hänt med dig. Allt.",
          intent: "Låta henne välja själv, med öppna ögon.",
          sin: { level: 9, act: "Bröt Maskeraden inför den man älskar." },
          outcomes: {
            auto: {
              next: "END",
              text: "Hon lyssnar med händerna i knät. Hon tror dig inte först, och sedan tror hon dig, och det är värre. Till slut går hon fram och öppnar fönsterluckan mot gryningen som inte har kommit än, och säger att du ska gå innan den gör det. Vid dörren tar hon ditt ansikte mellan händerna och kysser dig, hårt, som för att se om det är sant. Det är det. Hon kommer att berätta det för en enda människa, fader Mihai, och han kommer att bära det till sin grav.",
              effects: [
                { type: "legacy", key: "giovanni-1:hemma:anca-vet" },
                R("anca"),
                {
                  type: "affected",
                  person: "Anca",
                  key: "karpaterna.anca",
                  kind: "mote",
                  place: "hemma",
                  note: "Anca fick veta vad hennes älskade hade blivit, och skickade bort hen före gryningen.",
                },
              ],
            },
          },
        },
        {
          id: "dricka",
          label: "Ta henne i famnen och dricka, lite, medan hon tror att det är en kyss.",
          intent: "Ha henne nära en sista gång, på det enda sätt du kan nu.",
          themes: ["sexual"],
          sin: { level: 7, act: "Drack av den man älskar under sken av en kyss." },
          outcomes: {
            auto: {
              next: "END",
              text: "Hon drar efter andan när tänderna går igenom, och sedan blir hon mjuk i dina armar, för kyssen gör det med dem. Det är det närmaste ni har varit varandra. När du lägger henne i sängen sover hon och ler. I morgon kommer hon att ha två små sår på halsen och en dröm hon inte kan berätta för någon, och hon kommer att vänta på att den ska komma tillbaka.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-1:hemma:drack-av-anca" },
                {
                  type: "affected",
                  person: "Anca",
                  key: "karpaterna.anca",
                  kind: "skada",
                  place: "hemma",
                  note: "Anca vaknade med sår på halsen och en längtan hon inte kunde förklara.",
                },
              ],
            },
          },
        },
        {
          id: "farval",
          label: "Säg att du har fått arbete långt borta, och att hon inte ska vänta.",
          intent: "Släppa henne fri med en lögn som går att leva med.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tror dig, för hon vill inte tro något annat. Hon frågar om du kommer att skriva. Du säger ja. Det är den andra lögnen i natt, och den kostar mer än den första.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:hemma:slappte-anca" },
                {
                  type: "affected",
                  person: "Anca",
                  key: "karpaterna.anca",
                  kind: "mote",
                  place: "hemma",
                  note: "Anca fick ett farväl och ett löfte om brev som aldrig kom.",
                },
              ],
            },
          },
        },
      ],
    },
    mihai: {
      id: "mihai",
      present: ["Fader Mihai"],
      text: "Fader Mihai öppnar med ett ljus i handen. Han ser på dig länge, och han ser något, för han tar inte ett steg tillbaka men inte heller fram. Bakom honom i hallen hänger krucifixet, och för första gången i ditt liv gör det ont att titta på det, en dov värk bakom ögonen som när man ser in i solen. ”Kom in”, säger han till slut. ”Om du kan.”",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:prasten-har-brevet" }],
          text: "Fader Mihai öppnar med ett ljus i handen och med ditt brev, det parfymerade, i den andra. Han har burit det på sig sedan du gick. ”Prästen i Sankt Gellért var här i går”, säger han. ”Dominikanerna har varit i hans socken och frågat om herr Giovanni.” Bakom honom hänger krucifixet, och det gör ont att se på det. ”Kom in”, säger han. ”Om du kan.”",
        },
      ],
      choices: [
        {
          id: "bikta",
          label: "Gå in, knäfall och bikta vad du har blivit.",
          intent: "Pröva om nåden räcker också för dig.",
          roll: { pool: ["virtues.conscience"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Tröskeln släpper in dig. Du talar till golvet, och han lyssnar, och när du är klar säger han att han inte vet om Gud förlåter det du är. Men han förlåter det du har gjort, så långt han kan. Han lägger inte handen på ditt huvud. Han lägger den på din axel, och den blir kvar där tills du slutar skaka.",
              effects: [
                { type: "willpower", amount: 1 },
                { type: "legacy", key: "giovanni-1:hemma:biktade-sig" },
                {
                  type: "affected",
                  person: "Fader Mihai",
                  key: "karpaterna.mihai",
                  kind: "mote",
                  place: "hemma",
                  note: "Fader Mihai tog emot bikten från något som inte längre var en människa, och bar den för sig själv.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Du kommer inte över tröskeln. Det är inte en vägg, det är något värre: en vetskap om att du inte är välkommen. Han ser det hända, och han förstår. Han gör korstecknet, långsamt, inte mot dig utan för dig, och stänger dörren.",
              effects: [{ type: "legacy", key: "giovanni-1:hemma:stangd-ute" }],
            },
          },
        },
        {
          id: "varna",
          label: "Stanna på tröskeln och varna honom för dominikanerna och för herr Giovanni.",
          intent: "Skydda byn från det som kommer efter dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han lyssnar och nickar. Han frågar inte hur du vet. När du går hör du honom börja be, högt, på latin, de böner som är till för de döda.",
              effects: [{ type: "legacy", key: "giovanni-1:hemma:varnade-mihai" }],
            },
          },
        },
        {
          id: "glomma",
          label: "Se honom i ögonen och befall honom att glömma att du var här, och att du någonsin gick.",
          intent: "Radera spåret efter dig i byn.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          themes: ["compulsion"],
          sin: { level: 8, act: "Tog bort minnet av sig själv ur en präst." },
          outcomes: {
            auto: {
              next: "END",
              text: "Hans ögon blir tomma som fönster i ett hus där ingen bor. När du går ut står han kvar i dörren och undrar varför han är vaken. I morgon kommer han att leta efter ett brev som han inte vet varför han letar efter.",
              effects: [
                { type: "legacy", key: "giovanni-1:hemma:raderade-mihai" },
                {
                  type: "affected",
                  person: "Fader Mihai",
                  key: "karpaterna.mihai",
                  kind: "skada",
                  place: "hemma",
                  note: "Fader Mihai miste minnet av en av sina församlingsbor, och bad för någon han inte längre visste fanns.",
                },
              ],
            },
          },
        },
      ],
    },
    rozalia: {
      id: "rozalia",
      present: ["Rozália"],
      text: "Din syster Rozália sitter uppe med sin man, som har feber, och hon ser inte förvånad ut när du står i dörren. Hon har alltid varit den av er som inte blev förvånad. Hon ger dig soppa. Du låtsas äta den. Hon ser på dig medan du låtsas, och sedan säger hon: ”Mor såg ut så där innan hon dog. Som om hon redan var någon annanstans.” Mannen i sängen andas som en blåsbälg. Han kommer inte att se sommaren, om ingen hjälper honom.",
      choices: [
        {
          id: "blod",
          label: "Skär dig i handen och ge mannen ditt blod, utan att säga vad det är.",
          intent: "Låta honom leva, vad det än gör med honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han dricker i feberyra utan att veta vad. I gryningen sitter han upp i sängen och ber om bröd. Rozália ser på din hand, som redan har läkt, och säger ingenting. I sju år kommer han att vara starkare än någon man i byn, och han kommer att drömma om dig varje natt och vakna med en törst som inget vatten släcker.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-1:hemma:gav-blod-till-svagern" },
                {
                  type: "affected",
                  person: "Rozália",
                  key: "karpaterna.rozalia",
                  kind: "hjalp",
                  place: "hemma",
                  note: "Rozálias man överlevde febern med ett syskons blod, och vaknade med en törst han inte kunde förklara.",
                },
              ],
            },
          },
        },
        {
          id: "farval",
          label: "Sitt hos henne tills hanen gal, och prata om mor.",
          intent: "Ha en natt med familjen, den sista.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ni pratar om mor och om äppelträdet och om den vintern då ni båda nästan svalt. Hon skrattar två gånger. Precis innan hanen gal reser du dig, och hon frågar inte vart du ska. Hon säger bara: ”Kom inte tillbaka om det gör dig illa.”",
              effects: [
                { type: "willpower", amount: 1 },
                { type: "legacy", key: "giovanni-1:hemma:natten-hos-rozalia" },
                {
                  type: "affected",
                  person: "Rozália",
                  key: "karpaterna.rozalia",
                  kind: "mote",
                  place: "hemma",
                  note: "Rozália satt uppe en sista natt med sitt syskon och frågade inte vart hen skulle.",
                },
              ],
            },
          },
        },
        {
          id: "dricka",
          label: "Hungern är för stark. Ta mannen i sängen medan hon hämtar vatten.",
          intent: "Göra det som odjuret vill, där det kostar minst.",
          sin: { level: 4, act: "Drack en sjuk man till döds i sin systers hus." },
          requires: [{ type: "hungry" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Det går fort, för det fanns inte mycket kvar i honom. När Rozália kommer tillbaka med hinken sitter du vid sängen med händerna i knät, och han ligger stilla. Hon tror att febern tog honom. Hon gråter mot din axel, och du håller om henne och känner hans blod värma dig inifrån.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-1:hemma:drack-svagern" },
                {
                  type: "affected",
                  person: "Rozália",
                  key: "karpaterna.rozalia",
                  kind: "skada",
                  place: "hemma",
                  note: "Rozália förlorade sin man en natt hennes syskon var på besök, och tröstades av den som tog honom.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const LOTHARS_JAKT: Story = nightStory("veckan", {
  id: "lothars-jakt",
  version: 1,
  era: "1444",
  title: "Lothars jakt",
  teaser: "Någon har följt dig i tre nätter. Han är inte bra på att gömma sig. Han vill bli sedd.",
  type: "street",
  register: "street",
  area: "karpaterna",
  place: "klostret",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  entry: "skuggan",
  nodes: {
    skuggan: {
      id: "skuggan",
      text: "Tre nätter har du sett samma rörelse i ögonvrån: en ryttare på åsen, en eld som släcks när du kommer närmare, en lukt av läder och olja. I natt går du ut ur klosterträdgården ensam, med flit, ner mot vägen där de korsfästa fortfarande hänger. Fåglarna har tagit ögonen.",
      choices: [
        {
          id: "lyssna",
          label: "Stanna under korsen och lyssna efter dem.",
          intent: "Se dem innan de ser dig.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "motet",
              text: "Sex stycken, i en halvcirkel i skogen, med armborst. Och en sjunde, som sitter på en sten och skalar ett äpple. Du vet vem det är innan han tittar upp.",
            },
            failure: {
              next: "motet",
              text: "Den första du ser är honom, för han vill att du ska se honom. Sedan hör du armborstens strängar spännas runt omkring dig, sex stycken.",
            },
          },
        },
      ],
    },
    motet: {
      id: "motet",
      present: ["Lothar"],
      text: "Lothar torkar kniven mot låret och reser sig. Ärret har blivit djupare sedan middagen, som om det har öppnats och läkt igen. ”Herr Claudius vet att du ljuger för honom”, säger han. ”Han tycker att det är rörande. Jag tycker inte det. Jag tycker att det är min chans.” Han slår ut med händerna. ”Jag vet vad han ska göra med munken. Jag vet vad duvan är till. Jag har tjänat herrskapet i hundrafemtio år och jag har fått deras blod varje fullmåne och jag har aldrig fått bli som de. Hjälp mig att komma bort från dem, och du får veta allt.”",
      choices: [
        {
          id: "affar",
          label: "Gör affären. Lova honom fri lejd till Grundarna.",
          intent: "Få veta vad duvan är, före offret.",
          outcomes: {
            auto: {
              next: "duvan",
            },
          },
        },
        {
          id: "doda",
          label: "Gå fram och döda honom innan hans skyttar hinner tänka.",
          intent: "Göra slut på honom, för Dorottyas och Roderigos skull och för din egen.",
          sin: { level: 3, act: "Dödade Lothar med berått mod." },
          roll: { pool: ["attributes.dexterity", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              sin: { level: 3, act: "Dödade Lothar med berått mod." },
              text: "Han hinner inte ens bli förvånad. Det är hans egen kniv du använder, och han dör med äpplet i den andra handen. Skyttarna flyr; de har aldrig älskat honom. Du står kvar under korsen med hans blod på händerna, och för en gång skull är det inte hungern som gjorde det.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-1:dodade-lothar" },
                R("lothar"),
                {
                  type: "affected",
                  person: "Lothar",
                  key: "karpaterna.lothar",
                  kind: "skada",
                  place: "klostret",
                  note: "Lothar dödades under korsen vid vägen, med sin egen kniv, efter hundrafemtio år i Giovannis tjänst.",
                },
              ],
            },
            failure: {
              next: "END",
              sin: null,
              text: "Han har varit soldat i ett och ett halvt sekel och han ser dig komma. Kniven går in i din axel i stället. Armborstskotten kommer samtidigt. Du tar dig tillbaka till klostret på knäna, och han ropar efter dig att erbjudandet står kvar. Han kommer att leva länge efter den här natten.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:lothar-lever" },
              ],
            },
          },
        },
        {
          id: "grundarna",
          label: "Säg ja, men led honom rakt in i Hardestadts händer.",
          intent: "Få både vetskapen och hans huvud.",
          sin: { level: 6, act: "Lämnade ut en man till tortyr under ett falskt löfte." },
          outcomes: {
            auto: {
              next: "duvan-svek",
              effects: [
                {
                  type: "affected",
                  person: "Lothar",
                  key: "karpaterna.lothar",
                  kind: "skada",
                  place: "borgen",
                  note: "Lothar fick ett löfte om fri lejd av någon som redan hade bestämt sig för att lämna ut honom.",
                },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Vänd honom ryggen och gå. Han är inte din att döma.",
          intent: "Inte röra honom, varken med hjälp eller med kniv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du hör honom skratta bakom dig, länge, och sedan hör du hästarna ge sig av österut. Han kommer att hitta en annan herre. Lothars sort gör alltid det.",
              effects: [{ type: "legacy", key: "giovanni-1:lothar-lever" }],
            },
          },
        },
      ],
    },
    duvan: {
      id: "duvan",
      present: ["Lothar"],
      text: "Han talar snabbt, som någon som har burit något länge. Duvan som Claudius ska ge Japheth som fredsgåva är inte en duva. Det är ett kärl. Herr Augustus har låtit tillverka den i Venedig av ben, glas och något annat, och den är gjord för att fånga det som lämnar en kropp när den dör. Inte Japheths. Hans fars. ”De ska ta Cappadocius själ”, säger Lothar. ”Och ställa den i en monstrans i Venedig, och tala med den när de vill. Och om ni frågar mig hur man stoppar det, så vet jag bara en sak: en själ går dit blodet säger åt den. Giovannis blod på duvan, så går den fel väg.”",
      choices: [
        {
          id: "hall",
          label: "Håll ditt ord. Ge honom ett brev till Grundarna och låt honom rida.",
          intent: "Hålla det du lovade, också till honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar brevet och kysser det, och sedan din hand. Ni ser aldrig varandra som de ni var den här natten igen.",
              effects: [
                { type: "legacy", key: "giovanni-1:lothar-salde-duvan" },
                { type: "legacy", key: "giovanni-1:lothar-lever" },
                { type: "legacy", key: "giovanni-1:visste-om-duvan" },
              ],
            },
          },
        },
      ],
    },
    "duvan-svek": {
      id: "duvan-svek",
      present: ["Lothar"],
      text: "Ni rider sida vid sida mot vadstället, där du har sagt att Grundarnas folk ska möta honom med lejdebrevet. Han pratar hela vägen, snabbt, som någon som har burit något länge. Duvan som Claudius ska ge Japheth är inget fredstecken. Den är ett kärl av ben och glas, gjort i Venedig för att fånga en själ när den lämnar kroppen. Inte Japheths. Hans fars. ”Giovannis blod på den”, säger Lothar, ”och den går fel väg. Det är allt jag vet.” Vid vadstället lyser facklor. Han ser dem, och han ser rosorna på sköldarna, och han slutar tala.",
      choices: [
        {
          id: "lamna-ut",
          label: "Låt Hardestadts ryttare som väntar vid vadstället ta honom.",
          intent: "Det var det du bestämde dig för.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han förstår det när han ser rosorna på deras sköldar. Han ropar ditt namn medan de binder honom, inte i vrede, nästan förvånat. Hardestadt kommer att få veta allt han vet, och lite till, under de tre nätter det tar innan han slutar tala. Hans skrik hörs över hela borggården.",
              effects: [
                { type: "legacy", key: "giovanni-1:lothar-salde-duvan" },
                { type: "legacy", key: "giovanni-1:lamnade-ut-lothar" },
                { type: "legacy", key: "giovanni-1:visste-om-duvan" },
                {
                  type: "affected",
                  person: "Lothar",
                  key: "karpaterna.lothar",
                  kind: "skada",
                  place: "borgen",
                  note: "Lothar lämnades till Hardestadts torterare av den han trodde skulle rädda honom.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const MARIANNAS_TYSTNAD: Story = nightStory("veckan", {
  id: "mariannas-tystnad",
  version: 1,
  era: "1444",
  title: "Mariannas tystnad",
  teaser: "Kvinnan från silverfatet fastar i en cell i klostret. Hon talar inte, men hon skriver.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  place: "klostret",
  themes: ["sexual"],
  hours: 0,
  cooldown: "once",
  entry: "cellen",
  nodes: {
    cellen: {
      id: "cellen",
      present: ["Marianna"],
      text: "Cellen är så smal att ni båda inte kan sitta på britsen samtidigt, så du sätter dig på golvet. Marianna har klippt av sig håret. Det röda ligger i en hög under fönstret som en sovande räv. Hon är så mager att hon ser genomskinlig ut i ljuset, och hon har en griffeltavla i knät. Hon skriver något, sudar ut det, skriver igen och vänder tavlan mot dig. DU SÅG PÅ MIG.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sag-marianna", value: false }],
          text: "Cellen är så smal att ni båda inte kan sitta på britsen samtidigt, så du sätter dig på golvet. Marianna har klippt av sig håret. Det röda ligger i en hög under fönstret. Hon är så mager att hon ser genomskinlig ut, och hon har en griffeltavla i knät. Hon skriver något, sudar ut det, skriver igen och vänder tavlan mot dig. DU SÅG BORT. ALLA SÅG BORT.",
        },
      ],
      choices: [
        {
          id: "ge-blod",
          label: "Bit upp din handled och håll fram den till henne.",
          intent: "Ge henne kraft att överleva fastan, och det som kommer.",
          outcomes: {
            auto: {
              next: "blodet",
            },
          },
        },
        {
          id: "ta-blod",
          label: "Be om hennes blod. Hon har druckit av Claudius, och du vill veta vad han är.",
          intent: "Smaka hans hemligheter i henne.",
          sin: { level: 7, act: "Drack av en fastande kvinna som inte kunde säga nej." },
          outcomes: {
            auto: {
              next: "blodet",
              effects: [
                { type: "flag", key: "karpaterna.tog-av-marianna", value: true },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "karpaterna.marianna-togs",
                  kind: "skada",
                  place: "klostret",
                  note: "Marianna, svag av fasta, gav sitt blod till någon från samma bord eftersom hon inte kunde säga nej.",
                },
              ],
            },
          },
        },
        {
          id: "sitta",
          label: "Säg ingenting. Sitt hos henne tills det ljusnar.",
          intent: "Låta tystnaden vara hennes.",
          outcomes: { auto: { next: "tystnaden" } },
        },
      ],
    },
    blodet: {
      id: "blodet",
      present: ["Marianna"],
      text: "Det är inte som med människor. Det finns ingen hunger i det, bara en sorts igenkänning, som när två som har varit med om samma olycka ser varandra över en gata. Hennes läppar är kalla. Hon blundar. Efteråt skriver hon länge, sudar inte ut något den här gången, och räcker dig tavlan. DUVAN ÄR INGEN FREDSGÅVA. JAG HAR SETT DEN I CLAUDIUS RESKISTA. DEN ÄR TOM INUTI.",
      variants: [
        {
          when: [{ type: "flag", key: "karpaterna.tog-av-marianna" }],
          text: "Hon drar upp ärmen själv, utan att se på dig, och lägger armen över ditt knä. Hennes blod är tunt av fasta och smakar av järn och av något annat, något gammalt och kallt som är Claudius. Du ser det han har sett genom henne: en reskista, ett tyg som viks undan, en fågel av ben och glas med en tom kropp. När du släpper henne skriver hon. NU VET DU. NU ÄR DU SKYLDIG MIG.",
        },
      ],
      choices: [
        {
          id: "ga",
          label: "Lova att du ska göra något åt det.",
          intent: "Ge henne ett skäl att leva till offret.",
          outcomes: {
            auto: {
              next: "END",
              effects: [
                { type: "legacy", key: "giovanni-1:visste-om-duvan" },
                { type: "legacy", key: "giovanni-1:marianna:blodet" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "karpaterna.marianna-blodet",
                  kind: "mote",
                  place: "klostret",
                  note: "Marianna delade blod med någon från samma bord under sin tystnad, och skrev det hon visste om duvan.",
                },
              ],
            },
          },
        },
      ],
    },
    tystnaden: {
      id: "tystnaden",
      present: ["Marianna"],
      text: "Hon ser på dig en lång stund. Sedan lägger hon ifrån sig tavlan och lutar huvudet mot väggen. Klockorna ringer till vigilia, sedan laudes. Någon gång före gryningen sträcker hon ut handen och lägger den på din fot, och låter den ligga där. Det är allt. Det är mer än någon har gett dig sedan middagen.",
      choices: [
        {
          id: "ga",
          label: "Gå när solen är på väg, utan ett ord.",
          intent: "Hålla hennes löfte åt henne.",
          outcomes: {
            auto: {
              next: "END",
              effects: [
                { type: "willpower", amount: 1 },
                { type: "legacy", key: "giovanni-1:marianna:tystnaden" },
                {
                  type: "affected",
                  person: "Marianna",
                  key: "karpaterna.marianna-tystnaden",
                  kind: "mote",
                  place: "klostret",
                  note: "Marianna fick en natt av tystnad i sällskap, och höll sitt löfte.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const DURGAS_LAGER: Story = nightStory("veckan", {
  id: "durgas-lager",
  version: 1,
  era: "1444",
  title: "Durgas läger",
  teaser: "De resande har slagit läger två timmar söderut. Den gamla kvinnan från värdshuset väntar.",
  type: "lore",
  register: "private",
  area: "karpaterna",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "elden",
  nodes: {
    elden: {
      id: "elden",
      present: ["Durga Syn"],
      text: "Lägret är fyra vagnar i en glänta och en eld som någon har hållit vid liv sedan solnedgången. De resande går ur vägen för dig utan att se på dig; de vet. Synovea, tiggerskan från Röda lammet, sitter närmast elden, och hon är inte gammal i natt. Hon är något annat, något som har haft många ansikten och valt det här för att det är ofarligt. ”Sätt dig”, säger hon. ”Jag läser i blod. Du vet vad det kostar.”",
      choices: [
        {
          id: "betala",
          label: "Skär dig i fingret och låt några droppar falla i hennes skål.",
          intent: "Betala det hon ber om.",
          outcomes: {
            auto: { next: "skalen", effects: [{ type: "blood", amount: -1 }] },
          },
        },
        {
          id: "minne",
          label: "Fråga om hon tar något annat än blod.",
          intent: "Behålla blodet; du har för lite.",
          outcomes: { auto: { next: "minnet" } },
        },
      ],
    },
    minnet: {
      id: "minnet",
      present: ["Durga Syn"],
      text: "”Ett minne”, säger hon. ”Det vackraste du har från tiden innan. Jag tar det, och du får aldrig tillbaka det.” Hon väntar. Elden sprakar. Någonstans i lägret gråter ett spädbarn, och en kvinna sjunger för det.",
      choices: [
        {
          id: "ge",
          label: "Ge henne minnet.",
          intent: "Det är bara ett minne.",
          outcomes: {
            auto: {
              next: "skalen",
              text: "Hon lägger handen mot din panna. Det gör inte ont. Efteråt vet du att du har haft något, men inte vad, och du kommer att leta efter det resten av din existens i ansikten och dofter och sånger som nästan påminner.",
              effects: [{ type: "legacy", key: "giovanni-1:gav-durga-ett-minne" }],
            },
          },
        },
        {
          id: "blod-anda",
          label: "Säg nej, och ge henne blodet ändå.",
          intent: "Behålla det som är ditt.",
          outcomes: { auto: { next: "skalen", effects: [{ type: "blood", amount: -1 }] } },
        },
      ],
    },
    skalen: {
      id: "skalen",
      present: ["Durga Syn"],
      text: "Hon rör om i skålen med lillfingret och ser länge. ”Ägget”, säger hon till slut. ”Du minns ägget jag knäckte i borgen, och att det blödde. Det var inte ett tecken. Det var ett löfte. Ni som satt vid bordet ska bära det här i femhundra år. Ni ska vara där när den döde talar igen, i en stad som inte finns än, på andra sidan havet.” Hon lyfter blicken. ”Profetior är inte stenar. De är lera. Så jag frågar dig, eftersom ingen annan har gjort det: vad vill du att den ska betyda?”",
      choices: [
        {
          id: "skydda",
          label: "Att du ska skydda de döda från dem som vill äga dem.",
          intent: "Göra profetian till en uppgift.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar långsamt. ”Det är ett tungt svar. Bär det väl.” Hon häller ut skålen i elden, och lågan blir blå ett ögonblick.",
              effects: [{ type: "legacy", key: "giovanni-1:profetian:skydda" }],
            },
          },
        },
        {
          id: "hamnd",
          label: "Att du ska se Giovanni falla, en efter en.",
          intent: "Göra profetian till ett vapen.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Hämnd är ett bra skäl att leva i hundra år”, säger hon. ”Det är ett dåligt skäl att leva i fem hundra.” Hon häller ut skålen. Lågan blir röd.",
              effects: [{ type: "legacy", key: "giovanni-1:profetian:hamnd" }],
            },
          },
        },
        {
          id: "fri",
          label: "Att den inte ska betyda något alls. Du vill vara fri från den.",
          intent: "Vägra ödet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skrattar, det första riktiga skratt du har hört sedan middagen, och klappar dig på kinden. ”Det är det klokaste svaret och det enda som inte går”, säger hon. Lågan blir inte någon färg alls. Den slocknar.",
              effects: [{ type: "legacy", key: "giovanni-1:profetian:fri" }],
            },
          },
        },
      ],
    },
  },
});

export const PAUL_I_RODA_LAMMET: Story = nightStory("veckan", {
  id: "paul-i-roda-lammet",
  version: 1,
  era: "1444",
  title: "Paul i Röda lammet",
  teaser: "Soldaten som höll löftet ligger i stallet på Röda lammet med brutna revben.",
  type: "personal",
  register: "private",
  area: "karpaterna",
  place: "roda-lammet",
  themes: ["violence", "compulsion"],
  hours: 0,
  cooldown: "once",
  requires: [
    {
      type: "any",
      of: [
        { type: "legacy", key: "giovanni-1:holl-loftet-till-paul" },
        { type: "legacy", key: "giovanni-1:holl-dorren-for-paul" },
        { type: "legacy", key: "giovanni-1:gav-upp-for-paul" },
      ],
    },
  ],
  entry: "stallet",
  nodes: {
    stallet: {
      id: "stallet",

      text: "Sigismund har låtit Paul ligga i stallet, för han kan inte betala för ett rum och värden kan inte förmå sig att kasta ut honom. Marchettus slag syns fortfarande: ena ögat är igensvullet, och han andas försiktigt, som om luften gjorde ont. Benet som turkarna förstörde är värre nu. När han ser dig försöker han sätta sig upp. ”Jag visste att någon av er skulle komma”, säger han. ”Jag visste inte att ni skulle se ut så här.”",
      choices: [
        {
          id: "ghoul",
          label: "Ge honom ditt blod. Låt det läka honom, och binda honom till dig.",
          intent: "Göra honom hel, och göra honom din.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han dricker från din handled som en törstig man dricker vatten. Färgen kommer tillbaka i ansiktet. Benet rätar ut sig med ett ljud som får hästarna att stampa, och han ställer sig upp för första gången på tre år utan att stödja sig. Han gråter. Sedan ser han på dig, och i blicken finns redan något du inte bett om: tacksamhet som håller på att bli något annat. Han kommer att följa dig till Rom, och längre.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-1:paul-ghoul" },
                {
                  type: "affected",
                  person: "Paul",
                  key: "karpaterna.paul",
                  kind: "hjalp",
                  place: "roda-lammet",
                  note: "Paul fick sitt ben tillbaka och ett band han aldrig kan lösa.",
                },
              ],
            },
          },
        },
        {
          id: "pengar",
          label: "Ge honom pengar och be Sigismund skaffa en bartskärare.",
          intent: "Hjälpa honom som en människa hjälper en annan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tar pengarna och skäms över det. Benet kommer aldrig att bli bra, men revbenen läker, och till sommaren får han tjänst som vakt i Brassó. Han kommer att berätta för sina barnbarn om natten då de fina herrskapen åt varandra, och ingen kommer att tro honom.",
              effects: [
                { type: "capital", amount: -1, note: "Bartskäraren till Paul." },
                { type: "legacy", key: "giovanni-1:paul-fri" },
                {
                  type: "affected",
                  person: "Paul",
                  key: "karpaterna.paul",
                  kind: "hjalp",
                  place: "roda-lammet",
                  note: "Paul fick läkare och pengar, och levde ett vanligt liv.",
                },
              ],
            },
          },
        },
        {
          id: "glomma",
          label: "Ta minnet av middagen ifrån honom, så att han kan sova.",
          intent: "Befria honom från det han såg.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          themes: ["compulsion"],
          sin: { level: 9, act: "Tog bort ett minne ur en man som inte bett om det." },
          outcomes: {
            auto: {
              next: "END",
              text: "Han slutar mitt i en mening och ser förvirrad på dig, och sedan på sitt ben. Han vet inte varför han ligger i ett stall. Han vet inte vem du är. Han tackar dig ändå för vattnet.",
              effects: [
                { type: "legacy", key: "giovanni-1:paul-glomde" },
                {
                  type: "affected",
                  person: "Paul",
                  key: "karpaterna.paul",
                  kind: "skada",
                  place: "roda-lammet",
                  note: "Paul miste minnet av natten hos herr Giovanni, och av dem som räddade honom.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const KATAKOMBERNA: Story = nightStory("veckan", {
  id: "katakomberna",
  version: 1,
  era: "1444",
  title: "Under S:t Timoteus",
  teaser: "Klostrets katakomber går djupare än munkarna säger. Någon arbetar där nere om nätterna.",
  type: "lore",
  register: "private",
  area: "karpaterna",
  place: "klostret",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "trappan",
  nodes: {
    trappan: {
      id: "trappan",
      text: "Trappan bakom altaret går ner i berget, förbi gravnischer där munkar har legat i tre hundra år, förbi en rad nyare nischer med nyare ben. Längre ner hör du hackor. Fyra män i tempelriddarnas mantlar arbetar i skenet av en enda fackla, och de arbetar som ingen levande arbetar: utan att vila, utan att tala, utan att andas. En av dem vänder sig om. Det är en av dem som överföll vagnarna på vägen hit. Du såg honom dö.",
      choices: [
        {
          id: "tala",
          label: "Tala till honom. Fråga vad han är.",
          intent: "Förstå vad Japheth har gjort med dem.",
          outcomes: { auto: { next: "riddaren" } },
        },
        {
          id: "forbi",
          label: "Gå förbi dem, djupare in.",
          intent: "Hitta det munkarna gömmer.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: { next: "kistan" },
            failure: {
              next: "END",
              text: "Gångarna förgrenar sig och förgrenar sig igen. Facklan brinner ner. Du kommer upp i trädgården strax före gryningen, med jord under naglarna och känslan av att ha gått förbi något viktigt flera gånger.",
            },
          },
        },
      ],
    },
    riddaren: {
      id: "riddaren",
      text: "Han svarar inte. Han ser på dig med ögon som är fuktiga men inte blinkar, och sedan vänder han sig tillbaka till väggen och fortsätter hacka. Du lägger handen på hans arm. Den är kall som din. Det finns ingen puls, ingen andning, ingenting, och ändå arbetar han. Han blev välsignad, förstår du. Japheth sa till dig att välsigna dem, och de reste sig.",
      choices: [
        {
          id: "ga-vidare",
          label: "Gå djupare, förbi dem.",
          intent: "Se vad de gräver mot.",
          outcomes: {
            auto: {
              next: "kistan",
              effects: [{ type: "legacy", key: "giovanni-1:visste-om-riddarna" }],
            },
          },
        },
        {
          id: "vila",
          label: "Försök ge honom vila: säg de ord över honom som prästen säger över de döda.",
          intent: "Släppa honom fri från arbetet.",
          roll: { pool: ["virtues.conscience"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han stannar mitt i ett hugg. Hackan faller. Han sjunker ihop vid väggen, och den här gången är det bara en kropp. De andra tre arbetar vidare som om ingenting hänt. När du kommer upp står Japheth i trädgården och ser på dig, och han säger ingenting, men han nickar.",
              effects: [
                { type: "legacy", key: "giovanni-1:gav-riddaren-vila" },
                { type: "legacy", key: "giovanni-1:visste-om-riddarna" },
              ],
            },
            failure: {
              next: "END",
              text: "Orden är bara ord. Han hackar vidare. Du lämnar honom där med de andra, och när du kommer upp i trädgården vet du något om Japheth som du inte visste förut, och som du önskar att du inte visste.",
              effects: [{ type: "legacy", key: "giovanni-1:visste-om-riddarna" }],
            },
          },
        },
      ],
    },
    kistan: {
      id: "kistan",
      text: "Längst in, där gången slutar i berget, står en träask under en tygbit. Den är äldre än klostret; träet är så torrt att det känns som papper. Inuti ligger en svepning av gulnat linne, ett par slitna tygskor och en lapp på grekiska som du inte kan läsa. Det luktar av havet. Det luktar av något som har varit under vatten länge och torkat.",
      choices: [
        {
          id: "ta",
          label: "Ta svepningen och skorna.",
          intent: "Ha dem när du behöver dem, utan att behöva be.",
          sin: { level: 7, act: "Stal Noas svepning ur Japheths gömma." },
          outcomes: {
            auto: {
              next: "END",
              text: "Linnet är lättare än det ser ut. När du bär det uppför trappan känns det som om någon går bakom dig hela vägen, men när du vänder dig om är det bara riddarnas hackor som hörs.",
              effects: [
                {
                  type: "item",
                  key: "svepningen",
                  name: "Svepningen",
                  description: "Gulnat linne ur Japheths träask. Den lät Noa se själarnas strömmar.",
                  state: "dormant",
                },
                {
                  type: "item",
                  key: "skorna",
                  name: "Tygskorna",
                  description: "Slitna skor av tyg. Med dem går man där andevindarna blåser.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-1:svepningen" },
                { type: "legacy", key: "giovanni-1:stal-svepningen" },
                {
                  type: "affected",
                  person: "Japheth",
                  key: "karpaterna.japheth-asken",
                  kind: "skada",
                  place: "klostret",
                  note: "Japheths äldsta gömma öppnades och tömdes av någon han hade tagit emot i sitt kloster.",
                },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Lägg tillbaka tygbiten. Det här är hans att ge.",
          intent: "Låta Japheth bestämma.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du lägger tygbiten exakt som den låg. Nästa natt, när du talar med Japheth, ser han på dina naglar, och sedan in i dina ögon, och ler.",
              effects: [{ type: "legacy", key: "giovanni-1:sag-asken" }],
            },
          },
        },
      ],
    },
  },
});

export const INKVISITIONEN: Story = nightStory("veckan", {
  id: "inkvisitionen",
  version: 1,
  era: "1444",
  title: "Dominikanerna",
  teaser: "Det har talats om dig. Nu har någon lyssnat.",
  type: "street",
  register: "street",
  area: "karpaterna",
  place: "roda-lammet",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "count", prefix: "karpaterna.rykte.", min: 2 }],
  entry: "lammet",
  nodes: {
    lammet: {
      id: "lammet",
      present: ["Fader Dominic"],
      text: "Röda lammet är fullt av folk som inte borde vara där en vardagsnatt: bönder från tre byar, en präst du känner igen, och vid det bästa bordet en dominikan med smala händer och en vit kåpa utan en enda fläck. Han heter fader Dominic, och han är här för att höra vittnen. Bredvid honom sitter broder Clement med ett blått öga från middagens natt. Han pekar på dig när du kommer in. Han har inte glömt dig. ”Den där”, säger han. ”Den där satt vid djävulens bord.”",
      choices: [
        {
          id: "tala",
          label: "Gå fram till dominikanen och tala för dig själv.",
          intent: "Övertyga honom om att Clement är galen.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Du talar om munkens slag mot huvudet, om hans feber, om att han spottade på herr Giovannis namn innan han ens hade träffat honom. Fader Dominic lyssnar och antecknar. Han tackar dig. Han ber dig komma tillbaka i morgon, i dagsljus, så att han kan se dig ordentligt. Du kommer inte. Han kommer att minnas det, och hans orden har ett gott minne.",
              effects: [{ type: "legacy", key: "giovanni-1:inkvisitionen:dominic-minns" }],
            },
            failure: {
              next: "elden",
              text: "Han lyssnar, och när du är klar ber han dig ta ett krucifix i handen. Bara en formalitet. Hela rummet ser på dig.",
            },
          },
        },
        {
          id: "clement",
          label: "Vänd dig till Clement i stället, och be om förlåtelse för det som hände vid bordet.",
          intent: "Nå den troende i honom.",
          requires: [{ type: "legacy", key: "giovanni-1:raddade-clement" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Han tystnar. Han minns vem som tog honom ur ladan. Han sätter sig ner, och efter en lång stund säger han till dominikanen att han kan ha tagit fel på ansiktet, att det var mörkt, att hans huvud inte är vad det varit. Fader Dominic ser länge på honom och sedan på dig. Han skriver något i sin bok, och stänger den.",
              effects: [
                { type: "legacy", key: "giovanni-1:clement-skonade" },
                {
                  type: "affected",
                  person: "Broder Clement",
                  key: "karpaterna.clement-lammet",
                  kind: "mote",
                  place: "roda-lammet",
                  note: "Broder Clement tog tillbaka sitt vittnesmål inför inkvisitorn, för att han mindes vem som räddat honom.",
                },
              ],
            },
          },
        },
        {
          id: "syndabock",
          label: "Peka ut den gamla tiggerskan som sitter vid elden. Hon var också där.",
          intent: "Ge dem någon annan att bränna.",
          sin: { level: 5, act: "Pekade ut en oskyldig för inkvisitionen." },
          outcomes: {
            auto: {
              next: "END",
              text: "Rummet vänder sig mot henne. Hon ser upp från sin skål, och hon ser på dig, och du vet att det inte är en gammal kvinna, att det aldrig har varit en. Ändå går hon med dem utan motstånd. I gryningen tänder de bålet på torget i Sankt Gellért. Den som brinner är en annan gammal kvinna, för de tog fel på väg i natt. Synovea står i folkmassan och ser på. Sedan ser hon på dig.",
              effects: [
                { type: "legacy", key: "giovanni-1:inkvisitionen:pekade-ut" },
                {
                  type: "affected",
                  person: "Byn under Deverick",
                  key: "karpaterna.balet",
                  kind: "skada",
                  place: "roda-lammet",
                  note: "En gammal kvinna brändes i Sankt Gellért i stället för den som hade blivit utpekad.",
                },
              ],
            },
          },
        },
        {
          id: "fly",
          label: "Gå ut igen, innan någon hinner resa sig.",
          intent: "Inte stanna och ta reda på vad de vet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ingen följer efter, inte i natt. Men när du kommer till klostret står det tre ryttare i vit kåpa vid grinden och talar med portvakten. Dominikanerna har ditt ansikte nu. De har tålamod.",
              effects: [{ type: "legacy", key: "giovanni-1:inkvisitionen:jagar" }],
            },
          },
        },
      ],
    },
    elden: {
      id: "elden",
      present: ["Fader Dominic"],
      text: "Krucifixet är av trä och mässing, slitet av händer. När han lägger det i din handflata bränns det inte, inte som i berättelserna. Det är värre: det är som att hålla något som tittar på dig och vet. Huden blir röd. Sedan röker den. Han tittar på din hand och sedan på ditt ansikte, och han är inte rädd. Han ser ut som en man som äntligen har fått rätt.",
      choices: [
        {
          id: "slita",
          label: "Kasta krucifixet och slå dig ut genom rummet.",
          intent: "Komma ut levande, vad det än kostar.",
          sin: { level: 8, act: "Skadade bönder och präster för att fly inkvisitionen." },
          outcomes: {
            auto: {
              next: "END",
              text: "Du minns det efteråt i bitar: ett bord som går sönder, någon som skriker, en bonde som får din armbåge i ansiktet och sätter sig ner i askan. Dörren. Natten. Skogen. Din hand läker inte på fyra nätter. Dominikanerna skriver ett brev till Rom, och i det står ditt namn.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-1:inkvisitionen:jagar" },
                { type: "legacy", key: "giovanni-1:inkvisitionen:brevet-till-rom" },
                {
                  type: "affected",
                  person: "Fader Dominic",
                  key: "karpaterna.dominic",
                  kind: "skada",
                  place: "roda-lammet",
                  note: "Fader Dominic fick sitt vittne bekräftat, och sina bönder slagna, och skrev till Rom.",
                },
              ],
            },
          },
        },
      ],
    },
  },
});

export const LARARNA_I_KARPATERNA: Story = nightStory("veckan", {
  id: "lararna-i-karpaterna",
  version: 1,
  era: "1444",
  title: "Lärarna",
  teaser: "Ditt blod kan mer än du vet. Någon måste visa dig, och ingen visar gratis.",
  type: "lore",
  register: "private",
  area: "karpaterna",
  place: "klostret",
  themes: [],
  hours: 0,
  cooldown: "once",
  entry: "lararna",
  nodes: {
    lararna: {
      id: "lararna",
      text: "Roderigo sa det i stallet: blodet är en tunga, och den talar bara de språk man har fått lära sig. De du kan lära av den här veckan går att räkna på ena handen, och var och en av dem vill något. Japheth i klostrets källare ser genom murar. Durga Syn talar med djuren, och de svarar henne. Och Lady Dimitra, gangrelen som respekterade dig på taket, har skickat bud från Lejonet om att hon kan visa dig hur kroppen glömmer att den är människa.",
      choices: [
        {
          id: "japheth",
          label: "Gå ner till Japheth och be honom lära dig se.",
          intent: "Lära dig Auspex av den som ser mest.",
          outcomes: { auto: { next: "japheth" } },
        },
        {
          id: "durga",
          label: "Rid till de resandes läger och be Durga Syn lära dig djurens språk.",
          intent: "Lära dig Animalism.",
          outcomes: { auto: { next: "durga" } },
        },
        {
          id: "dimitra",
          label: "Möt Lady Dimitra i skogen bakom Lejonet.",
          intent: "Lära dig Protean, kroppens glömska.",
          outcomes: { auto: { next: "dimitra" } },
        },
        {
          id: "ingen",
          label: "Ingen av dem. Du lär dig själv, eller inte alls.",
          intent: "Inte stå i skuld till någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sitter i trädgården och försöker själv. Blodet svarar inte. Men du står inte i skuld till någon, och det har ett värde som man först förstår efter några hundra år.",
              effects: [{ type: "legacy", key: "giovanni-1:larde-sig-sjalv" }],
            },
          },
        },
      ],
    },
    japheth: {
      id: "japheth",
      present: ["Japheth"],
      text: "Han sitter i mörkret som om ljuset vore en distraktion. ”Att se är inte en gåva”, säger han. ”Det är en börda man väljer. Jag kan visa dig hur man lyfter den. Men den som ser kan inte låtsas att hon inte har sett, och du måste fasta med mig i tre nätter först. Inget blod. Bara bön, eller tystnad om du inte ber.”",
      choices: [
        {
          id: "fasta",
          label: "Fasta med honom i tre nätter.",
          intent: "Betala med hungern.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tre nätter utan blod. Den tredje natten är hungern en annan människa i rummet, och Japheth talar med den som med en gammal bekant. Sedan lägger han handen över dina ögon, och när han tar bort den ser du honom som han är: en eld som har brunnit i sju tusen år och snart ska slockna. Du kommer aldrig att kunna sluta se det.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "legacy", key: "giovanni-1:larare:disciplines.auspex" },
                { type: "legacy", key: "giovanni-1:larare:japheth" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Tacka nej. Tre nätter är för mycket nu.",
          intent: "Behålla krafterna till offret.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han nickar som om han visste. ”Synen kommer till dig ändå, en dag”, säger han. ”Då utan lärare.”",
              effects: [{ type: "legacy", key: "giovanni-1:larare:avstod-japheth" }],
            },
          },
        },
      ],
    },
    durga: {
      id: "durga",
      present: ["Durga Syn"],
      text: "Hon sitter vid elden med en räv i knät, och räven ser på dig utan rädsla. ”Djuren vet vad du är”, säger hon. ”De har vetat det sedan Kain. Jag kan lära dig att tala med dem så att de lyssnar. Priset är ett löfte: att du aldrig dödar ett djur som har sökt skydd hos dig.” Hon håller fram handen. Det är ett blodlöfte; du ser det på hur hennes nagel redan har rispat huden.",
      choices: [
        {
          id: "lova",
          label: "Lova, och blanda ditt blod med hennes.",
          intent: "Ta hennes undervisning och hennes villkor.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hennes blod är kallt och gammalt och smakar av skogsbrand. Räven kommer fram och lägger nosen i din hand. Den natten hör du för första gången vad ugglorna säger om dig, och det är inte vänligt, men det är sant.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-1:larare:disciplines.animalism" },
                { type: "legacy", key: "giovanni-1:larare:durga" },
                { type: "legacy", key: "giovanni-1:lofte-till-durga" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg att du inte lovar något du inte vet att du kan hålla.",
          intent: "Inte binda dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skrattar och kliar räven bakom örat. ”Ärlig”, säger hon. ”Det är sällsynt hos er sort. Kom tillbaka när du har lärt dig ljuga bättre.”",
              effects: [{ type: "legacy", key: "giovanni-1:larare:avstod-durga" }],
            },
          },
        },
      ],
    },
    dimitra: {
      id: "dimitra",
      present: ["Lady Dimitra"],
      text: "Hon väntar på en klippa i månskenet, i herrkläder, med en ridpiska i bältet. ”Du sprang bra på taket”, säger hon. ”Jag tycker om dem som springer bra. Jag kan lära dig att få klor, och att se i mörkret, och en dag att sjunka ner i jorden när solen kommer. Men det sitter i blodet. Du måste dricka av mig.” Hon drar upp ärmen. Det är ett steg mot ett band, och ni vet det båda.",
      choices: [
        {
          id: "dricka",
          label: "Drick av hennes handled.",
          intent: "Betala med ett steg mot ett band.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hennes blod är vilt och salt och smakar av regn på sten. Hon håller ditt huvud mot handleden med fast hand. Efteråt springer ni genom skogen till gryningen, och någon gång under natten märker du att dina naglar har blivit något annat.",
              effects: [
                { type: "legacy", key: "giovanni-1:larare:disciplines.protean" },
                { type: "legacy", key: "giovanni-1:larare:dimitra" },
                { type: "legacy", key: "giovanni-1:drack-av-dimitra" },
              ],
            },
          },
        },
        {
          id: "avsta",
          label: "Säg nej. Du har druckit nog av konspiratörerna.",
          intent: "Inte bindas till en av dem.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon rycker på axlarna. ”Synd”, säger hon. ”Du hade blivit snabb.” Hon är borta innan du har vänt dig om.",
              effects: [{ type: "legacy", key: "giovanni-1:larare:avstod-dimitra" }],
            },
          },
        },
      ],
    },
  },
});

/** Nätterna i del I, i fönstrens ordning. */
export const KARPATERNA_NATTER: readonly Story[] = [
  LARARNA_I_KARPATERNA,
  SISTA_DAGSLJUSET,
  SKUGGAN_AV_EN_GAST,
  FORSTA_HUNGERN,
  RODERIGO_I_STALLET,
  HEMMA,
  LOTHARS_JAKT,
  MARIANNAS_TYSTNAD,
  DURGAS_LAGER,
  PAUL_I_RODA_LAMMET,
  KATAKOMBERNA,
  INKVISITIONEN,
];
