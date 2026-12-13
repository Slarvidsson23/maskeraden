/**
 * Giovannikrönikan, del III, bok ett, Sabbats väg (G10). London, november 1848. Rollen kommer till Lady Astors hus
 * vid S:t Katharine's Dock och hör henne gräla med doktor Streck: han vill slå till mot Camarillan nu, medan den
 * samlas till konklav; hon har byggt i två sekler och vill inte se det rasa för en gest. Rollen väljer sida, eller
 * låter bli. I Råttslottet, en teater i S:t Giles slum, möter hon Strecks flock och hör vem som hjälper honom: en
 * Giovanni. På Isle of Dogs sitter Gillespi, som rollen kanske minns från 1666, och han vet var Giovanni letar.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { drommen, NY_AELDSTE, SABBAT, SER_DE_DODA } from "./viktoria-gemensamt.ts";

const STRECK = { type: "legacy" as const, key: "giovanni-3:sida-streck" };
const ASTOR = { type: "legacy" as const, key: "giovanni-3:sida-astor" };

export const VISKGALLERIET: Story = {
  id: "viskgalleriet",
  version: 1,
  era: "1848",
  locked: true,
  title: "Viskgalleriet",
  teaser: "Lady Astors hus viskar. I konservatoriet grälar två av Sabbats äldste.",
  type: "personal",
  register: "court",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [SABBAT, { type: "flag", key: "viktoria.astor", value: false }],
  entry: "drommen",
  nodes: {
    drommen: drommen(
      "huset",
      "Du vaknar i lastrummet på ett skepp som går uppför Themsen, och genom springorna luktar det kolrök och tjära.",
    ),
    huset: {
      id: "huset",
      text: "Lady Astors stadshus ligger vid S:t Katharine's Dock, nära Towern. En gammal tjänare öppnar och visar dig mot konservatoriet. Ljusen är de enda lamporna. Hallarna är fulla av svarta basaltreliefer i rysk barock: människor och djur som verkar röra sig i fladdret, och mönster av väv som liknar pulserande ådror. Hål i reliefen viskar när du går förbi, och de viskar högre ju fortare du går. I skuggorna i ögonvrån rör sig något nästan mänskligt. Innan du är framme hör du två röster genom dörren. En kvinna, kall och engelsk: anfaller ni Camarillan nu, när de samlas till konklav, drar ni ner dem över våra huvuden. En man: Paris var inget misslyckande, vi förlorade en enda. Mithras har varit borta i femtio år. Hans lakej Valerius har inte Primogens stöd. Slå till nu, så strömmar bröderna i hela Europa till din fana.",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Med svepningen förstår du vad skuggorna är. Huset är fullt av döda, och de tjänar henne. Det är de som viskar.",
        },
      ],
      choices: [
        {
          id: "lyssna",
          label: "Stanna utanför dörren och lyssna.",
          intent: "Höra vad de säger när de tror att de är ensamma.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "konservatoriet",
              text: "Och om Mithras kommer tillbaka, säger kvinnan. Jag känner ditt rykte, Streck. Du sår split och är aldrig där när det ska betalas. Mannen svarar att hon har blivit så lik Camarillan att hon inte märker det längre. Sedan blir det tyst, för huset har viskat ditt namn för dem.",
              effects: [{ type: "legacy", key: "giovanni-3:horde-gralet" }],
            },
            failure: {
              next: "konservatoriet",
              text: "Huset viskar ditt namn innan du har hört mer. Rösterna tystnar.",
            },
          },
        },
        {
          id: "in",
          label: "Gå rakt in.",
          intent: "Inte stå och tjuvlyssna i en annan äldstes hus.",
          outcomes: {
            auto: {
              next: "konservatoriet",
              text: "Grälet tystnar mitt i en mening när du öppnar dörren.",
            },
          },
        },
      ],
    },
    konservatoriet: {
      id: "konservatoriet",
      present: ["Lady Astor", "Doktor Streck"],
      text: "Lady Astor sitter vid ett svartlackerat cembalo, lång och kunglig, med glänsande svarta läppar och svart hår som rör sig kring ansiktet som om det levde. Två mumifierade händer vilar på instrumentet, knäppta som ett par älskandes. Ljuset kommer från en blå lampa med ett mönster av trollsländor. Mannen är lång och tunn, klädd i svart och grått, med kalla blå ögon som glittrar bakom glasögonen: doktor Streck, en av Sabbats Brujahs tänkare. Han ger dig ett tunt leende. Lady Astor nickar mot honom. Jag tror att ert ärende här är avslutat, säger hon, om ni inte vill sällskapa med mina skuggor. Streck vänder sig till dig. Han har slitit ut sitt välkomnande, men det behöver inte hindra er från att tala senare. Råttslottet, i östra änden av Shaftesbury, i morgon klockan tio. Knacka fyra gånger på den röda dörren. Fråga efter Marron.",
      choices: [
        {
          id: "streck",
          label: "Säg att Streck har rätt. Det är dags.",
          intent: "Stå på den sida som vill riva.",
          outcomes: {
            auto: {
              next: "astor",
              text: "Streck ber dig följa med honom genast. Du säger att du kommer i morgon. Han går ut med ett leende, och skuggorna i rummet rör sig efter honom. Lady Astor spelar några toner på cembalot och ser inte upp.",
              effects: [
                { type: "flag", key: "viktoria.med-streck", value: true },
                { type: "legacy", key: "giovanni-3:sida-streck" },
              ],
            },
          },
        },
        {
          id: "villkor",
          label: "Säg att du stöder Strecks anfall, om han släpper dem han håller som proviant.",
          intent: "Ge honom din röst, med ett villkor som alla i rummet hör.",
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 7 },
          outcomes: {
            success: {
              next: "astor",
              text: "Streck ser på dig länge, och sedan ler han. Det är ett pris han kan betala, säger han. Fångarna i Agar Town ska släppas före anfallet. Han går med ditt stöd i fickan, och Lady Astor ser på dig som på någon som har sålt något hon inte äger.",
              effects: [
                { type: "flag", key: "viktoria.med-streck", value: true },
                { type: "flag", key: "viktoria.streck-villkor", value: true },
                { type: "legacy", key: "giovanni-3:sida-streck" },
                { type: "legacy", key: "giovanni-3:villkorade-streck" },
              ],
            },
            failure: {
              next: "astor",
              text: "Streck skrattar. Proviant är proviant, säger han. Ditt stöd står kvar bara om du säger det igen, utan villkor. Du säger det inte. Han går.",
              effects: [{ type: "legacy", key: "giovanni-3:streck-avbojde-villkoret" }],
            },
          },
        },
        {
          id: "astor",
          label: "Ställ dig på Lady Astors sida. Det här är fel stund.",
          intent: "Skydda det hon har byggt, och Sabbats blod.",
          outcomes: {
            auto: {
              next: "astor",
              text: "Streck tackar artigt för synpunkten och lovar att tänka på den. Han går. Lady Astor ser på dig för första gången som om du är värd att se på.",
              effects: [{ type: "legacy", key: "giovanni-3:sida-astor" }],
            },
          },
        },
        {
          id: "tyst",
          label: "Säg ingenting. Låt dem visa vilka de är.",
          intent: "Inte välja förrän du vet mer.",
          outcomes: {
            auto: {
              next: "astor",
              text: "Streck tar sin hatt och går. Lady Astor väntar tills dörren har stängts, och skuggorna slutar röra sig.",
            },
          },
        },
        {
          id: "presence",
          label: "Låt Astor höra att du inte är en av hennes hjord.",
          intent: "Möta hennes musik med din egen närvaro, så att samtalet blir mellan jämlikar.",
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          roll: { pool: ["attributes.appearance", "disciplines.presence"], difficulty: 8 },
          outcomes: {
            success: {
              next: "astor",
              text: "Hon spelar vidare, men långsammare. När sista tonen tystnar ser hon upp och nickar, en gång, som man nickar åt en motspelare. Resten av kvällen talar hon till dig, inte om dig.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:viskgalleriet-konservatoriet-presence" },
              ],
            },
            failure: {
              next: "astor",
              text: "Hennes musik tar din närvaro och spelar med den, som en katt med en fjäder. Tjänarna skrattar tyst. Hon ger dig samma erbjudande som alla andra får, och lite mindre.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    astor: {
      id: "astor",
      present: ["Lady Astor"],
      text: "Hon hette Katerina en gång, född i Kievs adel för nästan nio hundra år sedan. Hon har bott i Konstantinopel och i England sedan korstågen. Hon följer Den hedervärda överenskommelsens väg och Milanokoden: Sabbat ska inte spilla Sabbats blod. Hennes planer för London ligger mer än ett sekel fram i tiden, och Strecks anfall kan förstöra dem. Hon vet något om Giovanni också. De har legat stilla i två sekler, men hon har hört att de har intressen i bryggerierna i Southwark eller Lambeth. Hon har hört att Claudius Giovanni dog i Kairo, att Setiter dödade honom. Hon mötte Ambrogino en gång i Konstantinopel, när han tjänade en Kappadocisk dam. Och för en tid sedan var en kvinna i staden och frågade efter Sabbatäldste som liknade dig. Hon försvann plötsligt, som om någon jagade henne.",
      variants: [
        {
          when: [NY_AELDSTE],
          text: "Hon hette Katerina en gång, född i Kievs adel för nästan nio hundra år sedan. Hon följer Den hedervärda överenskommelsens väg och Milanokoden: Sabbat ska inte spilla Sabbats blod. Hennes planer för London ligger mer än ett sekel fram i tiden, och Strecks anfall kan förstöra dem. Hon frågar varför du har kommit, och när du nämner brevet i blod nickar hon långsamt. Giovanni, säger hon. De har legat stilla i två sekler, men hon har hört att de har intressen i bryggerierna i Southwark. Hon har hört att Claudius Giovanni dog i Kairo. Och för en tid sedan var en kvinna i staden och frågade efter Sabbatäldste. Hon försvann plötsligt, som om någon jagade henne.",
        },
      ],
      choices: [
        {
          id: "hjorden",
          label: "Ta emot hennes hjord, och ett tillhåll i staden.",
          intent: "Ha blod och tak i London.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hennes kärl kommer till dig samma natt: medelålders män, välklädda och stumma. Det är inte kroppen som tystnat. Det är hon som har tagit orden från dem, för att det roar henne. Hon betalar dem bra. Blodet är tunt och otillfredsställande, men det är blod.",
              effects: [
                { type: "flag", key: "viktoria.astor", value: true },
                { type: "blood", amount: 4 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "uppdrag",
          label: "Lova att ta reda på vad Streck har för planer.",
          intent: "Låta henne tro att du är hennes, tills du vet själv.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ler, för första gången. Stoppa honom utan att spilla vårt blod, säger hon, om det går. Om det inte går vill hon veta det innan han gör det.",
              effects: [
                { type: "flag", key: "viktoria.astor", value: true },
                { type: "legacy", key: "giovanni-3:astors-ombud" },
                {
                  type: "affected",
                  person: "Lady Astor",
                  key: "viktoria.astor-lofte",
                  kind: "lofte",
                  place: "st-katharine",
                  note: "Lady Astor fick löftet att få veta Strecks planer innan han satte dem i verket.",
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

export const RATTSLOTTET: Story = {
  id: "rattslottet",
  version: 1,
  era: "1848",
  locked: true,
  title: "Råttslottet",
  teaser: "En röd dörr i S:t Giles slum, fyra knackningar, och en pjäs där publiken skrattar för högt.",
  type: "personal",
  register: "street",
  area: "london",
  themes: ["violence", "torture"],
  hours: 0,
  cooldown: "once",
  requires: [
    SABBAT,
    { type: "flag", key: "viktoria.astor" },
    { type: "flag", key: "viktoria.spar", value: false },
  ],
  entry: "slummen",
  nodes: {
    slummen: {
      id: "slummen",
      text: "Shaftesbury delar sig i en labyrint av namnlösa gator, gårdar och återvändsgränder: S:t Giles slum. Ytterkanten är full av gatuförsäljare, gatflickor och fattiga av alla slag. Oljelamporna gör dimman gul, men lamporna står glesare ju längre in du kommer. Trasiga eller igenspikade fönster i hyreskasernerna. Du ser en välklädd köpman gå målmedvetet mot labyrintens mitt.",
      choices: [
        {
          id: "hitta",
          label: "Leta dig fram på egen hand.",
          intent: "Hitta teatern utan att visa vad du letar efter.",
          roll: { pool: ["attributes.intelligence", "abilities.streetwise"], difficulty: 8 },
          outcomes: {
            success: {
              next: "teatern",
              text: "Du läser gatorna som du har läst gator i fyra hundra år: där folk slutar titta på dig, där är du nära. En tidigare teater av tegel med igenspikade fönster. En röd dörr i en gränd full av sopor.",
            },
            failure: {
              next: "teatern",
              text: "Du går vilse två gånger och kommer ut på samma gård båda gångerna. Till slut följer du köpmannen, och han leder dig fram till en röd dörr utan att se sig om.",
            },
          },
        },
        {
          id: "kopman",
          label: "Följ köpmannen.",
          intent: "Låta någon annan visa vägen.",
          outcomes: {
            auto: {
              next: "teatern",
              text: "Han leder dig fram till en röd dörr i en gränd full av sopor, utan att se sig om. Han knackar fyra gånger.",
            },
          },
        },
      ],
    },
    teatern: {
      id: "teatern",
      present: ["Marron"],
      text: "En dörrvakt i en uniform med lagade guldgaloner och två mässingsknappar som inte hör till de andra släpper in dig, och en blodfattig pojke leder dig uppför en trappa till en salong som är bullrig och starkt upplyst. Arbetare, huliganer, bohemer och anarkistiska intellektuella dricker öl och billigt vin. På scenen spelas en burlesk: en revolutionär planterar en bomb i ett skåp, en godsägare letar efter det som tickar, kroppsdelar flyger och publiken jublar. Den som kan Kains politik ser att det är en nidbild av Camarillan. Akten slutar med att en skådespelare som liknar Valerius klumpigt försöker hänga sig, under skratt. Men den som ser noga ser att mannen verkligen hänger sig. Hans ögon rullar av skräck när snaran dras åt. Nästa nummer är värre. En man med käken fastsydd med ståltråd släpas in, och en Sabbatvampyr med kirurgförkläde river loss tråden inför publiken och håller upp käken som en trofé. Sedan förs en ung kvinna fram som håller ett dött spädbarn mot bröstet, med tomma ögon; hon kröns med en pappkrona och hälsas som drottning Viktoria, och salongen reser sig och sjunger. Sist kommer fångarna, med läpparna hopsydda, och publiken får kasta det de vill på dem tills de slutar röra sig. Folk skrattar för att de tror att det är teater. Vid ett bord sitter Marron, en liten vampyr med mustasch i röd överrock, och ser på dig, inte på scenen.",
      choices: [
        {
          id: "radda",
          label: "Ta dig upp på scenen och skär ner honom.",
          intent: "Rädda en människa som hängs för publikens skull.",
          risk: "Publiken ser det. Marron ser det också.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "vinden",
              text: "Du är på scenen innan publiken har slutat skratta, och snaran går av under din hand. Mannen faller ner på brädorna och drar efter andan. Publiken tror att det hör till pjäsen och applåderar vilt. Marron applåderar också, långsamt, och ser på dig som på en ny rollfigur.",
              effects: [
                { type: "legacy", key: "giovanni-3:raddade-skadespelaren" },
                {
                  type: "affected",
                  person: "Skådespelaren i Råttslottet",
                  key: "viktoria.skadespelaren",
                  kind: "hjalp",
                  place: "rattslottet",
                  note: "Skådespelaren skars ner från snaran innan akten var slut, och publiken trodde att det hörde till pjäsen.",
                },
              ],
            },
            failure: {
              next: "vinden",
              text: "Du kommer fram, men inte i tid. Publiken applåderar. Marron reser sig och tar dig i armen, vänligt, som en värd. Herrn väntar uppe, säger han.",
            },
          },
        },
        {
          id: "se",
          label: "Sätt dig hos Marron och se på.",
          intent: "Inte ge Strecks folk något att tala om.",
          sin: { level: 5, act: "Såg på när en skådespelare hängde sig på scen för publikens skull." },
          outcomes: {
            auto: {
              next: "vinden",
              text: "Mannens kropp rycker till, och en våt fläck sprider sig över byxorna. Publiken jublar och vill ha mer. Marron säger att det är en sorts teater som London inte har sett förut, och att herrn väntar uppe.",
              effects: [
                {
                  type: "affected",
                  person: "Skådespelaren i Råttslottet",
                  key: "viktoria.skadespelaren",
                  kind: "skada",
                  place: "rattslottet",
                  note: "Skådespelaren hängde sig på scen under publikens skratt, medan Sabbatäldste satt vid ett bord och såg på.",
                },
              ],
            },
          },
        },
        {
          id: "pengarna",
          label: "Låt föreställningen gå vidare, och se vem som betalar för den.",
          intent: "Hitta pengarna bakom Strecks teater, och bära ansvaret för att du satt still.",
          sin: { level: 5, act: "Såg på när en skådespelare hängde sig på scen, för att följa pengarna." },
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 7 },
          outcomes: {
            success: {
              next: "vinden",
              sin: {
                level: 5,
                act: "Såg på när en skådespelare hängde sig på scen, för att följa pengarna.",
              },
              text: "Mannens kropp rycker till på scenen, och publiken jublar. Du ser inte på honom. Du ser på den välklädda köpmannen från gränden, som lämnar en börs hos dörrvakten, och på sigillet på börsen: en lejonfot i rött vax. Giovanni betalar för Strecks teater.",
              effects: [
                { type: "flag", key: "viktoria.streck-pengar", value: true },
                {
                  type: "affected",
                  person: "Skådespelaren i Råttslottet",
                  key: "viktoria.skadespelaren",
                  kind: "skada",
                  place: "rattslottet",
                  note: "Skådespelaren hängde sig på scen medan en Sabbatäldste i salen såg på pengarna i stället.",
                },
              ],
            },
            failure: {
              next: "vinden",
              sin: {
                level: 5,
                act: "Såg på när en skådespelare hängde sig på scen, för att följa pengarna.",
              },
              text: "Mannens kropp rycker till på scenen. När du ser dig om efter pengarna har köpmannen redan gått. Du satt still för ingenting.",
              effects: [
                {
                  type: "affected",
                  person: "Skådespelaren i Råttslottet",
                  key: "viktoria.skadespelaren",
                  kind: "skada",
                  place: "rattslottet",
                  note: "Skådespelaren hängde sig på scen medan en Sabbatäldste i salen satt still.",
                },
              ],
            },
          },
        },
        {
          id: "upp",
          label: "Säg till Marron att du har kommit för att tala med Streck, nu.",
          intent: "Gå förbi pjäsen och till saken.",
          outcomes: {
            auto: {
              next: "vinden",
              text: "Marron reser sig genast. Bakom dig skrattar publiken. Du ser inte efter varför.",
            },
          },
        },
        {
          id: "dominate",
          label: "Säg åt mannen vid snaran att kliva ner, och mena det.",
          intent: "Rädda honom utan att någon i publiken förstår varför han slutade.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 1 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "disciplines.dominate"], difficulty: 7 },
          outcomes: {
            success: {
              next: "vinden",
              text: "Han ser på dig över scenkanten, och något i honom lyder. Han kliver ner från pallen mitt i en replik, och publiken skrattar för att de tror att det hör till. Marron skrattar inte.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:rattslottet-teatern-dominate" },
              ],
            },
            failure: {
              next: "vinden",
              text: "Han ser på dig, men det han ser är bara ännu en i publiken. Hans ögon rullar tillbaka mot snaran. Marron reser sig från sitt bord och ser vem det var som försökte.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    vinden: {
      id: "vinden",
      present: ["Doktor Streck", "Marron"],
      text: "Andra våningen är en bordell; du hör och känner lukten av det genom väggarna. Streck och hans flock väntar i en spartansk vindskupa högst upp: Marron, bröderna Taylor och en tysk som bara kallas Der, som skapade en fransk bonde i somras och lämnade honom i Paris. Tre ljus. Streck välkomnar dig och frågar vad du vill.",
      variants: [
        {
          when: [STRECK],
          text: "Andra våningen är en bordell; du hör och känner lukten av det genom väggarna. Streck och hans flock väntar i en spartansk vindskupa högst upp: Marron, bröderna Taylor och en tysk som bara kallas Der, som skapade en fransk bonde i somras och lämnade honom i Paris. Tre ljus. Streck reser sig när du kommer in och tar din hand. Han har väntat på dig. Han vill ändå höra varför du är här, med dina egna ord: han litar inte på den som har suttit för länge i salongerna.",
        },
        {
          when: [ASTOR],
          text: "Andra våningen är en bordell; du hör och känner lukten av det genom väggarna. Streck och hans flock väntar i en spartansk vindskupa högst upp: Marron, bröderna Taylor och en tysk som bara kallas Der. Tre ljus. Streck välkomnar dig, men han vet var du stod hos Lady Astor. En så klok kvinna borde ta vara på möjligheterna anfallet ger, säger han, i stället för att stå i vägen. Anfallet blir av.",
        },
      ],
      choices: [
        {
          id: "overtyga",
          label: "Övertyga honom om att du är med honom.",
          intent: "Få honom att lita på dig, så att han berättar vem som hjälper honom.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "gillespi",
              text: "Han är misstänksam mot allt som liknar en myndighet, men du talar hans språk. Han berättar att målet inte är hela Camarillan, bara Ventrue, dess ledare. De andra klanerna kommer att dröja innan de hjälper Valerius, och det ger tid att lämna landet. Och han har en vän: en Giovanni som ger dem blodhus och de dödas ögon. En gammal man på Isle of Dogs som har legat gömd i två sekler.",
              effects: [
                { type: "flag", key: "viktoria.streck-litar", value: true },
                { type: "legacy", key: "giovanni-3:streck-litade" },
              ],
            },
            failure: {
              next: "gillespi",
              text: "Han ber dig artigt att gå. Men i dörren hör du Marron säga något till Taylor om att den gamle på Isle of Dogs ska få veta, och de skrattar.",
            },
          },
        },
        {
          id: "varna",
          label: "Säg att Lady Astor vill att han stoppar anfallet.",
          intent: "Göra det hon bad om, och ge honom en chans.",
          outcomes: {
            auto: {
              next: "gillespi",
              text: "Han ler som om du har sagt något rörande. Lady Astor borde ta skydd och skydda sina tillgångar, säger han, om hon inte vill hjälpa. Du får gå. Men han säger en sak till i dörren: när det är över står han inte ensam. Han har vänner bland de döda. Det är Marron som skrattar och nämner Isle of Dogs.",
            },
          },
        },
        {
          id: "anfall",
          label: "Gå på honom här och nu.",
          intent: "Ta bort honom innan han hinner tända något.",
          risk: "Milanokoden förbjuder att spilla Sabbats blod. Den du skyddar den åt bryter du den själv.",
          outcomes: {
            auto: {
              next: "gillespi",
              text: "Ljusen slocknar. Streck döljer sin flock med Obfuscate och flyr in i labyrinten av rum på vinden. De känner varje vägg; de går genom en gång till nästa hus, och där luktar det så starkt av kemikalier att du inte kan följa dem med näsan. På golvet ligger ett kvitto från en kolhandlare på Isle of Dogs.",
              effects: [{ type: "legacy", key: "giovanni-3:anfoll-streck" }],
            },
          },
        },
      ],
    },
    gillespi: {
      id: "gillespi",
      present: ["Gillespi"],
      text: "Isle of Dogs är en av stadens livligaste hamnar, full av tegelbruk, sågverk och järnverk som spyr damm hela natten. Andar samlas vid en liten kyrkogård i norr, och ovanför den står en förfallen herrgård från sextonhundratalet som ser helt fel ut bland sågverken. Det är Gillespi Giovannis lya, och han har gömt sig här i nästan två sekler. Han har vittrat och blivit en skugga av sig själv.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:motte-gillespi" }],
          text: "Isle of Dogs är en av stadens livligaste hamnar, full av tegelbruk och sågverk. Ovanför en liten kyrkogård står en förfallen herrgård från sextonhundratalet. Det är Gillespi Giovannis lya, och du känner honom. Han satt framför Violetta efter branden 1666 och svarade på frågor han inte ville svara på. Han har gömt sig här sedan dess, och han har vittrat. Han ger dig skulden för sitt fall. Han är också rädd för dig.",
        },
      ],
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Med svepningen ser du hans andar: åtta beniga gestalter som står runt huset och ser på dig. De har redan sagt att du kommer.",
        },
        {
          when: [{ type: "flag", key: "viktoria.streck-pengar" }],
          text: "På hans skrivbord ligger samma sorts börs som du såg hos dörrvakten i Råttslottet, med lejonfoten i rött vax. Han ser att du ser den.",
        },
      ],
      choices: [
        {
          id: "skramma",
          label: "Gå in och låt honom se vad du har blivit.",
          intent: "Få honom att tala av rädsla.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Han skickar inte sina andar. Han sätter sig. Han berättar att Ambrogino är i London, att han söker något i graven efter en Kappadocier som hette Camden och var kammarherre åt Mithras, och att graven ligger under en av Valerius herrgårdar. En man vid namn John Dunsirn har läst runorna åt honom. Dunsirn äger ett bryggeri i Southwark. Strecks anfall är bara ett skynke, säger han. Ambrogino vill ha en natt när ingen tittar.",
              effects: [
                { type: "flag", key: "viktoria.spar", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "legacy", key: "giovanni-3:gillespi-talade" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Han skickar sina andar. Du känner dem mer än du ser dem: kyla, som om någon har öppnat en grav bredvid dig. Du tar dig igenom, men när du är inne är han borta genom en dörr du inte såg. På hans skrivbord ligger ett brev, avbrutet mitt i en mening, till en John Dunsirn i Southwark.",
              effects: [
                { type: "flag", key: "viktoria.spar", value: true },
                { type: "blood", amount: -2 },
                { type: "release" },
              ],
            },
          },
        },
        {
          id: "kopa",
          label: "Erbjud honom att du låter honom vara, om han talar.",
          intent: "Köpa det han vet med det han vill ha mest: att bli lämnad i fred.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han tänker länge. Sedan talar han, lågt och fort. Ambrogino är i London. Han söker något i graven efter en Kappadocier som hette Camden, kammarherre åt Mithras, under en av Valerius herrgårdar. En John Dunsirn med ett bryggeri i Southwark har läst runorna åt honom. Strecks anfall är ett skynke. Ambrogino vill ha en natt när ingen tittar. Lova att du inte sa det, säger Gillespi. Du lovar.",
              effects: [
                { type: "flag", key: "viktoria.spar", value: true },
                { type: "flag", key: "viktoria.vet-om-kryptan", value: true },
                { type: "legacy", key: "giovanni-3:lat-gillespi-vara" },
                {
                  type: "affected",
                  person: "Gillespi",
                  key: "viktoria.gillespi-lofte",
                  kind: "lofte",
                  place: "isle-of-dogs",
                  note: "Gillespi fick löftet att lämnas i fred i sitt hus, och att ingen skulle få veta vem som talat.",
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
