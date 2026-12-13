/**
 * Giovannikrönikan, del II, akt I: spåret i Rom (G9). Efter Kallelsen ligger ledtrådarna utspridda över staden, och
 * rollen besöker platserna i den ordning hon vill: bokhandlaren på Via Frattina, värdshuset De tre lejonen, den lärde
 * Adonijah i judiska kvarteret, tiggerskan som kallar sig madame Kloak, huset Giovanni och lagret vid Tibern där
 * faktorn Bernini arbetar hela natten. När hon vet vart tjuven har tagit vägen och vem han är kan hon lämna Rom.
 *
 * Texten är skriven på nytt nära boken. Kvinnan på värdshusets övervåning, Lucinda, är med, och det Bernini gör mot
 * henne berättas av henne själv utan att skildras. Inga barn som offer: hans skryt om barn finns inte med.
 */
import type { Condition, Story } from "../../../rules-engine/src/index.ts";
import { FOES } from "../../../rules-engine/src/index.ts";

/**
 * Rivalen (G9): någon har redan förhört vittnena, i egen takt. Hon tar en plats per plats rollen besöker, i den här
 * ordningen, och bokhandeln var hon på redan i går. Har rollen besökt så många platser att rivalen hunnit hit
 * först, säger vittnet att någon frågade samma sak.
 */
const RIVALEN_FORE = (plats: number): Condition => ({ type: "count", prefix: "europa.r-", min: plats + 1 });

const vet = (key: string): Condition => ({ type: "flag", key: `europa.spar-${key}` });
const ejVarit = (key: string): Condition => ({ type: "flag", key: `europa.r-${key}`, value: false });
const varit = (key: string) => ({ type: "flag" as const, key: `europa.r-${key}`, value: true });
const spar = (key: string) => ({ type: "flag" as const, key: `europa.spar-${key}`, value: true });

