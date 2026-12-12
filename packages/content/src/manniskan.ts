/**
 * Sidohistorier om mänskligheten. Varje berättelse prövar rollen i något mänskligt: det mänskliga valet kostar
 * något utanpå, det effektiva valet kostar något inuti. Val som är synder visar en förvarning när rollens Humanity
 * är lika med eller högre än syndens nivå, och samvetet prövas när valet görs. De flesta nya roller har Humanity
 * 6–7, så synderna här ligger mest på nivå 6–7.
 *
 * {band} och {relation} byts mot det mänskliga bandet som rollen valde första natten.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const FODELSEDAGEN: Story = {
  id: "fodelsedagen",
  version: 2,
  title: "Födelsedagen",
  teaser: "{band} fyller år på lördag och har bokat bord. Klockan sju. Det är redan mörkt då, i december.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "tie", states: ["tryggt", "oroligt"] }],
  nodes: {
    start: {
      id: "start",
      text: "Meddelandet kom i går: ”Fyller år på lördag. Stjärnan, klockan sju. Du kommer, va? Jag har inte sett dig sedan i somras.” Det är {relation}. Hen har skrivit tre gånger sedan dess, och du har svarat en.",
      // Det inre livet: bandet, minnet och det som har ändrats.
      inner: [
        {
          voice: "Minnet",
          tier: "relation",
          text: "{band} brukade alltid beställa efterrätt först, för säkerhets skull. Du skrattade åt det varje år.",
        },
        {
          voice: "Hungern",
          tier: "kontroll",
          when: [{ type: "hunger", max: 3 }],
          text: "En hel kväll vid samma bord. Du vet hur varmt det blir i en restaurang i december.",
        },
        {
          voice: "Samvetet",
          tier: "lofte",
          when: [{ type: "humanity", min: 6 }],
          text: "Du har svarat en gång av tre. Hen räknar också.",
        },
      ],
      choices: [
        {
          id: "go",
          label: "Gå dit.",
          intent: "Sitta vid samma bord som {band} en kväll till.",
          risk: "Du kan inte äta. Hen kommer att se det.",
          // Att komma är att hålla det du lovade i Svara innan hen slutar fråga.
          outcomes: {
            auto: { next: "dinner", effects: [{ type: "flag", key: "band.kom-forbi", value: true }] },
          },
        },
        {
          id: "gift",
          label: "Skicka blommor och ett kort, men gå inte.",
          intent: "Visa att du minns, utan att riskera något.",
          outcomes: {
            auto: {
              next: "END",
              text: "Blommorna kommer fram. Hen skickar en bild på dem, och en rad: ”Saknar dig.” Du läser den många gånger.",
              effects: [
                { type: "tie", state: "oroligt", note: "{band} saknar dig och undrar varför." },
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.blommorna",
                  kind: "mote",
                  place: "hemma",
                  note: "Blommorna stod mitt på bordet, där du skulle ha suttit.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "{band} skriver: ”Mamma satte blommorna mitt på bordet, där du skulle ha suttit. Jag flyttade dem inte.”",
                  effects: [],
                },
              ],
            },
          },
        },
        {
          id: "lie",
          label: "Skriv att du är bortrest i jobbet.",
          intent: "Slippa frågorna.",
          sin: { level: 9, act: "Att ljuga för någon du älskar för att slippa", breaks: "ljuga" },
          outcomes: {
            auto: {
              next: "END",
              text: "”Okej. Nästa år då.” Inget hjärta efter. Du märker att du hade räknat med ett.",
              effects: [
                { type: "tie", state: "oroligt", note: "{band} tror att du håller dig undan." },
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.bortrest",
                  kind: "skada",
                  place: "hemma",
                  note: "Hen har slutat beställa åt två.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "{band} skriver, en natt senare: ”Mamma frågade var du var. Jag sa bortrest. Jag har slutat beställa åt två när vi ska ses, för du kommer ändå inte.”",
                  effects: [],
                },
              ],
            },
          },
        },
      ],
    },
    dinner: {
      id: "dinner",
      text: "Stjärnan har vita dukar och ljus i fönstren. {band} reser sig när du kommer in och kramar dig för länge. ”Du är iskall.” Hen har redan beställt åt dig: det du alltid åt, förut.",
      variants: [
        {
          when: [{ type: "humanity", max: 5 }],
          text: "Stjärnan har vita dukar och ljus i fönstren. {band} reser sig när du kommer in. Du hör hjärtat innan du ser ansiktet. ”Du är iskall.” Hen har redan beställt åt dig: det du alltid åt, förut. Du minns inte längre hur det smakade.",
        },
      ],
      choices: [
        {
          id: "eat",
          label: "Ät, och betala för det senare.",
          intent: "Låta {band} få en vanlig middag.",
          risk: "Kroppen tar inte emot maten. Om det syns blir hen orolig.",
          roll: { pool: ["attributes.stamina", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "talk",
              text: "Du äter, skrattar på rätt ställen och ursäktar dig till toaletten i tid. Ingen märker något.",
              effects: [{ type: "willpower", amount: -1 }],
            },
            failure: {
              next: "talk",
              text: "Du hinner inte. När du kommer tillbaka från toaletten ser {band} på dig som man ser på någon som är sjuk.",
              effects: [
                { type: "willpower", amount: -1 },
                { type: "tie", state: "oroligt", note: "{band} tror att du är sjuk." },
              ],
            },
          },
        },
        {
          id: "water",
          label: "Säg att du har ont i magen och bara dricker vatten.",
          intent: "Vara där, med en liten lögn om varför du inte äter.",
          risk: "Det är inte sant, och {band} vet att du har sagt det förut.",
          outcomes: {
            auto: {
              next: "talk",
              text: "Hen ser besviken ut, sedan bekymrad. ”Du har alltid ont i magen nu för tiden.”",
              // En lögn till bandet är ett löftesbrott (Björn 7 december), också en liten. Nivå 9: Humanity 6 prövas inte.
              sin: { level: 9, act: "Ljög för {band} om varför du inte åt" },
              breaks: ["ljuga"],
              effects: [
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.ont-i-magen",
                  kind: "mote",
                  place: "hemma",
                  note: "Hen kände igen ursäkten om magen.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "{band} skickar en länk till en vårdcentral, utan något mer. Två timmar senare: ”Du hade ont i magen förra gången också.”",
                  effects: [],
                },
              ],
            },
          },
        },
        {
          id: "feed",
          label: "Följ efter servitrisen in i kylrummet.",
          intent: "Få bort hungern så att du kan sitta still.",
          requires: [{ type: "hungry" }],
          sin: { level: 7, act: "Att ta blod från någon på en kväll som skulle vara för någon annan" },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              sin: { level: 7, act: "Att ta blod från någon på en kväll som skulle vara för någon annan" },
              next: "talk",
              text: "Hon minns inget. Du kommer tillbaka med färg på kinderna, och {band} säger att du ser piggare ut.",
              effects: [{ type: "blood", amount: 3 }],
            },
            failure: {
              // Försöket blev aldrig en gärning (M2).
              sin: null,
              next: "talk",
              text: "Hon skriker. Du är tillbaka vid bordet innan någon förstår varifrån, men kocken har sett dig.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "trace", kind: "witness", severity: 1 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
      ],
    },
    talk: {
      id: "talk",
      text: "Efter kaffet lutar sig {band} fram. ”Var har du varit? Du svarar aldrig på dagen. Mamma frågar efter dig. Jag vet inte vad jag ska säga till henne.”",
      choices: [
        {
          id: "truth",
          label:
            "Säg en del av sanningen: att du är sjuk, att det inte går över och att du inte vill att de ska oroa sig.",
          intent: "Ge {band} något sant att hålla i.",
          risk: "Det kostar dig att säga det högt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hen gråter lite, sedan skrattar hen. ”Varför sa du inget?” Ni sitter kvar tills de släcker ljusen. På vägen hem känner du dig tyngre och lättare på samma gång.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "tie",
                  state: "tryggt",
                  note: "{band} vet att något är fel, och att du inte har försvunnit.",
                },
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.sanningen",
                  kind: "hjalp",
                  place: "hemma",
                  note: "Hen vet att något är fel, och att du inte har försvunnit.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "{band} ringer två gånger och lägger på innan du hinner svara. Sedan ett meddelande: ”Jag vet inte vad jag ska säga till mamma. Kan vi ses och bara inte prata?”",
                  effects: [],
                },
                {
                  type: "insight",
                  key: "fodelsedagen.sanningen",
                  title: "Du var där",
                  text: "Du satt vid samma bord som {band} och sa något sant. Det kostade, och det var värt det.",
                },
              ],
            },
          },
        },
        {
          id: "job",
          label: "Säg att du har fått ett nattjobb som du inte får prata om.",
          intent: "Ge en förklaring som håller en tid.",
          risk: "Det är en lögn. {band} vill tro dig, men kommer att fråga igen.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Okej.” Hen tror dig inte riktigt, men vill tro. Ni skiljs vid spårvagnen med ett löfte om att höras.",
              sin: { level: 9, act: "Ljög för {band} om ett nattjobb" },
              breaks: ["ljuga"],
              effects: [
                {
                  type: "tie",
                  state: "oroligt",
                  note: "{band} vill tro på nattjobbet, men gör det inte riktigt.",
                },
                { type: "flag", key: "band.tvivlar", value: true },
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.nattjobbet",
                  kind: "mote",
                  place: "hemma",
                  note: "Hen vill tro på nattjobbet.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "{band} skriver: ”Säg till om nattjobbet ger dig ledigt någon gång. Jag har sparat en plats.”",
                  effects: [],
                },
              ],
            },
          },
        },
        {
          id: "presence",
          label: "Ta {band}s hand och få hen att sluta fråga.",
          intent: "Låt Närvaron göra det svåra.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          showWhenUnavailable: true,
          sin: { level: 7, act: "Att böja viljan hos någon du älskar", breaks: "karlek" },
          outcomes: {
            auto: {
              next: "END",
              text: "Hen slutar fråga. Hen slutar också se på dig som förut. När ni skiljs säger hen ”tack för i kväll” som man säger till en kollega.",
              effects: [
                { type: "tie", state: "oroligt", note: "{band} frågar inte mer. Något mellan er är borta." },
                // Hen minns det. Nästa gång rollen ber om något vill hen höra det från någon annan.
                { type: "flag", key: "band.tvivlar", value: true },
                {
                  type: "affected",
                  person: "{band}",
                  key: "band.narvaron",
                  kind: "skada",
                  place: "hemma",
                  note: "Hen frågar inte mer, och ringer inte heller.",
                },
                {
                  type: "later",
                  nights: 3,
                  note: "Ingenting från {band} på en vecka. Det är första veckan på tre år som hen inte hör av sig.",
                  effects: [],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const HUNGERN_PA_NATTBUSSEN: Story = {
  id: "hungern-pa-nattbussen",
  version: 2,
  title: "Hungern på nattbussen",
  teaser: "Linje 9 går genom hela staden. Klockan tre är det nästan tomt, och du är hungrig.",
  type: "street",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  entry: "start",
  requires: [{ type: "hungry" }],
  nodes: {
    start: {
      id: "start",
      text: "Föraren Aron sjunger opera för sig själv. Han kan bara en bit av stycket och börjar om varje gång han kommer till samma ställe. Längst bak har en man i arbetsjacka somnat med pannan mot rutan. En smal rand av imma kommer och går framför hans mun. Ingen annan är vaken.",
      variants: [
        {
          when: [{ type: "hunger", max: 3 }],
          text: "Föraren Aron sjunger opera för sig själv. Han kan bara en bit av stycket och börjar om varje gång han kommer till samma ställe. Längst bak har en man i arbetsjacka somnat med pannan mot rutan. Du sätter dig tre säten framför honom. Efter en stund sitter du två säten framför honom. Du minns inte att du har flyttat dig.",
        },
      ],
      // Det inre livet (underlaget 12 december): vården, hungern och minnet står mot varandra.
      inner: [
        {
          voice: "Medicin",
          tier: "formaga",
          when: [{ type: "trait", ref: "abilities.medicine", min: 1 }],
          text: "Hans andning är regelbunden. Han är utmattad, men frisk såvitt du kan bedöma.",
        },
        {
          voice: "Hungern",
          tier: "kontroll",
          when: [{ type: "hunger", max: 3 }],
          text: "Det skulle gå så fort.",
        },
        {
          voice: "Minnet",
          tier: "relation",
          when: [{ type: "tie", states: ["tryggt", "oroligt", "hotat"], named: true }],
          text: "{band} somnade också alltid på bussen hem. Du brukade ringa och väcka hen vid rätt hållplats.",
        },
        {
          voice: "Minnet",
          tier: "minne",
          when: [{ type: "concept", concepts: ["lakarstudenten", "sjukskoterskan"] }],
          text: "Du brukade väcka patienterna innan du rörde vid dem.",
        },
      ],
      choices: [
        {
          id: "hold",
          label: "Sätt dig långt fram och se ut genom fönstret.",
          intent: "Låta honom sova och hålla hungern borta till nästa hållplats.",
          risk: "Misslyckas du tar Odjuret över.",
          roll: { pool: ["virtues.self_control"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du räknar gatlyktor. Vid Centralstationen kliver han av, fortfarande halvsovande, och säger hej till föraren. Han kommer aldrig att veta.",
              effects: [
                {
                  type: "insight",
                  key: "nattbussen.lat-honom-sova",
                  title: "Hungern väntade",
                  text: "Du var hungrig och han sov, och du lät honom vara.",
                },
              ],
            },
            failure: { next: "frenzy" },
          },
        },
        {
          id: "will",
          label: "Bestäm dig för att inte röra honom, och håll fast vid det vad det än kostar.",
          intent: "Hålla fast vid ett beslut när kroppen vill något annat.",
          risk: "Kostar 1 Vilja. Det håller, men du är lika hungrig efteråt.",
          requires: [{ type: "willpower", min: 1 }],
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "END",
              text: "Du sätter händerna under låren och sitter på dem hela vägen. Det är löjligt och det fungerar. När han kliver av vid Centralstationen har du bitit dig i läppen så att det blöder, och det är ditt eget blod du smakar.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "insight",
                  key: "nattbussen.viljan",
                  title: "Du höll fast",
                  text: "Du bestämde dig, och du höll fast vid det fast hela kroppen ville något annat.",
                },
              ],
            },
          },
        },
        {
          id: "aron",
          label: "Gå fram och prata med Aron om operan.",
          intent: "Hålla hungern borta genom att prata med någon som är vaken.",
          risk: "Går samtalet trögt hamnar du där bak igen.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Det är Puccini, säger han. Hans mamma sjöng den i köket. Han har aldrig lärt sig resten eftersom han inte vill höra någon annan sjunga den. Ni pratar ända till Centralstationen. När du kliver av har mannen där bak vaknat och sträcker på sig, och Aron säger: ”Kom tillbaka och lär mig nästa vers, då.”",
              effects: [
                {
                  type: "insight",
                  key: "nattbussen.operan",
                  title: "Operan på linje 9",
                  text: "Du pratade med föraren i stället för att se dig om. Det räckte.",
                },
              ],
            },
            failure: {
              next: "near",
              text: "Aron svarar kort och höjer volymen på radion. Du står kvar en stund vid förarhytten och går sedan tillbaka.",
            },
          },
        },
        {
          id: "wake",
          label: "Väck honom och fråga om han behöver hjälp.",
          intent: "Se honom som en människa, inte som blod.",
          risk: "Du kommer nära.",
          roll: { pool: ["virtues.self_control"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han rycker till och ser ut genom fönstret. ”Fan, nästa är min.” Han heter Janne och har jobbat dubbelt på kylhuset. Han tackar dig två gånger och glömmer mössan på sätet. Du har den kvar i fickan när du kliver av.",
              effects: [
                {
                  type: "affected",
                  person: "Janne Lund",
                  key: "nattbussen.vackt",
                  kind: "hjalp",
                  place: "sodra-torget",
                  note: "Du väckte honom före hans hållplats. Han kom hem i tid för att sova några timmar.",
                },
              ],
            },
            failure: {
              next: "near",
              text: "Du lutar dig fram för att röra vid hans axel. Halsen är närmare än handen.",
            },
          },
        },
        {
          id: "sip",
          label: "Sätt dig bredvid honom och drick lite, försiktigt, medan han sover.",
          intent: "Få blod utan att skada honom.",
          risk: "Vaknar han måste du välja igen.",
          sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej", breaks: "sovande" },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej" },
              breaks: ["sovande"],
              next: "END",
              text: "Han rör sig i sömnen och muttrar ett namn. Du stänger såret med tungan och sätter dig långt fram igen.",
              effects: [{ type: "blood", amount: 3 }],
            },
            // Han vaknar, men du hann dricka: gärningen är gjord (M2). Aron såg er, och om två nätter frågar han.
            failure: {
              sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej" },
              breaks: ["sovande"],
              next: "woke",
              effects: [
                { type: "blood", amount: 1 },
                {
                  type: "later",
                  nights: 2,
                  note: "Aron på linje 9 har frågat efter dig.",
                  effects: [{ type: "flag", key: "nattbussen.aron-fragar", value: true }],
                },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Kliv av vid nästa hållplats och gå hem hungrig.",
          intent: "Inte utsätta någon för det du är just nu.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det är tre kilometer hem. Du går hela vägen och räknar varje hjärtslag i varje portuppgång.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
      ],
    },
    near: {
      id: "near",
      text: "Du sitter bredvid honom nu. Han luktar kyla och diesel och något sött från en energidryck. Aron sjunger samma rad igen.",
      inner: [
        { voice: "Hungern", tier: "kontroll", text: "Han sover. Han kommer inte att märka något." },
        {
          voice: "Minnet",
          tier: "minne",
          when: [{ type: "concept", concepts: ["lakarstudenten", "sjukskoterskan"] }],
          text: "Du brukade väcka patienterna innan du rörde vid dem.",
        },
        {
          voice: "Samvetet",
          tier: "minne",
          when: [{ type: "humanity", min: 6 }],
          text: "Någon väntar på honom. Någon väntar alltid.",
        },
      ],
      choices: [
        {
          id: "will",
          label: "Res dig och gå längst fram. Håll fast vid det.",
          intent: "Hålla fast vid ett beslut när kroppen vill något annat.",
          risk: "Kostar 1 Vilja.",
          requires: [{ type: "willpower", min: 1 }],
          showWhenUnavailable: true,
          outcomes: {
            auto: {
              next: "END",
              text: "Det är sju steg till förarhytten. Du räknar dem. När han kliver av har du inte vänt dig om en enda gång.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "insight",
                  key: "nattbussen.viljan",
                  title: "Du höll fast",
                  text: "Du bestämde dig, och du höll fast vid det fast hela kroppen ville något annat.",
                },
              ],
            },
          },
        },
        {
          id: "sip",
          label: "Drick lite, försiktigt, medan han sover.",
          intent: "Få blod utan att skada honom.",
          risk: "Vaknar han måste du välja igen.",
          sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej", breaks: "sovande" },
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej" },
              breaks: ["sovande"],
              next: "END",
              text: "Han suckar i sömnen. Du stänger såret med tungan och går av vid nästa hållplats utan att se dig om.",
              effects: [
                { type: "blood", amount: 3 },
                {
                  type: "affected",
                  person: "Janne Lund",
                  key: "nattbussen.sov",
                  kind: "skada",
                  place: "sodra-torget",
                  note: "Han vaknade vid ändhållplatsen, blek och yr, och missade sitt pass.",
                },
              ],
            },
            failure: {
              sin: { level: 7, act: "Att ta från någon som sover och inte kan säga nej" },
              breaks: ["sovande"],
              next: "woke",
              effects: [
                { type: "blood", amount: 1 },
                {
                  type: "affected",
                  person: "Janne Lund",
                  key: "nattbussen.sov",
                  kind: "skada",
                  place: "sodra-torget",
                  note: "Han vaknade med din mun mot halsen. Han vet inte vad han såg.",
                },
                {
                  type: "later",
                  nights: 2,
                  note: "Aron på linje 9 har frågat efter dig.",
                  effects: [{ type: "flag", key: "nattbussen.aron-fragar", value: true }],
                },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Kliv av vid nästa hållplats.",
          intent: "Komma bort från honom medan du fortfarande kan.",
          outcomes: {
            auto: {
              next: "END",
              text: "Dörrarna går upp och kylan slår in. Du står på trottoaren tills bussen har svängt runt hörnet.",
            },
          },
        },
      ],
    },
    woke: {
      id: "woke",
      text: "Han vaknar med din mun mot hans hals. Ögonen är stora. Han har inte förstått än. Du har fått blod, och du mår redan bättre. Han gör det inte.",
      variants: [
        {
          when: [{ type: "concept", concepts: ["lakarstudenten", "sjukskoterskan"] }],
          text: "Han gör ett ljud som du först inte känner igen. Sedan minns du korridoren utanför akutrummet, lysrören och en ung man som bad dig att inte lämna honom ensam. Det är samma ljud. Du har fått blod, och du mår redan bättre. Han gör det inte.",
        },
      ],
      inner: [
        {
          voice: "Medicin",
          tier: "formaga",
          when: [{ type: "trait", ref: "abilities.medicine", min: 1 }],
          text: "Pulsen är snabb men stark. Han kommer att vara yr, inte mer. Om någon sitter med honom en stund.",
        },
        {
          voice: "Odjuret",
          tier: "kontroll",
          when: [{ type: "humanity", max: 6 }],
          text: "Han har sett dig. Det är det enda som räknas nu.",
        },
      ],
      choices: [
        {
          id: "stay",
          label: "Stanna hos honom tills han är lugn, och se till att han kommer hem.",
          intent: "Ta ansvar för det du gjorde.",
          risk: "Aron ser dig, och han kommer att minnas ditt ansikte.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du säger att han svimmade, att han ska sitta still. Du ger honom energidrycken från hans egen ficka och håller den medan han dricker. Vid hans hållplats hjälper du honom av och väntar tills ljuset tänds i trapphuset. Han vet inte vad som hände. Han vet att du stannade.",
              effects: [
                { type: "trace", kind: "witness", severity: 1 },
                {
                  type: "affected",
                  person: "Janne Lund",
                  key: "nattbussen.stannade-kvar",
                  kind: "hjalp",
                  place: "sodra-torget",
                  note: "Du följde honom hem efteråt. Han minns en främling som stannade.",
                },
                {
                  type: "insight",
                  key: "nattbussen.stannade-kvar",
                  title: "Du stannade kvar",
                  text: "Du hade fått det du kom för. Du stannade ändå tills han var trygg.",
                },
              ],
            },
          },
        },
        {
          id: "truth",
          label: "Berätta så mycket av sanningen som du vågar: att du är sjuk och inte ville honom illa.",
          intent: "Inte ljuga mer än du måste.",
          risk: "Han kan förstå mer än du vill.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han lyssnar. Han förstår inte, men han ser att du skäms, och det verkar vara det han behöver. ”Du ska nog till en doktor”, säger han, och sedan skrattar han lite, utan att veta varför.",
              effects: [
                {
                  type: "insight",
                  key: "nattbussen.sanningen",
                  title: "Så mycket du vågade",
                  text: "Du sa inte allt. Du sa inte heller något som inte var sant.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Sjuk?” Han drar sig bort längs sätet. ”Håll dig borta från mig.” Aron har sett i backspegeln. Du kliver av vid nästa hållplats.",
              effects: [
                { type: "trace", kind: "witness", severity: 1 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "calm",
          label: "Säg att han svimmade och att du hjälpte honom.",
          intent: "Få honom att tro på något annat än det han såg.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han tackar dig. Han tackar dig faktiskt. Du kliver av vid nästa hållplats.",
            },
            failure: {
              next: "END",
              text: "Han skriker. Aron bromsar. Du är ute genom bakdörren innan bussen står still.",
              effects: [
                { type: "trace", kind: "witness", severity: 2 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "eyes",
          label: "Se honom i ögonen och säg åt honom att glömma.",
          intent: "Ta bort det han såg.",
          risk: "Du tar något från honom igen.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hans ögon blir tomma och sedan vanliga igen. Han lutar huvudet mot rutan och somnar om. Det är det enklaste du har gjort i natt, och det är det du kommer att tänka på i morgon.",
            },
            failure: {
              next: "END",
              text: "Han blinkar, skakar på huvudet och ropar på föraren. Du är ute innan dörrarna har gått upp helt.",
              effects: [
                { type: "trace", kind: "witness", severity: 2 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Kliv av vid nästa hållplats och försvinn.",
          intent: "Komma bort innan han förstår.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går av utan att säga något. Genom rutan ser du honom hålla handen mot halsen och se sig om efter någon som kan förklara.",
              effects: [{ type: "trace", kind: "witness", severity: 1 }],
            },
          },
        },
        {
          id: "silence",
          label: "Håll för hans mun tills han slutar kämpa emot.",
          sin: { level: 6, act: "Att nästan kväva någon som var försvarslös" },
          themes: ["violence"],
          outcomes: {
            auto: {
              next: "END",
              text: "Han slutar kämpa. Han andas. Du lägger honom tillrätta mot fönstret och går av. Dina händer skakar inte, och det är det som skrämmer dig.",
              effects: [{ type: "blood", amount: 2 }],
            },
          },
        },
      ],
    },
    frenzy: {
      id: "frenzy",
      text: "Det blir rött i kanten av allt. Du står i mittgången och vet inte hur du kom dit. Mannen sover fortfarande.",
      choices: [
        {
          id: "tear",
          label: "Riv dig loss och spring mot dörren.",
          roll: { pool: ["virtues.self_control"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Du bänder upp dörrarna med händerna och faller ut i snön. Bussen kör vidare. Aron sjunger fortfarande.",
              effects: [{ type: "willpower", amount: -1 }],
            },
            failure: {
              next: "after",
              effects: [
                { type: "blood", amount: 6 },
                {
                  type: "later",
                  nights: 2,
                  note: "Aron på linje 9 har frågat efter dig.",
                  effects: [{ type: "flag", key: "nattbussen.aron-fragar", value: true }],
                },
              ],
            },
          },
        },
      ],
    },
    after: {
      id: "after",
      text: "När du kommer tillbaka till dig själv är han blek och andas för långsamt. Bussen står vid ändhållplatsen. Aron har slutat sjunga.",
      choices: [
        {
          id: "call",
          label: "Ring 112 från hans telefon och stanna tills ambulansen kommer.",
          intent: "Se till att han överlever.",
          risk: "Någon kommer att se dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ambulanspersonalen säger att du räddade hans liv. Du säger inget emot dem.",
              effects: [
                { type: "trace", kind: "recording", severity: 1 },
                {
                  type: "insight",
                  key: "nattbussen.stannade",
                  title: "Du stannade",
                  text: "Odjuret tog honom. Du tog tillbaka honom.",
                },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Gå av och lämna honom där. Någon hittar honom.",
          sin: { level: 6, act: "Att tömma ett byte och lämna det", breaks: "tomma" },
          outcomes: {
            auto: {
              next: "END",
              text: "Du går. Dagen efter står det en notis om en man som hittades medvetslös på linje 9.",
              effects: [
                {
                  type: "later",
                  nights: 1,
                  note: "Tidningen har skrivit om mannen på bussen.",
                  effects: [
                    {
                      type: "news",
                      medium: "Vinterhamns Tidning",
                      headline: "Man hittad medvetslös på nattbuss",
                      body: "Mannen i 40-årsåldern har stor blodbrist. Polisen utesluter inte brott.",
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

export const DEN_SOM_MINNS: Story = {
  id: "den-som-minns",
  version: 1,
  title: "Den som minns ditt namn",
  teaser: "En man i väntsalen ser på dig som om han har sett ett spöke. Han har det.",
  type: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Mikael från ditt gamla jobb. Han har blivit grå. Han reser sig från bänken, tvekar, och säger ditt namn, det riktiga. ”Det är du. De sa att du var död.”",
      choices: [
        {
          id: "mistaken",
          label: "Låt honom tro att han tog fel.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "”Förlåt. Ni är så lika.” Han sätter sig igen. Du hör honom ringa någon och säga att han nästan såg ett spöke.",
            },
            failure: { next: "insists" },
          },
        },
        {
          id: "honest",
          label: "Säg som det är: att du flyttade och började om.",
          intent: "Ge honom något sant, men inte allt.",
          outcomes: { auto: { next: "coffee" } },
        },
        {
          id: "erase",
          label: "Se honom i ögonen och ta bort minnet av dig.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          showWhenUnavailable: true,
          sin: { level: 7, act: "Att ta något ur någons minne för din egen skull", breaks: "minne" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han blinkar och ser förbi dig. Du är en främling i en väntsal. När du går ut i natten är det du som minns för två.",
              effects: [{ type: "exposure", amount: -1 }],
            },
          },
        },
        {
          id: "follow",
          label: "Följ efter honom ut på den tomma perrongen.",
          intent: "Lösa två problem på en gång.",
          requires: [{ type: "hungry" }],
          sin: { level: 7, act: "Att jaga någon som kände dig när du levde" },
          themes: ["violence"],
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              sin: { level: 7, act: "Att jaga någon som kände dig när du levde" },
              next: "END",
              text: "Efteråt sitter han på bänken och tror att han har somnat. Du står bakom pelaren och hör honom säga ditt namn en gång till, för sig själv.",
              effects: [{ type: "blood", amount: 3 }],
            },
            failure: {
              // Han hann springa: försöket blev aldrig en gärning (M2).
              sin: null,
              next: "END",
              text: "Han vänder sig om. Han ser dig, och han ser vad du är. Han springer.",
              effects: [
                { type: "trace", kind: "witness", severity: 2 },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
      ],
    },
    insists: {
      id: "insists",
      text: "”Nej. Det är du.” Han tar fram telefonen. ”Lisa kommer aldrig att tro mig. Får jag ta en bild?”",
      choices: [
        {
          id: "smash",
          label: "Ta telefonen ur hans hand och krossa den mot golvet.",
          sin: { level: 5, act: "Att förstöra det som är någon annans" },
          outcomes: {
            auto: {
              next: "END",
              text: "Han står kvar med tomma händer. Folk i väntsalen tittar. Du går, och du hör honom säga ditt namn högt, som en fråga.",
              effects: [{ type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "daughter",
          label: "Säg hans dotters namn och be honom låta bli.",
          intent: "Påminna honom om att du kände honom, och be honom om något.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Emma.” Han sänker telefonen. ”Hon har börjat skolan nu.” Ni står tysta en stund. Sedan nickar han och går, utan bild.",
              effects: [
                {
                  type: "insight",
                  key: "den-som-minns.emma",
                  title: "Du mindes hans dotter",
                  text: "Du kom ihåg något mänskligt om honom, och det var det som räckte.",
                },
              ],
            },
          },
        },
        {
          id: "allow",
          label: "Låt honom ta bilden och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Blixten är för stark. På bilden syns en suddig gestalt där du stod.",
              effects: [{ type: "trace", kind: "recording", severity: 1 }],
            },
          },
        },
      ],
    },
    coffee: {
      id: "coffee",
      text: "Ni sitter i kiosken med varsin kopp. Han dricker, du håller i din. Han berättar om jobbet, om skilsmässan, om att han har tänkt på dig. ”Vi kan väl ses igen? Riktigt?”",
      choices: [
        {
          id: "promise",
          label: "Lova att höra av dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han skriver sitt nummer på en servett. Den ligger kvar i din ficka.",
              effects: [
                {
                  type: "later",
                  nights: 4,
                  note: "Mikael har ringt. Han vill veta när ni ses.",
                  effects: [{ type: "flag", key: "mikael.ringde", value: true }],
                },
              ],
            },
          },
        },
        {
          id: "goodbye",
          label: "Säg att det är bäst att han glömmer dig.",
          intent: "Skydda honom från det du är.",
          risk: "Det gör ont att säga.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han förstår inte, men han hör att du menar det. Han kramar dig vid utgången. Du låter honom.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "insight",
                  key: "den-som-minns.lat-honom-ga",
                  title: "Du lät honom gå",
                  text: "Du hade kunnat ta honom med in i natten. Du lät bli.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const MANNISKAN: readonly Story[] = [FODELSEDAGEN, HUNGERN_PA_NATTBUSSEN, DEN_SOM_MINNS];
