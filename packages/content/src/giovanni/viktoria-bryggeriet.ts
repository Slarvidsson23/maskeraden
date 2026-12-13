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
      text: "Southwark är ett fabriksdistrikt som arbetar hela natten, med garverier, öppna marknader och bryggerier. Dunsirns är det största. Väktare går runt det, och alla ingångar utom en lastkaj på baksidan är låsta. Det mesta av huset är tillverkning: grå arbetare som tappar och packar öl ur väldiga kar, med en myrstacks effektivitet. Världen har förändrats mycket sedan fjortonhundratalet. Kontoren ligger i den andra änden.",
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
          intent: "Inte följa det som vill bli följt.",
          outcomes: {
            auto: {
              next: "alskaren",
              text: "Du vänder dig om, och det står redan framför dig.",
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