export const SPARET: Story = {
  id: "spaaret-i-rom",
  version: 1,
  era: "1666",
  locked: true,
  title: "Spåret i Rom",
  teaser: "En stulen bok, en stad full av vittnen och någon som har varit där före dig.",
  type: "personal",
  register: "private",
  area: "rom",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.kallelsen" },
    { type: "flag", key: "europa.akt1-slut", value: false },
  ],
  entry: "staden",
  nodes: {
    staden: {
      id: "staden",
      text: "Rom om natten luktar av Tibern, som är hela stadens sopränna, och av vax från tusen kyrkor. På Corso rullar de rikas vagnar från palats till palats; i gränderna bakom dör de fattiga. Vakten i Peterskyrkans skugga har många män med verklig tro, och Leopoldsällskapet håller ett öga på allt som inte går att förklara. Det finns ingen rak väg till tjuven. Det finns platser där någon vet något.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.mandat-grundarna" }],
          text: "Hardestadts pass öppnar dörrar, men det ses också. I två krogar har man redan hört att Grundarnas ombud går runt i staden. Vittnen som vill tala med dig vill göra det med någon annan i rummet.",
        },
        {
          when: [{ type: "flag", key: "europa.mandat-eget" }],
          text: "Du går i ditt eget ärende, och ingen vet riktigt vems du är. Det gör vittnena lättare att få i tal, och det betyder att ingen kommer om det går illa.",
        },
      ],
      choices: [
        {
          id: "bokhandeln",
          label: "Gå till bokhandeln på Via Frattina.",
          intent: "Fråga den som säljer de böcker ingen ska ha.",
          requires: [ejVarit("bok")],
          outcomes: { auto: { next: "alfonse", effects: [varit("bok")] } },
        },
        {
          id: "lejonen",
          label: "Gå till värdshuset De tre lejonen, där legoknektar hyrs.",
          intent: "Höra vad de som tar betalt för att resa vet.",
          requires: [ejVarit("lejonen")],
          outcomes: { auto: { next: "lejonen", effects: [varit("lejonen")] } },
        },
        {
          id: "adonijah",
          label: "Sök upp den lärde i judiska kvarteret som sägs kunna de gamla skrifterna.",
          intent: "Fråga någon som förstår vad som stals.",
          requires: [ejVarit("adonijah")],
          outcomes: { auto: { next: "adonijah", effects: [varit("adonijah")] } },
        },
        {
          id: "gatan",
          label: "Gå längs gatorna och se vem som söker upp dig.",
          intent: "Låta staden komma till dig.",
          requires: [ejVarit("cloaca")],
          outcomes: { auto: { next: "cloaca", effects: [varit("cloaca")] } },
        },
        {
          id: "giovanni",
          label: "Gå uppför kullen till huset Giovanni.",
          intent: "Se vad Giovanni själva säger.",
          requires: [ejVarit("mario")],
          outcomes: { auto: { next: "mario", effects: [varit("mario")] } },
        },
        {
          id: "lagret",
          label: "Gå ner till Giovannis lager vid Tibern och leta upp faktorn Bernini.",
          intent: "Tala med mannen som anställer vakter som inte kommer tillbaka.",
          requires: [vet("bernini"), ejVarit("bernini")],
          outcomes: { auto: { next: "bernini", effects: [varit("bernini")] } },
        },
        {
          id: "grundarna",
          label: "Skicka bud till Casa Hardestadt och be om hjälp.",
          intent: "Komma vidare, även om det kostar att visa att du inte klarade det själv.",
          outcomes: {
            auto: {
              next: "avresan",
              text: "Svaret kommer före gryningen, i en tjänares hand och utan underskrift: vagnen med Giovannis vapen har farit till Basel tre gånger i år, och den som sitter i den heter Ambrogino. Inget mer. Någon vid skifferbordet kommer att minnas att du behövde fråga.",
              effects: [
                spar("basel"),
                spar("mal"),
                { type: "legacy", key: "giovanni-2:fragade-grundarna-om-vagen" },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Lämna Rom. Du vet tillräckligt.",
          intent: "Följa spåret innan det kallnar.",
          requires: [vet("basel"), vet("mal")],
          outcomes: { auto: { next: "avresan" } },
        },
      ],
    },

    alfonse: {
      id: "alfonse",
      present: ["Alfonse D'Sarcina", "Sigismundo"],
      text: "Bokhandeln har gula fönsterluckor och blomlådor, och i fönstren lyser det fast det är sent. Hyllorna går från golv till tak. Bakom disken sitter Alfonse D'Sarcina, fetlagd, med svart skägg i lockar och ett pockmärkt ansikte, i holländska kläder han tror gör honom värdig. I rummet bakom skramlar en tryckpress där en liten pojke, brorsonen Sigismundo, sätter typ till Decamerone och gör fel. Alfonse kan skaffa nästan vad som helst ur Vatikanens valv åt den som betalar, och det han säljer under disken kan få köparen bränd. När du frågar efter skrifter om Lilith ler han inställsamt: tyvärr, allt sådant är sålt, och han vet inte var det finns fler.",
      choices: [
        {
          id: "vanligt",
          label: "Fråga vidare, artigt och med pengar på disken.",
          intent: "Få honom att prata utan att någon behöver bli skrämd.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              text: "Han smälter. Det var en ung dam här i går, säger han, en späd sak med kolsvart hår och en blick som gick rakt igenom en, och hon frågade efter precis samma sak. Han kunde inte låta henne gå tomhänt, så han sålde henne en reseskildring på latin av en soldat som försvarat Wien mot turken: från Paris, över de schweiziska Alperna, till Österrike.",
              effects: [{ type: "legacy", key: "giovanni-2:spar-flickan" }],
            },
            failure: {
              next: "staden",
              text: "Han beklagar och beklagar och har dig ute på gatan innan du hunnit lägga ner myntet. Från gatan hörs sång från De tre lejonen.",
            },
          },
        },
        {
          id: "hota",
          label: "Luta dig över disken och låt honom förstå vad som händer om han ljuger.",
          intent: "Skrämma fram det han vet.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Han vrålar mord så att det ekar, och pojken springer ut genom bakdörren efter vakten. Du hinner ut innan de kommer, men inte innan du hört honom skrika efter dig: han ska aldrig mer handla med hela det förbannade gänget, hur mycket Giovanni än betalar. Det är vakter med tro som kommer springande. Du går inte tillbaka i natt.",
              effects: [
                { type: "legacy", key: "giovanni-2:spar-giovanni" },
                { type: "legacy", key: "giovanni-2:skramde-alfonse" },
              ],
            },
            failure: {
              next: "staden",
              text: "Han vrålar mord så att det ekar och pojken springer efter vakten. Du får ingenting, bara ryggen på dig ut i gränden, och fyra vakter med tro utanför dörren resten av natten.",
              effects: [{ type: "legacy", key: "giovanni-2:skramde-alfonse" }],
            },
          },
        },
        {
          id: "dominera",
          label: "Se honom i ögonen och befall honom att berätta allt.",
          intent: "Ta det han vet, rent och snabbt.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: "alfonse-doden",
              text: "Han berättar med tom röst. Allt om gnosticismen, Lilithkulten och en kabbalistisk text om en ritual kallad Smörjelsen sålde han till en ung man med mörk hy och rika kläder, som hotade honom till livet om han sa ett ord om honom. En ung dam frågade efter samma böcker i går, och efter mannen som köpt dem. Och sedan mannen var här låter det i huset om nätterna: typerna flyttar sig i lådan, och pojken hör viskningar.",
              effects: [
                { type: "legacy", key: "giovanni-2:spar-flickan" },
                { type: "legacy", key: "giovanni-2:spar-giovanni" },
              ],
            },
          },
        },
        {
          id: "behaga",
          label: "Låt honom vilja berätta, för din skull.",
          intent: "Få honom att tycka om att hjälpa dig.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          themes: ["compulsion"],
          outcomes: {
            auto: {
              next: "alfonse-doden",
              text: "Han lutar sig fram och sänker rösten, lycklig över att få dela en hemlighet med dig. En ung man med mörk hy och rika kläder köpte allt om Lilith och en ritual som heter Smörjelsen, och hotade honom till livet om han berättade. En ung dam frågade efter samma sak i går. Och sedan dess, viskar han, låter det i huset om nätterna.",
              effects: [
                { type: "legacy", key: "giovanni-2:spar-flickan" },
                { type: "legacy", key: "giovanni-2:spar-giovanni" },
              ],
            },
          },
        },
      ],
    },
    "alfonse-doden": {
      id: "alfonse-doden",
      present: ["Sigismundo"],
      text: "Du har gått tjugo steg när ett kvävt skrik hörs inifrån huset och sedan några tunga dunsar. I det främre rummet finns ingen. I det bakre sitter Sigismundo och vaggar fram och tillbaka med uppspärrade ögon. Alfonse ligger bredvid pressen. En storm av blytyper har slungats mot hans ansikte, och bläckkrukan är tömd över honom. Den tomma krukan rullar över golvet. Sedan talar pojken med en gammal mans grusiga röst: ”Silentium sapientia est.” Tystnad är visdom. Han faller ihop. Vakten är på väg; du hör dem.",
      choices: [
        {
          id: "leta",
          label: "Leta igenom disken innan vakten kommer.",
          intent: "Hitta det andarna inte hann ta.",
          roll: { pool: ["attributes.wits", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Bredvid kassaskrinet ligger en hög kvitton. Ett av dem stämmer med listan över böckerna, på en summa så stor att du läser den två gånger. Initialerna är A.V.C.G. Den som betalar så för papper har mer pengar än du.",
              effects: [
                spar("mal"),
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                { type: "legacy", key: "giovanni-2:hittade-kvittot" },
              ],
            },
            failure: {
              next: "staden",
              text: "Bläcket rinner över golvet och sipprar in under disken. Du hittar ingenting innan stegen hörs på gatan, och du går.",
            },
          },
        },
        {
          id: "se",
          label: "Se in i rummet med andra ögon.",
          intent: "Se det som dödade honom.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: FOES.ande.seenWith! }],
          roll: { pool: ["attributes.wits", "abilities.brawl"], difficulty: FOES.ande.difficulty },
          outcomes: {
            success: {
              next: "staden",
              text: "Det är kallt i rummet. Två gestalter står vid pressen, en gammal man och en yngre med strupen sönderskuren. När du slår mot den gamle försvinner de båda, som rök i ett drag. Andar, satta att vakta någons tystnad. Någon som kan befalla de döda.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-andarna-i-bokhandeln" }],
            },
            failure: {
              next: "staden",
              text: "Det är kallt i rummet, och du ser dem: två gestalter vid pressen. Slaget går rakt igenom. De ser på dig, och sedan ser de på pojken, och du går innan de bestämmer sig.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-andarna-i-bokhandeln" }],
            },
          },
        },
        {
          id: "ga",
          label: "Gå innan vakten kommer.",
          intent: "Inte bli funnen bredvid en död man.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Du är tre gränder bort när de bryter upp dörren. Pojken kommer att minnas en främling som frågade efter böcker. Kanske kommer han inte att minnas något alls.",
            },
          },
        },
      ],
    },

    lejonen: {
      id: "lejonen",
      present: ["Tomas Frascatore", "Toby Entwhistle"],
      text: "De tre lejonen har en grå stenfasad, en förgylld skylt med tre röda lejon som tumlar om varandra och en balkong där en kvinna eller tre vinkar. Innanför försvinner finheten. Legoknektar med stövlar, klingor och pistoler hänger över borden, och det talas spanska, engelska, tyska och mest franska. Värden, Tomas Frascatore, en björn till karl med svart lockigt skägg, har en regel om att inga vapen dras här inne och två laddade pistoler under disken för att hålla den. Han tar en femtedel av varje anställning som görs i hans hus, vad jobbet än gäller. Vid ett bord mitt i rummet sitter en lång, mager man ensam och vaktar sin mugg. Hans stövlar och pistoler är engelska arméns. En servitris frågar om han vill ha en till; han har knappt råd med den han har. ”Du borde ha tagit Schweizjobbet”, säger hon och går.",
      choices: [
        {
          id: "bjuda",
          label: "Slå dig ner hos honom och beställ in en kanna.",
          intent: "Få honom att berätta om Schweizjobbet.",
          outcomes: {
            auto: {
              next: "toby",
              text: "Han heter Toby Entwhistle, deserterade från engelska armén för fem år sedan och har sedan dess växlat mellan att vara stråtrövare och karavanvakt. Han klagar på båda yrkena, livfullt: som vakt riskerade han halsen för att feta köpmän skulle bli fetare, och som stråtrövare sov han bland vargar och björnar för att bli skjuten för en adelsunges näsduk.",
            },
          },
        },
        {
          id: "lyssna",
          label: "Stå vid disken och lyssna på vad knektarna säger.",
          intent: "Höra utan att märkas.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              text: "Det skrattas åt någon som kallar faktorn Bernini ”Gamle Självmordet”: varje gång han var här blev det kallt i rummet. Ingen som skrev på för honom kom tillbaka frisk. De flesta kom inte tillbaka alls. Han har anställt folk i tre år. Ingen vet var han var innan dess.",
              effects: [spar("bernini")],
            },
            failure: {
              next: "staden",
              text: "Det är för mycket väsen. Du hör om en duell, ett skepp och en kvinna som stack en kapten. Inget om det du söker.",
            },
          },
        },
        {
          id: "trappan",
          label: "Följ kvinnan som har sett på dig från trappan hela kvällen.",
          intent: "Ta det värdshuset erbjuder, eller höra vad hon har att säga.",
          outcomes: {
            auto: {
              next: "lucinda",
              text: "Hon heter Lucinda. Hon tar dig i handen och leder dig förbi en dörr där det hörs skratt och ett torrt smäll, som av en rem mot hud, till ett rum längst bort i gången.",
            },
          },
        },
      ],
    },
    toby: {
      id: "toby",
      present: ["Toby Entwhistle"],
      variants: [
        {
          when: [RIVALEN_FORE(1)],
          text: "När Schweizjobbet kommer på tal ryser Toby och ser hoppfullt ner i muggen. ”Konstigt”, säger han, ”du är den andra som frågar. En ung kvinna satt här i förrgår och bjöd mig på precis samma sätt. Hon frågade inte om jobbet. Hon frågade om mannen som anställde.” När du fyller muggen berättar han. En faktor anställde vakter till en ”mjölkrunda” till Basel: hög lön, nattresor, en last av böcker, och ägaren själv med. Toby har sett samma faktor anställa folk två gånger förut i år och aldrig sett någon av dem igen. Faktorn är kort och mörk, i rött och svart, med blå ögon, svart skägg, värja och en tjock silverring där vigselringen borde sitta. Han talar norditalienska med utmärkt franska.",
        },
      ],
      text: "När Schweizjobbet kommer på tal ryser Toby och ser hoppfullt ner i muggen. När du fyller den berättar han. En faktor anställde vakter till en ”mjölkrunda” till Basel. Lönen var löjligt hög, men villkoren var konstiga: man reste bara om natten, lasten var böcker, och ägaren skulle själv åka med. Faktorn log på ett sätt som fick huden att krypa när han talade om honom. Toby har sett samma faktor anställa folk till samma resa förut, två gånger det här året, och han har aldrig sett någon av dem igen. Faktorn är kort och mörk, klädd i rött och svart, med blå ögon, svart skägg, värja vid höften och en tjock silverring på vänster hand där vigselringen borde sitta. Han talar norditalienska med utmärkt franska.",
      choices: [
        {
          id: "anstalla",
          label: "Erbjud honom ett eget jobb: följ med norrut, till dubbel lön.",
          intent: "Ha någon med dig som kan vägen och vaktar om dagen.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Han tvekar länge. Han har hört om Svarta klostret och berättar hemska historier om det utan att du frågar. Men han är så pank att han tar handen till slut. ”Om jag dör”, säger han, ”vill jag ha det skrivet att jag inte gjorde det gratis.”",
              effects: [
                spar("basel"),
                spar("bernini"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                spar("mal"),
                { type: "flag", key: "europa.toby", value: true },
                { type: "legacy", key: "giovanni-2:anstallde-toby" },
              ],
            },
          },
        },
        {
          id: "ring",
          label: "Fråga om ringen. Vad stod det på den?",
          intent: "Få veta vem faktorn tjänar.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Han blundar och ser den framför sig. Ett G, slingrat, i silver. Han kan inte rita det. Men det var ett G. Han betalar sin egen nästa kanna med dina pengar och tackar dig för sällskapet.",
              effects: [spar("basel"), spar("bernini"), { type: "legacy", key: "giovanni-2:spar-giovanni" }],
            },
            failure: {
              next: "staden",
              text: "Han minns att den var tjock och tung och att den inte satt där en vigselring ska sitta. Mer än så minns han inte.",
              effects: [spar("basel"), spar("bernini")],
            },
          },
        },
        {
          id: "ga",
          label: "Tacka för historien och gå.",
          intent: "Ha det du behöver utan att ta med honom.",
          outcomes: {
            auto: {
              next: "staden",
              text: "”Akta dig för vägen till Basel”, säger han när du reser dig. ”Den kryper av banditer, och att resa i Alperna om natten är att be om det.”",
              effects: [spar("basel"), spar("bernini")],
            },
          },
        },
      ],
    },

    adonijah: {
      id: "adonijah",
      present: ["Adonijah ben Reuven"],
      text: "Huset ligger djupt inne i de krokiga gränderna väster om Kapitolium, sned och sliten, med en mattsvart silvermezuza hängande på en enda spik i dörrkarmen. Genom fönstren syns papper överallt. Inifrån hörs en mansröst sjunga på hebreiska. Utanför tröskeln ligger torkade bitar av krukmakarlera. När bönen är slut öppnar en krokig gammal man i svart med en vit bönesjal över axlarna. Hans skägg är en explosion av vitt, hans fingrar är krokiga av värk och det sitter lera under naglarna. Han hoppar från fot till fot som en jättelik sparv. Han ser vad du är. Han släpper in dig ändå, och han håller avståndet.",
      choices: [
        {
          id: "rakna",
          label: "Låt honom räkna på ditt namn, som han erbjuder.",
          intent: "Höra vad den gamle ser.",
          outcomes: {
            auto: {
              next: "adonijah-leran",
              text: "Han frågar efter ditt fulla namn och när du föddes, och blir inte förvånad över året. Han räknar bokstäverna på hebreiska, letar i papperen efter en kladdig tabell, och ser upp med rynkad panna. ”Urielssvärdet väntar på dig, är jag rädd. Jag ser eld här, en brand, och mitt i den sidor som brinner. Akta dig för talen sexton och nio. Var god mot gamla kvinnor och unga flickor. Ta blodsmaken ur munnen på den där den är en styggelse, men akta dig för bägaren som bjuds dig. Mer ser jag inte.”",
              effects: [{ type: "legacy", key: "giovanni-2:adonijahs-tal" }],
            },
          },
        },
        {
          id: "leran",
          label: "Fråga om leran under hans naglar.",
          intent: "Förstå vad han håller på med.",
          outcomes: { auto: { next: "adonijah-leran" } },
        },
      ],
    },
    "adonijah-leran": {
      id: "adonijah-leran",
      present: ["Adonijah ben Reuven"],
      variants: [
        {
          when: [RIVALEN_FORE(2)],
          text: "Han ser trotsigt på dig. Ja, han bygger en golem, efter rabbi Loew i Prag, för att sådana tider kommer igen. I källaren ligger den på ett stenbord, åtta fot hög och ännu bara lera. ”Och du är inte den första som kommer hit och frågar efter vad jag bytte bort”, säger han. ”En ung kvinna var här före dig, med en blick som en hök. Hon var artigare.”",
        },
      ],
      text: "Han ser trotsigt på dig. Ja, han bygger en golem, och det har kostat honom dyrt. Rabbi Loew i Prag byggde en som räddade judarna där från dem som anklagade dem för att använda barns blod i sina riter. Sådana tider kommer igen, fruktar han, och han tänker göra för Rom vad Loew gjorde för Prag. I källaren ligger den på ett stenbord: åtta fot hög, med ett ansikte som bara är en antydan. Den kan inte väckas än. Men det är inte golemen du behöver höra om. Det är det han bytte bort för att få Loews anteckningar.",
      choices: [
        {
          id: "fraga",
          label: "Fråga vad han bytte bort, och med vem.",
          intent: "Få spåret, inte hemligheten.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Skrifter på kaldeiska och arameiska, nästan alla om Lilith eller om magi och blod. Och en lista, helt ny, över vad som finns i Vatikanens bibliotek och sällsynta samlingar. Han bytte med en faktor åt en rik herre, en som har skickat efter sina tal många gånger. Faktorn hette Bernini, eller Roselli, eller något sådant, och kom bara efter solnedgången. Vad det gjorde honom till får var och en gissa. Om du är klok, säger han, talar du med Alfonse bokhandlaren också. När du går hör du honom be igen, och kanske ett eko nedifrån källaren.",
              effects: [spar("bernini"), { type: "legacy", key: "giovanni-2:respekterade-adonijah" }],
            },
          },
        },
        {
          id: "tvinga",
          label: "Befall honom att säga allt.",
          intent: "Inte slösa natten på en gammal mans omvägar.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 10 },
          outcomes: {
            success: {
              next: "staden",
              text: "Det tar på dig som att trycka mot en vägg, men till slut viker han: en faktor vid namn Bernini, kaldeiska skrifter, en lista ur Vatikanen. Han vet att du gjorde det. Han säger det inte, men dörren stängs hårt bakom dig.",
              effects: [spar("bernini"), { type: "legacy", key: "giovanni-2:tvingade-adonijah" }],
            },
            failure: {
              next: "staden",
              text: "Din vilja glider av honom som vatten av sten. ”Du nämner ängeln med solen i handen i mitt hus och tror att den inte hör”, säger han lugnt. ”Gå nu.” Du går.",
              effects: [{ type: "legacy", key: "giovanni-2:tvingade-adonijah" }],
            },
          },
        },
      ],
    },

    cloaca: {
      id: "cloaca",
      present: ["Madame Kloak"],
      text: "En hög trasor ställer sig i vägen för dig. ”Allmosor! Allmosor åt madame Kloak!” Namnet betyder avlopp, och lukten säger detsamma. Ingen tiggare i Rom tilltalar herrskap så här. Och det är ännu konstigare att din hand redan är på väg ner i börsen.",
      choices: [
        {
          id: "betala",
          label: "Lägg en ordentlig hög mynt på gatstenen och säg högt att du betalar för upplysningar.",
          intent: "Köpa det hon vet.",
          outcomes: {
            auto: {
              next: "cloaca-saljer",
              text: "Hon är en Nosferatu och en rik sådan; hon har plundrat Roms rika i århundraden och köper upplysningar för det. Hon räknar mynten, bugar som en köpman och öppnar sin bod, på latin, eftersom det är det hon helst talar. Hon sov tusen år på botten av en massgrav, och vissa saker har hon missat.",
            },
          },
        },
        {
          id: "sta-emot",
          label: "Stå emot handen som rör sig mot börsen.",
          intent: "Inte bli bestulen på öppen gata.",
          roll: { pool: ["attributes.wits", "virtues.self_control"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Handen stannar. Trashögen är borta, som om den aldrig funnits. Kvar finns bara lukten. Någon har just lärt sig något om dig, och du har inte lärt dig något om henne.",
            },
            failure: {
              next: "cloaca-saljer",
              text: "Du ger henne mer än du tänkt, och hon tackar inte. När du ropar efter henne att du kan betala för mer än allmosor stannar trashögen, vänder sig om och börjar sälja.",
            },
          },
        },
      ],
    },
    "cloaca-saljer": {
      id: "cloaca-saljer",
      present: ["Madame Kloak"],
      text: "Katakomberna har blivit ovänliga mot vårt slag, säger hon. Det började för ett halvår sedan, när ett stort handelshus öppnade här i staden. Huset Giovanni. Men de senaste två veckorna har det lugnat sig. Någonstans i norr ligger något som kallas Svarta klostret: i Schwarzwald, säger somliga, i Alperna, säger andra. Munkarna är vampyrer, spottar på korset och har skrivit sina namn i den svarte mannens bok. Giovanni i staden är Pietro, den äldste och husets huvud; Mario, nyss kommen från Venedig; Vincenzo, nyförvandlad och Marios lärling; och Ambrogino, familjens svarta får, som sällan syns när det gäller affärer. Familjens faktor, en viss Bernini, lossar kryddor vid ett av lagren. Och vagnen med familjens vapen tog de tre senaste resorna till Basel.",
      choices: [
        {
          id: "tacka",
          label: "Tacka och gå.",
          intent: "Ha det hon sålde och inte bli skyldig henne mer.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Hon bugar hånfullt och är borta. Du har en känsla av att hon inte är långt borta, och att nästa gång du behöver henne kostar det inte pengar.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                spar("bernini"),
                spar("mal"),
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
              ],
            },
          },
        },
        {
          id: "handelsboken",
          label: "Ta hennes uppgift och kontrollera den mot hamnens handelsbok.",
          intent: "Kunna bevisa vilken vagn som gick norrut, och under vems namn.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Tullskrivaren vid Ripa Grande sover över sina böcker, och han vaknar inte. Tre resor till Basel på ett halvår, alla med samma vagn och samma last: böcker, förtullade som kryddor. Alla tre är skrivna på ett namn som inte är Pietros och inte är Marios: A. Giovanni, för egen räkning. Du har det svart på vitt.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                spar("bernini"),
                spar("mal"),
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                { type: "flag", key: "europa.vagnens-namn", value: true },
                { type: "legacy", key: "giovanni-2:bevisade-vagnen" },
              ],
            },
            failure: {
              next: "staden",
              text: "Handelsboken är full av luckor, och den som skrev den visste vad han gjorde. Madame Kloak hittar dig vid hamnen före gryningen och lånar dig en uppgift till: vilket lager vagnen lastades vid. Hon säger att ni är kvitt senare.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                spar("bernini"),
                spar("mal"),
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                { type: "legacy", key: "giovanni-2:skuld-till-kloak" },
              ],
            },
          },
        },
        {
          id: "folja",
          label: "Be henne visa vägen till Bernini.",
          intent: "Spara tid, även om priset är okänt.",
          outcomes: {
            auto: {
              next: "staden",
              text: "”Det kostar”, säger hon, ”men inte pengar. Det kostar att du ber.” Du ber. Hon skrattar så att det ekar mellan husen, och visar dig vägen. Du vet inte om hon kommer att visa dig rätt nästa gång.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                spar("bernini"),
                spar("mal"),
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                { type: "legacy", key: "giovanni-2:bad-madame-kloak" },
              ],
            },
          },
        },
      ],
    },

    mario: {
      id: "mario",
      present: ["Mario Giovanni"],
      variants: [
        {
          when: [RIVALEN_FORE(4)],
          text: "Huset Giovanni ligger högre upp på samma kulle som Grundarnas, större och mörkare, utan grind. En knubbig tjänare i rött och svart bjuder in dig i Mario Giovannis namn. Mario är ung till utseendet, svarthårig, med svarta handskar. ”Ni är inte de första den här veckan som söker min kusin”, säger han roat. ”Det var en ung dam här i går kväll. Hon gick utan att säga sitt namn, vilket var oartigt, och utan att ta emot min gästfrihet, vilket var klokt.” Hans kusin Ambrogino är bortrest i affärer, i Basel, och jagar ryktena om Svarta klostret igen.",
        },
      ],
      text: "Huset Giovanni ligger högre upp på samma kulle som Grundarnas, större och mörkare. Det finns ingen grind. Flyglarna står ut som armar, och hela vägen fram till dörren känner du dig betraktad. Det är du. En knubbig, flintskallig tjänare i rött och svart livré bjuder in dig i sin herres namn: Mario Giovanni har väntat dig. Mario är ung till utseendet, svarthårig, slätrakad, med svarta handskar och kläder vars dyrhet syns i kvaliteten, inte i glansen. Han ber om ursäkt: hans kusin Ambrogino, vars plikt det är att ta emot släkt, är bortrest i affärer. Basel, säger han i förbigående. Jagar de där vilda ryktena om Svarta klostret igen.",
      choices: [
        {
          id: "lyssna",
          label: "Låt honom berätta om kusinen.",
          intent: "Höra vad han vill att du ska tro.",
          outcomes: {
            auto: {
              next: "mario-kartan",
              text: "Stackars Ambrogino är inte riktigt rätt i huvudet, anförtror han dig. Alltid mögliga gamla böcker, alltid resor till resta stenar och spöktorn, och nu i två månader detta Svarta kloster, tills nästa mani tar över. Det är en skam hur han försummar sina plikter mot familjen.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                spar("mal"),
              ],
            },
          },
        },
        {
          id: "se",
          label: "Se på honom med andra ögon medan han talar.",
          intent: "Förstå vad han verkligen vill.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "mario-kartan",
              text: "Han ljuger inte om kusinen. Han avskyr honom. Inte för det han söker, utan för att det är Ambrogino som kommer att få äran om han hittar det. Mario vill att någon annan stoppar honom, och han vill att det ser ut som en välgärning.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                spar("mal"),
                { type: "legacy", key: "giovanni-2:genomskadade-mario" },
              ],
            },
            failure: {
              next: "mario-kartan",
              text: "Hans aura är ett lugnt mörker du inte får grepp om. Han ler, som om han vet att du försöker.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                spar("mal"),
              ],
            },
          },
        },
      ],
    },
    "mario-kartan": {
      id: "mario-kartan",
      present: ["Mario Giovanni"],
      text: "Om du ville göra honom en tjänst, säger Mario, och resa norrut för att se efter stackars Ambrogino? Han skulle åka själv, men affärerna. Han har en karta över kusinens väg, och han betalar väl. En tjänare dyker upp med en pergamentrulle och en tung pung guld. Kartan är noggrann: vägen till ett kloster strax utanför Basel, värdshus där vårt slag kan sova säkert, banditnästen, och kyrkor och kloster som kan vara farliga för en resande vampyr. Den är mycket mer noggrann än historien om en galen kusin.",
      choices: [
        {
          id: "ta",
          label: "Ta kartan och guldet.",
          intent: "Få det du behöver för resan, och tänka på priset sedan.",
          outcomes: {
            auto: {
              next: "staden",
              text: "En annan tjänare viskar något i Marios öra, och han reser sig och ber om ursäkt: affärerna kallar. Dörren slår igen bakom dig med en duns som en gravsten. Pungen är tung. Den känns tyngre ju längre bort från huset du kommer, som om något i den inte vill följa med.",
              effects: [
                { type: "flag", key: "europa.karta", value: true },
                { type: "legacy", key: "giovanni-2:marios-mynt" },
              ],
            },
          },
        },
        {
          id: "tjanst",
          label: "Ta kartan, och säg att han får kräva en tjänst av dig i gengäld.",
          intent: "Få en snabb väg och färdigt skydd, och ge honom rätt att be om något senare.",
          binding: {
            confirm: "Lova honom en tjänst",
            witnesses: "Mario och hans tjänare hör löftet, och Mario vet när du väntas fram.",
          },
          outcomes: {
            auto: {
              next: "staden",
              text: "Mario ler för första gången som om han menade det. Han skriver in en tid i kartans hörn: när du bör vara i Basel, så att hans vänner där kan ta emot dig. Den tjänst han kommer att be om, säger han, är liten. Han kanske ber dig lämna kusinen åt familjen. Mer än så säger han inte.",
              effects: [
                { type: "flag", key: "europa.karta", value: true },
                { type: "flag", key: "europa.mario-tjanst", value: true },
                { type: "legacy", key: "giovanni-2:lovade-mario-en-tjanst" },
              ],
            },
          },
        },
        {
          id: "bara-kartan",
          label: "Ta kartan men lämna guldet.",
          intent: "Inte bli skyldig Giovanni något.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Mario lyfter ett ögonbryn. ”Som ni vill.” Han lägger tillbaka pungen själv, långsamt, som om han vägde något mer än guldet.",
              effects: [
                { type: "flag", key: "europa.karta", value: true },
                { type: "legacy", key: "giovanni-2:lamnade-marios-guld" },
              ],
            },
          },
        },
        {
          id: "neka",
          label: "Tacka nej till allt.",
          intent: "Inte bli någons hund, inte ens för en karta.",
          outcomes: {
            auto: {
              next: "staden",
              text: "”Synd”, säger Mario, och verkar mena det. Du står på den kalla gatan igen, men du vet vart kusinen har rest.",
              effects: [{ type: "legacy", key: "giovanni-2:nekade-mario" }],
            },
          },
        },
      ],
    },

    lucinda: {
      id: "lucinda",
      present: ["Lucinda"],
      text: "Rummet har ett ljus, en säng och ett handfat. Lucinda drar av sig klänningen utan att vänta och ställer sig i ljuset, och det är då du ser märkena: blåmärken i form av fingrar runt överarmarna och på halsen två ärr efter tänder som inte var skarpa nog att göra det fort. Hon ser var du tittar och vänder sig halvt bort. ”Det är inget”, säger hon. ”En kund som tycker om att bita.”",
      choices: [
        {
          id: "fraga",
          label: "Fråga vem kunden är, och säg att hon inte behöver svara.",
          intent: "Låta henne berätta om hon vill, utan att köpa det.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              text: "Hon sätter sig på sängkanten med klänningen i knät och berättar, länge och utan att se på dig. Han heter Bernini och sköter Giovannis lager vid floden. Han betalar för en natt och tar henne med våld, och när hon blöder dricker han det som en hund dricker ur en vattenpöl. Han har lovat att slå ihjäl henne om hon säger något. Hon säger det ändå, för att du frågade på rätt sätt. Sedan ber hon dig att inte göra något dumt, för det är hon som får betala för det.",
              effects: [
                { type: "flag", key: "europa.lucinda-berattade", value: true },
                { type: "legacy", key: "giovanni-2:horde-lucinda" },
              ],
            },
            failure: {
              next: "staden",
              text: "Hon skakar på huvudet och skrattar, för fort. Kunder har inga namn, säger hon. Du betalar för natten ändå, och hon sover med ryggen mot väggen.",
            },
          },
        },
        {
          id: "dricka",
          label: "Ta henne som Rom tar henne: betala, och dricka.",
          intent: "Mätta Hungern, och låtsas att hennes ärr inte angår dig.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Hon ligger stilla medan du dricker, med ansiktet mot väggen. Hon har lärt sig att ligga stilla. När du går lägger du pengarna på handfatet, och hon räknar dem innan dörren har stängts.",
              effects: [
                { type: "blood", amount: 3 },
                { type: "legacy", key: "giovanni-2:drack-av-lucinda" },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Lägg pengar på handfatet och gå.",
          intent: "Inte vara ännu en som tar något av henne i natt.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Hon ser på pengarna och sedan på dig, och för ett ögonblick ser hon nästan rädd ut, som om vänlighet var ett trick hon inte känner igen. ”Akta dig för lagret vid floden”, säger hon när du står i dörren. Mer säger hon inte.",
            },
          },
        },
      ],
    },
    bernini: {
      id: "bernini",
      present: ["Bernini"],
      text: "Giovannis lager är det enda i Rom där männen arbetar hela natten. Bernini står uppe på ett lass med lådor märkta med kryddornas namn och vrålar order. Han är kort men kraftig, svartskäggig med genomträngande blå ögon, i svart och rött och tungt beväpnad med både pistoler och klingor. Runt honom svettas och svär ett dussin karlar, och lådorna flyger så nära varandra att det borde gå åt skogen, men gör det aldrig. Han märker dig inte. Sedan märker han att din andedräkt inte ångar i den kalla luften, och han vet vad det betyder.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.lucinda-berattade" }],
          text: "Du vet vad han gör med Lucinda. Han vet inte att du vet. Han skrattar åt något en av karlarna säger, och du ser hans tänder: trubbiga, gula, en mans tänder som har lärt sig att bita.",
        },
      ],
      choices: [
        {
          id: "lova",
          label: "Låt honom förstå att du kan ge honom det han vill ha.",
          intent: "Köpa honom med det enda han längtar efter.",
          outcomes: {
            auto: {
              next: "bernini-skryt",
              text: "Han hittar ett skäl att komma ner till dig, och följer med dig bakom lagret. Han är en ghoul. Han har druckit av herrarnas blod i åratal och vet att han inte är av rätt släkt för att bli en av dem. Därför tror han att människoblod är vägen. Det är det han vill prata om.",
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga rakt ut om Basel och Ambrogino.",
          intent: "Inte leka med en tjänare.",
          outcomes: {
            auto: {
              next: "staden",
              text: "Hans ansikte stängs. Han kräver att du går, och när du inte gör det kliver halva arbetslaget fram med järnspett och krokar. Du går. Han ser efter dig hela vägen.",
              effects: [{ type: "legacy", key: "giovanni-2:stotte-bort-bernini" }],
            },
          },
        },
        {
          id: "dominate",
          label: "Se honom i ögonen och säg åt honom att berätta vart vagnen gick.",
          intent: "Få svaret nu, och ta risken att han minns att han gav det.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "disciplines.dominate"], difficulty: 8 },
          outcomes: {
            success: {
              next: "staden",
              text: "Han slutar mitt i en order. Ögonen blir tomma, och han säger det rakt ut: Basel, tre gånger, med böcker i lådor märkta som kryddor. Sedan blinkar han och fortsätter vråla åt karlarna, och han vet inte att han har sagt något.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:sparet-bernini-dominate" },
              ],
            },
            failure: {
              next: "staden",
              text: "Hans blick glider undan i sista stund, som en fisk under isen. Han ser på dig länge. Sedan drar han pistolen ur bältet och lägger den på lådan framför sig, med mynningen mot dig. Han har mött ert slag förut.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "blood", amount: -1 },
              ],
            },
          },
        },
        {
          id: "lucinda",
          label: "Säg Lucindas namn till honom, lågt, så att bara han hör.",
          intent: "Låta honom veta att någon vet, och se om han blir rädd eller farlig.",
          requires: [{ type: "flag", key: "europa.lucinda-berattade" }],
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "staden",
              text: "Han blir blek under skägget. Du säger inget mer; du behöver inte. Han svarar på dina frågor om vagnen och lådorna som en man svarar inför en domare, och när du går ser han efter dig tills du är utom synhåll. Han kommer inte att röra henne igen så länge han tror att du är i Rom.",
              effects: [{ type: "legacy", key: "giovanni-2:skramde-bernini" }],
            },
            failure: {
              next: "staden",
              text: "Han ler. ”Horor pratar”, säger han, ”och sedan slutar de prata.” Han säger det högt, så att karlarna hör, och de skrattar. Du har gjort det farligare för henne, inte för honom.",
              effects: [{ type: "flag", key: "europa.lucinda-utsatt", value: true }],
            },
          },
        },
      ],
    },
    "bernini-skryt": {
      id: "bernini-skryt",
      present: ["Bernini"],
      text: "Han räknar upp vad han har gjort för sin herre, som för att visa att han är värd det. Han har plågat män långsamt till döds, så att döden skulle bli plågsam nog för att göra dem till andar som kan tjäna. Han har värvat sina vänner som vakter till resorna norrut, och vetat att de skulle dödas. Han ser på dig för att få medhåll, och blir förvirrad när han inte får det. Om du förvandlar honom, säger han, får du allt han vet.",
      choices: [
        {
          id: "lova",
          label: "Lova honom förvandlingen.",
          intent: "Få spåret, och tänka på löftet sedan.",
          outcomes: {
            auto: {
              next: "bernini-svek",
              text: "Han berättar allt, ivrigt. Ambrogino lämnade Rom för knappt två veckor sedan, med böckerna i vagnen och fyra vakter, knappt nog för att klara resan. Målet är ett kloster i bergen ovanför Basel. Herren har med sig skrifter på kaldeiska som han vill ha översatta. Sedan tittar Bernini på dig och väntar.",
              effects: [
                spar("basel"),
                { type: "legacy", key: "giovanni-2:spar-klostret" },
                { type: "legacy", key: "giovanni-2:spar-ambrogino" },
                spar("mal"),
              ],
            },
          },
        },
        {
          id: "neka",
          label: "Säg att du aldrig skulle ge honom något.",
          intent: "Inte köpa något av en sådan man, inte ens med lögner.",
          outcomes: {
            auto: {
              next: "bernini-svek",
              text: "Hans ansikte rodnar, sedan vitnar det. Han skriker efter sina män.",
            },
          },
        },
      ],
    },
    "bernini-svek": {
      id: "bernini-svek",
      present: ["Bernini"],
      text: "Det här slutar illa, hur du än gör. Bernini vet nu vad du är och att du inte tänker ge honom det han vill, eller så har du lovat något du inte kan hålla. Hans män har järnspett och krokar och är ett dussin.",
      choices: [
        {
          id: "fly",
          label: "Fly innan det blir ett slagsmål på öppen gata.",
          intent: "Skydda Maskeraden, och dig själv.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              text: "Du är över en mur och borta innan någon hinner kasta ett spett. Bernini skriker efter dig att han ska hitta dig. Han kommer att försöka.",
              effects: [{ type: "legacy", key: "giovanni-2:bernini-lever" }],
            },
            failure: {
              next: "staden",
              text: "Ett spett träffar dig i ryggen innan du kommer undan, och någon har sett hur du klättrade upp för en mur ingen människa klättrar uppför. Det blir en historia på krogarna i morgon.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:bernini-lever" },
                { type: "legacy", key: "giovanni-2:syntes-vid-lagret" },
              ],
            },
          },
        },
        {
          id: "pistolen",
          label: "Dra pistolen och skjut i luften.",
          intent: "Skrämma arbetarna på flykt utan att döda någon.",
          requires: [{ type: "trait", ref: "abilities.firearms", min: 1 }],
          roll: { pool: ["attributes.dexterity", "abilities.firearms"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              text: "Smällen ekar mellan lagren och krutröken lägger sig som dimma. Arbetarna kastar sig ner. Du hinner ladda om innan någon reser sig, men då är du redan borta. Bernini skriker efter dig.",
              effects: [
                { type: "legacy", key: "giovanni-2:bernini-lever" },
                { type: "exposure", amount: 1 },
              ],
            },
            failure: {
              next: "staden",
              text: "Flintan slår gnistor men krutet tar inte. Det blir en lång sekund. Sedan springer du, och ett spett slår upp gnistor i stenen bredvid dig.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-2:bernini-lever" },
              ],
            },
          },
        },
        {
          id: "doda",
          label: "Döda honom, här och nu.",
          intent: "Göra slut på det han gör mot andra.",
          sin: { level: 4, act: "Dödade Bernini vid Giovannis lager." },
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 6 },
          outcomes: {
            success: {
              next: "staden",
              sin: { level: 4, act: "Dödade Bernini vid Giovannis lager." },
              text: "Det går fort. Han är stark för en människa och han är ingen människa längre, men han är inte du. Sedan har du en enda andning på dig innan arbetarna ser vad som hänt och kommer med det de har i händerna. Du hinner ut. Det gör inte ditt rykte i hamnen.",
              effects: [
                { type: "legacy", key: "giovanni-2:dodade-bernini" },
                {
                  type: "affected",
                  person: "Bernini",
                  key: "europa.bernini",
                  kind: "skada",
                  place: "lagret",
                  note: "En död faktor bakom Giovannis lager, och ett dussin arbetare som såg vem som gick därifrån.",
                },
              ],
            },
            failure: {
              next: "staden",
              sin: { level: 4, act: "Försökte döda Bernini vid Giovannis lager." },
              text: "Han är snabbare än du trodde och hans män är fler. Du tar dig därifrån med blod i munnen och utan honom. Han lever. Han vet hur du ser ut.",
              effects: [
                { type: "blood", amount: -2 },
                { type: "legacy", key: "giovanni-2:bernini-lever" },
                {
                  type: "affected",
                  person: "Bernini",
                  key: "europa.bernini",
                  kind: "skada",
                  place: "lagret",
                  note: "Bernini blöder i en gränd bakom lagret och kommer ihåg ditt ansikte.",
                },
              ],
            },
          },
        },
      ],
    },

    avresan: {
      id: "avresan",
      text: "En vagn skyddar mot solen, så att resan kan fortsätta om dagen, och den ger dem som sitter i den en sorts ställning på vägen. Den går att köpa, eller hyra med kusk. En stulen vagn känns igen på vapenskölden och drar till sig soldater. Vägen norrut går över Alperna, och det är februari.",
      variants: [
        {
          when: [{ type: "flag", key: "europa.toby" }],
          text: "Toby har hittat en vagn och en kusk som inte frågar varför herrskapet bara reser om natten. Han sitter på kuskbocken med pistolerna i bältet och tittar inte in. Vägen norrut går över Alperna, och det är februari.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "europa.lucinda-utsatt" }],
          text: "Natten innan du lämnar Rom hittar de en kvinna i floden nedanför lagret. Ingen frågar vem hon var. Du vet det.",
        },
      ],
      choices: [
        {
          id: "kartan",
          label: "Följ Marios karta.",
          intent: "Ta den väg någon redan har ritat, och se vart den leder.",
          requires: [{ type: "flag", key: "europa.karta" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Kartan är bättre än bra. Värdshusen den pekar ut har källare utan fönster och värdar som inte ser upp. Banditerna du skulle ha mött ligger på andra sidan berget. Det är som om någon ville att du skulle komma fram, och snabbt.",
              effects: [
                { type: "flag", key: "europa.akt1-slut", value: true },
                { type: "legacy", key: "giovanni-2:foljde-marios-karta" },
                // På värdshusen längs vägen finns det alltid någon som inte saknas.
                { type: "blood", amount: 4 },
                {
                  type: "move",
                  place: "basel",
                  reason: "travel",
                  note: "Du kom till Basel efter elva nätter på vägen, på värdshus som Marios karta pekade ut.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "egen",
          label: "Res den väg du själv väljer.",
          intent: "Inte gå i någon annans spår.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sover i kyrkogårdskryptor och en natt i en lada under hö, med en bonde som aldrig får veta hur nära han var. Du dricker nästan ingenting på hela vägen; det är priset för att ingen vet var du är. Över passet går du till fots. I Como köper du en täckt vagn av en änka som inte frågar varför, och anställer en kusk som är för gammal för att vara nyfiken. Resten av vägen till Basel reser du som herrskap, med luckorna stängda om dagen.",
              effects: [
                { type: "flag", key: "europa.akt1-slut", value: true },
                { type: "legacy", key: "giovanni-2:egen-vag-norrut" },
                {
                  type: "move",
                  place: "basel",
                  reason: "travel",
                  note: "Du kom till Basel efter fjorton nätter på vägen, på din egen väg över bergen.",
                },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
