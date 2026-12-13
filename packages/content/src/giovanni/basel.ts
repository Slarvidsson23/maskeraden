/**
 * Giovannikrönikan, del II, akt II: vägen till Svarta klostret (G9). Basel vid Rhen, där häxbålen svalnade för
 * fyra år sedan och bara tolv vampyrer finns kvar: bokhandlaren Dieter Frankel, prinsen Manfred von Schorr på
 * Svarta tuppen, en by där två kvinnor bränns och en främling i svart kappa ser på, rävjakten på vägen och
 * ankomsten till klostret, där Lady Meridie de Chancie väntar på trappan.
 *
 * Texten är skriven på nytt nära boken. Häxbränningen berättas utan detaljer om kropparna.
 */
import type { Story } from "../../../rules-engine/src/index.ts";

const ejVarit = (key: string) => ({ type: "flag" as const, key: `europa.b-${key}`, value: false });
const varit = (key: string) => ({ type: "flag" as const, key: `europa.b-${key}`, value: true });

export const VAGEN_TILL_KLOSTRET: Story = {
  id: "vagen-till-klostret",
  version: 1,
  era: "1666",
  locked: true,
  title: "Vägen till Svarta klostret",
  teaser: "Basel, en by med bål på torget och en väg upp i Jurabergen där vargarna hörs.",
  type: "personal",
  register: "private",
  area: "jura",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "europa.akt1-slut" },
    { type: "flag", key: "europa.akt2-ankomst", value: false },
  ],
  entry: "basel",
  nodes: {
    basel: {
      id: "basel",
      text: "Basel ligger där Frankrike och de tyska länderna möts, med Rhen rakt genom staden och Jurabergen som ett staket runt den. Kullersten, korsvirkeshus, lyktor här och där; de rika har lyktbärare som går före dem. Staden tillverkar strumpor, sidenband, tobak och snus, och den har ett universitet där Erasmus undervisade. Den har också bränt fler häxor än de flesta. En gång brände man en tupp som hade värpt ett ägg, eftersom sådana ägg kläcker basilisker. Häxbålen svalnade för fyra år sedan. Det övernaturliga har flytt eller brunnit, och det finns bara tolv av ditt slag kvar här.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.mario-tjanst" }],
          text: "En man i rött och svart väntar vid stadsporten, på minuten när Marios karta sa att du skulle komma. Han har ett rum åt dig och ett meddelande: Mario minns tjänsten.",
        },
        {
          when: [{ type: "flag", key: "europa.vagnens-namn" }],
          text: "Du har avskriften ur handelsboken i fickan: tre resor hit, alla på A. Giovanni för egen räkning. Om någon här har sett den vagnen kan du visa dem vems den var.",
        },
      ],
      choices: [
        {
          id: "bokhandeln",
          label: "Fråga efter bokhandlare och antikvitetshandlare.",
          intent: "Ta reda på om Ambrogino har sökt hjälp här.",
          requires: [ejVarit("dieter")],
          outcomes: { auto: { next: "dieter", effects: [varit("dieter")] } },
        },
        {
          id: "tuppen",
          label: "Gå till krogen Svarta tuppen och presentera dig för prinsen.",
          intent: "Visa respekt, och höra vad den som håller staden vet.",
          requires: [ejVarit("manfred")],
          outcomes: { auto: { next: "manfred", effects: [varit("manfred")] } },
        },
        {
          id: "kvittot",
          label: "Betala för natten på värdshuset vid Rhen.",
          intent: "Göra upp räkningen innan du reser vidare.",
          requires: [
            ejVarit("kvitto"),
            {
              type: "any",
              of: [
                { type: "legacy", key: "giovanni-2:marios-mynt" },
                { type: "legacy", key: "giovanni-2:foljde-marios-karta" },
              ],
            },
          ],
          outcomes: { auto: { next: "kvittot", effects: [varit("kvitto")] } },
        },
        {
          id: "vidare",
          label: "Res vidare mot bergen i natt.",
          intent: "Inte ge Ambrogino en natt till.",
          outcomes: { auto: { next: "byn" } },
        },
      ],
    },
    kvittot: {
      id: "kvittot",
      text: "Värden förnekar att du har något att betala. På bordet bredvid honom ligger ett sigill som inte tillhör huset: en lejonfot i rött vax. ”Han betalade innan ni kom”, säger värden. ”Han bad mig ställa en fråga, om ni hann fram före den sista vagnen.” Han läser den rakt av, från en lapp, som en man som inte förstår vad han läser: När ni hittar min kusin, hur får jag veta det före Grundarna?",
      // Marios kvitto (redaktionella genomgången 13 december): kartan och guldet från Rom är en skuld som följer med.
      choices: [
        {
          id: "besked",
          label: "Skicka Mario ett sant besked, och håll ditt ord.",
          intent: "Betala det du fick med det han bad om.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Du skriver tre rader: var du är, vart du ska, och att du ska skriva igen. Värden förseglar dem med lejonfoten. Nästa morgon har du en vägvisare till bergen som ingen har bett om. Mario vet var du är nu, och han kommer att påminna om det.",
              effects: [
                { type: "flag", key: "europa.mario-besked", value: true },
                { type: "legacy", key: "giovanni-2:skrev-till-mario" },
              ],
            },
          },
        },
        {
          id: "betala",
          label: "Betala värden själv, och be honom skriva att du avböjde.",
          intent: "Inte bli Marios ombud, ens för en natt.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Värden tar dina pengar och skriver, långsamt, att gästen avböjde med tack. Han ser ut som om han hade hoppats på ett annat svar. Det här värdshuset kommer inte att ha en säng åt dig nästa gång.",
              effects: [
                { type: "flag", key: "europa.mario-avbojt", value: true },
                { type: "legacy", key: "giovanni-2:avbojde-mario" },
              ],
            },
          },
        },
        {
          id: "falsk",
          label: "Skicka en falsk tid, och ställ någon vid den rätta vägen.",
          intent: "Få ett försprång på Mario och på dem han säljer till.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "basel",
              text: "Du skriver en dag för sent och en väg för långt västerut. Värden förseglar det. Om någon följer Marios karta mot dig följer de fel spår i en vecka.",
              effects: [
                { type: "flag", key: "europa.mario-falsk", value: true },
                { type: "legacy", key: "giovanni-2:lurade-mario" },
              ],
            },
            failure: {
              next: "basel",
              text: "Värden läser vad du skrivit, och sedan ser han på dig. Han kommer att skriva två brev i natt, ett till Mario och ett till någon annan, och de säger inte samma sak.",
              effects: [
                { type: "flag", key: "europa.mario-falsk", value: true },
                { type: "legacy", key: "giovanni-2:vardens-dubbla-brev" },
              ],
            },
          },
        },
      ],
    },
    dieter: {
      id: "dieter",
      present: ["Dieter Frankel"],
      text: "Alla bokhandlare utom en har stängt för natten. Den sista ligger vid Rhen i norra delen av staden, och den som berättar det ser sig över axeln när han säger det. Dörren är låst men det lyser svagt inifrån. Efter mycket knackande kommer en gammal man i morgonrock och tofflor och frågar vad du vill och vem som skickat dig. Han ser in i dig länge innan han släpper in dig; han ser vad du är, och han är det själv, under ett lånat ansikte. Runt halsen har han en bricka med en svart ros som dras genom en gyllene båge.",
      choices: [
        {
          id: "artigt",
          label: "Var artig, och fråga om någon har sökt efter kaldeiska.",
          intent: "Få veta om tjuven har varit här.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Han tinar, lite. Han fick ett brev från Italiens Giovanni om kaldeiska, och han tackade nej: kaldeiska handlar han inte med. Han förlorar sig en stund i sitt eget arbete med hebreiska, grekiska och latin innan han hittar tillbaka. Ingen annan har frågat. Har du presenterat dig för prins Manfred på Svarta tuppen? Det spelar ingen roll om du bara reser igenom; det är klokt ändå, med vargarna och allt.",
              effects: [{ type: "legacy", key: "giovanni-2:dieter-fick-brev" }],
            },
          },
        },
        {
          id: "klostret",
          label: "Fråga honom rakt ut om Svarta klostret.",
          intent: "Inte slösa tid på artigheter.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Han stelnar. ”Ut”, säger han, och han menar det. Dörren låses bakom dig, och ljuset därinne släcks.",
              effects: [{ type: "legacy", key: "giovanni-2:kastades-ut-av-dieter" }],
            },
          },
        },
      ],
    },
    manfred: {
      id: "manfred",
      present: ["Manfred von Schorr"],
      text: "Svarta tuppen är en rökig, högljudd krog med pipor och tärningsspel. Värden pekar mot det skuggiga hörnet längst in. När du går dit blir det tystare runt dig. Manfred von Schorr är lång och mager, med ett trött, skäggigt ansikte, och sitter med ryggen mot väggen. Runt honom sitter tre ur hans hov, två män och en ung kvinna i blått, alla med samma bricka som Dieter. Männen ställer sig i vägen tills du sagt ditt ärende.",
      choices: [
        {
          id: "presentera",
          label: "Presentera dig ordentligt, med namn och klan.",
          intent: "Göra det rätt, i en stad som har brunnit nog.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Han tar emot din presentation och frågar vad du gör här. Någon Giovanni har han inte sett, och det är inte hans sak heller. Han har fullt upp med vargarna, som är oroligare än vanligt: det som pågår i ”det där Svarta klostret” har gjort dem skygga och sugna på ett byte. Om du ska dit, säger han, kan du hälsa dem däruppe i sitt elfenbenstorn att om någon av dem någon gång vill gå bland oss andra så ska de presentera sig utan dröjsmål, annars kan han inte ansvara för vad som händer. Elysium är universitetet, kyrkorna och den här krogen. Undvik värdshuset Örnen och barnet: dit går vargarna när de kommer till stan.",
              effects: [{ type: "legacy", key: "giovanni-2:presenterade-sig-for-manfred" }],
            },
          },
        },
        {
          id: "kort",
          label: "Säg att du bara reser igenom och inte har tid.",
          intent: "Inte fastna i en liten stads hovliv.",
          outcomes: {
            auto: {
              next: "basel",
              text: "Han nickar trött. ”Det säger alla. Vargarna bryr sig inte om hur bråttom ni har.” Mer får du inte, och männen vid bordet ser efter dig när du går.",
            },
          },
        },
      ],
    },
    byn: {
      id: "byn",
      text: "I en liten by på vägen lyser facklor på torget och en folkmassa samlas. Du ser det vare sig du vill eller inte. Två kvinnor förs fram, barfota i särkar som om de dragits ur sängen: en moderlig kvinna i medelåldern och en gammal mor som en vakt får hjälpa att gå. Två bål med pålar väntar. Den gamla låter sig bindas och ber. Den yngre skriker och slår omkring sig tills flera män och några slag får henne stilla. En domare läser anklagelserna: förbund med djävlar, husdjur som tjänar dem, onaturliga handlingar. En präst förklarar dem bortom Guds nåd. Bålen tänds.",
      choices: [
        {
          id: "stanna",
          label: "Stanna nära bålet och se.",
          intent: "Inte vända bort blicken.",
          roll: { pool: ["virtues.courage"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kappan",
              text: "Elden tar dem efter en lång stund. Du står kvar, närmare elden än Besten tycker om, och du flyr inte.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-hackorna-brinna" }],
            },
            failure: {
              next: "vagen",
              text: "Elden slår upp och något i dig skriker att springa. Du är på andra sidan torget innan du vet om det, och vagnen väntar. Du ser dig inte om.",
              effects: [{ type: "legacy", key: "giovanni-2:flydde-balet" }],
            },
          },
        },
        {
          id: "invanda",
          label: "Säg högt att de är oskyldiga.",
          intent: "Inte låta det ske utan att någon säger emot.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 8 },
          outcomes: {
            success: {
              next: "kappan",
              text: "Några i folkmassan tittar ner. En bysäldste kommer fram till dig efteråt: de var häxor, dömda enligt lagens bokstav. Du är inte härifrån och bör hålla munnen stängd. Det räddade ingen. Men någon hörde dig.",
              effects: [{ type: "legacy", key: "giovanni-2:protesterade-vid-balet" }],
            },
            failure: {
              next: "vagen",
              text: "Folkmassan vänder sig mot dig, och någon säger ordet ”häxa” om dig också. Du drar dig tillbaka till vagnen innan det blir mer än ett ord.",
              effects: [
                { type: "exposure", amount: 1 },
                { type: "legacy", key: "giovanni-2:protesterade-vid-balet" },
              ],
            },
          },
        },
        {
          id: "runt",
          label: "Gå runt folkmassan, och ta med den som kan berätta vad som hände.",
          intent: "Rädda en människa eller åtminstone hennes vittnesmål, utan att vinna debatten.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "vagen",
              text: "Bakom kyrkan står en flicka i tolvårsåldern och gråter utan ljud. Hon är den yngre kvinnans dotter, och de letar efter henne också. Du tar henne med till vagnen. Hon berättar på vägen: det var grannen som anmälde dem, efter en tvist om en åker. Hon heter Anna. Du ser inte ansiktet på kvinnan i svart på andra sidan bålet; du hann inte se dit.",
              effects: [
                { type: "flag", key: "europa.anna", value: true },
                { type: "legacy", key: "giovanni-2:tog-anna-fran-balet" },
                {
                  type: "affected",
                  person: "Anna",
                  key: "europa.anna",
                  kind: "hjalp",
                  place: "basel",
                  note: "Anna, dottern till en av kvinnorna på bålet, togs bort från torget innan de hann leta upp henne också.",
                },
              ],
            },
            failure: {
              next: "vagen",
              text: "Du hittar flickan bakom kyrkan, men någon ser dig. Du hinner bara höra vad hon har att säga, att grannen anmälde dem efter en tvist om en åker, innan hon springer. Du vet inte vart.",
              effects: [{ type: "legacy", key: "giovanni-2:horde-annas-vittnesmal" }],
            },
          },
        },
        {
          id: "aka",
          label: "Res vidare utan att stanna.",
          intent: "Inte riskera Maskeraden för två du inte kan rädda.",
          outcomes: {
            auto: {
              next: "vagen",
              text: "Du hör dem ändå, en bra bit bort på vägen. Sedan hör du dem inte längre.",
            },
          },
        },
      ],
    },
    kappan: {
      id: "kappan",
      text: "På andra sidan bålet står en ung kvinna insvept i en svart kappa och håller den stängd med ena handen. Huvan döljer det mesta av ansiktet. Hennes min är en mask, men handen kramar tyget så hårt att du ser sorgen i den. Hon möter din blick några ögonblick. Sedan slår lågorna upp, och när de lägger sig är hon borta.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-1:sag-marianna" }],
          text: "På andra sidan bålet står en ung kvinna insvept i en svart kappa och håller den stängd med ena handen. Hennes min är en mask, men handen kramar tyget så hårt att du ser sorgen i den. Hon möter din blick, och hennes ansikte är bekant på det sätt en dröm är bekant: du har sett det förut, för länge sedan, vid ett bord. Sedan slår lågorna upp, och när de lägger sig är hon borta.",
        },
      ],
      choices: [
        {
          id: "folja",
          label: "Tränga dig igenom folkmassan efter henne.",
          intent: "Få veta vem hon är.",
          outcomes: {
            auto: {
              next: "vagen",
              text: "Du kommer inte igenom fort nog. När du är på andra sidan finns bara natten som omger byn, och inga spår.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-kvinnan-i-svart" }],
            },
          },
        },
        {
          id: "lata",
          label: "Låt henne gå.",
          intent: "Inte jaga en skugga vid ett bål.",
          outcomes: {
            auto: { next: "vagen", effects: [{ type: "legacy", key: "giovanni-2:sag-kvinnan-i-svart" }] },
          },
        },
      ],
    },
    vagen: {
      id: "vagen",
      text: "Mellan Basel och bergen hörs hundar som skäller och hästar som gnäggar. Vid vägkanten står en man, blek och skräckslagen, med trasiga och leriga kläder. Han försöker stoppa vagnen. ”För Guds kärleks och barmhärtighets skull, hjälp mig!” Kusken stannar inte, vad du än säger. Mannen ser att ingen hjälp kommer, korsar vägen och försvinner in i skogen. En bit längre fram kommer en ryttare i kappa emot vagnen, och då stannar kusken.",
      choices: [
        {
          id: "se",
          label: "Se på ryttaren med andra ögon.",
          intent: "Veta vad du har framför dig.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          outcomes: {
            auto: {
              next: "ryttarna",
              text: "Hon är av ditt slag, med en praktfull aura i grönt och lila där tunna svarta trådar slingrar sig. Kappan är svart med karmosinröd kantsöm som ser ut som lågor.",
              effects: [{ type: "legacy", key: "giovanni-2:sag-vadislavas-aura" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Vänta och lyssna.",
          intent: "Låta jakten passera.",
          outcomes: { auto: { next: "ryttarna" } },
        },
        {
          id: "mannen",
          label: "Hoppa av vagnen och följ mannen in i skogen.",
          intent: "Ge den jagade ett skydd, även utan att veta vem som jagar honom.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "ryttarna",
              text: "Du hittar honom i en sänka under en rotvälta, och du lägger dig över honom när hovarna går förbi. Han heter Gerold, och han flydde från ett slott där herrarna dricker av sitt folk. När jakten har passerat visar du honom en väg bort från vägen. Kusken väntar på dig, svärande.",
              effects: [
                { type: "flag", key: "europa.gerold", value: true },
                {
                  type: "affected",
                  person: "Gerold",
                  key: "europa.gerold",
                  kind: "hjalp",
                  place: "basel",
                  note: "Gerold gömdes under en rotvälta när ryttarna jagade honom genom skogen mellan Basel och bergen.",
                },
              ],
            },
            failure: {
              next: "ryttarna",
              text: "Skogen är för mörk, och han har sprungit för länge. Du hittar honom inte. När du kommer tillbaka till vagnen hör du jakthornet igen, närmare.",
            },
          },
        },
        {
          id: "kappan",
          label: "Kasta din kappa till mannen genom fönstret medan vagnen rullar förbi.",
          intent: "Ge honom något att gömma sig i, utan att lämna vagnen.",
          outcomes: {
            auto: {
              next: "ryttarna",
              text: "Han fångar den i farten och försvinner in bland träden med den om axlarna, mörk mot mörkret. Kusken svär. Du har ingen kappa längre, och någon i skogen har din.",
              effects: [{ type: "legacy", key: "giovanni-2:gav-bort-kappan" }],
            },
          },
        },
      ],
    },
    ryttarna: {
      id: "ryttarna",
      text: "”Hur långt bak såg ni honom?” frågar ryttaren med låg kvinnoröst. Kusken svarar genast. Om du försöker säga något låtsas hon inte höra. Hon rider upp bredvid vagnen och tittar in på dig, utan att svara på någon fråga, och vänder sedan hästen in i skogen i full galopp. Långt borta ljuder ett jakthorn. Fler ryttare korsar vägen bakom dig: en man i påkostad nattblå jaktdräkt, och efter honom en i stråtrövarkläder med ansiktet bakom en scharlakansröd sidenhalsduk. Båda är av ditt slag. Sedan är vägen tom igen, och resten av natten går genom skogen och upp i Jurabergens förberg.",
      notices: [
        {
          when: [{ type: "flag", key: "europa.gerold" }],
          text: "Mannen i stråtrövarkläder stannar vid vagnen och ser på leran på dina skor. Han säger ingenting. Han vet att någon gömde hans byte, och han ser länge på dig innan han rider vidare.",
        },
        {
          when: [{ type: "flag", key: "europa.anna" }],
          text: "Anna sitter hopkrupen i vagnens hörn och ser på ryttarna genom springan i gardinen. Hon frågar inte vilka de är. Hon har sett nog i natt för att veta att det finns frågor man inte ställer.",
        },
      ],
      choices: [
        {
          id: "vidare",
          label: "Res vidare uppför berget.",
          intent: "Komma fram.",
          outcomes: { auto: { next: "ankomsten" } },
        },
      ],
    },
    ankomsten: {
      id: "ankomsten",
      present: ["Lady Meridie de Chancie"],
      text: "Halvvägs upp stannar vagnen; vägen är för mörk. Sex män med lyktor och svärd kommer nedför stigen. Tre bär svart och grönt, tre scharlakan och svart med en silverfisk på bröstet. De är skickade av klostrets herrar för att leda dig upp. Bagaget kommer efter. Om Giovanni säger de ingenting, bara att Lady Meridie ska förklara allt. Vinden ylar på den här höjden, och en gång låter den misstänkt likt ett tjut. Männen i scharlakan korsar sig och säger inget. Klostret står på en klippa med portarna öppna trots vargarna. Mitt på gården står en torr fontän formad som en kvinna i grekisk dräkt. På trappan står en kvinna i lång grön kappa och ser på dig med gröna ögon. ”Jag undrade när ni skulle komma. Vadislava berättade att det var några av vårt slag på vägen, och härute kan de bara vara på väg till ett ställe.”",
      choices: [
        {
          id: "presentera",
          label: "Presentera dig först.",
          intent: "Göra rätt i ett hus där du är gäst.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon nickar, som om du klarat ett första prov, och leder in dig. En ghoul bär fram ett lerkrus med blod där en ört flyter. Det smakar inte unket.",
              effects: [
                { type: "flag", key: "europa.akt2-ankomst", value: true },
                { type: "legacy", key: "giovanni-2:presenterade-sig-for-meridie" },
                { type: "blood", amount: 2 },
                {
                  type: "move",
                  place: "svarta-klostret",
                  reason: "travel",
                  note: "Du kom till Svarta klostret i Jurabergen, ledd uppför den sista biten av sex män med lyktor.",
                },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "giovanni",
          label: "Fråga genast efter Ambrogino Giovanni.",
          intent: "Inte låta dem bestämma takten.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon kliver i vägen för dig utan att höja rösten. ”Brådska är aldrig skäl att glömma sitt uppförande. Är det inte passande att ni först presenterar er, innan ni börjar riva upp vårt hus?” Hon fortsätter tills du gör det. En av eskorten står mycket nära hela tiden.",
              effects: [
                { type: "flag", key: "europa.akt2-ankomst", value: true },
                { type: "legacy", key: "giovanni-2:otalig-hos-meridie" },
                {
                  type: "move",
                  place: "svarta-klostret",
                  reason: "travel",
                  note: "Du kom till Svarta klostret i Jurabergen och fick lära dig vett på trappan.",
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
