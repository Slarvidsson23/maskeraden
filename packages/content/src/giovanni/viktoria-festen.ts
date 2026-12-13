/**
 * Giovannikrönikan, del III, bok ett: festen för greve Dunlop (G10). Valerius håller den i en gråstensherrgård vid
 * Themsen som Mithras gav honom efter branden 1666. En hjord av omtöcknade människor står till gästernas tjänst,
 * husets regel är att ingen dödas i onödan. Greven kommer med sina tre barn och är artig på ett sätt som är
 * värre än ohyfs. Under festen glider en ande genom huset, och den som följer den hittar en järndörr till en krypta
 * som ingen får gå ner i. Sabbats äldste kan komma förklädda, och det kostar dem något om någon ser igenom dem.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { CAMARILLA, SABBAT, SER_DE_DODA } from "./viktoria-gemensamt.ts";

export const FESTEN: Story = {
  id: "festen",
  version: 1,
  era: "1848",
  locked: true,
  title: "Festen för greven",
  teaser: "Valerius välkomnar greve Dunlop till London, med blod på fat och hundar vid elden.",
  type: "personal",
  register: "court",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.bryggeriet" },
    { type: "flag", key: "viktoria.festen", value: false },
  ],
  entry: "salen",
  nodes: {
    salen: {
      id: "salen",
      present: ["Valerius", "Lady Anne Bowesley"],
      text: "Det är kallt, och en fuktig dimma ligger över stad och land. Festen hålls i en herrgård av tung grå sten från femtonhundratalet, tre engelska mil väster om Woolwich, med utsikt över Themsen. Mithras gav huset till Valerius 1666, när branden tog hans gamla. Mottagningen hålls i en väldig jaktsal. Fyra stora hundar ligger vid elden. Golvet av polerat trä är märkt av hästhovar, och borden har knivmärken. Valerius har skaffat en hjord omtöcknade människor till förfriskning; några har fått droger, andra inte, men alla är dåsiga. Husets regel är att ingen dödas i onödan. Det finns fat med blod på varje bord, och lite djurblod för den som skyr människor. Över huvudbordet hänger ett hjorthuvud, och på väggarna Valerius vapen: ett svart lejon över en röd sparre.",
      variants: [
        {
          when: [SABBAT],
          text: "Det är kallt, och en fuktig dimma ligger över stad och land. Du kommer som en Camarillaäldste från provinsen, med ett namn som Lady Astors folk har lånat ut och som ingen har hört förut. Festen hålls i en herrgård av tung grå sten vid Themsen, i en väldig jaktsal där fyra hundar ligger vid elden. Valerius har skaffat en hjord omtöcknade människor till förfriskning, och fat med blod på varje bord. Husets regel är att ingen dödas i onödan. Över huvudbordet hänger ett hjorthuvud, och på väggarna Valerius vapen: ett svart lejon över en röd sparre. Det är många här som har levt länge nog att känna igen ett ansikte.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.tjuvskyttarna" }],
          text: "Bland kärlen står de två tjuvskyttarna från Woolwich. Den långe ser på dig och vet inte vem du är. Den feta har ett förband där fingrarna satt.",
        },
      ],
      choices: [
        {
          id: "rapportera",
          label: "Gå till Valerius och berätta det du har fått veta.",
          intent: "Ge Kammarherren det han behöver innan greven kommer.",
          requires: [CAMARILLA],
          outcomes: {
            auto: {
              next: "dunlop",
              text: "Han lyssnar med ett allt mörkare ansikte, särskilt när du nämner Giovanni och Dunlop i samma mening. Han har inga bevis för att någon av dem hör ihop med Sabbat, och det har inte du heller. Han bestämmer sig för att inte pressa greven för hans brist på artighet. Inte än.",
              effects: [{ type: "legacy", key: "giovanni-3:rapporterade-till-valerius" }],
            },
          },
        },
        {
          id: "smalta",
          label: "Smält in bland gästerna och håll ditt lånade namn.",
          intent: "Inte bli igenkänd av någon som minns ditt ansikte.",
          requires: [SABBAT],
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "dunlop",
              text: "Du talar om väder och vägar och provinsens prinsar, och ingen frågar något du inte kan svara på. Lady Anne Bowesley ler mot dig och glömmer dig.",
            },
            failure: {
              next: "dunlop",
              text: "Arkont Geoffrey Leigh ser på dig en gång för länge över salen. Han säger ingenting. Men han går inte långt ifrån dig resten av kvällen.",
              effects: [{ type: "flag", key: "viktoria.leigh-misstanker", value: true }],
            },
          },
        },
        {
          id: "fatet",
          label: "Drick ur fatet vid ditt bord.",
          intent: "Inte gå hungrig in i en natt som den här.",
          outcomes: {
            auto: {
              next: "dunlop",
              text: "Blodet är kallt och tjockt och smakar av järn och tenn. Det är bättre än inget, och det är mer än du har haft på länge.",
              effects: [{ type: "blood", amount: 4 }],
            },
          },
        },
      ],
    },
    dunlop: {
      id: "dunlop",
      present: ["Greve Dunlop", "Valerius"],
      text: "Greve Dunlop kommer sent, och det är meningen. Han är en stor, gråskäggig skotte med en vargs sätt att gå, och han har sina tre barn med sig: Richard, William och Arthur, som ser på hjorden som hundar ser på ett kök. Han hälsar på Valerius med en artighet som är värre än ohyfs. Valerius ger honom de två tjuvskyttarna att börja med. Det är en gåva, och en förolämpning, och greven förstår båda. Samtalet vid bordet är en fäktmatch: konklavet, Mithras frånvaro, och vem som egentligen har rätt att tala för prinsen.",
      choices: [
        {
          id: "pressa",
          label: "Fråga greven, inför bordet, vem han träffade i kyrkan i Wandsworth.",
          intent: "Få honom att visa något.",
          audience: "public",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 8 },
          outcomes: {
            success: {
              next: "spoket",
              text: "Han svarar inte. Men hans äldste son Richard ser på honom, bara ett ögonblick, och det räcker för Valerius. Greven skrattar och säger att London har blivit en stad där man inte kan gå på en kyrkogård utan att bli förhörd. Ingen vid bordet skrattar med.",
              effects: [
                { type: "flag", key: "viktoria.dunlop-avslojad", value: true },
                { type: "legacy", key: "giovanni-3:pressade-dunlop" },
              ],
            },
            failure: {
              next: "spoket",
              text: "Han ser på dig med gula ögon och frågar om du är Kammarherrens hund. Bordet skrattar, för att det är säkrast. Valerius skrattar inte.",
            },
          },
        },
        {
          id: "beviset",
          label: "Lägg papperen från bryggeriet på bordet, mellan greven och Kammarherren.",
          intent: "Låta beviset tala, inför alla, så att ingen av dem kan låtsas.",
          audience: "public",
          requires: [
            {
              type: "any",
              of: [
                { type: "item", key: "kopehandlingen" },
                { type: "item", key: "andra-huvudboken" },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "spoket",
              text: "Valerius läser. Greven läser inte; han vet vad det står. Marcus Giovannis namn, kyrkans mark, och ett hus i Nottingham Dale som någon har betalat med Dunsirns pengar. Det blir tyst vid bordet. Greven reser sig, bugar sig för Kammarherren, och går ut med sina barn utan att ha druckit. Ingen av dem behöver säga vad det betyder.",
              effects: [
                { type: "flag", key: "viktoria.dunlop-avslojad", value: true },
                { type: "legacy", key: "giovanni-3:visade-bryggeriets-papper" },
              ],
            },
          },
        },
        {
          id: "aura",
          label: "Läs grevens aura medan han talar.",
          intent: "Se vad han döljer bakom artigheten.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 2 }],
          outcomes: {
            auto: {
              next: "spoket",
              text: "Hans aura är vargens grå, genomskuren av rött. Under det finns något du inte väntade dig: en tunn svart tråd av förväntan. Han är inte här för att förlora ett konklav. Han är här för att något ska hända.",
              effects: [{ type: "flag", key: "viktoria.dunlop-avslojad", value: true }],
            },
          },
        },
        {
          id: "tjuvskyttarna",
          label: "Kräv att tjuvskyttarna lämnas ut till dig, inte till greven.",
          intent: "Ge två människor en väg ut, inför bordet, och ta striden med båda herrarna.",
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "spoket",
              text: "Det blir tyst. Valerius ser på dig, och sedan på greven, och sedan lyfter han handen. Männen är dina. Greven bugar sig, med ett leende som visar tänderna. Du har köpt dem med ditt namn, inför vittnen, och de går ut i dimman med en ghoul som visar vägen.",
              effects: [
                { type: "legacy", key: "giovanni-3:kopte-tjuvskyttarna" },
                {
                  type: "affected",
                  person: "Tjuvskyttarna",
                  key: "viktoria.tjuvskyttarna-fria",
                  kind: "hjalp",
                  place: "valerius-herrgard",
                  note: "De två tjuvskyttarna lämnades ut till en gäst inför bordet, och fick gå hem i stället för att bli grevens förfriskning.",
                },
              ],
            },
            failure: {
              next: "spoket",
              text: "Greven skrattar och frågar om London har blivit en stad där gästerna bestämmer över värdens skafferi. Valerius skrattar inte, men han ger inte efter heller. Männen blir kvar. Du har lovat något inför vittnen som du inte kunde hålla.",
              effects: [{ type: "legacy", key: "giovanni-3:lovade-tjuvskyttarna-forgaves" }],
            },
          },
        },
        {
          id: "lata",
          label: "Låt Valerius föra sin egen fäktning.",
          intent: "Inte ta en strid som inte är din.",
          outcomes: {
            auto: {
              next: "spoket",
              text: "De fäktas hela natten med ord. Ingen vinner. När de skiljs vid midnatt har ingen av dem fått veta något nytt, och det vet de båda.",
            },
          },
        },
      ],
    },
    spoket: {
      id: "spoket",
      present: ["Victoria Ash"],
      text: "Strax efter midnatt drar det kallt genom salen. Victoria Ash står vid en dörr och ser ut i en mörk korridor, vit i ansiktet. Där, säger hon tyst. Det är inte han. Det är någon annan. Den går ner.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.victoria", value: false }],
          text: "Strax efter midnatt drar det kallt genom salen. En ung rödhårig Toreador, Victoria Ash, står vid en dörr och ser ut i en mörk korridor, vit i ansiktet. Hon säger till ingen särskild att det går någon där, och att den går ner. Ingen lyssnar på henne.",
        },
      ],
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Du ser den också: en ande, tunn och snabb, som glider genom väggen mot källaren. Den lämnar inga spår, men luften där den har gått luktar sjöbotten.",
        },
      ],
      choices: [
        {
          id: "folja",
          label: "Följ den ner.",
          intent: "Se vart Giovannis ögon går i Kammarherrens hus.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kryptdorren",
              text: "Huset är mest stängt. Möbler under vita tyg som liksvepningar. Spåret leder genom tomma rum, nedför en trappa och in i grå stenkatakomber.",
            },
            failure: {
              next: "kryptdorren",
              text: "Du tappar bort den två gånger i de tomma rummen, men du hittar trappan ner ändå, för där är det kallast.",
            },
          },
        },
        {
          id: "stanna",
          label: "Stanna vid festen. Det finns andar i alla gamla hus.",
          intent: "Inte gå där man inte är bjuden.",
          outcomes: {
            auto: {
              next: "END",
              text: "Festen tar slut före gryningen. Greven och hans barn går sist, och de går som vargar. Senare hör du att Victoria Ash försökte gå ner i källaren och stoppades av Valerius vakter. Hon sa att någon hade gått ner före henne. Det fanns en järndörr, sa hon, och den var full av tecken.",
              effects: [
                { type: "flag", key: "viktoria.festen", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    kryptdorren: {
      id: "kryptdorren",
      present: ["Valerius", "Geoffrey Leigh"],
      text: "Tre irländska varghundar och fyra av Valerius män står vakt framför en tjock järndörr. En vakt säger att den här delen av huset är stängd. Bakom dem, i ljuset från en lykta, ser du väggarna: de är täckta av taumaturgiska runor. För den som kan läsa dem beskriver de en ritual för att öppna något. Någon har brutit upp låset till dörren en gång, för inte länge sedan, och det har lagats.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.vet-om-kryptan" }],
          text: "Tre irländska varghundar och fyra av Valerius män står vakt framför en tjock järndörr. Det här är det Gillespi talade om: kammarherre Camdens grav, under Valerius eget hus. Väggarna är täckta av taumaturgiska runor som beskriver en ritual för att öppna något. Någon har brutit upp låset en gång, för inte länge sedan, och det har lagats.",
        },
      ],
      choices: [
        {
          id: "forklara",
          label: "Stå kvar och vänta på Kammarherren. Säg sanningen.",
          intent: "Inte bli tagen för en tjuv i hans hus.",
          outcomes: {
            auto: {
              next: "END",
              text: "Valerius kommer fort; en ring på hans hand, en gåva från Mithras, säger honom när någon närmar sig kryptan. Geoffrey Leigh dyker upp som ur tomma luften. Du berättar att du följde en ande. Valerius ser länge på dig och låter det passera. Kryptan är prinsens sak, säger han. Det är allt han säger om den.",
              effects: [
                { type: "flag", key: "viktoria.festen", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "legacy", key: "giovanni-3:sag-kryptdorren" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "runorna",
          label: "Gå förbi vakterna osedd och läs runorna.",
          intent: "Veta vad ritualen kräver, innan någon annan gör den.",
          requires: [{ type: "trait", ref: "disciplines.obfuscate", min: 2 }],
          roll: { pool: ["attributes.intelligence", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hundarna gnyr men ser dig inte. Runorna beskriver en ceremoni på tre timmar som får något att resa sig ur golvet. Du har läst nog när du hör Valerius steg i trappan, och du är borta innan han kommer.",
              effects: [
                { type: "flag", key: "viktoria.festen", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "legacy", key: "giovanni-3:laste-runorna" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "En av hundarna ser dig. Den ser rakt på dig. Du drar dig undan innan den skäller, och du hör Valerius steg i trappan när du redan är på väg upp. Ingen vet att du var där. Men du förstod inte mer av runorna än att de vill öppna något.",
              effects: [
                { type: "flag", key: "viktoria.festen", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
