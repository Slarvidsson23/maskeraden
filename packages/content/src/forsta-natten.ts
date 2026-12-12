/**
 * Första natten i Vinterhamn: en tråd för ensamspel som bär en ny vampyr genom sina första nätter i staden
 * och in i Vittnet från kaj 4. Sex stories hakar i varandra. Samma bifigurer återkommer, och det spelaren
 * gör i ett steg ändrar hur nästa steg ser ut. Underlag: Vinterhamnstrilogin – anpassad för Maskeraden.
 *
 * Varje slut sätter stegets flagga (fn.1 … fn.6), så att tråden alltid går vidare, men med olika följder.
 * Steg 6 sätter igång kaj 4 om ingen spelledare redan har gjort det.
 */
import type { Story } from "../../rules-engine/src/index.ts";

const THREAD = { id: "forsta-natten", title: "Första natten i Vinterhamn" };
const KAJ4 = "vittnet-fran-kaj-4";

export const FN_NADJA: Story = {
  id: "fn-nadja",
  version: 1,
  title: "Nadja på Sista Skiftet",
  teaser: "Under järnvägsbron i Söderport finns en bar för dem som ingen vid hovet har räknat med.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation:
      "Nadja Ryd på Sista Skiftet tar emot dem som är nya i staden. Hon vet redan att du har kommit.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Sista Skiftet ligger under järnvägsbron i Söderport, bakom en dörr utan skylt. Därinne luktar det diskmedel och gammalt öl. Tre bord, en jukebox som inte fungerar och en bardisk av plåt. Bakom den står en kvinna med rakat huvud och arbetarhänder. Hon ser på dig på det sätt som bara en av er kan se på en annan. ”Ny”, säger hon. Det är inte en fråga. ”Sätt dig. Jag heter Nadja.”",
      variants: [
        {
          // Den som kände Nadja innan (klanens försprång) möts som en gammal stamgäst (fjärde omtestet).
          when: [{ type: "npc", npc: "nadja", mark: "känner sedan förut" }],
          text: "Sista Skiftet ligger under järnvägsbron i Söderport, bakom en dörr utan skylt. Det luktar diskmedel och gammalt öl, som alltid. Nadja står bakom bardisken av plåt, och när hon ser dig sträcker hon sig efter ett glas av gammal vana. Hon har hällt upp åt dig efter hundra nattskift på kaj 4. Sedan stannar handen. Hon ser på dig på det sätt som bara en av er kan se på en annan, och hon förstår. ”Så det var därför du slutade komma”, säger hon. ”Sätt dig. Det mesta du vet om natten är fel nu.”",
        },
      ],
      choices: [
        {
          id: "honest",
          label: "Sätt dig och säg som det är: du är ny och vet ingenting.",
          intent: "Få hjälp genom att vara ärlig.",
          outcomes: {
            auto: {
              next: "rules",
              text: "Nadja nickar långsamt, som om du just klarat ett prov du inte visste att du skrev.",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  mark: "arlig",
                  note: "Sa rakt ut att hen var ny i staden.",
                },
              ],
            },
          },
        },
        {
          id: "tough",
          label: "Säg att du klarar dig själv.",
          intent: "Inte visa dig svag för första bästa.",
          outcomes: {
            auto: {
              next: "rules",
              text: "”Klarar dig själv.” Nadja torkar disken med en trasa som har sett bättre dagar. ”Det säger alla. De flesta av dem är aska nu.”",
              effects: [{ type: "npc", npc: "nadja", mark: "kaxig", note: "Sa att hen klarade sig själv." }],
            },
          },
        },
        {
          id: "read",
          label: "Säg ingenting. Läs av henne först.",
          intent: "Förstå vem hon är innan hon förstår dig.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "rules",
              text: "Hon är trött, inte fientlig. Hon har sett många som du komma in genom den där dörren, och hon räknar inte med att du stannar. Men hon hoppas lite ändå.",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.nadja",
                  title: "Nadja Ryd",
                  text: "Nadja driver Sista Skiftet för vampyrer utan nätverk vid hovet. Hon har sett många nya försvinna och har slutat räkna med dem, men inte slutat hoppas.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "rules",
              text: "Hennes ansikte säger ingenting. Det är kanske själva poängen med det.",
            },
          },
        },
      ],
    },
    rules: {
      id: "rules",
      text: "Nadja ställer fram ett glas vatten som ingen av er tänker dricka. ”Tre saker, så att du inte dör av dumhet den första veckan. Natten har sina timmar, och de är dina. Gå vart du vill och prata med vem du vill, det kostar ingenting. Det du ger dig in i tar tid, och jakten tar en timme vare sig du hittar något eller inte. När gryningen kommer är timmarna slut. Jaga bara på allmänningarna, Söderport och Centralstationen. Allt annat tillhör någon. Och gå till Stadsmuseet och presentera dig vid hovet innan någon frågar varför du inte har gjort det.” Hon tystnar. ”Och en fjärde sak. Prata inte om filmen.”",
      variants: [
        {
          when: [{ type: "npc", npc: "nadja", mark: "kaxig" }],
          text: "Nadja ställer fram ett glas vatten ändå. ”Tre saker, för att du ska klara dig själv lite längre. Natten har sina timmar. Att gå och prata kostar inget, men det du ger dig in i tar tid, och jakten tar alltid en timme. Jaga bara på allmänningarna, Söderport och Centralstationen, för allt annat tillhör någon som gärna vill ha en ursäkt. Och presentera dig vid hovet på Stadsmuseet.” Hon ser på dig. ”Och prata inte om filmen. Inte ens du är så dum.”",
        },
      ],
      choices: [
        {
          id: "film",
          label: "”Vilken film?”",
          intent: "Få veta det som ingen vill prata om.",
          outcomes: {
            auto: {
              next: "errand",
              text: "Nadja suckar. ”Någon filmade kaj 4 natten mot tisdag. Den som syns på filmen borde inte ha rest sig. Mer än så vill du inte veta. Inte första natten.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.filmen",
                  title: "Filmen från kaj 4",
                  text: "Någon filmade kaj 4 natten mot tisdag. På filmen reser sig någon som borde ha varit död. Nadja vill inte prata om det.",
                  certainty: "hörsägen",
                },
              ],
            },
          },
        },
        {
          id: "help",
          label: "Fråga om det finns något du kan göra för stället.",
          intent: "Bli någon Nadja räknar med.",
          outcomes: {
            auto: {
              next: "errand",
              text: "Hon ser förvånad ut, för första gången. ”Det var länge sedan någon frågade.”",
              effects: [{ type: "npc", npc: "nadja", delta: 1, note: "Frågade om hen kunde hjälpa till." }],
            },
          },
        },
        {
          id: "thirst",
          label: "Fråga om hon har något att dricka. Riktigt dricka.",
          intent: "Få bort hungern innan den tar över.",
          requires: [{ type: "hungry" }],
          outcomes: {
            auto: {
              next: "errand",
              text: "Hon tittar länge på dig. Sedan tar hon fram en termos under disken och häller upp något mörkt och kallt i en kaffekopp. ”Första gången är gratis. Nästa gång hämtar du det själv.”",
              effects: [{ type: "blood", amount: 1 }],
            },
          },
        },
      ],
    },
    errand: {
      id: "errand",
      text: "Nadja ställer en tom kylväska på disken. ”Inez Sand på Nattkliniken vid Färjeläget har något åt mig. Det är till dem som inte har några jakträtter än, och de är fler än du tror. Hämta det. Öppna det inte. Kom hit med det.”",
      choices: [
        {
          id: "take",
          label: "Ta väskan.",
          intent:
            "Göra Nadja en tjänst och få ett första ärende i staden. Det tar dig till Nattkliniken vid Färjeläget.",
          outcomes: {
            auto: {
              next: "END",
              text: "Väskan är lätt nu. Den kommer inte att vara det på vägen tillbaka.",
              effects: [
                { type: "flag", key: "fn.uppdraget", value: true },
                { type: "flag", key: "fn.1", value: true },
              ],
            },
          },
        },
        {
          id: "why",
          label: "Fråga varför hon inte hämtar det själv.",
          intent: "Veta vad du ger dig in i innan du säger ja.",
          outcomes: {
            auto: {
              next: "END",
              text: "”För att Inez har slutat lita på mig.” Nadja skjuter väskan mot dig. ”Hon kanske litar på dig. Du har inget förflutet än.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.inez-litar-inte",
                  title: "Inez och Nadja",
                  text: "Inez Sand på Nattkliniken har slutat lita på Nadja. Nadja säger inte varför.",
                  certainty: "säker",
                },
                { type: "flag", key: "fn.uppdraget", value: true },
                { type: "flag", key: "fn.1", value: true },
              ],
            },
          },
        },
        {
          id: "refuse",
          label: "Säg nej. Du är ingens bud.",
          intent: "Inte låta någon annan bestämma vad du gör första natten.",
          outcomes: {
            auto: {
              next: "refused",
              effects: [
                { type: "npc", npc: "nadja", delta: -1, mark: "vagrade", note: "Vägrade hämta paketet." },
              ],
            },
          },
        },
      ],
    },
    refused: {
      id: "refused",
      text: "Nadja ställer undan väskan utan att säga något. Sedan, när du redan är på väg mot dörren: ”Du kommer att vara hungrig om tre nätter. Inez har det du behöver. Gå dit för din egen skull, om inte för min.”",
      choices: [
        {
          id: "change",
          label: "Vänd och ta väskan ändå.",
          intent: "Ändra dig, innan dörren hinner slå igen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja säger ingenting, men hon släpper inte väskan förrän du har tagit tag i den ordentligt.",
              effects: [
                { type: "flag", key: "fn.uppdraget", value: true },
                { type: "flag", key: "fn.1", value: true },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Gå utan väskan.",
          intent: "Klara natten på egen hand.",
          outcomes: {
            auto: {
              next: "END",
              text: "Dörren slår igen bakom dig. Järnvägsbron mullrar när nattåget går över.",
              effects: [
                { type: "flag", key: "fn.utan-vaska", value: true },
                { type: "flag", key: "fn.1", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FN_NATTKLINIKEN: Story = {
  id: "fn-nattkliniken",
  version: 1,
  title: "Nattkliniken",
  teaser: "Vid Färjeläget ligger en klinik som har öppet när alla andra har stängt.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "flag", key: "fn.1" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Inez Sand på Nattkliniken vid Färjeläget väntar på någon från Nadja.",
    because: [
      {
        when: [{ type: "flag", key: "fn.utan-vaska" }],
        text: "Du gick från Sista Skiftet utan väskan. Nadja ropade efter dig att Inez har det du behöver när hungern kommer.",
      },
      {
        when: [],
        text: "Nadja gav dig en kylväska. Inez på kliniken har räknat ut det som ska ligga i den.",
      },
    ],
  },
  nodes: {
    start: {
      id: "start",
      text: "Nattkliniken ligger i en före detta tullhall vid Färjeläget, där färjorna lägger till. Lysrör, plastväxter, en väntsal med två sovande. I receptionen sitter en kvinna i sextioårsåldern med läsglasögon i ett band om halsen. På namnbrickan står INEZ SAND, ADMINISTRATÖR. Hon tittar på väskan i din hand och sedan på dig. ”Nadja skickar dig. Hon skickar alltid någon ny.”",
      variants: [
        {
          when: [{ type: "flag", key: "fn.utan-vaska" }],
          text: "Nattkliniken ligger i en före detta tullhall vid Färjeläget, där färjorna lägger till. Lysrör, plastväxter, en väntsal med två sovande. I receptionen sitter en kvinna i sextioårsåldern med läsglasögon i ett band om halsen. På namnbrickan står INEZ SAND, ADMINISTRATÖR. Hon tittar på dina tomma händer. ”Ingen väska. Så du kom för din egen skull.”",
        },
      ],
      choices: [
        {
          id: "business",
          label: "Säg att du har kommit för att hämta det Nadja ska ha.",
          intent: "Göra ärendet.",
          requires: [{ type: "flag", key: "fn.uppdraget" }],
          outcomes: { auto: { next: "cold" } },
        },
        {
          id: "own",
          label: "Säg att du är hungrig och har hört att hon kan hjälpa.",
          intent: "Få blod utan att jaga.",
          outcomes: {
            auto: {
              next: "cold",
              text: "”Alla är hungriga”, säger Inez. ”Kom. Men allt jag har här är räknat.”",
              effects: [{ type: "flag", key: "fn.uppdraget", value: true }],
            },
          },
        },
        {
          id: "see",
          label: "Läs hennes aura.",
          intent: "Se vad hon egentligen är, innan du säger något mer.",
          requires: [
            { type: "trait", ref: "disciplines.auspex", min: 2 },
            { type: "flag", key: "fn.sag-inez", value: false },
          ],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 8 },
          outcomes: {
            success: {
              next: "start",
              text: "Hennes aura är mänsklig, men genomdragen av något mörkt och främmande, som bläck i vatten. Hon har druckit en vampyrs blod, länge. Inte Nadjas.",
              effects: [
                { type: "flag", key: "fn.sag-inez", value: true },
                {
                  type: "knowledge",
                  key: "fn.inez-ghoul",
                  title: "Inez Sand är någons ghoul",
                  text: "Inez Sand på Nattkliniken har länge druckit en vampyrs blod. Det är inte Nadjas.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "start",
              text: "Lysrören flimrar. Du ser bara en trött kvinna i receptionen.",
              effects: [{ type: "flag", key: "fn.sag-inez", value: true }],
            },
          },
        },
      ],
    },
    cold: {
      id: "cold",
      variants: [
        {
          when: [{ type: "flag", key: "fn.utan-vaska" }],
          text: "Inez låser upp ett kylrum längst in i korridoren och ställer en kylväska på hyllan. ”Nadja ringde och sa att du skulle komma utan. Hon känner dig redan, tydligen.” På hyllan ligger sex påsar blod med etiketter som någon har skrapat bort. ”Sex påsar. Det räcker åt tre nya i en vecka, om de är försiktiga. Jag har räknat dem. Nadja kommer också att räkna dem.” Telefonen i receptionen ringer. Inez svär lågt och går för att svara. Du är ensam med påsarna.",
        },
      ],
      text: "Inez låser upp ett kylrum längst in i korridoren. I en hylla ligger sex påsar blod med etiketter som någon har skrapat bort. ”Sex påsar. Det räcker åt tre nya i en vecka, om de är försiktiga.” Hon ser på dig över glasögonen. ”Jag har räknat dem. Nadja kommer också att räkna dem.” Telefonen i receptionen ringer. Inez svär lågt och går för att svara. Du är ensam med påsarna.",
      choices: [
        {
          id: "inte-bud",
          label: "Gå efter Inez och säg att du inte är Nadjas bud.",
          intent: "Säga ifrån, också när det redan är bestämt åt dig.",
          requires: [{ type: "flag", key: "fn.utan-vaska" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Inez lägger handen över luren och ser på dig över glasögonen. ”Då bär jag den själv i morgon.” Hon tar en påse ur hyllan och lägger den i din hand, för din egen skull, som om det var det enda hon hade tänkt göra från början. Kylväskan ställer hon tillbaka. Nadja får vänta på sin leverans, och hon kommer att veta varför.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "npc", npc: "inez-sand", delta: 1, note: "Sa ifrån, rakt och utan att bråka." },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: -1,
                  note: "Ville inte vara hennes bud, inte ens när det var ordnat.",
                },
                { type: "flag", key: "fn.2", value: true },
              ],
            },
          },
        },
        {
          id: "wait",
          label: "Lägg påsarna i väskan och vänta med den stängd.",
          intent: "Göra som Nadja sa, och inget mer.",
          outcomes: {
            auto: {
              next: "back",
              effects: [
                {
                  type: "npc",
                  npc: "inez-sand",
                  delta: 1,
                  mark: "vantade",
                  note: "Väntade med väskan stängd.",
                },
              ],
            },
          },
        },
        {
          id: "drink",
          label: "Drick en påse och hoppas att ingen räknar.",
          intent: "Blod nu, i stället för senare.",
          outcomes: {
            auto: {
              next: "back-fem",
              text: "Blodet är kallt och smakar plast och järn. Det räcker ändå. Du viker ihop den tomma påsen och stoppar den i fickan.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "flag", key: "fn.drack", value: true },
              ],
            },
          },
        },
        {
          id: "files",
          label: "Titta i hennes pärm på skrivbordet medan hon är borta.",
          intent: "Ta reda på vad som egentligen hämtas här.",
          risk: "Om hon kommer tillbaka för tidigt ser hon dig.",
          roll: { pool: ["attributes.wits", "abilities.investigation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "back",
              text: "Pärmen är full av journalkopior. En av dem är märkt med en gul lapp: Viktor Ed, nattarbetare i hamnen, inkommen natten mot onsdag med svår panikångest. I marginalen har någon skrivit med blyerts: ”Säger att han såg en död kvinna resa sig vid kaj 4.” Han skrevs ut samma natt.",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.viktor-pa-kliniken",
                  title: "Viktor Ed på Nattkliniken",
                  text: "Nattarbetaren Viktor Ed kom in till Nattkliniken med panikångest natten efter kaj 4. Han sa att han hade sett en död kvinna resa sig.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "caught",
              text: "Du hinner bara öppna pärmen innan du hör hennes skor i korridoren.",
            },
          },
        },
      ],
    },
    back: {
      id: "back",
      text: "Inez kommer tillbaka och lägger ifrån sig telefonen på disken med en smäll. ”Han från hamnen igen”, säger hon, mest för sig själv. ”Ringer mitt i natten och frågar om vi har kvar hans journal.”",
      choices: [
        {
          id: "ask",
          label: "Fråga vem som ringde.",
          intent: "Veta vem som håller koll på Nadjas ärenden.",
          outcomes: {
            auto: {
              next: "nadja",
              text: "”En nattarbetare. Viktor heter han. Han satt här i veckan och skakade så att han inte kunde hålla en kopp.” Inez ser på dig. ”Varför bryr du dig?” Du har inget bra svar, och hon väntar inte på något. Väskan är tung och kall mot benet hela vägen tillbaka till Söderport.",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.viktor-pa-kliniken",
                  title: "Viktor Ed på Nattkliniken",
                  text: "Nattarbetaren Viktor Ed kom in till Nattkliniken med panikångest natten efter kaj 4. Nu ringer han och frågar efter sin journal.",
                  certainty: "trolig",
                },
                { type: "flag", key: "fn.2", value: true },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Tacka och gå med väskan.",
          intent: "Få väskan till Nadja utan fler frågor.",
          outcomes: {
            auto: {
              next: "nadja",
              text: "Inez nickar utan att se upp. Väskan är tung och kall mot benet hela vägen tillbaka till Söderport.",
              effects: [{ type: "flag", key: "fn.2", value: true }],
            },
          },
        },
      ],
    },
    "back-fem": {
      id: "back-fem",
      text: "Inez kommer tillbaka och lägger ifrån sig telefonen på disken med en smäll. ”Han från hamnen igen”, säger hon, mest för sig själv. ”Ringer mitt i natten och frågar om vi har kvar hans journal.” Hon går förbi dig utan att se på väskan. Den tomma påsen i din ficka prasslar när du rör dig.",
      choices: [
        {
          id: "ask",
          label: "Fråga vem som ringde.",
          intent: "Veta vem som håller koll på Nadjas ärenden.",
          outcomes: {
            auto: {
              next: "nadja-fem",
              text: "”En nattarbetare. Viktor heter han. Han satt här i veckan och skakade så att han inte kunde hålla en kopp.” Inez ser på dig. ”Varför bryr du dig?” Du har inget bra svar, och hon väntar inte på något. Väskan är tung och kall mot benet hela vägen tillbaka till Söderport.",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.viktor-pa-kliniken",
                  title: "Viktor Ed på Nattkliniken",
                  text: "Nattarbetaren Viktor Ed kom in till Nattkliniken med panikångest natten efter kaj 4. Nu ringer han och frågar efter sin journal.",
                  certainty: "trolig",
                },
                { type: "flag", key: "fn.2", value: true },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Tacka och gå med väskan.",
          intent: "Få väskan till Nadja utan fler frågor.",
          outcomes: {
            auto: {
              next: "nadja-fem",
              text: "Inez nickar utan att se upp. Väskan är tung och kall mot benet hela vägen tillbaka till Söderport.",
              effects: [{ type: "flag", key: "fn.2", value: true }],
            },
          },
        },
      ],
    },
    nadja: {
      id: "nadja",
      text: "Sista Skiftet är nästan tomt. Någon har fått jukeboxen att spela en låt halvvägs innan den ger upp. Nadja tar väskan över disken, öppnar den och räknar påsarna med pekfingret, utan brådska. Sex. Hon stänger väskan och ställer den under disken. ”Alla sex. Det är fler än de flesta kommer tillbaka med.”",
      choices: [
        {
          id: "leave",
          label: "Lämna väskan och gå ut i natten.",
          intent: "Ärendet är gjort.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Kom tillbaka när du behöver något”, säger Nadja. ”Eller när du vet något.” Järnvägsbron mullrar när du går.",
              effects: [
                { type: "flag", key: "fn.2", value: true },
                { type: "npc", npc: "nadja", delta: 1, note: "Kom tillbaka till Sista Skiftet med väskan." },
              ],
            },
          },
        },
      ],
    },
    "nadja-fem": {
      id: "nadja-fem",
      text: "Sista Skiftet är nästan tomt. Någon har fått jukeboxen att spela en låt halvvägs innan den ger upp. Nadja tar väskan över disken, öppnar den och räknar påsarna med pekfingret, utan brådska. Fem. Hon räknar en gång till. Sedan ser hon på dig och väntar.",
      choices: [
        {
          id: "confess",
          label: "Säg som det är: du var hungrig och drack en.",
          intent: "Ta det nu, i stället för att låta henne undra.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Alla är hungriga”, säger Nadja. Hon tar en penna och skriver något på väskans etikett. ”Någon får klara sig med mindre den här veckan. Nästa gång frågar du först.” Det är inte förlåtelse. Men det är inte heller ett avslut.",
              effects: [
                { type: "flag", key: "fn.2", value: true },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: -1,
                  mark: "erkande",
                  note: "Drack en påse ur väskan och sa det själv.",
                },
              ],
            },
          },
        },
        {
          id: "blame",
          label: "Säg att Inez bara hade fem.",
          intent: "Lägga skulden på Inez.",
          risk: "Nadja och Inez pratar med varandra, även när de inte litar på varandra.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Nadja ser länge på dig. ”Fem”, säger hon till slut, som om hon provar ordet. Hon tar telefonen bakom disken och slår ett nummer hon kan utantill. Du går innan Inez hinner svara.",
              effects: [
                { type: "flag", key: "fn.2", value: true },
                {
                  type: "later",
                  nights: 1,
                  note: "Nadja har frågat Inez om en påse som Inez säger att hon aldrig behöll. Inez vet vem som bar väskan.",
                  effects: [
                    {
                      type: "npc",
                      npc: "inez-sand",
                      delta: -2,
                      mark: "ljog",
                      note: "Sa till Nadja att Inez hade behållit en påse.",
                    },
                  ],
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Inez räknar bättre än jag”, säger Nadja. Hon låter den femte påsen ligga kvar på disken mellan er. ”Du får gå nu.”",
              effects: [
                { type: "flag", key: "fn.2", value: true },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: -2,
                  mark: "stal",
                  note: "Drack en påse ur väskan och skyllde på Inez.",
                },
              ],
            },
          },
        },
        {
          id: "silent",
          label: "Säg ingenting.",
          intent: "Låta henne dra sin egen slutsats.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja nickar, som om tystnaden var ett svar. Hon lägger de fem påsarna i kylen och vänder dig ryggen. Hon kommer att minnas det här.",
              effects: [
                { type: "flag", key: "fn.2", value: true },
                {
                  type: "npc",
                  npc: "nadja",
                  delta: -2,
                  mark: "stal",
                  note: "En påse fattades i väskan.",
                },
              ],
            },
          },
        },
      ],
    },
    caught: {
      id: "caught",
      text: "Inez står i dörren och ser på dig med pärmen i händerna. Hon säger ingenting på en lång stund. ”Nadja brukar åtminstone skicka folk som kan hålla fingrarna borta.”",
      choices: [
        {
          id: "sorry",
          label: "Be om ursäkt och lägg tillbaka pärmen.",
          intent: "Rädda det förtroende som finns kvar.",
          outcomes: {
            auto: {
              next: "nadja",
              text: "Hon tar pärmen ur dina händer och låser in den. Sedan räcker hon dig väskan, full. ”Gå nu.”",
              effects: [
                {
                  type: "npc",
                  npc: "inez-sand",
                  delta: -1,
                  mark: "snokade",
                  note: "Snokade i hennes pärm och bad om ursäkt.",
                },
                { type: "flag", key: "fn.2", value: true },
              ],
            },
          },
        },
        {
          id: "lie",
          label: "Säg att du letade efter en penna för att skriva ett kvitto.",
          intent: "Ta dig ur det med en lögn.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "nadja",
              text: "Inez ser på dig, sedan på pärmen, och väljer att tro dig. Kanske för att det är enklare. Hon räcker dig väskan och en penna.",
              effects: [{ type: "flag", key: "fn.2", value: true }],
            },
            failure: {
              next: "nadja",
              text: "”En penna.” Inez skrattar utan glädje. Hon räcker dig väskan. ”Säg till Nadja att hon får hämta nästa själv.”",
              effects: [
                {
                  type: "npc",
                  npc: "inez-sand",
                  delta: -2,
                  mark: "ljog",
                  note: "Snokade i hennes pärm och ljög om det.",
                },
                { type: "flag", key: "fn.2", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FN_JAKTEN: Story = {
  id: "fn-jakten",
  version: 1,
  title: "Klockan två vid busstationen",
  teaser: "Söderports busstation är allmänning. Klockan två är den nästan tom.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 2,
  cooldown: "once",
  requires: [{ type: "flag", key: "fn.2" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation:
      "Du har inte jagat ordentligt sedan du kom till staden. Busstationen i Söderport är allmänning.",
    because: [
      {
        when: [{ type: "knows", key: "fn.viktor-pa-kliniken" }],
        text: "Inez nämnde en nattarbetare som heter Viktor. Men hungern kommer först, och klockan två är busstationen nästan tom.",
      },
      {
        when: [{ type: "flag", key: "fn.drack" }],
        text: "Påsen från kliniken tog udden av hungern. Den kommer tillbaka.",
      },
      {
        when: [],
        text: "Du har bara haft det andra har gett dig. Någon gång måste du jaga själv.",
      },
    ],
  },
  nodes: {
    start: {
      id: "start",
      text: "Klockan är två. Vid busstationen i Söderport lyser en kiosk som ett akvarium i mörkret. Bakom disken sitter en ung kvinna med hörlurar och en kursbok från sjuksköterskeprogrammet uppslagen framför sig. ELIN, står det på hennes bricka. Ute på perrongen sover en man på en bänk med en flaska mellan knäna. Ingen annan är vaken.",
      variants: [
        {
          when: [{ type: "flag", key: "fn.drack" }],
          text: "Påsen från Nattkliniken är redan borta i dig, men hungern har inte gått över. Den har vaknat. Klockan är två. Vid busstationen i Söderport lyser en kiosk som ett akvarium i mörkret. Bakom disken sitter en ung kvinna med hörlurar och en kursbok från sjuksköterskeprogrammet. ELIN, står det på hennes bricka. Ute på perrongen sover en man på en bänk med en flaska mellan knäna.",
        },
      ],
      choices: [
        { id: "sleeper", label: "Gå bort till mannen på bänken.", outcomes: { auto: { next: "sleeper" } } },
        { id: "kiosk", label: "Gå in i kiosken.", outcomes: { auto: { next: "elin" } } },
        {
          id: "wait",
          label: "Vänta i skuggan under taket och se vem som kommer.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "watcher",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.alva-sag-dig",
                  title: "Kvinnan i röd kappa",
                  text: "En vampyr i lång röd kappa stod och såg på dig vid busstationen i Söderport. Hon hälsade och gick.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "sleeper",
              text: "Ingen kommer. Bara regnet, och mannen på bänken som snarkar.",
            },
          },
        },
      ],
    },
    watcher: {
      id: "watcher",
      text: "På andra sidan spåret står en kvinna i lång röd kappa och ser rakt på dig. Hon har inget paraply och regnet verkar inte bry sig om henne. Hon ler, lyfter två fingrar mot pannan som en hälsning och går därifrån utan brådska. Hon är en av er.",
      choices: [
        { id: "sleeper", label: "Gå till mannen på bänken.", outcomes: { auto: { next: "sleeper" } } },
        { id: "kiosk", label: "Gå in i kiosken.", outcomes: { auto: { next: "elin" } } },
      ],
    },
    sleeper: {
      id: "sleeper",
      text: "Mannen luktar sprit och blöt ull. Hans puls är långsam och tung, du hör den härifrån. Han kommer inte att minnas något, och ingen kommer att fråga honom.",
      choices: [
        {
          id: "soft",
          label: "Drick försiktigt, och låt honom sova vidare.",
          intent: "Dricka utan att väcka honom.",
          risk: "Vaknar han kan han se dig, och det lämnar spår.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han rör sig inte. När du går har han fått lite färg på kinderna, nästan som om du gjort honom en tjänst. Det har du inte.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Han vaknar med ett ryck mitt i. Du hinner bort, men han ser din rygg försvinna ut i regnet och skriker något efter dig som ekar under taket.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "witness", severity: 1 },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
        {
          id: "kiosk",
          label: "Låt honom sova. Gå in i kiosken i stället.",
          intent: "Inte en sovande, inte i natt.",
          outcomes: { auto: { next: "elin" } },
        },
        {
          id: "leave",
          label: "Gå därifrån, hungrig.",
          intent: "Hellre hungern än det här.",
          risk: "Hungern följer med dig resten av natten.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du drar upp kragen och går ut i regnet. Hungern går bredvid dig hela vägen hem, som en hund som inte vill bli ensam. Den kommer att vara starkare i morgon.",
              effects: [
                { type: "willpower", amount: -1 },
                {
                  type: "insight",
                  key: "fn.lat-honom-sova",
                  title: "Mannen på bänken",
                  text: "Jag kunde ha druckit ur en som inte skulle ha märkt det. Jag gick därifrån. Det var den första natten jag valde hungern.",
                },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
        {
          id: "deep",
          label: "Drick tills hungern tystnar, även om det skadar honom.",
          outcomes: {
            auto: {
              next: "toomuch",
              effects: [{ type: "blood", amount: 4 }],
            },
          },
        },
      ],
    },
    toomuch: {
      id: "toomuch",
      text: "Hans puls blir långsam, sedan ojämn. Någonstans långt bort hör du att han har slutat snarka. Hungern har inte tystnat. Den har bara börjat lyssna.",
      choices: [
        {
          id: "stop",
          label: "Sluta nu.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sliter dig loss. Han andas, men flackt. Du ringer 112 från kiosken utanför och går därifrån innan ambulansen kommer.",
              effects: [
                { type: "trace", kind: "vessel_harmed", severity: 2 },
                { type: "exposure", amount: 1 },
                {
                  type: "later",
                  nights: 1,
                  note: "Tidningen skriver om mannen vid busstationen i Söderport.",
                  effects: [
                    {
                      type: "news",
                      medium: "Vinterhamns Tidning",
                      headline: "Man hittad medvetslös vid busstationen i Söderport",
                      body: "Mannen fördes till sjukhus med kraftig blodbrist. Polisen misstänker att han blivit drogad.",
                    },
                  ],
                },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
        {
          id: "more",
          label: "Fortsätt.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du till slut släpper honom är han tyst. Du står kvar en stund i regnet och väntar på att känna något. Det som kommer är inte det du väntade dig.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "trace", kind: "vessel_harmed", severity: 3 },
                { type: "exposure", amount: 2 },
                { type: "humanity_check", reason: "Drack en sovande man vid busstationen nästan till döds." },
                { type: "flag", key: "fn.nastan-dod", value: true },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
      ],
    },
    elin: {
      id: "elin",
      text: "Elin tar av sig ena hörluren. ”Kaffe? Det är det enda som är färskt.” Hon ser trött ut, men inte rädd. Hon ser ut som någon som sällan blir sedd ordentligt.",
      choices: [
        {
          id: "talk",
          label: "Köp kaffe och prata med henne en stund.",
          outcomes: {
            auto: {
              next: "talk",
              effects: [
                {
                  type: "npc",
                  npc: "elin-strand",
                  delta: 1,
                  mark: "pratade",
                  note: "Köpte kaffe och pratade en stund.",
                },
              ],
            },
          },
        },
        {
          id: "eyes",
          label: "Se henne i ögonen och befall henne att följa med ut, så att du kan dricka.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon följer med som i sömnen. Efteråt står hon bakom disken igen och undrar varför kaffet har kallnat och varför hon är så trött. Du vet att hon kommer att svimma i duschen i morgon bitti. Hon kommer att tro att det var stressen.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
            failure: {
              next: "talk",
              text: "Hon blinkar och skrattar osäkert. ”Förlåt, vad sa du?”",
              effects: [
                {
                  type: "npc",
                  npc: "elin-strand",
                  delta: -1,
                  mark: "konstig",
                  note: "Sa något konstigt i kiosken.",
                },
              ],
            },
          },
        },
      ],
    },
    talk: {
      id: "talk",
      text: "Elin pratar mer än hon tänkt, märker du. Om nattskiften, om tentan, om mamman i Ytterstaden som inte förstår varför hon inte sover på nätterna. Och om mannen från hamnen som sitter på bänken vid reservporten varje natt nu. ”Han köper två kaffe och dricker inget av dem. Han bara håller i dem. Som om han väntar på någon som inte kommer.”",
      choices: [
        {
          id: "leave",
          label: "Önska henne lycka till med tentan och gå hungrig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hungern följer dig hela vägen hem, som en hund. Men du har bestämt, inte den.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "knowledge",
                  key: "fn.viktor-banken",
                  title: "Mannen på bänken vid reservporten",
                  text: "En nattarbetare från hamnen sitter varje natt på bänken vid reservporten med två koppar kaffe som han inte dricker.",
                  certainty: "trolig",
                },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
        {
          id: "bus",
          label: "Erbjud dig att följa henne till bussen när skiftet slutar.",
          intent: "Sällskap, utan att jaga. Du kan få höra mer om mannen hon nämnde.",
          outcomes: { auto: { next: "busstop" } },
        },
      ],
    },
    busstop: {
      id: "busstop",
      text: "Busskuren luktar regn och tuggummi. Elin pratar om tentan och om mamman i Ytterstaden. Hon blir tyst när hon blir trött, och till slut lutar hon huvudet mot din axel och slumrar till. Hennes puls slår lugnt alldeles intill dig. Bussen syns inte än.",
      choices: [
        {
          id: "goodnight",
          label: "Säg god natt när bussen kommer, och gå hungrig.",
          intent: "Låta henne vara en vän, inte ett mål.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon vinkar genom den immiga rutan. Hungern följer dig hem, men du har bestämt, inte den.",
              effects: [
                { type: "willpower", amount: 1 },
                {
                  type: "npc",
                  npc: "elin-strand",
                  delta: 1,
                  mark: "folj",
                  note: "Följde henne till bussen. Hon minns en vänlig främling.",
                },
                {
                  type: "knowledge",
                  key: "fn.viktor-banken",
                  title: "Mannen på bänken vid reservporten",
                  text: "En nattarbetare från hamnen sitter varje natt på bänken vid reservporten med två koppar kaffe som han inte dricker.",
                  certainty: "trolig",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "Elin har lämnat en lapp hos Nadja på Sista Skiftet: ”Tack för sällskapet. Kaffet bjuder jag på nästa gång.”",
                  effects: [
                    { type: "npc", npc: "elin-strand", delta: 1, note: "Lämnade en lapp hos Nadja." },
                  ],
                },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
        {
          id: "sip",
          label: "Försök dricka diskret medan hon slumrar.",
          intent: "Dricka så lite att hon tror att hon somnade.",
          risk: "Om hon märker bettet blir hon rädd, och du lämnar spår.",
          roll: { pool: ["attributes.dexterity", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du dricker så lite att hon tror att hon slumrade till. När bussen kommer vinkar hon genom den immiga rutan.",
              effects: [
                { type: "blood", amount: 2 },
                {
                  type: "npc",
                  npc: "elin-strand",
                  mark: "folj",
                  note: "Följde henne till bussen. Hon minns en vänlig främling.",
                },
                {
                  type: "knowledge",
                  key: "fn.viktor-banken",
                  title: "Mannen på bänken vid reservporten",
                  text: "En nattarbetare från hamnen sitter varje natt på bänken vid reservporten med två koppar kaffe som han inte dricker.",
                  certainty: "trolig",
                },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Hon rycker till när dina läppar når hennes hals, och hon förstår inte varför hon blir så rädd. Hon springer mot bussen utan att se sig om. Du får mindre än du behöver, och hon kommer att minnas mer än du vill.",
              effects: [
                { type: "blood", amount: 1 },
                {
                  type: "npc",
                  npc: "elin-strand",
                  delta: -2,
                  mark: "radd",
                  note: "Kände bettet vid busskuren och sprang.",
                },
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "witness", severity: 1 },
                { type: "flag", key: "fn.3", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FN_ALVA: Story = {
  id: "fn-alva",
  version: 1,
  title: "Ett namn i trapphallen",
  teaser: "En kvinna i röd kappa har lämnat ett visitkort hos Nadja: Alva Hed, Stadsmuseet, efter midnatt.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "flag", key: "fn.3" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 4,
    invitation:
      "Alva Hed har lämnat ett visitkort hos Nadja. Hon vill träffa dig på Stadsmuseet efter midnatt.",
    because: [
      {
        when: [{ type: "knows", key: "fn.alva-sag-dig" }],
        text: "Kvinnan i röd kappa som såg på dig vid busstationen heter Alva Hed. Hon kan stå bredvid dig vid hovet och säga ditt namn. Erkännandet ger bara fursten.",
      },
      {
        when: [],
        text: "Alva Hed kan stå bredvid dig vid hovet och säga ditt namn. Erkännandet ger bara fursten.",
      },
    ],
  },
  nodes: {
    start: {
      id: "start",
      text: "Stadsmuseets trapphall är Elysium. Det betyder att ingen får lyfta en hand här, och att alla ser vad du gör med dina. Under valskelettet som hänger från taket väntar en kvinna i lång röd kappa. ”Alva Hed”, säger hon och räcker fram en hand i handske. ”Toreador. Jag kommer att bli hovets härold, och härolden är den som presenterar de nya. Jag vill presentera dig. Men jag vill ha något för det.” Hon sänker rösten. ”Något om kaj 4 som ingen annan vet.”",
      variants: [
        {
          when: [{ type: "knows", key: "fn.alva-sag-dig" }],
          text: "Stadsmuseets trapphall är Elysium. Det betyder att ingen får lyfta en hand här, och att alla ser vad du gör med dina. Under valskelettet som hänger från taket väntar kvinnan i den röda kappan från busstationen. ”Du rör dig som någon som är rädd att bli sedd. Det är klokt, och det är ovanligt.” Hon räcker fram en hand i handske. ”Alva Hed. Jag kommer att bli hovets härold, och härolden presenterar de nya. Jag vill presentera dig. Men jag vill ha något för det. Något om kaj 4 som ingen annan vet.”",
        },
      ],
      choices: [
        {
          id: "clinic",
          label: "Berätta om nattarbetaren som kom in på Nattkliniken.",
          intent: "Du betalar med Viktors namn.",
          requires: [{ type: "knows", key: "fn.viktor-pa-kliniken" }],
          outcomes: {
            auto: {
              next: "pleased",
              effects: [
                { type: "flag", key: "fn.gav-viktor", value: true },
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 2,
                  mark: "gav-viktor",
                  note: "Berättade om Viktor Ed på Nattkliniken.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "Någon från hovet har varit hos nattarbetaren Viktor Ed och ställt frågor. Han vet inte vem som skickade dem.",
                  effects: [
                    {
                      type: "npc",
                      npc: "viktor",
                      delta: -1,
                      note: "Någon från hovet kom och frågade ut honom.",
                    },
                  ],
                },
              ],
            },
          },
        },
        {
          id: "bench",
          label: "Berätta om mannen som sitter på bänken vid reservporten.",
          intent: "Du betalar med det Elin berättade.",
          requires: [
            { type: "knows", key: "fn.viktor-banken" },
            { type: "knows", key: "fn.viktor-pa-kliniken", value: false },
          ],
          outcomes: {
            auto: {
              next: "pleased",
              effects: [
                { type: "flag", key: "fn.gav-viktor", value: true },
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "gav-viktor",
                  note: "Berättade om mannen på bänken.",
                },
                {
                  type: "later",
                  nights: 1,
                  note: "Någon från hovet har varit vid reservporten och frågat efter mannen på bänken.",
                  effects: [
                    {
                      type: "npc",
                      npc: "viktor",
                      delta: -1,
                      note: "Någon från hovet kom och frågade efter honom.",
                    },
                  ],
                },
              ],
            },
          },
        },
        {
          id: "boon",
          label: "Erbjud henne en tjänst i stället för en hemlighet.",
          intent: "Du blir skyldig henne något, som hon bestämmer när hon vill ha.",
          outcomes: {
            auto: {
              next: "pleased-skuld",
              text: "Alva ler. ”En tjänst. Det är bättre än de flesta hemligheter. Hemligheter blir gamla.”",
              effects: [
                { type: "flag", key: "fn.skuld-alva", value: true },
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "skuld",
                  note: "Är skyldig henne en tjänst.",
                },
                {
                  type: "boon",
                  npc: "alva-hed",
                  direction: "owes_npc",
                  level: "minor",
                  terms:
                    "Alva presenterar dig vid hovet. I gengäld gör du henne en tjänst när hon ber om den.",
                },
              ],
            },
          },
        },
        {
          id: "tove",
          label: "Tacka nej och fråga väktaren vid dörren hur man presenterar sig utan mellanhand.",
          outcomes: { auto: { next: "tove" } },
        },
      ],
    },
    pleased: {
      id: "pleased",
      text: "Alva skriver något i en liten anteckningsbok med guldsnitt. ”Nästa gång fursten tar emot står jag bredvid dig och säger ditt namn så att hela trapphallen hör det. Ingen kommer att fråga varför du är där.” Hon stänger boken. ”Vi kommer att ha mycket att göra, du och jag.”",
      choices: [
        {
          id: "thanks",
          label: "Tacka henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går ut genom den tunga dörren känner du att någon ser efter dig. Det är inte Alva. Det är väktaren.",
              effects: [
                { type: "flag", key: "fn.alva-presenterar", value: true },
                { type: "flag", key: "fn.4", value: true },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga vad hon tänker göra med det du har berättat.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det jag alltid gör”, säger Alva. ”Vänta tills det är värt något.” Hon ser på dig en stund. ”Du frågar mycket för att vara ny. Det kommer antingen att göra dig värdefull eller död.”",
              effects: [
                { type: "flag", key: "fn.alva-presenterar", value: true },
                { type: "flag", key: "fn.4", value: true },
              ],
            },
          },
        },
      ],
    },
    "pleased-skuld": {
      id: "pleased-skuld",
      text: "Alva skriver något i en liten anteckningsbok med guldsnitt. ”Nästa gång fursten tar emot står jag bredvid dig och säger ditt namn så att hela trapphallen hör det. Ingen kommer att fråga varför du är där.” Hon stänger boken över din skuld. ”Vi kommer att ha mycket att göra, du och jag.”",
      choices: [
        {
          id: "thanks",
          label: "Tacka henne.",
          intent: "Ta emot presentationen och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går ut genom den tunga dörren känner du att någon ser efter dig. Det är inte Alva. Det är väktaren.",
              effects: [
                { type: "flag", key: "fn.alva-presenterar", value: true },
                { type: "flag", key: "fn.4", value: true },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga vad hon kan komma att begära av dig.",
          intent: "Veta vad skulden kan kosta.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Något som är lätt för dig och svårt för någon annan”, säger Alva. ”Mer vet jag inte än. Det är det fina med en tjänst: den blir aldrig gammal.” Hon ser på dig en stund. ”Du frågar mycket för att vara ny. Det kommer antingen att göra dig värdefull eller död.”",
              effects: [
                { type: "flag", key: "fn.alva-presenterar", value: true },
                { type: "flag", key: "fn.4", value: true },
              ],
            },
          },
        },
      ],
    },
    tove: {
      id: "tove",
      text: "Elysiums väktare heter Tove Svarte. Hon är lång och smal och ser ut att ha stått vid den här dörren sedan museet byggdes. ”Du ställer dig i trapphallen när fursten tar emot. Du säger ditt namn och din klan och vem som gjorde dig. Sedan väntar du. Det kan ta en natt eller tre.” Hon ser bort mot Alva, som har vänt sig mot någon annan. ”Det tar längre tid. Men då är du ingen skyldig något.”",
      choices: [
        {
          id: "thanks",
          label: "Tacka Tove och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva ser efter dig när du går, road snarare än sårad. Det är värre.",
              effects: [
                {
                  type: "knowledge",
                  key: "fn.elysium",
                  title: "Presentationen vid hovet",
                  text: "Den som är ny ställer sig i Stadsmuseets trapphall när fursten tar emot, säger sitt namn, sin klan och vem som gjorde en, och väntar. Ingen mellanhand behövs.",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Frågade henne i stället för att köpa en tjänst.",
                },
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: -1,
                  mark: "valde-tove",
                  note: "Tackade nej till hennes erbjudande.",
                },
                { type: "flag", key: "fn.4", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FN_BANKEN: Story = {
  id: "fn-banken",
  version: 1,
  title: "Bänken vid reservporten",
  teaser: "En nattarbetare sitter vid reservporten varje natt med två koppar kaffe som han inte dricker.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 2,
  cooldown: "once",
  // Efter jakten finns två vägar: Alva i trapphallen eller Viktor på bänken. Klanens egen början leder också hit
  // (tredje omtestet).
  requires: [
    {
      type: "any",
      of: [
        { type: "flag", key: "fn.3" },
        { type: "flag", key: "fn.ingang" },
      ],
    },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 5,
    invitation: "Nattarbetaren Viktor Ed sitter vid reservporten varje natt. Han har sett något vid kaj 4.",
    because: [
      {
        when: [
          { type: "flag", key: "fn.4" },
          { type: "flag", key: "fn.gav-viktor" },
        ],
        text: "Du har gett Alva Hed hans namn. Vill du tala med Viktor innan hovet gör det, är det nu.",
      },
      {
        when: [{ type: "knows", key: "fn.viktor-banken" }],
        text: "Elin i kiosken berättade om mannen från hamnen som sitter på bänken vid reservporten varje natt, med två koppar kaffe som han inte dricker.",
      },
      {
        when: [{ type: "knows", key: "fn.viktor-ingang" }],
        text: "Det du hittade på egen väg pekar på samma man: Viktor Ed, som gick nattskiftet vid kaj 4 och nu sitter vid reservporten om nätterna.",
      },
      {
        when: [{ type: "knows", key: "fn.viktor-pa-kliniken" }],
        text: "Inez sa att Viktor Ed från hamnen ringer om sin journal mitt i natten. Han har sett något vid kaj 4.",
      },
      {
        when: [],
        text: "Någon i hamnen har sett något vid kaj 4, och han sitter ute varje natt.",
      },
    ],
  },
  nodes: {
    start: {
      id: "start",
      text: "Reservporten är ett hål i staketet runt containerhamnen, med en grind som ingen längre låser. Bredvid den står en bänk under en lampa som surrar. Där sitter en man i hamnbolagets reflexjacka, med två pappmuggar kaffe bredvid sig. Den ena är orörd. Han håller händerna mellan knäna för att de inte ska darra. Han tittar upp när du kommer, och sedan bort.",
      variants: [
        {
          when: [{ type: "flag", key: "fn.gav-viktor" }],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan flyger upp när han ser dig komma, så att kaffet välter. ”Är du också från dem? Det var en kvinna här i går natt. Hon visste vad jag hette. Hon visste var jag bodde.” Han backar mot grinden. Det var du som gav dem hans namn.",
        },
        // Bänken minns vägen dit (genomspelningarna 12 dec): rösten i telefonen och ansiktet som inte stämmer med den,
        // journalen som saknas, uppsägningen i rollens ficka, och den som har stått på samma kaj.
        {
          when: [
            { type: "clan", clans: ["nosferatu"] },
            { type: "npc", npc: "viktor", min: 1 },
          ],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. ”Det var du som ringde”, säger mannen i reflexjackan innan du hunnit fram. Sedan kommer du in i lampans ljus, och han ser ditt ansikte. Han säger ingenting på en lång stund. Händerna mellan knäna slutar inte darra, men han flyttar inte på sig. ”Rösten var snällare än jag trodde att du skulle se ut”, säger han till sist. ”Förlåt. Sätt dig.”",
        },
        {
          when: [{ type: "clan", clans: ["nosferatu"] }],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan tittar upp när du kommer, och sedan tittar han inte bort. Kaffekoppen i hans hand stannar halvvägs. Han har sett något vid kaj 4 som inte borde finnas, och nu står det ännu en sådan sak framför honom. Han reser sig inte. Kanske orkar han inte längre.",
        },
        {
          when: [{ type: "npc", npc: "viktor", min: 1 }],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan känner igen dig innan du hunnit fram. ”Det var du som ringde”, säger han, och för första gången på länge ser han lättad ut. Han skjuter den orörda kaffekoppen mot dig.",
        },
        {
          when: [{ type: "flag", key: "in.journalen" }],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan sitter med telefonen i handen. ”De säger att min journal är borta”, säger han, mest för sig själv, när du sätter dig. ”Den fanns i arkivet i måndags. Vem tar en journal?” Du har den i innerfickan.",
        },
        {
          when: [{ type: "knows", key: "in.uppsagningen" }],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan ser kuvertet i din hand innan han ser dig. Han känner igen hamnbolagets logga. ”Så det är så de gör det nu”, säger han. ”De skickar någon.” Du är inte den han tror.",
        },
        {
          // Den som stod på kaj 4 (Brujahs färdiga roll, som Bo känner sedan förut) har gått samma skift som Viktor.
          when: [
            { type: "clan", clans: ["brujah"] },
            { type: "npc", npc: "bo-vik", mark: "känner sedan förut" },
          ],
          text: "Reservporten är ett hål i staketet runt containerhamnen. Bredvid den står en bänk under en lampa som surrar. Mannen i reflexjackan tittar upp, och sedan tittar han igen. ”Du? Från kaj 4?” Ni har gått samma skift i åratal och växlat kanske hundra ord. ”Du slutade komma i höstas. Folk sa att du var sjuk.” Han flyttar på den orörda kaffekoppen så att du får plats.",
        },
      ],
      choices: [
        {
          id: "sit",
          label: "Sätt dig bredvid honom utan att säga något.",
          outcomes: {
            auto: {
              next: "story",
              text: "Ni sitter tysta länge. Ett fartyg går ut. Till slut säger han: ”Viktor. Jag heter Viktor.”",
              effects: [
                { type: "npc", npc: "viktor", delta: 1, note: "Satt bredvid honom utan att fråga något." },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga rakt ut vad han såg vid kaj 4.",
          risk: "Pressar du honom kan han gå sin väg, och han minns hur du frågade.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "story",
              text: "Han ser på dig länge. Sedan släpper något i honom, som en knut som ger efter.",
            },
            failure: {
              next: "scared",
              text: "Han reser sig så hastigt att muggarna välter. ”Jag har inte sett någonting. Jag har inte sagt något till någon.”",
            },
          },
        },
        {
          id: "hunger",
          label: "Ge efter för hungern.",
          intent: "Du dricker av honom innan du har frågat något.",
          requires: [{ type: "hungry" }],
          outcomes: { auto: { next: "feed" } },
        },
      ],
    },
    scared: {
      id: "scared",
      text: "Viktor står med ryggen mot grinden. Han är stor, men han ser ut som ett barn som väntar på att bli slagen.",
      choices: [
        {
          id: "let",
          label: "Låt honom gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han försvinner in mellan containrarna. Kaffet rinner ut över asfalten.",
              effects: [
                { type: "npc", npc: "viktor", delta: -1, note: "Frågade för hårt vid reservporten." },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
        {
          id: "hold",
          label: "Ställ dig i vägen och tvinga honom att prata.",
          risk: "Det kan höras ända bort till vaktkuren.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "story",
              text: "Han sjunker ihop på bänken igen. Han berättar, men han ser inte på dig medan han gör det.",
              effects: [
                { type: "npc", npc: "viktor", delta: -2, mark: "hotad", note: "Tvingade honom att berätta." },
              ],
            },
            failure: {
              next: "END",
              text: "Han skriker. I vaktkuren tänds en lampa, och en röst ropar något. Du är borta innan dörren öppnas, men det är han inte.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: -2,
                  mark: "hotad",
                  note: "Försökte tvinga honom att prata.",
                },
                { type: "exposure", amount: 1 },
                { type: "trace", kind: "witness", severity: 1 },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
      ],
    },
    story: {
      id: "story",
      text: "”Det regnade”, säger Viktor. ”En kvinna jagade någon mellan containrarna. Då kom en lång man i grå rock ut från ingenstans och sköt henne. Rakt i bröstet. Hon föll. Hon låg stilla en hel minut, jag räknade. Sedan reste hon sig och gick därifrån. Mannen i rocken bara stod och tittade på.” Han andas. ”Det finns tre saker till. Någon höll upp reservporten åt honom innan. En telefon ringde i hans ficka efteråt. Och hon, den som föll, gick genom grinden två gånger. Som om hon glömt något.” Han ser ner i kaffet. ”Min sambo tror att jag har börjat dricka.”",
      choices: [
        {
          id: "nadja",
          label: "Ta honom till Nadja. På Sista Skiftet är han säker i natt.",
          requires: [{ type: "npc", npc: "nadja", met: true }],
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja ser på Viktor, sedan på dig, och säger ingenting. Hon ställer fram en kopp kaffe som han faktiskt dricker. Det är första gången du ser honom dricka.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.viktors-vittnesmal",
                  title: "Vad Viktor såg vid kaj 4",
                  text: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Någon höll upp reservporten åt skytten innan, en telefon ringde i hans ficka efteråt, och kvinnan gick genom grinden två gånger.",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 2,
                  mark: "skyddad",
                  note: "Tog honom till Sista Skiftet.",
                },
                { type: "npc", npc: "nadja", delta: 1, note: "Kom med Viktor Ed till Sista Skiftet." },
                { type: "flag", key: "fn.viktor-hos-nadja", value: true },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
        {
          id: "forget",
          label: "Ta bort hans minne av natten vid kaj 4.",
          intent: "Det är tryggast för alla, utom för sanningen.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          showWhenUnavailable: true,
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han blinkar. Han vet inte varför han sitter här med två koppar kaffe. Han går hem till sin sambo, och för första gången på en vecka sover han hela natten. Det han såg finns nu bara hos dig.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.viktors-vittnesmal",
                  title: "Vad Viktor såg vid kaj 4",
                  text: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Någon höll upp reservporten åt skytten innan, en telefon ringde i hans ficka efteråt, och kvinnan gick genom grinden två gånger.",
                  certainty: "säker",
                },
                { type: "npc", npc: "viktor", mark: "glomde", note: "Tog bort hans minne av kaj 4." },
                { type: "exposure", amount: -1 },
                { type: "flag", key: "fn.viktor-glomde", value: true },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "Orden glider av honom. Han ser på dig med en ny sorts rädsla, den som kommer av att förstå att man har blivit förstådd. Sedan går han, fort.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.viktors-vittnesmal",
                  title: "Vad Viktor såg vid kaj 4",
                  text: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Någon höll upp reservporten åt skytten innan, en telefon ringde i hans ficka efteråt, och kvinnan gick genom grinden två gånger.",
                  certainty: "säker",
                },
                { type: "npc", npc: "viktor", delta: -2, mark: "radd", note: "Försökte gå in i hans huvud." },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
        {
          id: "sister",
          label: "Säg åt honom att åka till sin syster och inte prata med någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Hur visste du att jag har en syster?” Du visste inte. Han nickar ändå, som om det var ett råd han väntat på att någon skulle ge honom.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.viktors-vittnesmal",
                  title: "Vad Viktor såg vid kaj 4",
                  text: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Någon höll upp reservporten åt skytten innan, en telefon ringde i hans ficka efteråt, och kvinnan gick genom grinden två gånger.",
                  certainty: "säker",
                },
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "rad",
                  note: "Rådde honom att åka till sin syster.",
                },
                {
                  type: "knowledge",
                  key: "kaj4.viktor-vill-ga",
                  title: "Viktor vill lämna staden",
                  text: "Viktor Ed tänker ta färjan till sin syster. Han vill att sambon får förklaringen av honom själv.",
                  certainty: "säker",
                },
                { type: "flag", key: "fn.viktor-reser", value: true },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Tacka honom och gå. Det här är inte din sak.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du ser dig om sitter han kvar. Nu med en kopp kaffe som han inte dricker, och en som du inte drack.",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.viktors-vittnesmal",
                  title: "Vad Viktor såg vid kaj 4",
                  text: "Viktor Ed såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Någon höll upp reservporten åt skytten innan, en telefon ringde i hans ficka efteråt, och kvinnan gick genom grinden två gånger.",
                  certainty: "säker",
                },
                { type: "npc", npc: "viktor", note: "Lyssnade och gick." },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
      ],
    },
    feed: {
      id: "feed",
      text: "Du dricker innan du hunnit tänka. Han gör inget motstånd. Han verkar nästan lättad, som om något han väntat på äntligen har hänt.",
      choices: [
        {
          id: "stop",
          label: "Sluta i tid.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han sitter kvar med handen mot halsen och ser på dig utan att förstå. Du hade något att fråga honom. Det kommer du inte att få svar på nu.",
              effects: [
                { type: "blood", amount: 3 },
                {
                  type: "npc",
                  npc: "viktor",
                  delta: -2,
                  mark: "bett",
                  note: "Drack av honom på bänken vid reservporten.",
                },
                { type: "trace", kind: "witness", severity: 1 },
                {
                  type: "later",
                  nights: 1,
                  note: "Viktor Eds sambo har ringt Nattkliniken. Han kom hem blek och kunde inte förklara märket på halsen.",
                  effects: [
                    {
                      type: "rumor",
                      claim:
                        "En nattarbetare från hamnen kom hem med ett bett på halsen och minns inte hur han fick det.",
                      source: "",
                      teller: "Inez Sand på Nattkliniken",
                    },
                  ],
                },
                { type: "flag", key: "fn.5", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FN_HAMNENS_HUND: Story = {
  id: "fn-hamnens-hund",
  version: 1,
  title: "Hamnens hund",
  teaser: "Sheriffen vet att du har pratat med Viktor. Hon väntar vid kaj 4.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "flag", key: "fn.5" }],
  entry: "start",
  thread: {
    ...THREAD,
    step: 6,
    invitation: "Sheriffen Ruth vet att du har pratat med Viktor Ed. Hon väntar på dig vid kaj 4.",
    because: [
      {
        when: [{ type: "flag", key: "fn.viktor-hos-nadja" }],
        text: "Du skickade Viktor till Nadja. Sheriffen vill veta varför någon gömmer hennes vittne.",
      },
      {
        when: [],
        text: "Viktor berättade vad han såg. Någon har sett er tala, och sheriffen vill höra det från dig.",
      },
    ],
  },
  nodes: {
    start: {
      id: "start",
      text: "Kaj 4 är tom. Kranarna står stilla mot himlen. Ruth sitter på en pollare med händerna i jackfickorna. Hon är kortare än du trott och ser ut som någon som har burit tunga saker hela livet. Över hjärtat har hennes skinnjacka ett nytt hål, slarvigt lagat med svart tråd. ”Du har pratat med Viktor Ed”, säger hon. ”Berätta varför.”",
      variants: [
        {
          when: [{ type: "flag", key: "fn.viktor-hos-nadja" }],
          text: "Kaj 4 är tom. Kranarna står stilla mot himlen. Ruth sitter på en pollare med händerna i jackfickorna. Över hjärtat har hennes skinnjacka ett nytt hål, slarvigt lagat med svart tråd. ”Du lämnade Viktor Ed hos Nadja”, säger hon. ”Det var antingen väldigt klokt eller väldigt dumt. Berätta vilket.”",
        },
        {
          when: [{ type: "flag", key: "fn.viktor-glomde" }],
          text: "Kaj 4 är tom. Kranarna står stilla mot himlen. Ruth sitter på en pollare med händerna i jackfickorna. Över hjärtat har hennes skinnjacka ett nytt hål, slarvigt lagat med svart tråd. ”Viktor Ed minns ingenting längre”, säger hon. ”Någon har varit inne i hans huvud och städat. Var det du?”",
        },
      ],
      choices: [
        {
          id: "truth",
          label: "Säg som det är: han behövde någon att prata med.",
          outcomes: {
            auto: {
              next: "deal",
              effects: [
                { type: "npc", npc: "ruth", delta: 1, mark: "arlig", note: "Var ärlig om Viktor Ed." },
              ],
            },
          },
        },
        {
          id: "protect",
          label: "Säg att du inte vet var han är.",
          requires: [{ type: "flag", key: "fn.viktor-hos-nadja" }],
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "deal",
              text: "Ruth ser på dig länge och väljer att låta det vara. För i natt.",
              effects: [{ type: "npc", npc: "viktor", delta: 1, note: "Skyddade honom från sheriffen." }],
            },
            failure: {
              next: "deal",
              text: "”Han sitter på Sista Skiftet och dricker Nadjas kaffe”, säger Ruth. ”Ljug bättre nästa gång. Eller inte alls.”",
              effects: [
                { type: "npc", npc: "ruth", delta: -1, mark: "ljog", note: "Ljög om var Viktor var." },
              ],
            },
          },
        },
        {
          id: "confront",
          label: "Fråga om det var hon på filmen.",
          risk: "Om du inte övertygar henne har du frågat för mycket.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 8 },
          outcomes: {
            success: {
              next: "confession",
              effects: [
                { type: "npc", npc: "ruth", delta: 1, mark: "respekt", note: "Vågade fråga om filmen." },
              ],
            },
            failure: {
              next: "deal",
              text: "Ruth reser sig. Hon är fortfarande kortare än du, men det spelar ingen roll. ”Nästa gång du ställer den frågan, se till att du har något att backa den med.”",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: -1,
                  mark: "fragade",
                  note: "Frågade om filmen utan att ha något.",
                },
              ],
            },
          },
        },
      ],
    },
    confession: {
      id: "confession",
      text: "Ruth tittar ut över vattnet. ”Ja. Det var jag.” Hon pekar med hakan mot containrarna. ”Jag jagade en tjuvjägare. En man jag aldrig sett förut sköt mig med något som inte var vanliga kulor. Jag låg där en minut och kunde inte röra mig. Jag rapporterade det inte, för jag vet inte vem som skickade honom.” Hon ser på dig. ”Om fursten får veta att jag föll framför en kamera tar hon mitt mandat. Om den som sköt mig får veta att Viktor såg honom är Viktor död.”",
      choices: [
        {
          id: "go",
          label: "”Vad vill du att jag ska göra?”",
          outcomes: {
            auto: {
              next: "deal",
              effects: [
                {
                  type: "knowledge",
                  key: "kaj4.ruth-erkanner",
                  title: "Det var Ruth på filmen",
                  text: "Sheriffen Ruth säger att det var hon som sköts vid kaj 4. Skytten var en främling med ovanlig ammunition, och hon rapporterade det inte eftersom hon inte vet vem som skickade honom.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
      ],
    },
    deal: {
      id: "deal",
      text: "”Det här är vad jag vill”, säger Ruth. ”Håll Viktor vid liv. Och om du hör något om en lång man i grå rock kommer du till mig först. Inte till fursten, inte till Alva Hed, inte till någon annan. Gör du det glömmer jag inte det.” Hon väntar.",
      choices: [
        {
          id: "help",
          label: "Lova att hålla ögonen öppna för mannen i grå rock.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth nickar en gång och går därifrån längs kajen utan att se sig om. Filmen, vittnet och skottet vid kaj 4 är inte längre något du har hört talas om. Det är något du är en del av.",
              effects: [
                { type: "scenario_start", scenario: KAJ4 },
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "lofte",
                  note: "Lovade att komma till henne först.",
                },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Lovade sheriffen att leta efter mannen i grå rock.",
                },
                { type: "flag", key: "fn.hjalper-ruth", value: true },
                { type: "flag", key: "fn.6", value: true },
              ],
            },
          },
        },
        {
          id: "own",
          label: "Säg att du gör det du själv tycker är rätt.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Det gör vi alla”, säger Ruth. ”Det är därför den här staden ser ut som den gör.” Hon går. Kranarna står kvar mot himlen, och du står kvar under dem, mitt i något som är större än du.",
              effects: [
                { type: "scenario_start", scenario: KAJ4 },
                { type: "npc", npc: "ruth", mark: "egen", note: "Ville inte lova henne något." },
                { type: "contribution", scenario: KAJ4, note: "Mötte sheriffen vid kaj 4." },
                { type: "flag", key: "fn.6", value: true },
              ],
            },
          },
        },
        {
          id: "court",
          label: "Säg att hovet borde få veta vad som hände.",
          risk: "Sheriffen kommer att minnas att du sa det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruths ansikte förändras inte. ”Då vet jag var du står.” Hon går. Det är först när hon är borta som du förstår att du just har fått en fiende som bär stjärna.",
              effects: [
                { type: "scenario_start", scenario: KAJ4 },
                { type: "npc", npc: "ruth", delta: -2, mark: "hot", note: "Sa att hovet borde få veta." },
                { type: "contribution", scenario: KAJ4, note: "Ville föra kaj 4 till hovet." },
                {
                  type: "later",
                  nights: 1,
                  note: "Nadja säger att sheriffen har frågat efter dig på Sista Skiftet. Hon sa inte varför.",
                  effects: [{ type: "npc", npc: "nadja", note: "Sheriffen har frågat efter hen." }],
                },
                { type: "flag", key: "fn.mot-ruth", value: true },
                { type: "flag", key: "fn.6", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FORSTA_NATTEN: readonly Story[] = [
  FN_NADJA,
  FN_NATTKLINIKEN,
  FN_JAKTEN,
  FN_ALVA,
  FN_BANKEN,
  FN_HAMNENS_HUND,
];
