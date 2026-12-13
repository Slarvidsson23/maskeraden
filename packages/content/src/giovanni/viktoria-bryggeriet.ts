/**
 * Giovannikrönikan, del III, bok ett: bryggeriet (G10). Båda sekternas väg leder hit. Dunsirns bryggeri i
 * Southwark vaktas av fyra andar. På kontoret sitter en ung bokhållerska, Catherine Baker, sent med en bok som
 * oroar henne, och i pappren finns en köpehandling på kyrkans mark i Nottingham Dale. Bakom Montgomery Dunsirns hus
 * väntar Lucretia Giovanni, John Dunsirn och en ande som ser ut som det rollen längtar mest efter: Älskaren. Den som
 * förlorar mot Lucretia bär med sig Älskaren ut ur trädgården, och den följer henne i årtionden. Arvet
 * giovanni-3:alskaren läses i del IV.
 */
import type { Effect, Story } from "../../../rules-engine/src/index.ts";
import { SER_DE_DODA } from "./viktoria-gemensamt.ts";

const tillBryggeriet: Effect = {
  type: "move",
  place: "southwark",
  reason: "travel",
  note: "Du gick över bron till Southwark, där bryggerierna ångar hela natten.",
};

/** Lucretia vann, och Älskaren följde med rollen ut ur trädgården. */
const alskaren: Effect[] = [
  { type: "flag", key: "viktoria.alskaren", value: true },
  { type: "legacy", key: "giovanni-3:alskaren" },
];

