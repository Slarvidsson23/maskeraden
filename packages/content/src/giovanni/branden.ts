/**
 * Giovannikrönikan, del II, akt III: Gnistan, slutet (G9). 1–2 september 1666. Hittebarnen drivs till bukt,
 * Justitiarien förhör Gillespi, prinsen återvänder, och Mallotte har läst Sargonfragmentet och blivit eld. Marianna
 * klyver honom med ett svärd genom en Maelström, och sedan brinner huset, och sedan London. Det fasta slutet:
 * fragmentet brinner, vem som än håller det. Rollen kan försöka släcka elden i Mallottes hus; om hon lyckas börjar
 * branden ändå samma natt, i ett bageri på Pudding Lane. Häxjägaren hittar nya syndare i röken, och Rose har inte
 * glömt honom.
 *
 * Del II slutar här. Arvet skrivs med prefixet giovanni-2: och förseglas.
 */
import type { Effect, Story } from "../../../rules-engine/src/index.ts";

const endOfPart = (extra: readonly Effect[]): Effect[] => [
  ...extra,
  { type: "flag", key: "europa.del2-slut", value: true },
  { type: "legacy", key: "giovanni-2:del-ii-slut" },
  { type: "legacy_seal", part: 2 },
  { type: "release" },
];

export const BRANDEN: Story = {
  id: "branden",
  version: 1,
  era: "1666",
  locked: true,
  title: "Branden",
  teaser: "Första september. Någon har läst det som inte skulle läsas.",
  type: "personal",
  register: "private",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.akt3-finalen" },
    { type: "flag", key: "europa.del2-slut", value: false },
  ],
  entry: "hittebarnen",
  nodes: {
    hittebarnen: {
      id: "hittebarnen",
      present: ["Violetta", "Geoffrey Leigh", "Catherine", "Tobias Leveler"],
      text: "Violetta lyssnar på allt och har en aning om vad som pågår, vilket Valerius inte verkar ha. Hennes polerade yta har spruckit lite. Hon låter hämta de två Hittebarnen som är kvar. Tobias barrikaderar sig i Ludgates slum och har grannarna att hålla honom gömd, men mot en jägare som Geoffrey Leigh är det bara en fråga om tid. Leigh föredrar en rak jakt som den här framför allt det konstiga de senaste nätterna, säger han. Catherine ger upp så fort de tas och blir helt undergiven. Hon är mer rädd för vad Gangrel ska göra med henne än för skarabéer. Ja, de tjänade en viss herr Gillespi. Han skickade henne och Tobias att spionera på dig, medan Snee följde ett tvivelaktigt spår i Whitechapel. Sedan dess har de inte sett honom. De kryper ihop och väntar på Justitiariens dom.",
      variants: [
        {
          when: [{ type: "flag", key: "europa.skarabe" }],
          text: "Du berättar för Violetta om ruinerna, om Snee och om skarabén som kröp ur hans skalle. Hennes polerade yta spricker. Hon låter hämta de två Hittebarnen som är kvar. Geoffrey Leigh hittar Tobias i Ludgates slum fortare än någon av grannarna hinner ljuga för honom. Catherine ger upp så fort hon tas. När hon får höra hur Snee dog blir hon alldeles tyst, och sedan berättar hon allt hon vet: de tjänade herr Gillespi, som visste vad de gjort mot Gangrelflickan och höll det över dem. Snee följde ett spår i Whitechapel. Sedan kom han inte tillbaka. De kryper ihop och väntar på Justitiariens dom.",
        },
      ],
      choices: [
        {
          id: "nad",
          label: "Be Violetta ge dem en natts försprång, om de hjälper dig.",
          intent: "Ge dem en chans, och få något för det.",
          outcomes: {
            auto: {
              next: "gillespi",
              text: "Violetta ser på dig länge och säger ja. En natts försprång, och de svarar på dina frågor först. De vet inte mycket mer. Men de kommer att minnas vem som bad för dem.",
              effects: [{ type: "legacy", key: "giovanni-2:bad-for-hittebarnen" }],
            },
          },
        },
        {
          id: "gangrel",
          label: "Låt Gangrel göra upp med dem.",
          intent: "Låta dem som har förlorat ett barn få sin rätt.",
          outcomes: {
            auto: {
              next: "gillespi",
              text: "Violetta nickar och lämnar dem till Leigh, som lämnar dem till sina egna. Du hör aldrig vad som hände dem, och du frågar inte.",
              effects: [{ type: "legacy", key: "giovanni-2:lamnade-hittebarnen-till-gangrel" }],
            },
          },
        },
      ],
    },
    gillespi: {
      id: "gillespi",
      present: ["Violetta", "Gillespi"],
      text: "Violetta kallar till sig Gillespi och ger honom inget utrymme. Varför trodde Giovanni att de kunde ta något så farligt som det här manuskriptet till London? Förstod de inte att det skulle finnas andra intresserade? Och vad är egentligen den ständigt gåtfulla monsignore Ambroginos intresse i allt detta? Hon ställer frågorna i ett rasande tempo och njuter av det. Hon är i dina tankar hela tiden, om du låter henne, och tar emot förslag.",
      choices: [
        {
          id: "bud",
          label: "Lägg till ett eget bud till Ambrogino.",
          intent: "Låta honom veta att du inte ger upp.",
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Gillespi lovar att bära buden: Ambrogino ska omedelbart upphöra med allt på de brittiska öarna, och ditt eget. Han stammar och undviker. Till slut brister han: det här är trakasserier, och Augustus Giovannis klan kommer inte att tåla det. Invaderar ni våra affärer blir det krig! Violetta tackar honom för hans samarbete och låter honom gå. Efteråt berättar hon vad hon läste i honom medan han talade. Han vet inte hur Ambrogino ser ut; han fick sina order genom en mellanhand som försvunnit. Manuskriptet var en del av Cappadocius samling och ska låsa upp livets och dödens hemligheter. Han har hört orden ”Sargonfragmentet”. Mördaren har rubbat Ambroginos urverk. Och Gillespi kände igen ditt ansikte. Det finns på en gobeläng i Giovannis gravvalv, och gobelängen är fyra hundra år äldre än din förvandling.",
              effects: [
                { type: "legacy", key: "giovanni-2:skickade-bud-till-ambrogino" },
                { type: "legacy", key: "giovanni-2:ansiktet-pa-gobelangen" },
              ],
            },
          },
        },
        {
          id: "tyst",
          label: "Låt henne sköta det.",
          intent: "Se någon annan få svettas för en gångs skull.",
          outcomes: {
            auto: {
              next: "prinsen",
              text: "Gillespi stammar och undviker, och brister till slut: det blir krig om ni invaderar Giovannis affärer! Violetta tackar och låter honom gå. Efteråt berättar hon vad hon läste i honom: han har aldrig sett Ambrogino, manuskriptet ska låsa upp livets och dödens hemligheter, och något kallas Sargonfragmentet. Och han kände igen ditt ansikte från en gobeläng i Giovannis gravvalv, fyra hundra år äldre än din förvandling. Han vet inte vad den betyder. Han är rädd för dig.",
              effects: [{ type: "legacy", key: "giovanni-2:ansiktet-pa-gobelangen" }],
            },
          },
        },
      ],
    },
    prinsen: {
      id: "prinsen",
      present: ["Prins Mithras"],
      text: "Mithras kommer tillbaka tidigt på kvällen och kallar dig till sig utan formaliteter. Det har varit hot mot Maskeraden över hela staden, mord, mordbrand och plundring, och han har tillbringat natten med att släcka dem. Han sov i en lada. Han är på dåligt humör, men säger med viss tillfredsställelse att ”de två mumierna”, hertigparet Amber, inte kommer att synas på hans banketter på ett tag. Åtgärder vidtas mot Setiternas näste. Han har skickat folk för att vaka över kung Karl. Sedan blir det tyst en stund, och han ser för första gången trött ut, en soldat som burit ett ansvar längre än England funnits.",
      choices: [
        {
          id: "fraga",
          label: "Fråga honom vad Camarillan är värd, för honom.",
          intent: "Förstå mannen som håller staden.",
          outcomes: {
            auto: {
              next: "uppstigningen",
              text: "Han svarar ärligt, kort. Ett verktyg, säger han, men ett bättre verktyg än de andra som finns. Han har sett vad som händer när det inte finns något alls. Sedan ber han dig fortsätta med Justitiarien. Hon vill undersöka Mallottes hus.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "legacy", key: "giovanni-2:talade-med-mithras" },
              ],
            },
          },
        },
        {
          id: "ga",
          label: "Låt honom vara.",
          intent: "Inte ta en trött mans tid.",
          outcomes: {
            auto: {
              next: "uppstigningen",
              text: "Han ber dig fortsätta med Justitiarien. Hon vill undersöka Mallottes hus.",
            },
          },
        },
      ],
    },
    uppstigningen: {
      id: "uppstigningen",
      present: ["Violetta", "Andre Mallotte"],
      text: "Violetta följer med, men inte Leigh. Hennes ghoul Gerard och Joseph Gaiman har vaktat huset och sett inget ovanligt. Violetta börjar söka igenom arbetsrummet. Då dånar väggarna av en mumlande, obegriplig sång, kaldeiska, från alla håll och inget. Det blir plötsligt mycket hett. En hemlig dörr exploderar utåt i en kaskad av orange eld, och där står Andre Mallotte och ler med huggtänderna. Han har tänt eld på sig själv och blivit något annat. Lågor i alla färger sprakar ur hans hud, färgen flagnar på väggarna och ditt döda kött stelnar som torr ved i hettan. ”Ni trodde att jag var den tyste lärde mannen”, säger han, ”hånad av Isaks sammansvärjning, jagad av Grundarna, prinsens knähund. Ambrogino, den där dåren som lekte med de döda, visste inte ens vad han hade. Den här Tremeren ska visa honom vad verklig magi är!” Violetta slår till med hela kraften i sin närvaro. Den biter inte på honom.",
      choices: [
        {
          id: "sla",
          label: "Slå till, med allt du har.",
          intent: "Stoppa honom innan staden brinner.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 9 },
          outcomes: {
            success: {
              next: "marianna",
              text: "Du träffar, och elden biter dig tillbaka. Hans kött flagnar och skelettet syns, men han står kvar och kacklar som ett levande bål. Det är inte blod som driver honom längre.",
              effects: [
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-2:slog-mallotte" },
              ],
            },
            failure: {
              next: "marianna",
              text: "Hettan gör allt du gör för långsamt. Ett eldklot går förbi dig och förintar en bokhylla. Du tar dig bakom en pelare med svedd hud.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "svepningen",
          label: "Svep Japheths svepning om dig och gå rakt in i hettan.",
          intent: "Använda det du har burit i två sekler.",
          requires: [{ type: "item", key: "svepningen" }],
          outcomes: {
            auto: {
              next: "marianna",
              text: "Tyget har inte gjort något på två hundra år. Nu gör det det. Elden når dig inte riktigt, som om den måste gå en omväg runt dig. Du kommer närmare honom än någon annan. Svepningen svedjas i kanterna.",
              effects: [
                { type: "item", key: "svepningen", state: "active", wear: 2 },
                { type: "legacy", key: "giovanni-2:svepningen-vaknade" },
              ],
            },
          },
        },
        {
          id: "skydda",
          label: "Dra Violetta och Gaiman bakom dig, bort från elden.",
          intent: "Rädda dem som inte kan slå tillbaka.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "marianna",
              text: "Ni är vid dörren när ett eldklot förintar platsen där Gaiman stod. Violetta ser på dig, och för en gångs skull ler hon inte.",
              effects: [{ type: "legacy", key: "giovanni-2:raddade-gaiman" }],
            },
            failure: {
              next: "marianna",
              text: "Du får ut Violetta. Gaiman tar sig ut själv, med brinnande rock. Det går bra, nästan.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    marianna: {
      id: "marianna",
      present: ["Marianna", "Andre Mallotte"],
      text: "Mallotte lyfter händerna för ett väldigt motslag. Elden kring honom blir en låg, kungsblå flamma, och i den finns ansikten, kanske andar, kanske något värre. Det är som Maelströmmen i trädgården för två hundra år sedan. Och mitt i rummet står Marianna, i en kappa och ett par skor du känner igen. Elden biter knappt på henne. Hon tar sats mot honom, och den flammande Maelströmmen delar sig för henne och sluter sig långsamt efter henne.",
      choices: [
        {
          id: "folja",
          label: "Följ i hennes kölvatten, genom elden.",
          intent: "Inte låta henne ta det här ensam.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "elden",
              text: "Du är bakom henne när gången sluter sig. Hon höjer svärdet i en österländsk fäktställning och för det nedåt genom hans huvud, och du slår i samma stund. Han klyvs rent i två delar. Inne i skallen ligger en skarabé, också kluven, som kokar bort till vitt slem. Hans inferno blir en vanlig, mycket het eld.",
              effects: [{ type: "legacy", key: "giovanni-2:foljde-marianna-genom-elden" }],
            },
            failure: {
              next: "elden",
              text: "Gången sluter sig om dig och elden tar dig. Genom lågorna ser du henne höja svärdet och klyva honom i två delar. Inne i skallen ligger en kluven skarabé som kokar bort. Hans inferno blir en vanlig, mycket het eld, och du tar dig ut ur den.",
              effects: [{ type: "blood", amount: -3 }],
            },
          },
        },
        {
          id: "se",
          label: "Stanna och se.",
          intent: "Inte gå in i en eld du inte förstår.",
          outcomes: {
            auto: {
              next: "elden",
              text: "Hon höjer svärdet i en österländsk fäktställning och för det rakt nedåt genom hans huvud. Han klyvs rent i två delar och faller med två tunga dunsar. Inne i skallen ligger en kluven skarabé som kokar bort till vitt slem. Hans inferno blir en vanlig, mycket het eld.",
            },
          },
        },
      ],
    },
    elden: {
      id: "elden",
      text: "Alla papper i arbetsrummet tog eld under de första sekunderna, och med dem fragmenten, vad Mallotte än hade kvar av dem. Violetta ropar att ni ska samlas på säkert avstånd. Huset brinner. Det står nära bara ett annat hus, och grannarna börjar titta ut genom fönstren. Det blåser från öster.",
      choices: [
        {
          id: "slacka",
          label: "Väck grannarna och släck elden.",
          intent: "Inte låta det här bli mer än ett hus.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "pudding-lane",
              text: "Hinkar, våta filtar och ett fyrtiotal grannar som du ger order som en kapten. Det tar resten av natten, men huset faller in i sig självt och grannhuset står kvar. Du har ändrat något. Du vet inte vad.",
              effects: [{ type: "legacy", key: "giovanni-2:slackte-mallottes-hus" }],
            },
            failure: {
              next: "pudding-lane",
              text: "Ni är för få och elden för het. Grannhuset tar eld, och sedan nästa. Men vinden vänder, och mot morgonen har det slocknat av sig självt, tre hus senare. Nästan.",
              effects: [{ type: "legacy", key: "giovanni-2:forsokte-slacka" }],
            },
          },
        },
        {
          id: "brinna",
          label: "Låt det brinna. Det som fanns där inne ska inte finnas.",
          intent: "Se till att ingen annan läser det Mallotte läste.",
          outcomes: {
            auto: {
              next: "branden",
              text: "Du ser på medan elden går över till grannhuset, och sedan till nästa. Vinden från öster tar den. Det är natten mellan första och andra september, och London är byggt av trä.",
              effects: [{ type: "legacy", key: "giovanni-2:lat-mallottes-hus-brinna" }],
            },
          },
        },
      ],
    },
    "pudding-lane": {
      id: "pudding-lane",
      text: "Samma natt, i ett litet bageri på Pudding Lane, strax norr om fiskmarknaden vid Billingsgate, glömmer en bagare som heter Thomas Farriner att släcka sin ugn. Hans hus fattar eld och sedan värdshuset Stjärnan intill. En stark östlig vind tar det därifrån. Borgmästaren väcks, ser på elden och säger att den är för liten att bry sig om, och går och lägger sig igen.",
      choices: [
        {
          id: "vidare",
          label: "Se röken stiga över staden.",
          intent: "Förstå att vissa saker brinner ändå.",
          outcomes: { auto: { next: "branden" } },
        },
      ],
    },
    branden: {
      id: "branden",
      text: "På morgonen brinner större delen av norra London. Elden når Thames Street med lagren fulla av olja, talg, beck och sprit. Andra dagen står södra sidan i lågor, och Sankt Pauls katedral brinner; smält bly rinner nedför gatan. Den tredje dagen är elden nära London Bridge. Hus rivs för att skapa brandgator, men elden bryter igenom stadsmuren vid Ludgate. Mithras ser till att kung Karl själv hjälper till, och folket samlas. Till slut lägger sig vinden. Hundratusen människor har blivit hemlösa, och många av vårt slag. Fyra femtedelar av staden innanför murarna är borta. Bara ett fåtal har dött, som genom ett under. Men doktor Hopkins har hittat sin nya inkomst. Han och en pöbel på tre hundra drar genom staden och avslöjar ”de sataniska skyldiga” bakom elden. Den första natten hänger eller bränner de tjugotre människor.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.rose-ensam" }],
          text: "Den andra natten ser du Rose på andra sidan en brinnande gata. Hon kom ut ur Mallottes hus på egen hand. Hon ser dig, och hon vänder sig bort. Hon minns vem som gick.",
        },
      ],
      variants: [
        {
          when: [{ type: "flag", key: "europa.rose" }],
          text: "På morgonen brinner större delen av norra London. Andra dagen brinner Sankt Pauls, och smält bly rinner nedför gatan. Elden bryter igenom muren vid Ludgate. Mithras ser till att kung Karl själv hjälper till, och till slut lägger sig vinden. Hundratusen är hemlösa. Doktor Hopkins har hittat sin nya inkomst: han och en pöbel på tre hundra hänger och bränner ”de sataniska skyldiga” bakom elden, tjugotre den första natten. Och Rose är borta. Du vet vart hon har gått. Hon skuggar pöbeln och väntar på ett tillfälle.",
        },
      ],
      choices: [
        {
          id: "hjalpa-rose",
          label: "Håll kvar Hopkins medan Rose talar.",
          intent:
            "Ge henne tid att kräva att han säger vad han gjorde, och låta henne välja vad som händer sedan.",
          requires: [{ type: "flag", key: "europa.rose" }],
          risk: "Det hon gör sedan är hennes beslut, och ditt ansvar.",
          outcomes: {
            auto: {
              next: "ludgate",
              text: "Prinsen har inget mer bruk för Hopkins och skyddar honom inte längre. Du får honom ensam i en gränd där elden just har passerat, och håller honom där. Rose säger hans namn och sin fars, och han vet till slut vem hon är. Han säger vad han gjorde. Hon står länge och ser på honom.",
              effects: [{ type: "flag", key: "europa.hopkins-bekande", value: true }],
            },
          },
        },
        {
          id: "lista",
          label: "Hjälp Rose att föra bort dem som pöbeln har märkt, innan de hittar dem.",
          intent: "Rädda de levande på listan, i stället för att straffa mannen som skrev den.",
          requires: [{ type: "flag", key: "europa.rose" }],
          roll: { pool: ["attributes.wits", "abilities.streetwise"], difficulty: 8 },
          outcomes: {
            success: {
              next: "ludgate",
              text: "Rose väljer det första namnet: en barnmorska på Fleet Street. Ni hinner fram till henne, och till fyra till på listan, innan pöbeln kommer till deras dörrar. Ni för dem över floden i en båt som Rose vet var den ligger.",
              effects: [
                { type: "legacy", key: "giovanni-2:raddade-de-markta" },
                {
                  type: "affected",
                  person: "De märkta på Ludgate",
                  key: "europa.listan",
                  kind: "hjalp",
                  place: "strand",
                  note: "Fem människor som pöbeln hade märkt som skyldiga till branden fördes över floden innan pöbeln kom.",
                },
              ],
            },
            failure: {
              next: "ludgate",
              text: "Ni hinner till barnmorskan på Fleet Street. Hon kommer ut. Ni hinner inte till nästa. Senare berättar ett vittne vilket namn ni gick förbi, och Rose skriver upp det.",
              effects: [
                { type: "legacy", key: "giovanni-2:raddade-en-ur-pobeln" },
                {
                  type: "affected",
                  person: "De märkta på Ludgate",
                  key: "europa.listan",
                  kind: "hjalp",
                  place: "strand",
                  note: "En barnmorska på Fleet Street fördes undan innan pöbeln kom. De andra på listan hann ingen fram till.",
                },
              ],
            },
          },
        },
        {
          id: "hindra",
          label: "Hindra Rose, och ge henne något annat att göra med vreden.",
          intent: "Inte låta henne börja sitt nya liv med ett mord, och inte lämna henne tomhänt.",
          requires: [{ type: "flag", key: "europa.rose" }],
          outcomes: {
            auto: {
              next: "ludgate",
              text: "Du hittar henne på ett tak ovanför pöbeln. Du erbjuder henne ett hus på andra sidan floden, åt dem som pöbeln jagar, och att hon får hålla det. Hon slåss mot dig först, och sedan slutar hon. ”Han kommer att göra det igen”, säger hon. Han gör det. Men inte i natt, och inte genom henne.",
              effects: [
                { type: "flag", key: "europa.rose-huset", value: true },
                { type: "legacy", key: "giovanni-2:hindrade-rose" },
              ],
            },
          },
        },
        {
          id: "pobeln",
          label: "Skingra pöbeln innan den hittar fler att hänga.",
          intent: "Skydda dem som ingen annan skyddar.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Ett rykte här, en skräck där, en fackla som slocknar av sig själv. Pöbeln splittras, och den natten hängs ingen. Hopkins står ensam på ett torg och förstår inte vart alla tog vägen.",
              effects: [{ type: "legacy", key: "giovanni-2:skingrade-hopkins-pobel" }],
            },
            failure: {
              next: "slutet",
              text: "De är för många och för rädda. Du räddar en kvinna ur deras händer, en enda, och ser resten ske.",
              effects: [{ type: "legacy", key: "giovanni-2:raddade-en-ur-pobeln" }],
            },
          },
        },
        {
          id: "lata",
          label: "Låt staden brinna färdigt, och se.",
          intent: "Inte lägga dig i det som är människornas.",
          outcomes: { auto: { next: "slutet" } },
        },
      ],
    },
    ludgate: {
      id: "ludgate",
      present: ["Rose"],
      text: "Röken ligger kvar över Ludgate. Rose står vid en vagn där någon har lagt namnen på de saknade under en sten. Hon kände tre av dem före pesten. Hon ser på dig, och det är hennes beslut nu, inte ditt.",
      variants: [
        {
          when: [{ type: "flag", key: "europa.hopkins-bekande" }],
          text: "Hopkins sitter på kullerstenen i gränden med ryggen mot en sotig vägg. Han har sagt allt. Rose står över honom. Det är hennes beslut nu, inte ditt, och du har hållit honom kvar så att hon kan fatta det.",
        },
      ],
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-2:slackte-mallottes-hus" }],
          text: "Längre ner på gatan står huset bredvid Mallottes kvar, svart om knutarna men helt. Grannarna du väckte sitter på trappan och delar en brödkaka. En av dem känner igen dig och lyfter handen.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:forsokte-slacka" }],
          text: "Längre ner på gatan finns bara skorstenen kvar av huset bredvid Mallottes. Grannarna du väckte kom ut levande. De står vid ruinerna och letar efter något i askan, och en av dem ser på dig som om du lovade mer än du kunde.",
        },
        {
          when: [{ type: "flag", key: "europa.rose-nyckel" }],
          text: "Sadelmakarens hus brann den andra natten. Hans hustru står vid vagnen och säger att flickan med nyckeln var den som väckte dem, och att hon gick mot Fleet Street efteråt.",
        },
        {
          when: [{ type: "flag", key: "europa.rose-lofte" }],
          text: "Barnmorskan från Fleet Street står bredvid Rose. Rose höll sitt löfte först. Nu ser hon på dig och väntar på att du ska hålla ditt.",
        },
        {
          when: [{ type: "flag", key: "europa.rose-huset" }],
          text: "Rose har redan börjat tänka på huset på andra sidan floden. Hon räknar på fingrarna hur många det rymmer.",
        },
        {
          when: [{ type: "flag", key: "europa.rose-drack" }],
          text: "Hon vänder sig mot dig innan hon bestämmer sig, och du vet varför. Det sitter en klunk av ditt blod i henne.",
        },
      ],
      choices: [
        {
          id: "lat-henne",
          label: "Låt Rose välja.",
          intent: "Respektera att det är hennes far, hennes stad och hennes vrede.",
          outcomes: {
            auto: {
              next: "slutet",
              text: "Hon väljer länge. Sedan går hon därifrån, och Hopkins lever, om han lever. Det som har hänt honom i natt har hänt honom inför vittnen. Rose stannar vid vagnen med namnen och lägger dit ett till: sin fars. Hon tackar dig inte. Hon säger att hon kommer att hålla huset på andra sidan floden, om du har ett, och att hon vill att du kommer dit ibland.",
              effects: [
                { type: "legacy", key: "giovanni-2:rose-valde-sjalv" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose-valet",
                  kind: "mote",
                  place: "strand",
                  note: "Rose fick välja själv vad som skulle hända med häxjägaren, efter branden på Ludgate.",
                },
              ],
            },
          },
        },
        {
          id: "hamnden",
          label: "Säg till henne att han förtjänar det.",
          intent: "Ge henne lov, och bära det med henne.",
          requires: [{ type: "flag", key: "europa.hopkins-bekande" }],
          sin: { level: 3, act: "Hjälpte Rose att döda häxjägaren Hopkins i röken efter branden." },
          outcomes: {
            auto: {
              next: "slutet",
              sin: { level: 3, act: "Hjälpte Rose att döda häxjägaren Hopkins i röken efter branden." },
              text: "Hon gör det fort. Efteråt gråter hon inte. Hon tar din hand. Hon kommer att vara din vän så länge hon finns, och hon kommer att minnas att du sa att det var rätt.",
              effects: [
                { type: "legacy", key: "giovanni-2:hjalpte-rose-med-hamnden" },
                {
                  type: "affected",
                  person: "Dr Hopkins",
                  key: "europa.hopkins",
                  kind: "skada",
                  place: "strand",
                  note: "Häxjägargeneralen hittades i en gränd där elden just passerat, och pöbeln skingrades utan honom.",
                },
              ],
            },
          },
        },
        {
          id: "ta-henne",
          label: "Ta Rose därifrån innan hon hinner välja.",
          intent: "Skona henne från ett beslut hon kommer att bära, och ta det ifrån henne.",
          outcomes: {
            auto: {
              next: "slutet",
              text: "Du tar hennes arm och går, och hon låter dig, de första stegen. Sedan sliter hon sig. Hon säger att du inte hade rätt. Hon säger också, efter en stund, att hon inte vet vad hon hade gjort. Hopkins lever. Det var inte hennes val, och det kommer hon att minnas.",
              effects: [
                { type: "legacy", key: "giovanni-2:tog-rose-fran-ludgate" },
                {
                  type: "affected",
                  person: "Rose",
                  key: "europa.rose-valet",
                  kind: "mote",
                  place: "strand",
                  note: "Rose fördes bort från Ludgate innan hon hann välja vad som skulle hända med häxjägaren.",
                },
              ],
            },
          },
        },
        {
          id: "fortitude",
          label: "Gå in i elden efter listan Rose tappade.",
          intent: "Låta kroppen bära det som ingen människa bär.",
          requires: [{ type: "trait", ref: "disciplines.fortitude", min: 1 }],
          roll: { pool: ["attributes.stamina", "disciplines.fortitude"], difficulty: 8 },
          outcomes: {
            success: {
              next: "slutet",
              text: "Elden äter rocken av dig och huden under den, men inte mer. Du kommer ut med listan i handen, svart i kanterna men läsbar. Rose tar den utan ett ord och läser det första namnet högt.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:branden-ludgate-fortitude" },
              ],
            },
            failure: {
              next: "slutet",
              text: "Elden tar dig som den tar trä. Du kommer ut, men utan listan, och med händer som inte kommer att se ut som händer på en vecka. Rose läser namnen ur minnet i stället. Hon minns inte alla.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "blood", amount: -3 },
              ],
            },
          },
        },
      ],
    },
    slutet: {
      id: "slutet",
      present: ["Marianna"],
      text: "Varken Jocalo eller Ambrogino syns till igen. Det står snart klart att ingen av dem är kvar i staden. Fragmentet brann, vem som än höll det. Grundarna fick det inte. Ambrogino fick det inte heller. Det är ett slags oavgjort, och det kostade en stad. Marianna hittar dig när röken har lagt sig. Hon varnar dig för att binda dig för hårt vid någon, Grundarna eller Sabbat. Hon tror att fragmenten som är kvar hos Ambrogino är delar av något större, som har med ditt öde att göra, och med hennes. Durga Syn hjälpte henne förstå kappan och skorna, för tio år sedan: de är nekromantiska och vaknar bara i en Maelström som rör de levandes värld. Hon tror att Cappadocius själ fortfarande vandrar i någon form. När hon säger hans namn ser hennes ögon ut som hans.",
      notices: [
        {
          when: [{ type: "legacy", key: "giovanni-2:rose-valde-sjalv" }],
          text: "Marianna såg Rose vid vagnen med namnen. Hon säger att det var första gången hon såg någon av vårt slag låta någon annan bestämma. Hon vill veta om du gör så med henne också.",
        },
        {
          when: [{ type: "legacy", key: "giovanni-2:hjalpte-rose-med-hamnden" }],
          text: "Marianna såg vad som hände i gränden. Hon säger ingenting om det, men hon står ett steg längre bort än förut.",
        },
      ],
      choices: [
        {
          id: "van",
          label: "Lova henne vänskap.",
          intent: "Ha någon kvar som var där den våren.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon tackar dig och går till en väntande vagn. Kusken är en tyst, rödhårig kvinna i grå kappa. Staden brinner ut bakom dig, och nästa gång du ser London är den byggd av sten.",
              effects: endOfPart([{ type: "legacy", key: "giovanni-2:marianna-van" }]),
            },
          },
        },
        {
          id: "pakt",
          label: "Säg att ni går var för sig, men inte mot varandra.",
          intent: "Hålla dörren öppen utan att gå igenom den.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar och försvinner ur sikte som om hon aldrig stått där. Staden brinner ut bakom dig, och nästa gång du ser London är den byggd av sten.",
              effects: endOfPart([{ type: "legacy", key: "giovanni-2:marianna-pakt" }]),
            },
          },
        },
        {
          id: "krav",
          label: "Kräv att få veta allt hon vet.",
          intent: "Inte låta fler hemligheter gå förbi dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ser sorgset på dig och bleknar bort mitt framför dina ögon. Staden brinner ut bakom dig, och nästa gång du ser London är den byggd av sten.",
              effects: endOfPart([{ type: "legacy", key: "giovanni-2:marianna-gick" }]),
            },
          },
        },
      ],
    },
  },
};
