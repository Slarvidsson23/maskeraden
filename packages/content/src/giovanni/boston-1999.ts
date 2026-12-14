/**
 * Giovannikrönikan, del IV, akt IV: Boston 1999, och krönikans slut. Bok IV:s sista akt, "Till var och en som
 * segrar", har tre trådar. En Giovanniäldste, Genevra, mördas i staden, och mördaren är en av familjens egna med
 * Augustus tillstånd. Cappadocius kommer tillbaka ur stormen i de dödas värld, galen av väntan, och en sekt i
 * tunnelbanan predikar döden i hans namn. Och Sabbat och Camarillan slåss om staden. Isaks barn har Mariannas ritual
 * för att lägga Cappadocius till vila, men de behöver en nekromantiker för att använda den. I boken pressar de
 * spelarnas unga Giovanni tills de måste göra en uppgörelse.
 *
 * Här är rollen en av de gamla, och nekromantikern de behöver är Mariannas sista barn: Nora, om rollen bar henne
 * till Marianna 1972, annars pojken Danny Russo. Delen och krönikan förseglas i den sista noden.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import {
  CAMARILLA_IV,
  NORA_FRI,
  NORA_GHOUL,
  NORA_MARIANNAS,
  NY_I_BOSTON,
  SABBAT_IV,
  SER_DODA_IV,
} from "./boston-gemensamt.ts";

const INTE_NORA = { type: "flag" as const, key: "boston.nora-mariannas-barn", value: false };

export const GENEVRA: Story = {
  id: "genevra",
  version: 1,
  era: "1929",
  locked: true,
  title: "Mordet på Genevra",
  teaser: "1999. En gammal Giovanni kommer till Boston, och tre nätter senare finns bara aska kvar av henne.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.akt3" },
    { type: "flag", key: "boston.genevra", value: false },
  ],
  entry: "aren",
  nodes: {
    aren: {
      id: "aren",
      present: ["Genevra"],
      text: "Tjugosju år går. Muren i Berlin faller, och människor börjar tala med varandra genom datorer. Familjen i Boston har lärt sig att vara försiktig. I fjol, säger andarna, kom något upp ur stormens botten i de dödas värld, något som har legat där sedan bomben föll 1945: en ande så gammal och så arg att de andra flyr när den går förbi. I februari 1999 kommer en av familjens äldre till staden, en kvinna som heter Genevra, med falska ögonfransar och ett rykte om att ha skickat fler Giovanni i döden än någon fiende. Hon besöker dig, av alla. Hon säger att hon vet vem du är och att hon har något att sälja. Tre nätter senare finns bara aska kvar av henne, i ett hotellrum på Copley Square.",
      notices: [
        {
          when: [],
          text: "Genevra dog dagen efter en fest i familjens galleri i Back Bay, där ingen utomstående kommer in och där tavlorna föreställer det man inte hänger någon annanstans. Vid sådana fester är mittpunkten alltid en människa som inte kommer att gå hem. Den kvällen var det två, och den ena fick välja mellan att skada den andra eller själv bli mittpunkten. Genevra skrattade högst av alla, säger de som var där. Det var hennes sista fest.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:ansiktet-pa-gobelangen" }],
          text: "Det hon vill sälja ligger i ett kuvert på hotellets nattduksbord: ett fotografi av en väv från ett valv under Lombard Street. En bankett, tretton gäster och ett ansikte som är ditt, vävt hundratals år innan du föddes. Hon säger att Claudius lät väva det för att han visste vem som skulle komma till hans bord. Hon vill ha betalt för att säga vem som berättade det för honom. Tre nätter senare är fotografiet borta, och hon också.",
        },
        {
          when: [{ type: "flag", key: "boston.fick-ut-de-levande" }],
          text: "De du fick ut genom sakristian 1972 är gamla nu, eller döda, eller fortfarande familjens tjänare. En av dem driver en restaurang på Hanover Street, och du äter aldrig där, men han skickar en flaska vin till ditt bord ändå om du går förbi.",
        },
        {
          when: [{ type: "flag", key: "boston.holl-mariannas-hand" }],
          text: "Du har drömt om Mariannas hand i tjugosju år. Den är alltid lika lätt.",
        },
        {
          when: [NORA_MARIANNAS],
          text: "Nora Ferraro är vampyr sedan 1972 och ser fortfarande ut som tjugofem. Familjen vet inte vad de ska göra med Mariannas sista barn. De behåller henne nära, som man behåller en kniv man inte förstår. Hennes nekromanti är starkare än någon annans i staden.",
        },
        {
          when: [NORA_GHOUL, INTE_NORA],
          text: "Nora Ferraro lever. Hon är nittiofem och ser ut som tjugofem, en tjänare som har tjänat familjen i sjuttio år och fått sitt blod av Danny Russo sedan Andreas försvann. Danny är Mariannas sista barn, och hans nekromanti är starkare än någon annans i staden.",
        },
        {
          when: [NORA_FRI],
          text: "Nora Ferraro dog 1991, åttiosju år gammal, i sin säng i North End. Hennes barnbarn ringde dig, för hon hade lämnat ett nummer. Mariannas sista barn, pojken Danny Russo, är vampyr sedan 1972, och hans nekromanti är starkare än någon annans i staden.",
        },
        {
          when: [{ type: "flag", key: "boston.andreas-dod" }],
          text: "Andreas Giovanni har varit borta i tjugosju år. Familjen tror att han flydde. Det är bara du som vet att han inte gjorde det. Stephano styr familjen i Boston nu, med Milliners pengar.",
        },
        {
          when: [{ type: "flag", key: "boston.hjalpte-andreas-1972" }],
          text: "Andreas Giovanni har inte glömt kyrkan. Han skickar dig blommor varje år på årsdagen, vita liljor, med ett kort: Till min bundsförvant. Han är rädd för nästan allt nu, och han litar på dig för att du var den som valde honom.",
        },
      ],
      choices: [
        {
          id: "anden",
          label: "Gå till hotellrummet och be de döda visa dig vad som hände.",
          intent: "Se mordet med egna ögon, genom någon som var där.",
          requires: [{ type: "any", of: [{ type: "flag", key: "boston.reginald" }, SER_DODA_IV] }],
          outcomes: {
            auto: {
              next: "sanningen",
              text: "Reginald väntar på dig i korridoren, med samma hatt. Han har fortfarande inte kommit ut ur skärselden, säger han, men han tror att han är nära. Han visar dig rummet så som det var: Genevra i en fåtölj, en man med glasögon och en bankirs händer som står bakom henne. Hon känner honom. Hon skrattar när han lägger händerna på hennes axlar. Sedan dricker han henne, hela, och hennes själ också. Ansiktet ser du inte. Men du ser ringen på hans hand, och du har sett den förut på Columbia Trust.",
              effects: [
                { type: "legacy", key: "giovanni-4:sag-mordet-genom-reginald" },
                { type: "flag", key: "boston.mord-belagt", value: true },
              ],
            },
          },
        },
        {
          id: "effie",
          label: "Fråga Effie Feng. Hon har sålt hemligheter i den här staden i sjuttio år.",
          intent: "Köpa svaret, och betala det hon har väntat på att få sedan 1929.",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "boston.effie-kontakt" },
                { type: "flag", key: "boston.skuld-effie" },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "sanningen",
              text: "Hon har inte åldrats en dag. Hon vet redan, förstås. Francis Milliner, säger hon, med Augustus Giovannis tillstånd från Venedig, för att Genevra hade sålt för många av familjen till Sabbat. Han är av åttonde generationen nu. Och hon vill ha betalt: när det som kom upp ur stormen kommer till staden vill hon att du står mellan det och hennes tehus. Hon säger att hon har väntat sedan 1929 på att be dig om det.",
              effects: [
                { type: "flag", key: "boston.effie-betald", value: true },
                { type: "flag", key: "boston.mord-kopt", value: true },
                { type: "legacy", key: "giovanni-4:effie-salde-mordet" },
              ],
            },
          },
        },
        {
          id: "rummet",
          label: "Gå igenom hotellrummet själv, innan familjen städar det.",
          intent: "Hitta det mördaren lämnade efter sig, med dina egna sinnen.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "sanningen",
              text: "Askan är kall, men fåtöljen har fått två märken i ryggen, där någon stod och höll i den. På mattan ligger en manschettknapp i guld med initialerna F. M. och en bank på Columbia Trusts vapen. Mördaren tappade den och märkte det inte, eller brydde sig inte om det.",
              effects: [
                { type: "flag", key: "boston.mord-belagt", value: true },
                {
                  type: "item",
                  key: "manschettknappen",
                  name: "En manschettknapp i guld",
                  description:
                    "Initialerna F. M. och Columbia Trusts vapen, från ett hotellrum på Copley Square.",
                  state: "dormant",
                },
              ],
            },
            failure: {
              next: "sanningen",
              text: "Familjen har redan varit där. Rummet luktar klorin, och fåtöljen är borta. Men nattportiern minns en äldre herre med glasögon och en bankirs händer, som gick ut genom personalingången strax efter tre. Det är en misstanke, inte ett namn.",
              effects: [{ type: "flag", key: "boston.mord-misstanke", value: true }],
            },
          },
        },
        {
          id: "lata",
          label: "Låt familjen sköta sina egna döda.",
          intent: "Inte lägga dig i ett mord som ingen saknar offret för.",
          outcomes: {
            auto: {
              next: "sanningen",
              text: "Ingen saknar Genevra. Men alla i familjen undrar vem som gör det härnäst, och det gör dem farliga. Efter en vecka hör du ett rykte i ett Elysium: någon säger Milliners namn och tystnar när du kommer närmare. Det är allt. Familjens unga letar fortfarande efter en mördare de aldrig kommer att få straffa.",
              effects: [
                { type: "legacy", key: "giovanni-4:lat-familjen-sota-genevra" },
                { type: "flag", key: "boston.mord-rykte", value: true },
              ],
            },
          },
        },
        {
          id: "auspex",
          label: "Rör vid stolen där hon satt, och se vad den minns.",
          intent: "Se mordet med dina egna sinnen, utan att köpa det av någon.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 8 },
          outcomes: {
            success: {
              next: "sanningen",
              text: "Stolen minns hennes skratt och två händer på hennes axlar, en bankirs händer, med en ring på lillfingret. Du har sett den ringen förut.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:genevra-aren-auspex" },
              ],
            },
            failure: {
              next: "sanningen",
              text: "Stolen minns Genevra, och Genevra minns dig. Hon vänder sig om i minnet och ser rakt på dig, och du förstår att hon visste att du skulle komma. Mer än så ser du inte.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
        {
          id: "vavnaden",
          label: "Gå till hotellet och leta efter det hon ville sälja.",
          intent: "Hitta fotografiet av väven innan familjen gör det.",
          requires: [{ type: "legacy", key: "giovanni-2:ansiktet-pa-gobelangen" }],
          outcomes: {
            auto: {
              next: "sanningen",
              text: "Kuvertet är borta, men i lampskärmen har hon stoppat in ett hörn av fotografiet, som om hon visste att någon skulle leta. Det är ditt ansikte, i ylle, och under det en rad i Claudius handstil: Den sista gästen kommer själv. Du förstår inte vad det betyder. Någon dödade henne för att du inte skulle förstå det.",
              effects: [{ type: "legacy", key: "giovanni-4:hittade-vavnadens-horn" }],
            },
          },
        },
      ],
    },
    sanningen: {
      id: "sanningen",
      present: ["Francis Milliner", "Stephano Giovanni"],
      text: "Francis Milliner drack Genevra med Augustus tillstånd. Ingen i Boston vet det utom han, och nu du, och du kan visa det. Familjens unga letar efter mördaren i varje Elysium i staden, och de börjar titta på varandra. Stephano Giovanni har lovat att den skyldige ska brinna. Det är en hemlighet som kan spränga familjen i Boston, eller köpa dig något av den.",
      variants: [
        {
          when: [
            { type: "flag", key: "boston.mord-belagt", value: false },
            { type: "flag", key: "boston.mord-kopt" },
          ],
          text: "Effie säger att det var Francis Milliner, med Augustus tillstånd. Du tror henne; hon har aldrig sålt dig en lögn. Men det du har är hennes ord, och det hon fick betalt för kan hon sälja igen. Familjens unga letar efter mördaren i varje Elysium, och Stephano Giovanni har lovat att den skyldige ska brinna. Den som får veta vad du vet kommer att fråga hur du vet det.",
        },
        {
          when: [
            { type: "flag", key: "boston.mord-belagt", value: false },
            { type: "flag", key: "boston.mord-misstanke" },
          ],
          text: "En äldre herre med glasögon och en bankirs händer, och en personalingång strax efter tre. Du tror att du vet vem det var. Du kan inte visa det. Familjens unga letar efter mördaren i varje Elysium och börjar titta på varandra, och Stephano Giovanni har lovat att den skyldige ska brinna. En misstanke är farlig att säga högt, och farligare att tiga om.",
        },
        {
          when: [
            { type: "flag", key: "boston.mord-belagt", value: false },
            { type: "flag", key: "boston.mord-rykte" },
          ],
          text: "Ett namn som någon sa och tystnade om. Det är allt du har, och det är vad alla andra har också. Familjens unga letar efter mördaren i varje Elysium, och Stephano Giovanni har lovat att den skyldige ska brinna. Det du säger nu blir en version bland andra.",
        },
      ],
      choices: [
        {
          id: "unga",
          label: "Berätta för Mariannas sista barn vem det var.",
          intent: "Ge sanningen till den i familjen som du kanske kommer att behöva, och se vad den gör.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det ligger något i blodet efter Marianna som gör att det inte går att ljuga för det. {om:boston.mord-belagt|Du säger vad som hände, och hur du vet det.|Du säger vad du tror, och varför, och att du inte kan visa det.} Mariannas sista barn lyssnar utan att avbryta, och säger sedan att familjen inte kommer att straffa Milliner, för Venedig har sagt sitt. Men nu vet familjens yngsta att familjen äter sina egna med tillstånd, och det glöms inte vem som sa det.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.berattade-om-milliner", value: true },
                { type: "legacy", key: "giovanni-4:berattade-om-milliner" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "milliner",
          label: "Gå till Francis Milliner och lägg fram det du kan visa.",
          intent: "Ställa ett krav med ett belägg i handen, och ha en av familjens mäktigaste i din hand.",
          requires: [{ type: "flag", key: "boston.mord-belagt" }],
          lockedText: "Du behöver något du kan visa, inte bara något du har hört.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han tar emot dig i samma kontor på Columbia Trust, med samma skrivbord stort som en båt. Han förnekar ingenting. Han frågar vad det kostar. Du säger att du ska låta honom veta. Han är åttonde generationen nu, och han är rädd för en enda sak: att familjens unga får veta att Venedig sålde en av dem till honom.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.milliner-i-handen", value: true },
                { type: "legacy", key: "giovanni-4:har-milliner-i-handen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han tar emot dig och säger ingenting alls. Sedan säger han att Augustus hälsar. Du förstår att Venedig redan vet att du vet, och att det inte finns något att pressa.",
              effects: [{ type: "flag", key: "boston.genevra", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "milliner-kopt",
          label: "Låt Milliner förstå att du vet det Effie vet.",
          intent: "Pressa honom med köpt kunskap, och riskera att han frågar sig var du köpte den.",
          requires: [
            { type: "flag", key: "boston.mord-belagt", value: false },
            { type: "flag", key: "boston.mord-kopt" },
          ],
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 8 },
          outcomes: {
            success: {
              next: "END",
              text: "Han förnekar ingenting, men han frågar inte heller vad det kostar. Han frågar vem som sålde det. Du svarar inte. Han ler, för han vet redan att det bara finns en i staden som säljer sådant. Du har honom i handen, och han har Effies namn i sin.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.milliner-i-handen", value: true },
                { type: "flag", key: "boston.effie-utsatt", value: true },
                { type: "legacy", key: "giovanni-4:har-milliner-i-handen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han låter dig tala till slut. Sedan säger han att ett rykte från ett tehus inte är ett bevis, och att han ska tala med tehuset. Du har inte köpt dig något. Du har sålt Effie.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.effie-utsatt", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "milliner-misstanke",
          label: "Berätta för Milliner vad du misstänker, och se hur han tar det.",
          intent: "Inte anklaga, bara läsa honom, och få en misstanke bekräftad eller avfärdad.",
          requires: [
            { type: "flag", key: "boston.mord-belagt", value: false },
            { type: "flag", key: "boston.mord-kopt", value: false },
          ],
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du säger det som en fråga, och han svarar som en bankir: med en kalkyl. Men handen som ligger på skrivbordet slutar röra sig en sekund för tidigt, och han ser på sin egen manschett. Nu vet du. Han vet att du vet. Ingen av er har något att visa den andra.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.mord-belagt", value: true },
                { type: "legacy", key: "giovanni-4:last-milliner" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han lyssnar artigt och tackar för omtanken. Du lär dig ingenting av hans ansikte. När du går har du gett en av familjens mäktigaste anledning att undra vad mer du gissar om.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.milliner-vaksam", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "prinsen",
          label: "Ge hemligheten till prinsen på Beacon Hill.",
          intent: "Låta Camarillan ha något mot familjen, inför kriget som alla väntar på.",
          outcomes: {
            auto: {
              next: "END",
              text: "Quentin King är äldre i sinnet än han var 1929, och mer rädd. Han tar emot hemligheten som en kung tar emot en relik, och han lovar att använda den rätt. Han kommer inte att göra det. Men hans sex riddare har hört den, och en av dem säljer den vidare till Sabbat innan veckan är slut.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "flag", key: "boston.prinsen-vet-om-mordet", value: true },
                { type: "legacy", key: "giovanni-4:gav-prinsen-mordet" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "tiga",
          label: "Behåll den för dig själv.",
          intent: "Inte använda en hemlighet innan du vet vad den är värd.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du säger ingenting. Familjen letar i två månader, och sedan slutar de. Men en hemlighet som ingen använder ruttnar inte. Den väntar.",
              effects: [
                { type: "flag", key: "boston.genevra", value: true },
                { type: "legacy", key: "giovanni-4:teg-om-genevra" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KULTEN: Story = {
  id: "kulten",
  version: 1,
  era: "1929",
  locked: true,
  title: "Den nya sjukan",
  teaser: "I tunnlarna under Park Street predikar en kvinna att döden är en gåva. Någon gammal lyssnar.",
  type: "personal",
  register: "private",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.genevra" },
    { type: "flag", key: "boston.kulten", value: false },
  ],
  entry: "tunneln",
  nodes: {
    tunneln: {
      id: "tunneln",
      present: ["Lillian"],
      text: "I de övergivna tunnlarna under Park Street, där tågen slutade gå på trettiotalet, samlas folk om natten: unga, gamla, en sjuksköterska, en polis, en pojke på fjorton. En kvinna som heter Lillian predikar för dem i ljuset från stearinljus. Döden är inget slut, säger hon. Döden är en dörr, och mästaren som står på andra sidan har lovat att öppna den för alla. Det kommer en natt snart när de ska gå igenom den tillsammans. Bakom henne, där ljuset inte når, står något som du ser bara om du inte ser rakt på det: en gestalt i grått, med huden i trasor och ett öga som blöder. Det är det som kom upp ur stormen. Det är Cappadocius.",
      variants: [
        {
          when: [NY_I_BOSTON],
          text: "I de övergivna tunnlarna under Park Street, där tågen slutade gå på trettiotalet, samlas folk om natten: unga, gamla, en sjuksköterska, en polis, en pojke på fjorton. En kvinna som heter Lillian predikar för dem i ljuset från stearinljus. Döden är en dörr, och mästaren som står på andra sidan har lovat att öppna den för alla. Bakom henne, där ljuset inte når, står något som du ser bara om du inte ser rakt på det: en gestalt i grått, med huden i trasor. Du har aldrig sett en Antediluvian. Du vet ändå vad det är.",
        },
      ],
      choices: [
        {
          id: "pojken",
          label: "Ta med dig pojken därifrån innan predikan är slut.",
          intent: "Rädda en av dem, även om du inte kan rädda dem alla.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "planen",
              text: "Han heter Kevin och har rymt hemifrån. Han följer med dig ut i natten för att du säger att hans mor väntar, och det är sant, hon har väntat i tre veckor. När han sitter i en taxi på väg till Dorchester ser han tillbaka mot tunneln och frågar om mästaren kommer att bli arg. Ja, säger du. Men inte på honom.",
              effects: [
                { type: "flag", key: "boston.kevin", value: true },
                {
                  type: "affected",
                  person: "Kevin",
                  key: "boston.kevin",
                  kind: "hjalp",
                  place: "tunnelbanan",
                  note: "Kevin, fjorton år, kom hem till sin mor i Dorchester i stället för att följa Lillian genom dörren.",
                },
              ],
            },
            failure: {
              next: "planen",
              text: "Han ser på dig som om du var djävulen, och han springer längre in i tunneln. Lillian ser upp mot dig över stearinljusen och ler.",
              effects: [{ type: "legacy", key: "giovanni-4:pojken-sprang-in-i-tunneln" }],
            },
          },
        },
        {
          id: "lillian",
          label: "Tala med Lillian efteråt, och få veta vad mästaren har lovat.",
          intent: "Förstå vad Cappadocius vill, genom den som talar för honom.",
          roll: { pool: ["attributes.manipulation", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "planen",
              text: "Hon är inte galen. Hon har förlorat tre barn, och hon tror på det hon säger. Mästaren har lovat henne att döden ska bli som den var innan Giovanni förgiftade den, säger hon. Han ska tömma de dödas värld på deras slavar och sedan ta deras herrar. Först familjen, sedan alla andra som står i vägen. Hon säger det vänligt. Hon frågar om du vill komma med.",
              effects: [
                { type: "flag", key: "boston.vet-vad-cappadocius-vill", value: true },
                { type: "legacy", key: "giovanni-4:talade-med-lillian" },
              ],
            },
            failure: {
              next: "planen",
              text: "Hon ser på dig och säger att mästaren vet vem du är. Du satt vid Claudius bord i Karpaterna, säger hon, och du kom för sent till trädgården. Sedan blåser hon ut ljusen.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
        {
          id: "se",
          label: "Se rakt på gestalten i mörkret.",
          intent: "Låta honom se dig, och veta om han minns.",
          roll: { pool: ["virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "planen",
              text: "Han ser tillbaka. Han är inte den du mötte i katakomberna under S:t Timoteus för fem hundra år sedan, han som såg på dig som om han redan visste att du skulle komma. Det här är vad som blir kvar av ett helgon som väntar för länge. Han lyfter handen mot dig, och sedan mot öronen, som om något skriker i dem. Jag kommer, säger han. Jag är redan på väg tillbaka. Sedan är han borta.",
              effects: [
                { type: "flag", key: "boston.sag-cappadocius", value: true },
                { type: "legacy", key: "giovanni-4:sag-cappadocius-igen" },
              ],
            },
            failure: {
              next: "planen",
              text: "Du ser på honom, och han ser på dig, och du flyr. Du vet inte hur du kom upp på gatan. Du sitter på en parkbänk på Boston Common när du kommer till dig själv, och det är nästan gryning.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
        {
          id: "presence",
          label: "Tala till församlingen med något som är starkare än Lillians röst.",
          intent: "Bryta hennes grepp om dem, inför det som står i mörkret bakom henne.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          roll: { pool: ["attributes.charisma", "disciplines.presence"], difficulty: 8 },
          outcomes: {
            success: {
              next: "planen",
              text: "De vänder sig mot dig, en efter en, och Lillian tystnar mitt i en mening. Något i mörkret bakom henne drar sig undan. Det är inte rädsla. Det är nyfikenhet.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kulten-tunneln-presence" },
              ],
            },
            failure: {
              next: "planen",
              text: "De vänder sig mot dig, och det som står i mörkret vänder sig också. Det ser dig. Du känner det som en kall hand mot nacken, och den släpper inte förrän du är uppe på gatan.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    planen: {
      id: "planen",
      present: ["Danny Russo"],
      text: "Det finns ett sätt att lägga honom till vila. Marianna visste det. Hon skrev det på ett papper som du har sett, eller som de andra av Isaks barn i staden har en avskrift av: en ritual som drar honom in i de dödas värld, ger honom en fjättra, och låter de levande tala till honom med en röst. Det är skrivet i hennes egna ord, från fem hundra års resor, och det går långsamt att läsa. Och ritualen går mycket fortare med någon som kan nekromanti. Mariannas sista barn, Danny Russo, är den starkaste nekromantikern i staden. Han har ingen anledning att hjälpa de gamla som har jagat hans familj i fem hundra år.",
      variants: [
        {
          when: [NORA_MARIANNAS],
          text: "Det finns ett sätt att lägga honom till vila. Marianna visste det. Hon skrev det på ett papper som du har sett, eller som de andra av Isaks barn i staden har en avskrift av: en ritual som drar honom in i de dödas värld, ger honom en fjättra, och låter de levande tala till honom med en röst. Ritualen går mycket fortare med någon som kan nekromanti. Mariannas sista barn, Nora Ferraro, är den starkaste nekromantikern i staden. Hon bär ditt ansikte i en medaljong, eller bar det en gång. Hon tillhör familjen nu.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.vet-vad-cappadocius-vill" }],
          text: "Lillian sa det rakt ut: först familjen, sedan alla som står i vägen. Det betyder dig också.",
        },
        {
          when: [{ type: "flag", key: "boston.tavlan-familjen" }],
          text: "Tavlan från Alexandria ligger fortfarande i familjens händer, i ett valv under State Street. Familjens unga vet att de gamla vill ha den.",
        },
        {
          when: [{ type: "flag", key: "boston.mariannas-ritual" }],
          text: "Mariannas papper ligger i din innerficka, med hennes handstil. Hon skriver om yin-världar och om fjättrar som kan ges och tas, och om en röst som måste vara en. Det är det enda du har kvar av henne.",
        },
        {
          when: [{ type: "flag", key: "boston.laste-tavlan" }],
          text: "Du läste Anexhexeton en vinter 1959. Du vet vad det är Cappadocius har sett i ljuset, och varför han inte kan sluta skrika.",
        },
      ],
      choices: [
        {
          id: "satt-dit",
          label:
            "Sätt dit Mariannas sista barn hos familjen, tills det inte har någon annan att vända sig till.",
          intent: "Pressa fram hjälpen på det sätt de gamla alltid har gjort, och ta skulden för det.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "lagerhuset",
              text: "En polistekniker som är skyldig dig pengar lägger ett fingeravtryck på Stephanos valv, en natt när den du behöver inte har något alibi. På en vecka är den unga vampyren familjens förrädare, jagad av sina egna. När din bil stannar bredvid på en tom gata vid Fort Point finns det ingen annan väg att gå.",
              effects: [
                { type: "flag", key: "boston.satte-dit", value: true },
                { type: "legacy", key: "giovanni-4:satte-dit-mariannas-barn" },
              ],
            },
            failure: {
              next: "lagerhuset",
              text: "Fingeravtrycket hamnar på valvet, men Stephano tror inte på det. Han låter det passera, och den unga vampyren förstår att någon försökte. När du ber om ett möte vid Fort Point kommer {om:boston.nora-mariannas-barn|hon|han}, för att se vem.",
              effects: [{ type: "flag", key: "boston.satte-dit", value: true }],
            },
          },
        },
        {
          id: "direkt",
          label: "Gå själv och be om hjälp, öppet, utan något att pressa med.",
          intent: "Lita på att den som Marianna valde kan välja rätt, och riskera att få nej.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "lagerhuset",
              text: "{om:boston.nora-mariannas-barn|Hon|Han} tar emot dig på en bar i North End som en gång var Röda mattan. {om:boston.nora-mariannas-barn|Hon|Han} lyssnar. Sedan säger {om:boston.nora-mariannas-barn|hon|han} att {om:boston.nora-mariannas-barn|hon|han} ska komma till Fort Point. Inte för de gamlas skull. För Mariannas.",
              effects: [
                { type: "flag", key: "boston.bad-direkt", value: true },
                { type: "legacy", key: "giovanni-4:bad-om-hjalp-oppet" },
              ],
            },
            failure: {
              next: "lagerhuset",
              text: "{om:boston.nora-mariannas-barn|Hon|Han} lyssnar, och sedan säger {om:boston.nora-mariannas-barn|hon|han} att familjen är familjen. Men {om:boston.nora-mariannas-barn|hon|han} tar emot kortet med telefonnumret till lagerhuset vid Fort Point, och {om:boston.nora-mariannas-barn|hon|han} slänger det inte.",
              effects: [{ type: "flag", key: "boston.bad-direkt", value: true }],
            },
          },
        },
        {
          id: "tavlan",
          label: "Erbjud tavlan, eller det du vet om den, som betalning.",
          intent: "Ge familjens unga det familjen har velat ha i fem hundra år, mot att de räddar staden.",
          requires: [
            {
              type: "any",
              of: [
                { type: "flag", key: "boston.tavlan-din" },
                { type: "flag", key: "boston.tavlan-i-ladan" },
                { type: "flag", key: "boston.vet-om-valvet" },
              ],
            },
          ],
          outcomes: {
            auto: {
              next: "lagerhuset",
              text: "Du säger var den är. Du säger att de gamla kan läsa den åt dem, eller låta bli. Det blir tyst i telefonen länge. Sedan säger rösten i andra änden att den kommer till Fort Point i morgon natt.",
              effects: [
                { type: "flag", key: "boston.erbjod-tavlan", value: true },
                { type: "legacy", key: "giovanni-4:erbjod-tavlan-for-hjalp" },
              ],
            },
          },
        },
        {
          id: "ensam",
          label: "Gör det utan dem. De gamla har klarat sig utan Giovanni förr.",
          intent: "Inte stå i skuld till familjen, vad det än kostar staden och dig.",
          outcomes: {
            auto: {
              next: "lagerhuset",
              text: "Ni är tre av Isaks barn kvar i staden, och ni har Mariannas ord och ingen som kan läsa dem fort. Det kommer att ta veckor. Under de veckorna kommer Cappadocius att ta det han vill ha. Ni möts vid Fort Point ändå, för att börja.",
              effects: [
                { type: "flag", key: "boston.utan-nekromantiker", value: true },
                { type: "legacy", key: "giovanni-4:gick-utan-nekromantiker" },
              ],
            },
          },
        },
      ],
    },
    lagerhuset: {
      id: "lagerhuset",
      present: ["Danny Russo"],
      text: "Lagerhuset vid Fort Point är tomt och kallt, med kanalen svart utanför fönstren. Två andra av Isaks barn väntar där: Hedvig, färgerskan, vars händer fortfarande är blå efter fem hundra år, och Lorenzo, glasmålaren från Venedig, som har ritat varje kyrkfönster i Boston på baksidan av kvitton. {om:giovanni-1:del-i-slut|De satt vid samma bord som du.|De satt vid Claudius bord den natten, och de har berättat om det för dig.} De ser på dörren. Mariannas sista barn kommer in, ensam, med händerna synliga. Danny Russo är fortfarande tjugotvå. Han frågar vad ni vill, och han frågar det som någon som redan vet.",
      variants: [
        {
          when: [NORA_MARIANNAS, { type: "flag", key: "boston.utan-nekromantiker" }],
          text: "Lagerhuset vid Fort Point är tomt och kallt, med kanalen svart utanför fönstren. Hedvig och Lorenzo, de två andra av Isaks barn, väntar där med dig. Ni lägger ut Mariannas papper på en lastpall och läser i ljuset från en ficklampa, och efter en timme går dörren upp. Det är Nora. Hon har hört att ni försöker utan henne, och hon vet varför: för att du inte litade på att hon fortfarande var sin egen. Hon säger det rakt ut, och sedan frågar hon om ni tänker låta henne hjälpa till eller bara låta henne se på när ni misslyckas.",
        },
        {
          when: [NORA_MARIANNAS],
          text: "Lagerhuset vid Fort Point är tomt och kallt, med kanalen svart utanför fönstren. Två andra av Isaks barn väntar där: Hedvig, färgerskan, vars händer fortfarande är blå efter fem hundra år, och Lorenzo, glasmålaren från Venedig, som har ritat varje kyrkfönster i Boston på baksidan av kvitton. {om:giovanni-1:del-i-slut|De satt vid samma bord som du.|De satt vid Claudius bord den natten, och de har berättat om det för dig.} Nora kommer in, ensam, med händerna synliga. Hon har klippt håret kort igen, som 1929. Hon ser på dig länge, och sedan frågar hon vad ni vill, som någon som redan vet.",
        },
        {
          when: [{ type: "flag", key: "boston.utan-nekromantiker" }],
          text: "Lagerhuset vid Fort Point är tomt och kallt, med kanalen svart utanför fönstren. Två andra av Isaks barn väntar där: Hedvig, färgerskan, vars händer fortfarande är blå efter fem hundra år, och Lorenzo, glasmålaren från Venedig, som har ritat varje kyrkfönster i Boston på baksidan av kvitton. {om:giovanni-1:del-i-slut|De satt vid samma bord som du.|De satt vid Claudius bord den natten, och de har berättat om det för dig.} Ni lägger ut Mariannas papper på en lastpall och läser i ljuset från en ficklampa. Efter en timme går dörren upp. Det är Mariannas sista barn, som har hört att ni försöker utan hjälp, och som vill se vem som är så dum.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.bad-direkt" }],
          text: "Det var du som bad, öppet, utan något att pressa med. Det är därför {om:boston.nora-mariannas-barn|hon|han} kom ensam.",
        },
        {
          when: [{ type: "flag", key: "boston.erbjod-tavlan" }],
          text: "Det första {om:boston.nora-mariannas-barn|hon|han} frågar om är tavlan. Inte om ritualen. Om tavlan.",
        },
        {
          when: [{ type: "flag", key: "boston.satte-dit" }],
          text: "Det första som sägs är en anklagelse: det var ni som lade fingeravtrycket på Stephanos valv. Ingen av de gamla svarar. Det är svar nog.",
        },
        {
          when: [{ type: "flag", key: "boston.berattade-om-milliner" }],
          text: "Det andra som sägs är ett tack, kort, för sanningen om Genevra. Familjen äter sina egna med tillstånd från Venedig. Det har inte blivit lättare att vara familj sedan dess.",
        },
      ],
      choices: [
        {
          id: "sanning",
          label: "Säg som det är: utan en nekromantiker dör ni alla, och familjen först.",
          intent: "Låta sanningen göra jobbet, och lova ingenting annat än att försöka.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst. Sedan nickar Mariannas barn, långsamt. Inte för er skull, säger {om:boston.nora-mariannas-barn|hon|han}. För att hon skrev ritualen, och för att familjen inte förtjänar att dö av den sjukan hon försökte bota. Ni börjar läsa tillsammans samma natt.",
              effects: [
                { type: "flag", key: "boston.kulten", value: true },
                { type: "flag", key: "boston.nekromantiker-med", value: true },
                { type: "legacy", key: "giovanni-4:sa-sanningen-vid-fort-point" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "rentvagning",
          label:
            "Lova att rentvå {om:boston.nora-mariannas-barn|henne|honom} hos familjen när det är över, och ge namnet på den som förfalskade avtrycket.",
          intent:
            "Köpa hjälpen med det enda {om:boston.nora-mariannas-barn|hon|han} behöver, och offra den som gjorde ditt smutsiga arbete.",
          requires: [{ type: "flag", key: "boston.satte-dit" }],
          outcomes: {
            auto: {
              next: "END",
              text: "{om:boston.nora-mariannas-barn|Hon|Han} tar emot namnet på polisteknikern som en betalning. {om:boston.nora-mariannas-barn|Hon|Han} vet vad det betyder för teknikern. {om:boston.nora-mariannas-barn|Hon|Han} säger att {om:boston.nora-mariannas-barn|hon|han} ska hjälpa er, och att {om:boston.nora-mariannas-barn|hon|han} aldrig kommer att förlåta er. Båda delarna är sanna.",
              effects: [
                { type: "flag", key: "boston.kulten", value: true },
                { type: "flag", key: "boston.nekromantiker-med", value: true },
                { type: "legacy", key: "giovanni-4:sald-teknikern" },
                {
                  type: "affected",
                  person: "Polisteknikern",
                  key: "boston.teknikern",
                  kind: "skada",
                  place: "lagerhuset",
                  note: "Polisteknikern som förfalskade fingeravtrycket gavs till familjen Giovanni, när de gamla behövde deras nekromantiker.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "medaljongen",
          label: "Lägg medaljongen på lastpallen mellan er.",
          intent: "Påminna henne om vem hon var innan familjen, och vem som såg henne först.",
          requires: [NORA_MARIANNAS, { type: "item", key: "noras-medaljong" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tar den inte. Hon ser på den, och på ditt ansikte i den, och på ditt ansikte ovanför den. Hon säger att hon har undrat i sjuttio år om du kom till sjukhuset för hennes skull eller för porträttets. Du svarar. Hon säger att det räcker. Ni börjar läsa tillsammans samma natt.",
              effects: [
                { type: "flag", key: "boston.kulten", value: true },
                { type: "flag", key: "boston.nekromantiker-med", value: true },
                { type: "flag", key: "boston.nora-forsonad", value: true },
                { type: "item", key: "noras-medaljong", drop: true },
                { type: "flag", key: "boston.medaljongen-hos-nora", value: true },
                { type: "legacy", key: "giovanni-4:nora-kom-for-medaljongens-skull" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "hennes-medaljong",
          label: "Fråga om medaljongen hon bär om halsen.",
          intent: "Låta henne säga själv vad den har betytt, när det är hon som har burit den.",
          requires: [NORA_MARIANNAS, { type: "item", key: "noras-medaljong", value: false }],
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tar fram den ur blusen. Silvret är nött tunt där tummen har vilat i sjuttio år. Hon öppnar den inte. Hon säger att hon har burit ditt ansikte närmare hjärtat än sitt eget, och att hon fortfarande inte vet om det var ett skydd eller en kedja. Sedan stänger hon handen om den och säger att ni kan börja läsa. Hon stannar.",
              effects: [
                { type: "flag", key: "boston.kulten", value: true },
                { type: "flag", key: "boston.nekromantiker-med", value: true },
                { type: "flag", key: "boston.nora-forsonad", value: true },
                { type: "flag", key: "boston.medaljongen-hos-nora", value: true },
                { type: "legacy", key: "giovanni-4:nora-kom-for-medaljongens-skull" },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Säg att ni klarar er utan, och låt {om:boston.nora-mariannas-barn|henne|honom} gå.",
          intent: "Inte lägga de gamlas sista strid i händerna på familjen.",
          outcomes: {
            auto: {
              next: "END",
              text: "{om:boston.nora-mariannas-barn|Hon|Han} går, och dörren slår igen. De två andra ser på dig som om du har dömt dem till döden. Kanske har du det. Ni läser vidare i ljuset från ficklampan, långsamt, medan staden ovanför börjar brinna.",
              effects: [
                { type: "flag", key: "boston.kulten", value: true },
                { type: "flag", key: "boston.nekromantiker-med", value: false },
                { type: "legacy", key: "giovanni-4:vagrade-familjens-hjalp" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};

export const SLUTET: Story = {
  id: "till-var-och-en-som-segrar",
  version: 1,
  era: "1929",
  locked: true,
  title: "Till var och en som segrar",
  teaser: "Sabbat och Camarillan slåss om Boston, och den äldste av alla de döda kommer hem.",
  type: "personal",
  register: "court",
  area: "boston",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "boston.kulten" },
    { type: "flag", key: "boston.del4-slut", value: false },
  ],
  entry: "kriget",
  nodes: {
    kriget: {
      id: "kriget",
      present: ["Max Lowell", "Quentin King", "Hank Rothenstein"],
      text: "Kriget kommer i september. Max Lowell, stadsgangrelen som har velat ha Boston i femtio år, kommer från New York med fyra flockar. Camarillan skickar riddare från sex provinser till prinsen på Beacon Hill, och prinsen, som tror att han är kung Artur, ser dem som sina egna. Familjen Giovanni gräver ner sig i North End. Och mitt i det skickar Cappadocius sina andar genom staden, och de tar alla som står i vägen: Giovanni först, sedan vem som helst. En natt skjuter Sabbat ihjäl Lillian på trappan till Park Street, och hennes sekt glömmer allt utom hämnd. Du har en natt på dig att välja var du står innan ritualen.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-4:rosas-fotografi" }],
          text: "Rosas fotografi ligger i din innerficka. Francis Milliner vet att det finns. Han vet inte var.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:frankie-angav" }],
          text: "Leopoldssällskapet har en akt om dig sedan 1972, med Frankie Callahans namn på första sidan. Två av deras män har stått utanför ditt hus i tre nätter.",
        },
        {
          when: [{ type: "flag", key: "boston.max-kontakt" }],
          text: "Max Lowell minns ditt samtal 1959. Han skickar ett bud: det finns en plats bredvid honom när North End faller.",
        },
        {
          when: [{ type: "flag", key: "boston.prinsen-skuld" }],
          text: "Quentin King har kallat dig Sir Gawain i sjuttio år. Nu kallar han dig till Beacon Hill, för att Rundabordet behöver alla sina riddare.",
        },
        {
          when: [{ type: "flag", key: "boston.prinsen-vet-om-mordet" }],
          text: "En av prinsens riddare sålde hemligheten om Genevra till Sabbat. Max Lowell använder den nu: han säger i varje radiosändning från sin flock att familjen Giovanni äter sina egna.",
        },
        {
          when: [{ type: "flag", key: "boston.micky" }],
          text: "Från Providence kommer ett bud från en gammal man som heter Micky Patriarca. Han minns natten 1959. Han säger att hans folk håller sig borta från Boston i höst, för din skull.",
        },
        {
          when: [{ type: "flag", key: "boston.kevin" }],
          text: "Kevin, pojken från tunneln, ringer till ditt hus en kväll. Han vet inte varför han har numret. Han säger att hans mor hälsar.",
        },
        {
          when: [
            { type: "flag", key: "boston.effie-betald" },
            { type: "flag", key: "boston.effie-utsatt", value: false },
          ],
          text: "Effie Fengs tehus i Chinatown står kvar när kvarteren runt omkring brinner. Du står vid dörren en natt när andarna kommer, som du lovade. De går förbi.",
        },
        {
          when: [{ type: "flag", key: "boston.effie-utsatt" }],
          text: "Effie Fengs tehus i Chinatown är stängt. Någon från Columbia Trust köpte huset i oktober. Hon har skickat ett kort utan avsändare: Du betalade med mitt namn. Jag hoppas att det räckte.",
        },
        {
          when: [{ type: "flag", key: "boston.milliner-vaksam" }],
          text: "Francis Milliner har låtit dig följas sedan natten på Columbia Trust. Två män i grå rockar, aldrig samma två. Han vill veta vad mer du gissar.",
        },
      ],
      choices: [
        {
          id: "prinsen",
          label: "Gå till Beacon Hill och stå med prinsen och hans riddare.",
          intent: "Hålla Camarillans fäste i staden, och få dess tacksamhet när det är över.",
          requires: [CAMARILLA_IV],
          outcomes: {
            auto: {
              next: "rosten",
              text: "Du står i salen med rustningarna när Sabbat anfaller Beacon Hill, och huset håller. Men prinsen har sett för mycket. När det är över låter han de sex riddarna övertala honom att lämna staden, och han reser utan att säga adjö. Camarillan har inget fäste i Boston längre. Men den har dig att tacka för att den kom ut ur kriget med huvudet kvar.",
              effects: [
                { type: "flag", key: "boston.stod-med-prinsen", value: true },
                { type: "legacy", key: "giovanni-4:stod-med-prinsen-1999" },
              ],
            },
          },
        },
        {
          id: "max",
          label: "Gå till Max Lowell och visa honom vägen in i North End.",
          intent: "Ge Sabbat staden, eller åtminstone familjens hjärta.",
          requires: [SABBAT_IV],
          outcomes: {
            auto: {
              next: "rosten",
              text: "Du visar honom gränderna och källarna du har lärt dig i sjuttio år, och hans flockar går in. Men familjen har haft sjuttio år på sig också, och andarna i North End är fler än någon trodde. Anfallet går inte som Max har tänkt. När röken lägger sig har Sabbat förlorat tre av fyra flockar, och Max Lowell sitter i en bil på väg tillbaka till New York.",
              effects: [
                { type: "flag", key: "boston.ledde-max", value: true },
                { type: "legacy", key: "giovanni-4:ledde-sabbat-in-i-north-end" },
              ],
            },
          },
        },
        {
          id: "familjen",
          label: "Skicka bud till Hank Rothenstein om var anfallen kommer.",
          intent: "Låta familjen överleva kriget, så att den kan hjälpa till med det som är värre.",
          outcomes: {
            auto: {
              next: "rosten",
              text: "Hank är nittio och ser ut som sextio, och han är fortfarande den som vet allt. Han tror dig inte första gången. Andra gången tror han dig, och familjen står redo i North End när Sabbat kommer. Det går inte som någon av de andra tänkt sig. När röken lägger sig sitter familjen Giovanni säkrare i Boston än någonsin, och både Sabbat och Camarillan har förlorat.",
              effects: [
                { type: "flag", key: "boston.varnade-familjen", value: true },
                { type: "legacy", key: "giovanni-4:varnade-familjen-1999" },
              ],
            },
          },
        },
        {
          id: "folket",
          label: "Gå ut på gatorna och skydda de människor som står i vägen för alla tre.",
          intent: "Låta sekterna slåss om staden, och se till att staden finns kvar när de är klara.",
          outcomes: {
            auto: {
              next: "rosten",
              text: "Du går där andarna går, och där flockarna går, och du står mellan dem och dem som inte vet vad som händer: en sjuksköterska på väg hem, en familj i en bil, en präst som tror att det är gatugäng. Du räddar inte alla. Du räddar fler än någon av sekterna brydde sig om att räkna.",
              effects: [
                { type: "flag", key: "boston.skyddade-folket", value: true },
                { type: "legacy", key: "giovanni-4:skyddade-folket-1999" },
                {
                  type: "affected",
                  person: "Bostonborna",
                  key: "boston.folket-1999",
                  kind: "hjalp",
                  place: "north-end",
                  note: "Människor i Boston kom hem levande under kriget 1999, för att en av de gamla gick där andarna och flockarna gick.",
                },
              ],
            },
          },
        },
      ],
    },
    rosten: {
      id: "rosten",
      present: ["Cappadocius"],
      text: "Natten före ritualen ringer telefonen i lagerhuset, och ingen har numret. Det knastrar på linjen som när någon talar från andra sidan ett hav. Sedan en röst, mycket gammal, som talar en grekiska ingen har talat på tusen år, och som du ändå förstår. Den säger att den har väntat i stormen sedan bomben föll. Den säger att den minns en trädgård, tolv munkar och en tom stol i mitten. Den frågar vem det är som tänker skicka den vidare, och om de vet vart.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:del-i-slut" }],
          text: "Natten före ritualen ringer telefonen i lagerhuset, och ingen har numret. Det knastrar på linjen som när någon talar från andra sidan ett hav. Sedan en röst, mycket gammal, och du har hört den förut: i en trädgård mellan tre klippor, natten då den blev ljus och föll. Den säger ditt namn, det du hade vid middagen. Den frågar om du fortfarande är maten, eller om du har blivit den som dukar.",
        },
      ],
      choices: [
        {
          id: "svara",
          label: "Svara honom ärligt: att du inte vet vart han ska.",
          intent: "Ge den döde guden det ingen annan har gett honom, ett ärligt svar.",
          outcomes: {
            auto: {
              next: "ritualen",
              text: "Det blir tyst länge på linjen. Sedan skrattar han, ett torrt skratt som låter som sand i ett glas. Ingen av hans barn sa någonsin att de inte visste, säger han. Han ska inte göra det lätt för er. Men han ska inte ljuga för er heller.",
              effects: [
                { type: "flag", key: "boston.svarade-cappadocius", value: true },
                { type: "legacy", key: "giovanni-4:svarade-cappadocius" },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga honom vad han såg, natten då Augustus drack.",
          intent: "Få veta det ingen av Isaks barn har vetat, innan han är borta för alltid.",
          roll: { pool: ["attributes.perception", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "ritualen",
              text: "Han berättar. Han såg ett ljus som inte var Guds och inte var hans eget, och han ville in i det, och Augustus stod i vägen. Han har inte hatat Augustus på fem hundra år. Han har hatat ljuset för att det inte ville ha honom. När han säger det förstår du vilka ord i Mariannas ritual som är fel, och hur de ska vändas.",
              effects: [
                { type: "flag", key: "boston.vet-ritualens-fel", value: true },
                { type: "legacy", key: "giovanni-4:horde-cappadocius-ljus" },
              ],
            },
            failure: {
              next: "ritualen",
              text: "Han börjar berätta, och det han säger är för mycket: färger utan namn, en tid som går baklänges. Du tappar luren. När du tar upp den är linjen död, och dina händer skakar till gryningen.",
              effects: [{ type: "willpower", amount: -1 }],
            },
          },
        },
        {
          id: "lagg-pa",
          label: "Lägg på utan att säga något.",
          intent: "Inte låta honom komma in i ditt huvud natten innan du ska skicka bort honom.",
          outcomes: {
            auto: {
              next: "ritualen",
              text: "Du lägger på. Telefonen ringer igen, och igen, tills Lorenzo drar ut sladden. Ingen av er säger något om det. Men alla vet nu att han vet var ni är.",
              effects: [{ type: "flag", key: "boston.lade-pa-for-cappadocius", value: true }],
            },
          },
        },
      ],
    },
    ritualen: {
      id: "ritualen",
      present: ["Cappadocius", "Danny Russo"],
      text: "Mariannas ritual har tre delar. Först måste Cappadocius dras in i de dödas värld, där han kan nås; det gör en ande som kan ge en fjättra, och Mariannas barn tvingar den att lyda. Sedan får han fjättran, och enligt Mariannas ord måste fjättran vara en av dem som deltar i ritualen. Och sist måste alla som deltar säga samma ord med en enda röst, runt honom. Han håller sig inte stilla, så ni ställer er vid stadsgränsen, en på varje väg ut ur staden, med varsin mobiltelefon. Anden som ska ge honom fjättran väntar. Det enda som återstår är att bestämma vem som ska vara fjättran. Han kommer att försöka döda den.",
      variants: [
        {
          when: [{ type: "flag", key: "boston.nekromantiker-med", value: false }],
          text: "Mariannas ritual har tre delar. Först måste Cappadocius dras in i de dödas värld, där han kan nås. Utan en nekromantiker får ni be andarna om hjälp i stället för att befalla, och det tar veckor; under de veckorna dör en av de andra gamla. Sedan måste han få en fjättra, och enligt Mariannas ord måste fjättran vara en av dem som deltar. Och sist måste alla som deltar säga samma ord med en enda röst. Ni ställer er vid stadsgränsen, en på varje väg ut ur staden, med varsin mobiltelefon. Det enda som återstår är att bestämma vem som ska vara fjättran. Han kommer att försöka döda den.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.lade-pa-for-cappadocius" }],
          text: "Han vet var ni är, och han vet att ni inte ville lyssna. Det känns i luften vid stadsgränsen som tryck före ett åskväder.",
        },
        {
          when: [{ type: "item", key: "japheths-kappa" }],
          text: "Du bär Japheths kappa. När Cappadocius ser den stannar han, bara ett ögonblick, som en man som känner igen sitt barns handstil på ett kuvert.",
        },
        {
          when: [{ type: "flag", key: "boston.svarade-cappadocius" }],
          text: "Han lovade att inte ljuga för er. Det är det enda löfte du har fått av en gud, och du vet inte om det är värt något.",
        },
        {
          when: [{ type: "flag", key: "boston.vet-ritualens-fel" }],
          text: "Du vet vilka ord i Mariannas ritual som är fel, efter samtalet i natt. Du säger dem rätt i telefonen, och de andra rättar sig efter dig. Fjättran kommer att hålla bättre än den annars hade gjort.",
        },
        {
          when: [{ type: "flag", key: "boston.reginald" }],
          text: "Anden som ska ge honom fjättran är Reginald. Han har följt dig sedan 1929 och tror fortfarande att han är i skärselden. Han säger att det här är det sista han behöver göra innan han får gå vidare. Han ser glad ut.",
        },
        {
          when: [NORA_MARIANNAS],
          text: "Nora står vid Fellsway, på vägen norrut. Hennes röst i telefonen är lugn. Hon säger att det känns som 1929, i kyrkan, innan hon drack.",
        },
        {
          when: [{ type: "flag", key: "boston.sag-cappadocius" }],
          text: "Han såg dig i tunneln, och han minns. Det gör dig till ett lockbete.",
        },
      ],
      choices: [
        {
          id: "jag",
          label: "Var fjättran själv.",
          intent: "Bära det farligaste själv, som den äldsta av dem som står här.",
          roll: { pool: ["virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "slutet",
              text: "När han får fjättran känner du honom: fem tusen år av väntan, och ett ljus han har sett och inte kan sluta se. Han försöker riva sig loss genom dig. Du håller. I telefonen säger ni orden med en röst, Mariannas ord om att gå vidare och inte vända om, och fyra röster blir en. Han slutar dra. Han är borta. Du ligger på asfalten vid Route 1 och lever.",
              effects: [
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "legacy", key: "giovanni-4:var-fjattran" },
                { type: "willpower", amount: -2 },
              ],
            },
            failure: {
              next: "slutet",
              text: "Han river i dig som en storm i ett segel, och du släpper nästan. Det är de andras röster i telefonen som håller dig kvar. Orden sägs. Han är borta. Men det tog något av dig som inte kommer tillbaka, och du blöder ur ögonen när det ljusnar. När du ser dig om efter andarna vid vägkanten finns det inga. Det är inte för att de har gått.",
              effects: [
                { type: "flag", key: "boston.fjattran-sargad", value: true },
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "legacy", key: "giovanni-4:var-fjattran" },
                { type: "willpower", amount: -2 },
                { type: "blood", amount: -4 },
              ],
            },
          },
        },
        {
          id: "barnet",
          label: "Låt Mariannas barn vara fjättran. Det är hennes ritual, och hennes blod.",
          intent: "Lägga det i händerna på den som har mest av Marianna i sig, och kanske störst chans.",
          requires: [{ type: "flag", key: "boston.nekromantiker-med" }],
          outcomes: {
            auto: {
              next: "slutet",
              text: "{om:boston.nora-mariannas-barn|Hon|Han} tar emot fjättran som om {om:boston.nora-mariannas-barn|hon|han} hade väntat på den hela livet. När Cappadocius försöker riva sig loss håller {om:boston.nora-mariannas-barn|hon|han}, och i telefonen säger ni orden med en röst. Han är borta. Mariannas barn lever. Men i andra änden av linjen blir det tyst länge, och när rösten kommer tillbaka är den äldre.",
              effects: [
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "flag", key: "boston.barnet-bar-fjattran", value: true },
                { type: "legacy", key: "giovanni-4:mariannas-barn-bar-fjattran" },
              ],
            },
          },
        },
        {
          id: "gamla",
          label: "Låt en av de andra gamla vara fjättran.",
          intent: "Lägga risken på någon som har valt den lika länge som du.",
          outcomes: {
            auto: {
              next: "slutet",
              text: "Hedvig håller upp sina blå händer i lyktans sken, som hon gjorde vid middagen när hon inte visste var hon skulle göra av dem. Hon säger att det är rättvist, och att hon har väntat länge på att få göra något med dem. När Cappadocius får fjättran försöker han riva sig loss, och han dödar henne för att komma fri. Men det är för sent. Orden är sagda, med en röst, och han är borta. Hedvig är borta. Lorenzo ritar hennes händer på baksidan av ett kvitto och lägger det i fickan.",
              effects: [
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "legacy", key: "giovanni-4:en-av-isaks-barn-dog" },
                { type: "flag", key: "boston.en-gammal-dog", value: true },
              ],
            },
          },
        },
        {
          id: "anden",
          label: "Låt anden som ger fjättran ta den själv, om den vill.",
          intent: "Ge den döde ett val, och skona de levande om det går.",
          roll: { pool: ["attributes.charisma", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Den säger ja. Det är egentligen inte vad ritualen säger, men Marianna skrev på ett sätt som går att läsa på flera vis, och den här gången räcker det. Cappadocius river sönder anden när han försöker komma fri, och sedan är orden sagda och han är borta. Det enda som finns kvar på platsen är en gammal hatt.",
              effects: [
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "legacy", key: "giovanni-4:anden-bar-fjattran" },
              ],
            },
            failure: {
              next: "slutet",
              text: "Den vill, men det räcker inte; fjättran måste vara en av dem som säger orden. Det blir du, i sista stund, utan att du hann förbereda dig. Han river i dig. Orden sägs. Han är borta, och du ligger kvar på vägen och hör ingenting från de dödas sida, bara trafiken.",
              effects: [
                { type: "flag", key: "boston.fjattran-sargad", value: true },
                { type: "flag", key: "boston.cappadocius-vilar", value: true },
                { type: "legacy", key: "giovanni-4:var-fjattran" },
                { type: "willpower", amount: -2 },
              ],
            },
          },
        },
      ],
    },
    slutet: {
      id: "slutet",
      present: ["Danny Russo"],
      text: "{om:boston.fjattran-sargad|Du ser inte längre de döda. Där de brukade stå vid vägkanten är det bara vägkant. |}{om:boston.en-gammal-dog|Vid en av de fyra vägarna står en tom bil med telefonen kvar på sätet. |}{om:boston.barnet-bar-fjattran|Mariannas barn ringer inte tillbaka den första natten. |}Det har gått fem hundra femtiofem år sedan Claudius Giovanni dukade ett bord för tretton gäster. Cappadocius är borta, till sin vila eller till något annat. Familjen Giovanni har Boston, och den har Venedig och resten av världen. Isaks barn är färre än någonsin. Ingen har sagt till dig vad ödet var, det som Durga Syn talade om i borgen i Karpaterna. Kanske var det det här: att stå vid en motorväg med en telefon och säga orden när det behövdes. Kanske finns det inget öde, bara det man gjorde.",
      variants: [
        {
          when: [NY_I_BOSTON],
          text: "{om:boston.fjattran-sargad|Du ser inte längre de döda. Där de brukade stå vid vägkanten är det bara vägkant. |}{om:boston.en-gammal-dog|Vid en av de fyra vägarna står en tom bil med telefonen kvar på sätet. |}{om:boston.barnet-bar-fjattran|Mariannas barn ringer inte tillbaka den första natten. |}Det har gått sjuttio år sedan en kvinna ropade ditt namn på ett sjukhus i Boston. Cappadocius är borta, till sin vila eller till något annat. Familjen Giovanni har Boston, och den har Venedig och resten av världen. De gamla som kallade sig Isaks barn är färre än någonsin, och du är en av dem nu, fast du aldrig satt vid deras bord. Ingen har sagt till dig vad deras öde var. Kanske var det det här: att stå vid en motorväg med en telefon och säga orden när det behövdes.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "boston.cappadocius-vilar" }],
          text: "Den första natten efter ritualen är andarna i Boston tysta, för första gången på femtio år. Familjens nekromantiker hör sina tjänare tydligt igen, och ingen av dem vet vem de ska tacka.",
        },
        {
          when: [
            { type: "flag", key: "boston.nora-forsonad" },
            { type: "flag", key: "boston.medaljongen-hos-nora" },
          ],
          text: "Nora ringer dig nästa natt. {om:giovanni-4:nora-kom-for-medaljongens-skull|Medaljongen är hennes nu, oavsett vem som bar den sist.|} Hon säger att hon ska ge den till sitt barnbarns dotter, när den dagen kommer, och att hon tänker berätta varför.",
        },
        {
          when: [{ type: "flag", key: "boston.barnet-bar-fjattran" }],
          text: "Mariannas barn sover i tre nätter efter ritualen. När {om:boston.nora-mariannas-barn|hon|han} vaknar kan {om:boston.nora-mariannas-barn|hon|han} se de döda utan att försöka, alla, hela tiden, och {om:boston.nora-mariannas-barn|hon|han} säger att Cappadocius sista ord var ett tack.",
        },
        {
          when: [{ type: "flag", key: "boston.stod-med-prinsen" }],
          text: "Camarillan har inget fäste i Boston längre, men den har ett namn att tacka. Brev kommer från Justitiarier i två länder.",
        },
        {
          when: [{ type: "flag", key: "boston.ledde-max" }],
          text: "Max Lowell skickar dig ett vykort från New York: Nästa gång. Han menar det.",
        },
        {
          when: [{ type: "flag", key: "boston.varnade-familjen" }],
          text: "Hank Rothenstein skickar dig en flaska, som han har gjort sedan 1929 eller som han aldrig har gjort förut, med ett kort: Familjen glömmer ingenting. Inte det här heller.",
        },
        {
          when: [{ type: "flag", key: "boston.skyddade-folket" }],
          text: "Tidningarna skriver om en höst av gängvåld som tog slut lika plötsligt som den började. En sjuksköterska i Dorchester berättar för en reporter om en främling som gick bredvid henne hela vägen hem en natt i september.",
        },
        {
          when: [{ type: "flag", key: "boston.milliner-i-handen" }],
          text: "Francis Milliner är fortfarande i din hand, och han vet det. Han har skickat ett brev om att han gärna förvaltar dina pengar, utan avgift.",
        },
      ],
      choices: [
        {
          id: "stanna",
          label: "Stanna i Boston, och håll ett öga på familjen.",
          intent: "Fortsätta vakta, för att någon måste.",
          requires: [{ type: "flag", key: "boston.fjattran-sargad", value: false }],
          showWhenUnavailable: true,
          lockedText:
            "Du ser inte längre de döda. Den som vakar över familjen Giovanni behöver kunna se dem.",
          outcomes: {
            auto: {
              next: "bordet",
              text: "Du köper ett hus till, på andra sidan Charles River, och du sätter upp ett porträtt av dig själv i hallen, målat för länge sedan. Familjen vet var du bor. Du vet var familjen bor. Det är en sorts fred, den sorten som de gamla har. Krönikan är slut. Natten är det inte.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:stannade-och-vakade" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "vila",
          label: "Lägg dig i jorden, och låt seklet gå utan dig.",
          intent: "Vila, som Cappadocius fick vila, och vakna i en värld som inte vet vem du var.",
          outcomes: {
            auto: {
              next: "bordet",
              text: "Du väljer en kyrka som ingen använder längre och en grav som ingen besöker. Innan du lägger dig skriver du ett brev till den som väcker dig, om du blir väckt: om en bankett och en trädgård i Karpaterna, en brand i London, en grav i Egypten och en motorväg i Massachusetts. Du skriver att det inte fanns något öde, bara det man gjorde. Sedan lägger du dig. Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:lade-sig-i-jorden" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "familjen",
          label: "Gå till familjen, och föreslå att fem hundra år av krig får ta slut.",
          intent: "Göra det ingen av Isaks barn har gjort: sluta jaga, och se vad det blir av det.",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 8 },
          outcomes: {
            success: {
              next: "bordet",
              text: "Stephano tar emot dig i S:t Leonard, av alla platser, med Mariannas sista barn vid sin sida. Han tror dig inte. Sedan ser han på det barnet, och han tror dig ändå. Ni skakar inte hand. Ni sitter vid samma bord, och ingen av er är maten. Det är fem hundra femtiofem år sent, och det är första gången. Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:slot-fred-med-familjen" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
            failure: {
              next: "bordet",
              text: "Stephano lyssnar artigt och säger att han ska föra det vidare till Venedig. Han gör det. Svaret kommer aldrig. Men du var den som frågade, och det vet familjen nu. Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:bad-om-fred" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "familjen-barnet",
          label: "Låt Mariannas barn föra dig till familjen, och tala för er båda.",
          intent: "Använda att den som bar fjättran är familjens egen, och se om det räcker för en fred.",
          requires: [{ type: "flag", key: "boston.barnet-bar-fjattran" }],
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "bordet",
              text: "Stephano tar emot er i S:t Leonard. Det är Mariannas barn som talar först, med den äldre rösten från telefonen, och Stephano lyssnar som man lyssnar på någon som har sett något man själv aldrig kommer att se. Ni skakar inte hand. Ni sitter vid samma bord, och ingen av er är maten. Det är första gången. Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:slot-fred-med-familjen" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
            failure: {
              next: "bordet",
              text: "Stephano lyssnar på Mariannas barn och säger att familjen inte tar emot villkor från sina egna. Men han säger det utan att höja rösten, och han ser inte på dig när han säger det. Det är början på något, eller slutet. Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:bad-om-fred" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "resa",
          label:
            "{om:giovanni-1:del-i-slut|Res till Karpaterna, där det började.|Res till Karpaterna, där de andra säger att det började.}",
          intent:
            "{om:giovanni-1:del-i-slut|Se platsen där banketten hölls, en sista gång.|Gå i fotspåren efter dem som satt vid bordet, och se det de har berättat om.}",
          outcomes: {
            auto: {
              next: "bordet",
              text: "Herresätet tre timmar in i skogen är en ruin nu, och skogen har vuxit in i salen där tretton gäster en gång satt till bords. Värdshuset Röda lammet nedanför passet är ett pensionat för vandrare. {om:giovanni-1:del-i-slut|Du tar ett rum för en natt och sitter i fönstret och ser på bergen. Du minns vad du åt den kvällen, innan du förstod vad du var bjuden på.|Värdinnan är ättling till en värd som hette Sigismund, säger hon, och hon visar dig utan att du frågar var den långa bordsskivan stod och vilken stol som alltid var dukad för en till. Du har aldrig varit här. Ändå vet du var du ska sätta dig.} Krönikan är slut.",
              effects: [
                { type: "flag", key: "boston.del4-slut", value: true },
                { type: "legacy", key: "giovanni-4:reste-till-karpaterna" },
                { type: "legacy", key: "giovanni-4:del-iv-slut" },
                { type: "legacy_seal", part: 4 },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    bordet: {
      id: "bordet",
      text: "Om någon en gång frågar dig vem som satt vid bordet, och vad de gjorde sedan, är det här vad du berättar. Inte allt. Det som stannade.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-1:bad-for-gasterna" }],
          text: "Vid bordet i Karpaterna bad du för de andra gästerna, när det inte längre fanns något att vinna på det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:raddade-clement" }],
          text: "Du ropade broder Clements namn när riddarna kom, och han levde.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:clement-dog" }],
          text: "Broder Clement, som var den ende som varnade er, dog vid en grop i vägen en timme från klostret.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:forintade-jadviga" }],
          text: "Lady Jadviga Almanov var den första du förintade. Hardestadt bad om det, och du gjorde det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:viskade-ett-namn-i-agget" }],
          text: "Du viskade ett namn mot ett ägg i Hardestadts källare. Durga Syn frågade aldrig, men hon glömde det inte.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-1:stannade-hos-marianna" }],
          text: "Natten då Cappadocius föll stod du kvar hos Marianna i trädgården tills gryningen.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:delade-vaulderien" }],
          text: "I Svarta klostret drack du ur Sabbats skål, och några av dem kallar dig fortfarande syster eller bror.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:lat-mallottes-hus-brinna" }],
          text: "Du lät Mallottes hus brinna, och elden tog en stad.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:raddade-rose" }],
          text: "Rose levde efter branden, för att du var där när hon behövde det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:lamnade-rose" }],
          text: "Du lämnade Rose vid Ludgate. Hon klarade sig ändå, utan dig.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:ansiktet-pa-gobelangen" }],
          text: "I ett valv under Lombard Street såg du ditt eget ansikte i en väv som var äldre än du.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-3:valerius-foll" }],
          text: "Valerius föll natten då Sabbat kom till London, och du var inte där han stod.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-3:vann-edmund-fri" }],
          text: "I Eldhovet vann du en slav fri över ett schackbräde. Han hette Edmund.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-3:lamnade-marianna-i-buren" }],
          text: "Du lämnade Marianna i en bur vid en tron i Egypten och gick till graven utan henne.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-3:marianna-krossade-tavlan" }],
          text: "Marianna krossade tavlan i graven under Lasarus kyrka, och du lät henne göra det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-3:rorde-vid-claudius" }],
          text: "Du rörde vid det som fanns kvar av Claudius Giovanni, och han föll till damm.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:berattade-for-nora" }],
          text: "Du sa sanningen till en sömmerska på ett sjukhus i Boston, och hon frågade om du skulle komma tillbaka.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:avtal-med-andreas" }],
          text: "Du köpte trettio år av Andreas Giovanni, och betalade med din frånvaro.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:forintade-andreas" }],
          text: "Andreas Giovanni dog i S:t Leonards kyrka 1972, och det var du som gjorde det.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:nora-kom-for-medaljongens-skull" }],
          text: "Nora frågade om du kom till sjukhuset för hennes skull eller för porträttets. Du svarade.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:var-fjattran" }],
          text: "Vid stadsgränsen var det du som bar fjättran.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:mariannas-barn-bar-fjattran" }],
          text: "Mariannas sista barn bar fjättran, och rösten som kom tillbaka i telefonen var äldre.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-4:en-av-isaks-barn-dog" }],
          text: "Hedvig, färgerskan med de blå händerna, bar fjättran och kom aldrig hem från vägen.",
        },
      ],
      choices: [
        {
          id: "stang",
          label: "Stäng boken.",
          intent: "Låta det som hände vara det som hände.",
          outcomes: { auto: { next: "END" } },
        },
      ],
    },
  },
};