export const BRYGGERIET: Story = {
  id: "bryggeriet",
  version: 1,
  era: "1848",
  locked: true,
  title: "Bryggeriet",
  teaser: "Dunsirns bryggeri i Southwark arbetar hela natten. Det gör de som vaktar det också.",
  type: "personal",
  register: "street",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.spar" },
    { type: "flag", key: "viktoria.bryggeriet", value: false },
  ],
  entry: "bryggeriet",
  nodes: {
    bryggeriet: {
      id: "bryggeriet",
      text: "Southwark är ett fabriksdistrikt som arbetar hela natten, med garverier, öppna marknader och bryggerier. Dunsirns är det största. Väktare går runt det, och alla ingångar utom en lastkaj på baksidan är låsta. Det mesta av huset är tillverkning: grå arbetare som tappar och packar öl ur väldiga kar, med en myrstacks effektivitet. Ångan går aldrig ur maskinerna, och ingen här har tid att se upp när du går förbi. Kontoren ligger i den andra änden.",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Med svepningen ser du fyra andar som går längs karen. De är inte arbetare som har dött här. De är fastkedjade vid stället, och de ser upp när du kommer in.",
        },
      ],
      choices: [
        {
          id: "smyg",
          label: "Smyg in genom lastkajen och upp till kontoren.",
          intent: "Komma in utan att någon vet att du var här.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kontoret",
              text: "Ingen av arbetarna ser upp. Uppe i kontorsdelen är det mörkt och tyst.",
              effects: [tillBryggeriet],
            },
            failure: {
              next: "kontoret",
              text: "En av andarna lämnar sin plats vid karen och glider bort genom väggen, fort. Någon får veta att du är här. Men ingen människa har sett dig.",
              effects: [tillBryggeriet, { type: "flag", key: "viktoria.dunsirn-varnad", value: true }],
            },
          },
        },
        {
          id: "arende",
          label: "Gå in genom porten som en herre med ett ärende.",
          intent: "Vara någon som har rätt att vara här.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kontoret",
              text: "Väktaren tar av sig mössan och visar dig vägen upp. Han säger att det bara är fröken Baker kvar så här dags.",
              effects: [tillBryggeriet],
            },
            failure: {
              next: "kontoret",
              text: "Väktaren tror dig inte, men han vågar inte säga det. Han släpper in dig och skickar en pojke åt andra hållet.",
              effects: [tillBryggeriet, { type: "flag", key: "viktoria.dunsirn-varnad", value: true }],
            },
          },
        },
      ],
    },
    kontoret: {
      id: "kontoret",
      present: ["Catherine Baker"],
      text: "Bredvid direktörens kontor, där en mässingsskylt säger Montgomery Dunsirn, ligger ett stort bokhållarrum med tjugofem skrivbord i raka rader. Det är nästan mörkt, utom vid ett bord där en ung kvinna arbetar i lampljuset. Grå klänning med svart kant. Hon sitter böjd över en huvudbok som oroar henne. Hon är en människa. Hon har inte hört dig än.",
      choices: [
        {
          id: "tala",
          label: "Tala till henne lugnt, så att hon inte blir rädd.",
          intent: "Få höra det hon har sett, för att hon vill berätta det.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "tradgarden",
              text: "Hon heter Catherine Baker. Hon står på sig först, och sedan berättar hon, försiktigt: det finns pengar som går till bygget av ett hus i Nottingham Dale, på mark som en gång var kyrkans, och virke som köps i mängder ingen förklarar. Köpehandlingen är underskriven av en präst med darrig hand, Marcus Giovanni. Herr Dunsirn är en god arbetsgivare, säger hon. Hon vill tro det. Montgomery Dunsirn bor i ett hus i Camberwell. Hon skriver adressen åt dig.",
              effects: [
                { type: "flag", key: "viktoria.catherine", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                {
                  type: "affected",
                  person: "Catherine Baker",
                  key: "viktoria.catherine",
                  kind: "mote",
                  place: "southwark",
                  note: "Catherine Baker berättade om huset i Nottingham Dale för en främling som var vänlig, sent en natt på kontoret.",
                },
              ],
            },
            failure: {
              next: "tradgarden",
              text: "Hon blir rädd och reser sig. Hon vill veta vem du är. När du inte svarar springer hon ut genom den andra dörren, och du hör hennes steg i trappan. Det tar dig en timme att hitta det hon satt med: en köpehandling för kyrkans mark i Nottingham Dale, underskriven av Marcus Giovanni, och Montgomery Dunsirns adress i Camberwell.",
              effects: [{ type: "flag", key: "viktoria.nottingham", value: true }],
            },
          },
        },
        {
          id: "tankar",
          label: "Läs hennes tankar där hon sitter.",
          intent: "Veta vad som oroar henne utan att hon vet att du frågade.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 2 }],
          outcomes: {
            auto: {
              next: "tradgarden",
              text: "Hon tänker på siffror som inte stämmer. Ett hus i Nottingham Dale, på kyrkans gamla mark, och virke i mängder som inte går att förklara. Hon tänker på sin arbetsgivare, Montgomery Dunsirn, som bor i Camberwell och som alltid är vänlig mot henne. Och hon tänker på att hon borde gå hem, men inte vill förrän hon har förstått. Hon märker ingenting.",
              effects: [{ type: "flag", key: "viktoria.nottingham", value: true }],
            },
          },
        },
        {
          id: "leta",
          label: "Låt henne vara, och leta i arkivet bredvid.",
          intent: "Hitta pappren själv utan att dra in henne.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "tradgarden",
              text: "Bolaget är närmast pedantiskt laglydigt. Men i ett skåp ligger en köpehandling på kyrkans mark i Nottingham Dale, med en darrig namnteckning: Marcus Giovanni. Bredvid ligger kontrakt med ett brädgårdsbolag. Montgomery Dunsirns adress står på ett brevhuvud: ett hus i Camberwell.",
              effects: [{ type: "flag", key: "viktoria.nottingham", value: true }],
            },
            failure: {
              next: "tradgarden",
              text: "Du hittar bara räkenskaper. Men Montgomery Dunsirns adress står på ett brevhuvud: ett hus i Camberwell.",
            },
          },
        },
        {
          id: "varna",
          label: "Säg åt henne att gå hem i kväll, och inte komma tillbaka.",
          intent: "Skydda henne innan du vet vad hon vet, och lämna arkivet orört.",
          outcomes: {
            auto: {
              next: "tradgarden",
              text: "Hon ser på dig länge, och sedan tar hon sin kappa. Hon frågar inte varför. Hon säger bara att herr Dunsirn har ett hus i Camberwell, om du skulle vilja tala med honom själv, och att hon inte vill vara här när du gör det.",
              effects: [
                { type: "flag", key: "viktoria.catherine-skyddad", value: true },
                { type: "legacy", key: "giovanni-3:skickade-hem-catherine" },
              ],
            },
          },
        },
        {
          id: "auspex",
          label: "Rör vid huvudboken och läs den som en sak, inte som siffror.",
          intent: "Se vem som skrev den sista raden, och vad den kostade dem.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 7 },
          outcomes: {
            success: {
              next: "tradgarden",
              text: "Pappret minns. Du ser Catherines hand som skriver, darrande, och en annan hand som vilar på hennes axel medan hon gör det. Raden hon skrev är ett namn, och det är hennes eget.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:bryggeriet-kontoret-auspex" },
              ],
            },
            failure: {
              next: "tradgarden",
              text: "Pappret minns för mycket: hundra händer, tusen siffror, en arbetare som föll i ett kar och aldrig kom upp. Du drar tillbaka handen som från en spis.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    tradgarden: {
      id: "tradgarden",
      text: "Trädgården bakom Montgomery Dunsirns hus är överdådig, nästan skrytsam: kopior av romerska statyer längs gångar av rött tegel och höga häckar som skymmer det mesta. Det har börjat snöa, och ett tunt lager is knastrar under fötterna. Längre in dansar ljusklot som kastar färgade mönster på snön. De drar sig undan när du kommer närmare, längre in i trädgården.",
      choices: [
        {
          id: "folja",
          label: "Följ ljusen.",
          intent: "Se vart de leder.",
          outcomes: { auto: { next: "alskaren" } },
        },
        {
          id: "vanda",
          label: "Vänd om. Irrbloss leder ingen rätt.",
          intent: "Inte följa det som vill bli följt, och komma härifrån med det du har.",
          outcomes: {
            // En verklig reträtt (redaktionella genomgången 13 december): den som vänder möter inte Lucretia.
            auto: {
              next: "retratten",
              text: "Du vänder ryggen åt ljusen. Bakom dig slocknar de ett efter ett, som om någon blev besviken.",
            },
          },
        },
        {
          id: "kalla",
          label: "Stanna på gången och säg högt att du vet vem som bär ljusen.",
          intent: "Tvinga henne att visa sig på dina villkor, och inte på hennes.",
          roll: { pool: ["attributes.charisma", "virtues.courage"], difficulty: 7 },
          outcomes: {
            success: {
              next: "alskaren",
              text: "Ljusen stannar. En stund är det bara häckarna och vinden. Sedan skrattar någon bakom statyerna, och hon kommer fram, inte som en jägare utan som en värdinna som har blivit avslöjad. Du står där du står, och hon får komma till dig.",
              effects: [{ type: "legacy", key: "giovanni-3:kallade-fram-lucretia" }],
            },
            failure: {
              next: "alskaren",
              text: "Ljusen slocknar, och när du vänder dig om står hon redan bakom dig.",
            },
          },
        },
      ],
    },
    retratten: {
      id: "retratten",
      text: "Snön har täckt dina spår. Uppe i huset lyser ett fönster, och någon rör sig där. Du har det du hittade på bryggeriet, och natten är inte slut. Längre bort på gatan går en kvinna i grå klänning med en bok under armen, fort, som den som har bestämt sig för något: Catherine Baker, på väg från kontoret.",
      choices: [
        {
          id: "lastkajen",
          label: "Gå tillbaka till bryggeriet och få ut köpehandlingen själv.",
          intent: "Ha beviset i handen, inte bara i minnet.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Lastkajen är lika tom som förut. Köpehandlingen med Marcus Giovannis darriga namn ligger där den låg, och nu ligger den innanför din rock. Lucretia och Ambrogino får ha trädgården för sig själva i natt.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                {
                  type: "item",
                  key: "kopehandlingen",
                  name: "Köpehandlingen från Nottingham Dale",
                  description:
                    "Kyrkans mark, såld till Dunsirns bryggeri, med Marcus Giovannis darriga namnteckning.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:tog-kopehandlingen" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "En av andarna står vid lastkajen nu, och den ser dig. Du drar dig undan innan den hinner följa efter. Det du vet har du kvar. Papperet blir kvar i skåpet, och Dunsirn vet att någon var där.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.dunsirn-varnad", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "catherine",
          label: "Hinn ikapp Catherine Baker innan hon försvinner.",
          intent: "Höra vad hon har bestämt sig för, och vad boken under armen är.",
          outcomes: { auto: { next: "huvudboken" } },
        },
      ],
    },
    huvudboken: {
      id: "huvudboken",
      present: ["Catherine Baker"],
      text: "Hon stannar under en gaslykta när du säger hennes namn, och hon blir inte förvånad. Hon har väntat sig att någon skulle komma. Hon öppnar den rena huvudboken så att du ska se att hon har fört in samma summa två gånger. Här finns inget brott, säger hon. Sedan drar hon fram en lös sida ur kappfodret. Det finns det i den andra boken. Jag vill veta vem som får den, om jag måste lämna kontoret.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.catherine", value: false }],
          text: "Hon stannar under en gaslykta när du säger hennes namn och tar ett steg bakåt. Du är främlingen från kontoret, säger hon, och hon vet inte om hon ska springa. Hon gör det inte. Hon öppnar den rena huvudboken så att du ska se att hon har fört in samma summa två gånger. Här finns inget brott, säger hon. Sedan drar hon fram en lös sida ur kappfodret. Det finns det i den andra boken. Jag vill veta vem som får den, om jag måste lämna kontoret.",
        },
      ],
      choices: [
        {
          id: "ta",
          label: "Ta boken i ditt namn, och ge henne en säker adress.",
          intent: "Bära risken själv, och hålla henne utanför.",
          risk: "Den som äger bryggeriet kan ta reda på vem som tog boken.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver en adress på baksidan av hennes egen räkning: ett hus där ingen frågar. Hon läser den två gånger och stoppar den i handsken. Boken är din nu, och med den skulden om någon kommer och frågar efter den.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                { type: "flag", key: "viktoria.catherine-skyddad", value: true },
                {
                  type: "item",
                  key: "andra-huvudboken",
                  name: "Den andra huvudboken",
                  description:
                    "Dunsirns verkliga räkenskaper: virke, mark och ett hus i Nottingham Dale som inte syns i den rena boken.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:tog-catherines-bok" },
                {
                  type: "affected",
                  person: "Catherine Baker",
                  key: "viktoria.catherine-bok",
                  kind: "hjalp",
                  place: "southwark",
                  note: "Catherine Baker fick en säker adress, och någon annan bar boken och risken.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "folja",
          label: "Låt henne bestämma vem som ska få den, och följ med henne dit.",
          intent: "Göra henne till den som avgör, med dig bredvid.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon väljer en präst i Southwark som hon litar på, och ni går dit genom snön. Det tar resten av natten. Prästen tar emot boken och lovar att lämna den bara till henne eller till dig. Hon ser på dig i dörren. Om det händer något i Nottingham Dale, säger hon, så vill hon vara där.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                { type: "flag", key: "viktoria.catherine", value: true },
                { type: "flag", key: "viktoria.catherine-skyddad", value: true },
                { type: "legacy", key: "giovanni-3:foljde-catherine" },
                {
                  type: "affected",
                  person: "Catherine Baker",
                  key: "viktoria.catherine-bok",
                  kind: "hjalp",
                  place: "southwark",
                  note: "Catherine Baker bestämde själv vem som skulle få boken, och någon gick med henne dit.",
                },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Hon litar inte på dig, inte nog. Hon tackar och går ensam. Du ser henne försvinna i snön med boken under armen. Var hon tar vägen vet du inte.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.catherine", value: true },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "lasa",
          label: "Läs bara de två posterna, och låt henne behålla boken.",
          intent: "Veta det du behöver i natt, utan att dra in henne mer.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Två poster: virke i mängder ingen förklarar, och ett hus på kyrkans gamla mark i Nottingham Dale. Det räcker. Du ger henne boken tillbaka, och hon går hem som om ingenting har hänt. Hon har det inte lätt att låtsas.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Siffrorna flyter ihop i lyktans ljus, och du läser fel datum. Du vet att det finns ett hus i Nottingham Dale. Du vet inte när det blir fullt.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "flag", key: "viktoria.nottingham", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    alskaren: {
      id: "alskaren",
      present: ["Lucretia Giovanni", "John Dunsirn"],
      text: "Det är en uppenbarelse av en skönhet utan like, och den har formen av det du längtar mest efter. Den är något eteriskt, en vålnad, och den smälter bort i kalejdoskopet av fallande snö när två gestalter kliver ut ur skuggorna. Den ena är en lång blond kvinna klädd i svart, med en tunn svart klinga i en skida på ryggen. Hennes isblå ögon glittrar av munterhet, blodtörst och galenskap. Bakom henne står en liten skäggig man som lutar sig mot en svart käpp med ett vildsvinshuvud: John Dunsirn. Kvinnan hälsar på dig med namn och presenterar sig som Lucretia Giovanni. Hon talar lite om vädret, och om hur användbara spöken är, särskilt för att spionera. Du har ställt till mycket sorg för min herre de senaste seklen, säger hon. Jag har inget emot dig personligen. Det jag gör nu gör jag med beklagande. Sedan drar hon klingan. Den är av en matt svart metall, nästan osynlig i mörkret.",
      choices: [
        {
          id: "slass",
          label: "Möt henne.",
          intent: "Slå tillbaka henne innan hon hinner det hon kom för.",
          roll: { pool: ["attributes.dexterity", "abilities.melee"], difficulty: 7 },
          outcomes: {
            success: {
              next: "efterat",
              text: "Hon leker först och låter bli dödande hugg för att se vad du kan. Sedan pressar hon på för att hitta dina gränser. Du möter henne hugg för hugg, och till slut tar hon ett steg tillbaka och sänker klingan. Du slåss bra, säger hon, och menar det. Hon frågar om din skapare, som en kollega frågar om ett gemensamt yrke. Sedan är hon och Dunsirn borta i snön, och det enda som finns kvar är fotspår som tar slut mitt i en gång.",
              effects: [
                { type: "legacy", key: "giovanni-3:stod-emot-lucretia" },
                { type: "blood", amount: -1 },
              ],
            },
            failure: {
              next: "efterat",
              text: "Hon leker först. Sedan pressar hon på, och klingan hittar dig gång på gång, och till slut ligger du i snön med hennes knä mot bröstet. Hon är inte där för att döda dig. Hon böjer sig ner, och det sista du ser innan allt blir vitt är uppenbarelsen som står bakom henne och ler, och sedan går in i dig som andedräkt i kall luft. När du vaknar är trädgården tom. Det sitter en röst kvar i örat. Den säger ingenting än.",
              effects: [...alskaren, { type: "blood", amount: -3 }],
            },
          },
        },
        {
          id: "fly",
          label: "Vänd och spring.",
          intent: "Komma ut levande, och komma tillbaka med fler.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "efterat",
              text: "Du är över häcken innan hon har tagit två steg. Hon skrattar bakom dig, högt och glatt, som åt ett barn som springer i en lek. Hon följer inte efter.",
              effects: [{ type: "legacy", key: "giovanni-3:flydde-lucretia" }],
            },
            failure: {
              next: "efterat",
              text: "Hon är där innan du har tagit tre steg. Hon låter dig inte komma undan, men hon dödar dig inte heller. När du vaknar i snön är trädgården tom, och det sitter en röst kvar i örat. Den säger ingenting än.",
              effects: [...alskaren, { type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "tala",
          label: "Sänk händerna och fråga vad Ambrogino vill med Camdens grav.",
          intent: "Se om hon tycker om att tala mer än hon tycker om att slåss.",
          roll: { pool: ["attributes.wits", "abilities.etiquette"], difficulty: 8 },
          outcomes: {
            success: {
              next: "efterat",
              text: "Hon stannar. Det är första gången på länge någon har frågat henne något, säger hon, i stället för att skrika. Hon svarar inte på frågan. Men hon sänker klingan och säger att du har gott minne, och att du kanske kommer att få se svaret själv, om du lever så länge. Sedan går hon. Dunsirn följer efter utan att ha sagt ett ord.",
              effects: [{ type: "legacy", key: "giovanni-3:talade-med-lucretia" }],
            },
            failure: {
              next: "efterat",
              text: "Hon ler, som åt ett skämt. Sedan anfaller hon, och hon leker inte längre. När du vaknar i snön är trädgården tom, och det sitter en röst kvar i örat. Den säger ingenting än.",
              effects: [...alskaren, { type: "blood", amount: -3 }],
            },
          },
        },
      ],
    },
    efterat: {
      id: "efterat",
      text: "Uppe i huset lyser ett enda fönster. Någon står där och ser ner på trädgården: en lång man med ett ansikte du har sett förut, i en målning i Rom eller i ett benhus. Ambrogino Giovanni. Han lyfter en hand, nästan en hälsning, och fönstret blir mörkt.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.alskaren" }],
          text: "Uppe i huset lyser ett enda fönster. Någon står där och ser ner på trädgården: en lång man som du har sett förut. Ambrogino Giovanni. Han lyfter en hand, nästan en hälsning, och fönstret blir mörkt. Bakom dig, i snön, finns spår av två fötter som går bredvid dina. Du vänder dig om, och det finns ingen där.",
        },
      ],
      choices: [
        {
          id: "ga",
          label: "Gå därifrån före gryningen.",
          intent: "Komma hem, och tänka.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går över bron medan snön lägger sig på Themsen. I morgon är det Valerius fest för greve Dunlop.",
              effects: [
                { type: "flag", key: "viktoria.bryggeriet", value: true },
                { type: "legacy", key: "giovanni-3:sag-ambrogino" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
