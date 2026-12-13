/**
 * Giovannikrönikan, del III, bok två, början (G10). Trettiofyra år går. I februari 1882 ritar stjärnorna Camdens
 * karta på sarkofagen: en korsformad koptisk kyrka. Rollen reser till Egypten. I Kairo håller en prins utan klan,
 * Mukhtar Bey, Traditionerna för alla som håller dem, Sabbat också. Där jagar två romerska Giovanni, syskonen
 * Rossellini, en kvinna som har synts i staden. I Alexandria drömmer prinsessan Ionna under en rasad moské, och en
 * kult av kvinnor som bär Lamias arv vet var Lasarus kyrka ligger. Vägen till Luxor går genom öknen, där Lupiner
 * jagar, eller uppför Nilen, där Setiterna väntar.
 */
import { FOES, type Story } from "../../../rules-engine/src/index.ts";
import { CAMARILLA, NY_AELDSTE, SABBAT, SER_DE_DODA } from "./viktoria-gemensamt.ts";

export const STJARNKARTAN: Story = {
  id: "stjarnkartan",
  version: 1,
  era: "1848",
  locked: true,
  title: "Stjärnkartan",
  teaser: "Februari 1882. En natt vart fyrtionde år ritar stjärnorna i en grav.",
  type: "personal",
  register: "private",
  area: "london",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.bok1" },
    { type: "flag", key: "viktoria.kartan", value: false },
  ],
  entry: "aren",
  nodes: {
    aren: {
      id: "aren",
      text: "Trettiofyra år går. London växer ut över sina gränser, och tunnelbanan gräver sig under det. Människor talar genom koppartrådar. Du har gjort det äldste gör: väntat, och haft tålamod. I februari 1882 är du tillbaka vid herrgården vid Themsen, där Kammarherrens hus står kvar. Valerius är fortfarande kammarherre. Han har inte glömt den natten då Dunlops vargar kom.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.valerius-utan-dig" }],
          text: "Trettiofyra år går. London växer ut över sina gränser, och tunnelbanan gräver sig under det. Människor talar genom koppartrådar. I februari 1882 är du tillbaka vid herrgården vid Themsen. Valerius är fortfarande kammarherre, för Geoffrey Leigh stod i hans dörr den natten då Dunlops vargar kom, när du var nere i kryptan. Valerius har aldrig frågat dig var du var. Leigh har.",
        },
        {
          when: [{ type: "flag", key: "viktoria.valerius-lever", value: false }],
          text: "Trettiofyra år går. London växer ut över sina gränser, och tunnelbanan gräver sig under det. Människor talar genom koppartrådar. Du har gjort det äldste gör: väntat. I februari 1882 är du tillbaka vid herrgården vid Themsen. Valerius sover fortfarande, i torpor sedan den natten då Dunlops vargar kom. Det är Lady Anne Bowesley som håller London nu, och huset.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.anne-vittne" }],
          text: "Lady Anne Bowesley har berättat för konklavet vad hon såg i kryptan den natten. Det är därför ingen frågar dig vad du gör här nere. Hon vittnade för dig, och hon har inte bett om något tillbaka. Än.",
        },
        {
          when: [{ type: "flag", key: "viktoria.streck-stoppad" }],
          text: "Det har kommit ett brev från Paris genom åren, utan avsändare. Det står bara en mening i det: jag lärde mig resten. Du vet vem som skrev det.",
        },
        {
          when: [{ type: "flag", key: "viktoria.avbrot-ambrogino" }],
          text: "Ambrogino fick aldrig läsa Camdens brev. Men någon har varit i Egypten i hans namn i flera år; det säger alla som har varit där.",
        },
      ],
      choices: [
        {
          id: "be",
          label: "Be om lov att se kryptan den natten.",
          intent: "Komma in genom dörren, som en gäst.",
          requires: [CAMARILLA],
          outcomes: {
            auto: {
              next: "kartan",
              text: "Du får lov. Det är mer än en artighet; det är en skuld som betalas. Ingen följer med dig ner.",
            },
          },
        },
        {
          id: "smyg",
          label: "Ta dig ner i kryptan utan att fråga någon.",
          intent: "Inte stå i skuld till Camarillan för en karta.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 6 },
          outcomes: {
            success: {
              next: "kartan",
              text: "Vakterna är färre än förr, och hundarna är andra hundar. Ingen ser dig.",
            },
            failure: {
              next: "kartan",
              text: "En hund skäller, och en vakt kommer med en lykta. Du hinner ner i kryptan ändå, men nu vet huset att någon var här.",
              effects: [{ type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "kyrkvaktaren",
          label: "Betala kyrkvaktaren för en natt med nyckeln och inga frågor.",
          intent: "Komma ner utan att stå i skuld till Camarillan, och utan att smyga.",
          outcomes: {
            auto: {
              next: "kartan",
              text: "Han tar pengarna och tittar bort. Det har han gjort förut, säger han; folk vill se gravarna. Nyckeln är tung och kall, och han vill ha den tillbaka före klockan fem.",
              effects: [
                { type: "legacy", key: "giovanni-3:mutade-kyrkvaktaren" },
                { type: "capital", amount: -1, note: "Kyrkvaktaren i Wandsworth." },
              ],
            },
          },
        },
        {
          id: "leigh",
          label: "Svara Geoffrey Leigh när han frågar var du var natten då Dunlops vargar kom.",
          intent: "Säga sanningen om 1848 till prinsens jägare, och se vad han gör med den.",
          outcomes: {
            auto: {
              next: "kartan",
              text: "Han frågar det i trappan, lågt, som en jägare frågar efter spår. Du berättar var du stod och vad du valde att rädda. Han lyssnar utan att avbryta. Sedan säger han att han har undrat i trettiofyra år, och att han hellre hade velat höra en lögn, för då hade han haft någon att jaga. Han följer med dig till kyrkan ändå.",
              effects: [{ type: "legacy", key: "giovanni-3:berattade-for-leigh" }],
            },
          },
        },
      ],
    },
    kartan: {
      id: "kartan",
      text: "Natten är dimmig och mulen. Ändå lyser stjärnorna så starkt att de tränger igenom dimman. Ljuset letar sig ner genom sprickor i herrgården och leds nedåt av Camdens system av speglar. Kristallerna i gravens tak lyser blått, gnistrar, och slipar ljuset till strålar som ritar en bild på sarkofagen. Det är en kristen kyrka med korsformad plan, långhus och tvärskepp. Pelarna har morisk form. I ett hörn finns en trappa. I änden av tvärskeppet lyser en punkt starkare än resten. Sedan bleknar bilden, och kristallerna slocknar.",
      choices: [
        {
          id: "rita",
          label: "Rita av den medan den syns.",
          intent: "Ha kartan på papper, inte bara i minnet.",
          roll: { pool: ["attributes.dexterity", "abilities.crafts"], difficulty: 6 },
          outcomes: {
            success: {
              next: "resan",
              text: "Du hinner med allt: pelarna, trappan, den ljusa punkten. Teckningen är bättre än du trodde att du kunde.",
              effects: [
                { type: "flag", key: "viktoria.ritade-kartan", value: true },
                {
                  type: "item",
                  key: "camdens-karta",
                  name: "Camdens karta",
                  description: "En teckning av en korsformad kyrka med moriska pelare, gjord i stjärnljus.",
                  state: "dormant",
                },
              ],
            },
            failure: {
              next: "resan",
              text: "Du hinner med det mesta. Trappan i hörnet blev en suddig skugga.",
              effects: [
                {
                  type: "item",
                  key: "camdens-karta",
                  name: "Camdens karta",
                  description: "En ofullständig teckning av en korsformad kyrka.",
                  state: "dormant",
                },
              ],
            },
          },
        },
        {
          id: "tva",
          label: "Rita två kopior, och skicka den ena till någon du litar på.",
          intent: "Ha en karta kvar i Europa om du blir av med den andra.",
          roll: { pool: ["attributes.dexterity", "abilities.crafts"], difficulty: 7 },
          outcomes: {
            success: {
              next: "resan",
              text: "Två teckningar, båda hela. Den ena viker du in i din rock. Den andra går med en kurir till London, i ett kuvert som bara öppnas om du inte hör av dig på ett år.",
              effects: [
                { type: "flag", key: "viktoria.ritade-kartan", value: true },
                {
                  type: "item",
                  key: "camdens-karta",
                  name: "Camdens karta",
                  description: "En teckning av en korsformad kyrka med moriska pelare, gjord i stjärnljus.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:skickade-en-kopia-av-kartan" },
              ],
            },
            failure: {
              next: "resan",
              text: "Du hinner med en hel och en halv. Den halva skickar du ändå. Den som får den får själv avgöra om den är värd något.",
              effects: [
                {
                  type: "item",
                  key: "camdens-karta",
                  name: "Camdens karta",
                  description: "En teckning av en korsformad kyrka med moriska pelare, gjord i stjärnljus.",
                  state: "dormant",
                },
              ],
            },
          },
        },
        {
          id: "pachard",
          label: "Låt Monsieur Pachard tolka kartan, mot insyn i det du hittar.",
          intent: "Spara tid med en trollkarls hjälp, och betala med ett anspråk.",
          requires: [{ type: "legacy", key: "giovanni-3:lovade-pachard" }],
          outcomes: {
            auto: {
              next: "resan",
              text: "Han kommer, äldre nu men lika ivrig, och läser bilden som en bok: korset, trappan, och en ljus punkt som inte är en dörr utan en mosaik. Han ritar den åt dig. Han vill följa med, säger han, eller få sin del när du kommer tillbaka. Han får ett löfte om det senare.",
              effects: [
                { type: "flag", key: "viktoria.ritade-kartan", value: true },
                {
                  type: "item",
                  key: "camdens-karta",
                  name: "Camdens karta",
                  description:
                    "Pachards teckning av en korsformad kyrka, med mosaiken i tvärskeppet utmärkt.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:pachard-tolkade-kartan" },
              ],
            },
          },
        },
        {
          id: "minnas",
          label: "Lägg den på minnet.",
          intent: "Inte bära något som kan stjälas.",
          outcomes: {
            auto: {
              next: "resan",
              text: "Du har levt i fyra hundra år. En kyrka till får plats.",
              effects: [{ type: "flag", key: "viktoria.ritade-kartan", value: true }],
            },
          },
        },
      ],
    },
    resan: {
      id: "resan",
      text: "Kartan hjälper inte utan en plats att lägga den mot. Camdens brev säger Egypten. Egypten är ett stort, tomt land. Fartyget till Alexandria går om tio nätter, och därifrån går tåget till Kairo, där den som vill ha nyheter börjar.",
      choices: [
        {
          id: "resa",
          label: "Res till Egypten.",
          intent: "Följa kartan dit den pekar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du sover i en kista i lastrummet genom Biscaya och Gibraltar. När du stiger iland är det varmt om natten, och luften luktar damm och kryddor och kol.",
              effects: [
                { type: "flag", key: "viktoria.kartan", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "kairo",
                  reason: "travel",
                  note: "Du kom till Kairo med tåget från Alexandria, en natt i mars 1882.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const KAIRO: Story = {
  id: "kairo",
  version: 1,
  era: "1848",
  locked: true,
  title: "Kairo",
  teaser: "En prins utan klan, två romare utan vänner, och en kvinna som har synts i basarerna.",
  type: "personal",
  register: "street",
  area: "egypten",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.kartan" },
    { type: "flag", key: "viktoria.kairo", value: false },
  ],
  entry: "ankomsten",
  nodes: {
    ankomsten: {
      id: "ankomsten",
      text: "Kairo är en Camarillautpost i en Setitisk öken, och den som styr är en prins utan klan, Mukhtar Bey. Han håller Traditionerna, åtminstone i teorin, och kräver att nyanlända presenterar sig. Hans folk finns i hela staden; de vaktar mest mot Setiter, men de ser också efter nya vampyrer. Den andra natten står en ung man vid din dörr och säger, mycket artigt, att prinsen skulle uppskatta ett besök.",
      variants: [
        {
          when: [SABBAT],
          text: "Kairo är en Camarillautpost i en Setitisk öken, och den som styr är en prins utan klan, Mukhtar Bey. Sabbat är få här och har ingen att gå till. Men ryktet säger att prinsen tar emot Sabbat lika vänligt som Camarilla, så länge de håller hans lagar. Det är något du aldrig har hört om en Europeisk prins. Den andra natten står en ung man vid din dörr och säger, mycket artigt, att prinsen skulle uppskatta ett besök.",
        },
      ],
      choices: [
        {
          id: "ga",
          label: "Följ med honom.",
          intent: "Göra det som är artigt i en främmande stad.",
          outcomes: { auto: { next: "prinsen" } },
        },
      ],
    },
    prinsen: {
      id: "prinsen",
      present: ["Mukhtar Bey"],
      text: "Mukhtar Bey har ett överdådigt och välbefäst tillhåll på en kulle över Nilen och större delen av staden. Huset andas rikedom och stilla smak. Man kallar honom mamlukprinsen, när man talar artigt; ordet klanlös säger ingen högt i Kairo. Han är rättvis, och han tar emot dig som den du är. Han varnar för Setiterna. De gör anspråk på hela Nilens västra strand och på allt som är gammalt. Om du söker en kyrka, säger han, så finns det många koptiska kyrkor i Egypten, och de flesta är ruiner. Han nämner en engelsman, Hank Biggs, som säljer nyheter i basarerna till den som betalar.",
      variants: [
        {
          when: [NY_AELDSTE],
          text: "Mukhtar Bey har ett överdådigt och välbefäst tillhåll på en kulle över Nilen. Man kallar honom mamlukprinsen, när man talar artigt. Han är rättvis, och han tar emot dig som den du är. Han varnar för Setiterna, som gör anspråk på hela Nilens västra strand och på allt som är gammalt. Om du söker en kyrka, säger han, finns det många koptiska kyrkor i Egypten, och de flesta är ruiner. Han nämner en engelsman, Hank Biggs, som säljer nyheter i basarerna till den som betalar.",
        },
      ],
      choices: [
        {
          id: "lova",
          label: "Lova att hålla hans lagar så länge du är i hans stad.",
          intent: "Ha prinsens öra, och hans folks ögon.",
          outcomes: {
            auto: {
              next: "basaren",
              text: "Han nickar som om han hade väntat sig det och inte hade väntat sig det. Hans folk kommer att se efter dig, säger han. Det betyder båda sakerna. Innan du går för en tjänare in en ung man som vet vad som väntas av honom och inte är rädd. Det är prinsens gästfrihet.",
              effects: [
                { type: "legacy", key: "giovanni-3:mukhtar-beys-gast" },
                { type: "blood", amount: 4 },
              ],
            },
          },
        },
        {
          id: "fraga",
          label: "Fråga honom rakt ut om Giovanni.",
          intent: "Höra det han vet innan du betalar någon annan för det.",
          outcomes: {
            auto: {
              next: "basaren",
              text: "Han ler lite. Det finns Giovanni i Kairo, säger han, men inte så som i Venedig: de kallar sig Ghiberti här och sköter sina affärer genom en holländare. Men det har kommit två romare nyligen som inte är lika diskreta. Biggs vet mer.",
            },
          },
        },
      ],
    },
    basaren: {
      id: "basaren",
      present: ["Hank Biggs"],
      text: "Hank Biggs är en sliten engelsman i en vit linnekostym som har sett bättre årtionden. Han sitter på ett kafé vid basaren och dricker något som inte är kaffe. Han vet saker. De romerska storgubbarna, som han kallar dem, är två syskon som heter Rossellini. De kom före dig och tog en holländare som heter Kenneth Stahl i sin tjänst. De letar efter en kvinna som har synts i staden. Den som letar efter dem ska till ett hus i stadens utkant med järnstaket, men det ska man inte göra utan rätt ord i dörren: Augie skickade mig.",
      choices: [
        {
          id: "betala",
          label: "Betala honom väl.",
          intent: "Ha honom som vän, och tyst.",
          outcomes: {
            auto: {
              next: "huset",
              text: "Han räknar inte pengarna; han vet hur mycket det är på vikten. Han säger att du kan komma tillbaka, och att han är här varje natt utom fredagar.",
              effects: [{ type: "legacy", key: "giovanni-3:betalade-biggs" }],
            },
          },
        },
        {
          id: "forsvinn",
          label: "Betala honom dubbelt, och be honom lämna Kairo i kväll.",
          intent: "Skydda honom från efterräkningen, och dig från att han säljer igen.",
          outcomes: {
            auto: {
              next: "huset",
              text: "Han räknar pengarna den här gången, och sedan räknar han dem igen. Han har en syster i Port Said, säger han. Han går innan du har druckit upp. Om något går fel i det där huset finns det ingen i Kairo som vet att du frågade, och ingen som kan hjälpa dig heller.",
              effects: [{ type: "legacy", key: "giovanni-3:skickade-bort-biggs" }],
            },
          },
        },
        {
          id: "skramma",
          label: "Låt honom förstå vad som händer med den som säljer samma sak två gånger.",
          intent: "Se till att Rossellini inte får veta att du frågade.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 5 },
          outcomes: {
            success: {
              next: "huset",
              text: "Han slutar le. Han kommer inte att säga något till någon, säger han, och han menar det så länge han minns ditt ansikte.",
            },
            failure: {
              next: "huset",
              text: "Han ler fortfarande när du går. Det är den sortens leende som säljer två gånger.",
              effects: [{ type: "flag", key: "viktoria.biggs-salde", value: true }],
            },
          },
        },
        {
          id: "dominate",
          label: "Lägg handen på Biggs arm och säg åt honom att glömma att han såg dig.",
          intent: "Inte lämna ett spår i basaren som syskonen Rossellini kan köpa.",
          requires: [{ type: "trait", ref: "disciplines.dominate", min: 3 }],
          themes: ["compulsion"],
          roll: { pool: ["attributes.manipulation", "disciplines.dominate"], difficulty: 7 },
          outcomes: {
            success: {
              next: "huset",
              text: "Han blinkar, och sedan säljer han en karta till en tysk turist som om du aldrig har funnits. Ingen kommer att köpa ditt namn av honom.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kairo-basaren-dominate" },
              ],
            },
            failure: {
              next: "huset",
              text: "Han blinkar, och sedan ser han på din hand på hans arm och drar sig undan. Han vet inte vad du försökte göra, men han vet att du försökte något. Priset på allt han vet om dig har just stigit.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    huset: {
      id: "huset",
      text: "Huset ligger i utkanten av staden: tre våningar, ett högt tegelstaket med vassa järnspjut och fönster av alla slag, tända, mörka och igenspikade. En välklädd herre kommer i en täckt vagn och går in. Det är ett dyrt bordellhus för förmögna affärsmän, på de två nedre våningarna. Källaren har nygrävda gravar. På tredje våningen sitter två män och dricker blod ur kristallglas och talar holländska.",
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Du ser andarna som vaktar huset. Det är få av dem, och de är rädda. Det finns andra döda i Egypten, äldre och mer främmande, och de tycker inte om Giovannis tjänare.",
        },
        {
          when: [{ type: "flag", key: "viktoria.biggs-salde" }],
          text: "Vakten i dörren ser på dig som om han har fått din beskrivning.",
        },
      ],
      choices: [
        {
          id: "losenord",
          label: "Gå in genom dörren och säg att Augie skickade dig.",
          intent: "Vara en kund, tills du är inne.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "rossellini",
              text: "Vakten släpper in dig. Ingen frågar något mer. Du går uppför trapporna som om du hade gjort det förut.",
            },
            failure: {
              next: "rossellini",
              text: "Vakten släpper in dig, men han skickar en flicka uppför baktrappan innan du har kommit till första våningen. När du kommer upp väntar de på dig.",
              effects: [{ type: "flag", key: "viktoria.rossellini-varnade", value: true }],
            },
          },
        },
        {
          id: "smyg",
          label: "Ta dig upp längs baksidan, utan att någon ser.",
          intent: "Se dem innan de ser dig.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "rossellini",
              text: "Genom det igenspikade fönstret hör du dem klaga på holländska över utomstående som förstör verksamheten. Sedan stiger du in.",
            },
            failure: {
              next: "rossellini",
              text: "En av männen ser upp i luften, som om någon har viskat något, och ropar: inkräktare! Sedan står de vid fönstren med revolvrar och gevär. Du tar dig in ändå, men det kostar.",
              effects: [
                { type: "flag", key: "viktoria.rossellini-varnade", value: true },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
        {
          id: "vakta",
          label: "Vänta i gränden en natt och se vem som går in och ut.",
          intent: "Veta vilka som finns i huset innan du går in, och ge dem en natt till.",
          roll: { pool: ["attributes.perception", "abilities.alertness"], difficulty: 6 },
          outcomes: {
            success: {
              next: "rossellini",
              text: "Före midnatt kommer en holländare med en läkarväska och går igen efter en timme, blek. Efter honom två män i fez med en kista som de bär tung in och lätt ut. Det är inte bara ett hus för njutning. Någon här köper och säljer folk, och holländaren vet om det.",
              effects: [{ type: "legacy", key: "giovanni-3:vaktade-huset-i-kairo" }],
            },
            failure: {
              next: "rossellini",
              text: "Ingen kommer och ingen går, och mot gryningen måste du in eller iväg. Du går in.",
            },
          },
        },
      ],
    },
    rossellini: {
      id: "rossellini",
      present: ["Rosaura Rossellini", "Baldesar Rossellini", "Kenneth Stahl"],
      text: "De är tre: holländaren Kenneth Stahl, som ser ut som om han ångrar att han tog anställningen, och syskonen Rossellini. Rosaura är kall och vacker och har sina egna andar i reserv, gamla och starka, som inte har gått sönder i Egypten. Baldesar är hennes bror och lösare i kanterna. De är främlingar här, som du. De har förlorat de flesta av sina tjänande döda till Egyptens egna spöken. Ambrogino har skickat dem efter Marianna, och de har inte hittat henne, och de vet vad det kostar.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.rossellini-varnade" }],
          text: "De väntar på dig med vapen i händerna: holländaren Kenneth Stahl och syskonen Rossellini. Rosaura är kall och vacker och har sina egna andar i reserv. Baldesar är hennes bror och lösare i kanterna. De sänker inte vapnen. Men de skjuter inte heller, för de vet vem du är, och det är inte bra för dem att börja ett krig i en stad där de inte har några vänner. Ambrogino har skickat dem efter Marianna, och de har inte hittat henne.",
        },
      ],
      choices: [
        {
          id: "hota",
          label: "Säg till dem att Marianna är under ditt skydd.",
          intent: "Få dem att förstå att de har en till fiende i Egypten.",
          roll: { pool: ["attributes.charisma", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Baldesar ser på sin syster. Rosaura ler kallt och säger att hon ska framföra det till sin herre. Men hon säger också, utan att mena det, att Marianna har synts i Alexandria, och att någon där vet mer än de. Hon vill att du ska gå dit först, så att hon kan följa efter.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "legacy", key: "giovanni-3:hotade-rossellini" },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget tillbaka till Alexandria, och Rossellinis andar följde efter så långt de vågade.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Rosaura skrattar. Sedan säger hon något på italienska till sin bror, och de går. Stahl blir kvar och ser på dig. Alexandria, säger han lågt. De tror att hon gick till Alexandria. Sedan går han efter dem.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget tillbaka till Alexandria efter ett tips från en holländare som ångrade sig.",
                },
              ],
            },
          },
        },
        {
          id: "kartan",
          label: "Visa Rosaura en bit av kartan, mot vapenvila och hennes version av vad hon vet.",
          intent: "Byta en del av det du har mot det hon har, och ha henne på din sida av elden en natt.",
          requires: [{ type: "item", key: "camdens-karta" }],
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du visar henne korset, men inte trappan. Hon ser länge på det och berättar sin version: Marianna sågs i Kairo, hämnades sin följeslagare på Ghibertis förra ledare och flydde söderut. Setiterna har bjudit Rossellini till Eldhovet. Och hon har nu en egen väg till det du visade henne, vilket ni båda vet.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "legacy", key: "giovanni-3:vapenvila-med-rossellini" },
                { type: "legacy", key: "giovanni-3:visade-rosaura-kartan" },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget till Alexandria med en vapenvila och en romersk version av vad som hänt i Egypten.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon ser kartan, och hon ser för mycket av den. Ingen vapenvila, säger hon. Men tack. Du tar tåget till Alexandria med en känsla av att ha gett bort något.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "legacy", key: "giovanni-3:visade-rosaura-kartan" },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget till Alexandria, och Rosaura Rossellini hade sett mer av kartan än du ville.",
                },
              ],
            },
          },
        },
        {
          id: "tala",
          label: "Föreslå vapenvila. Ni är båda främlingar här.",
          intent: "Inte slåss med Giovanni där Setiterna ser på.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Rosaura tänker efter, och sedan nickar hon. Vapenvila i Kairo. Hon säger, nästan vänligt, att Egypten äter främlingar, och att Setiterna har bjudit dem till något de kallar Eldhovet. Marianna har synts i Alexandria. Där finns ett hov som drömmer, och någon som vet mer.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "legacy", key: "giovanni-3:vapenvila-med-rossellini" },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget tillbaka till Alexandria, med en vapenvila i fickan som inte var värd papperet.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Baldesar svarar innan hans syster hinner, och svaret är ett skott i taket. Ni skiljs utan blodspillan, men inte som vänner. På vägen ut hör du en av flickorna säga till en annan att de romerska herrarna ska till Alexandria.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog tåget tillbaka till Alexandria före romarna.",
                },
              ],
            },
          },
        },
        {
          id: "lamna",
          label: "Gå därifrån utan att säga något, och följ dem senare.",
          intent: "Låta dem tro att du inte bryr dig, och se vart de tar vägen.",
          roll: { pool: ["attributes.wits", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du går, och de låter dig gå. Två timmar senare sitter du i samma tågvagn som Stahl, med hatten nerdragen, och hör honom berätta för Baldesar att Marianna sågs i Alexandria. Han säger också något han inte borde: att Setiterna har betalat för deras resa.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "legacy", key: "giovanni-3:skuggade-rossellini" },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog samma tåg som romarna till Alexandria, och de visste inte att du satt där.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Rosaura ser dig på perrongen och lyfter handen, nästan vänligt. Ni åker med samma tåg, i olika vagnar, och ingen av er sover.",
              effects: [
                { type: "flag", key: "viktoria.kairo", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "alexandria",
                  reason: "travel",
                  note: "Du tog samma tåg som romarna till Alexandria, och de såg dig.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const ALEXANDRIA: Story = {
  id: "alexandria",
  version: 1,
  era: "1848",
  locked: true,
  title: "Alexandria",
  teaser: "Ett hov som drömmer under en rasad moské, och kvinnor i blodröda kappor i öknen.",
  type: "personal",
  register: "court",
  area: "egypten",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.kairo" },
    { type: "flag", key: "viktoria.alexandria", value: false },
  ],
  entry: "dromhovet",
  nodes: {
    dromhovet: {
      id: "dromhovet",
      present: ["Ionna", "Antonius"],
      text: "Alexandria är mest en Toreadorkoloni av konstnärer, med en ung Ventrue som handlar och två Gangrel i öknen. Under en rasad moské som ser ut över östra hamnen, där gräset växer ur väggarna, ligger prinsessan Ionnas hov. En ung grek som heter Antonius kliver ut ur mörkret och frågar vänligt vem du är. Du får binda för ögonen och följa honom genom ruinerade gångar. När du tar av bindeln står du i en åttkantig sal: väggar i djupt medelhavsblått, ett golv av blå marmor med purpurådror och ett välvt tak som är blåsvart med arabiska stjärnmönster. Ionna sitter på en guldtron formad som en skarabé, buren av delfiner och havsdjur. Hon är lång och har ett lugnt ansikte. Hon frågar vad du har för ärende i hennes stad, och hon lyssnar noga på svaret.",
      choices: [
        {
          id: "sanning",
          label: "Säg som det är: Lasarus, Marianna, Giovanni.",
          intent: "Få hennes hjälp genom att inte ljuga för henne.",
          outcomes: {
            auto: {
              next: "lilim",
              text: "Hon kommenterar inget, men hon låter Antonius bära fram en bägare till dig, och blodet i den är varmt och sött. Hon säger att Setiterna har ett hov nära Luxor som de kallar Eldhovet, att de vet mer om de gamla gravarna än någon annan och att de aldrig ger bort något. Och att den du letar efter kanske letar efter dig också. Det kommer en gäst till dig, säger hon. Var artig mot henne.",
              effects: [
                { type: "legacy", key: "giovanni-3:sanning-for-ionna" },
                { type: "blood", amount: 3 },
              ],
            },
          },
        },
        {
          id: "ljuga",
          label: "Säg att du är här för att se templen.",
          intent: "Inte lägga dina kort på bordet i en främmande stad.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 8 },
          outcomes: {
            success: {
              next: "lilim",
              text: "Hon ler lite, som om hon inte bryr sig om du ljuger eller inte. Templen är vackra, säger hon. De vid Luxor är vackrast, men där bor andra än vi. Var försiktig.",
            },
            failure: {
              next: "lilim",
              text: "Hon har lyssnat på lögner i ett millennium. Du får stanna i hennes stad, säger hon, men hon har ingenting att säga dig. Antonius följer dig ut med bindeln i handen.",
              effects: [{ type: "legacy", key: "giovanni-3:ljog-for-ionna" }],
            },
          },
        },
        {
          id: "lasa",
          label: "Försök läsa hennes tankar medan hon lyssnar.",
          intent: "Veta vad hon vet utan att fråga.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          outcomes: {
            auto: {
              next: "lilim",
              text: "Hennes tankar glider undan som fiskar i ett tjärn. Hon märker det, självklart. Hon ser på dig med något som inte är vrede utan besvikelse, och samtalet tar slut. Men i det enda du fick fatt i fanns en bild: en kvinna i blodröd kappa under en farao av sten.",
              effects: [{ type: "legacy", key: "giovanni-3:forsokte-lasa-ionna" }],
            },
          },
        },
      ],
    },
    lilim: {
      id: "lilim",
      present: ["Omega"],
      text: "Den andra natten kommer en gäst. Hon är en smal europeisk kvinna med svag österrikisk brytning, i en blodröd kappa med svarta murgrönsmönster. Huva och slöja döljer ansiktet utom ögonen, som lyser rött. Hon bär en grymt skuren sabel och vill inte säga sitt namn. Hon frågar om ditt intresse för Giovanni och dina avsikter mot Marianna. Om du svarar rätt följer hon dig ut i öknen öster om staden, till en farao av sten. Det är en klar natt med stjärnfall. Fyra kvinnor stiger upp ur sanddynerna i samma röda kappor, med bågar och svarta hullingförsedda pilar. Den äldsta har mörk hud och en beduinsk röst. Hon säger att hon heter Omega, och hon ställer samma frågor en gång till.",
      choices: [
        {
          id: "svara",
          label: "Säg att du hatar Giovanni, och att du vill hjälpa Marianna.",
          intent: "Svara som de vill höra, och som det är.",
          outcomes: {
            auto: {
              next: "skriftrullen",
              text: "Hon ser länge på dig. Sedan nickar hon till de andra, och bågarna sänks.",
            },
          },
        },
        {
          id: "brevet",
          label: "Visa dem Camdens brev.",
          intent: "Låta en Kappadociers ord tala för dig.",
          requires: [{ type: "item", key: "camdens-brev" }],
          outcomes: {
            auto: {
              next: "skriftrullen",
              text: "Omega tar brevet i båda händerna som något heligt. Hon läser det långsamt. Hon vet vem Camden var, och vad han var för hennes egna en gång. Bågarna sänks innan hon har läst färdigt.",
              effects: [{ type: "legacy", key: "giovanni-3:visade-lilim-brevet" }],
            },
          },
        },
        {
          id: "avskriften",
          label: "Visa dem din avskrift av Camdens brev.",
          intent: "Låta Camdens ord tala, fast de är skrivna med din hand.",
          requires: [
            { type: "legacy", key: "giovanni-3:camdens-brev" },
            { type: "item", key: "camdens-brev", value: false },
          ],
          roll: { pool: ["attributes.charisma", "abilities.academics"], difficulty: 7 },
          outcomes: {
            success: {
              next: "skriftrullen",
              text: "Omega läser din avskrift långsamt och frågar efter två ord du skrev av fel. Du vet vad det stod. Det räcker för henne. Bågarna sänks, men hon säger att hon vill se originalet en dag.",
              effects: [{ type: "legacy", key: "giovanni-3:visade-lilim-avskriften" }],
            },
            failure: {
              next: "skriftrullen",
              text: "Hon tror inte på papperet. Vem som helst kan skriva av en död man. Men hon tror på hur du talar om honom, och bågarna sänks, långsamt. Hon har rätt att pröva dig igen, säger hon, när som helst.",
              effects: [{ type: "flag", key: "viktoria.lilim-provar", value: true }],
            },
          },
        },
        {
          id: "sakerhet",
          label: "Lämna ditt namn som säkerhet, och lova att aldrig säga hennes.",
          intent: "Ge henne något att hålla dig vid, i stället för ett bevis du inte har.",
          binding: {
            confirm: "Ge ditt namn",
            witnesses: "Omega och de fyra bågskyttarna hör löftet.",
          },
          outcomes: {
            auto: {
              next: "skriftrullen",
              text: "Hon upprepar ditt namn, långsamt, som för att lägga det på minnet. Hovet kan kalla på en tjänst nu, när det vill. Bågarna sänks.",
              effects: [
                { type: "flag", key: "viktoria.lilim-hjalp", value: true },
                { type: "legacy", key: "giovanni-3:lamnade-namnet-hos-lilim" },
              ],
            },
          },
        },
        {
          id: "rossellini",
          label: "Ge henne det du vet om syskonen Rossellini, mot vägen.",
          intent: "Byta kunskap mot kunskap, med Giovannis jägare som valuta.",
          requires: [{ type: "flag", key: "viktoria.kairo" }],
          outcomes: {
            auto: {
              next: "skriftrullen",
              text: "Du berättar om huset i Kairos utkant, om Rosauras andar och om holländaren som ångrar sig. Omega lyssnar som någon som samlar namn. Två av kvinnorna går därifrån innan du är klar. Bågarna sänks.",
              effects: [
                { type: "flag", key: "viktoria.lilim-hjalp", value: true },
                { type: "legacy", key: "giovanni-3:salde-rossellini-till-lilim" },
              ],
            },
          },
        },
        {
          id: "lamian",
          label: "Säg sanningen om Lamia: det var Camarillan som dödade de sista, inte Giovanni.",
          intent: "Inte bygga en allians på en lögn de inte vet om.",
          requires: [CAMARILLA],
          risk: "De har hatat fel fiende i ett sekel. De kanske inte tackar dig.",
          outcomes: {
            auto: {
              next: "skriftrullen",
              text: "Det blir alldeles tyst i öknen. En av kvinnorna drar en pil, och Omega lägger handen på hennes arm. Hon frågar hur du vet. Du berättar. Hon är tyst länge. Sedan säger hon att Giovanni är fiende i alla fall, och att ingen som ljuger säger något sådant. Men hon kommer att minnas att det var du som sa det.",
              effects: [{ type: "legacy", key: "giovanni-3:berattade-om-lamian" }],
            },
          },
        },
        {
          id: "auspex",
          label: "Se på Omega medan hon frågar, inte på frågorna.",
          intent: "Veta om hon prövar dig eller räddar dig.",
          requires: [{ type: "trait", ref: "disciplines.auspex", min: 1 }],
          roll: { pool: ["attributes.perception", "disciplines.auspex"], difficulty: 7 },
          outcomes: {
            success: {
              next: "skriftrullen",
              text: "Kring henne finns ett lugnt, gammalt ljus, som sand som har legat stilla i tusen år. Hon frågar inte för att fånga dig. Hon frågar för att höra om du ljuger för dig själv.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:alexandria-lilim-auspex" },
              ],
            },
            failure: {
              next: "skriftrullen",
              text: "Hennes ljus är för gammalt för dina ögon. Det bländar, och när du ser igen ler hon. Hon frågar samma fråga en tredje gång.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
      ],
    },
    skriftrullen: {
      id: "skriftrullen",
      present: ["Omega"],
      text: "Omega visar dig en gammal skriftrulle. Den är skriven på kaldeiska, i en skrift som liknar Lilithfragmentets men är mycket nyare, en avskrift. Hon översätter: den sjunde porten, Thebe där de gamla kungarna vilar, en korsväg där fyra vägar möts lika. Lasarus kyrka ligger nära Luxor. Obehagligt nära Eldhovet. Marianna har återvänt till Kairo och söker Lasarus tempel, säger hon. Hon har inte hittat det. Setiterna har kanske hittat henne.",
      variants: [
        {
          when: [{ type: "language", lang: "kaldeiska" }],
          text: "Omega visar dig en gammal skriftrulle på kaldeiska, i en skrift som liknar Lilithfragmentets men är mycket nyare. Hon tänker översätta, och du läser den högt innan hon hunnit: den sjunde porten, Thebe där de gamla kungarna vilar, en korsväg där fyra vägar möts lika. Hon tappar nästan rullen. Ingen utanför kulten har läst det språket för henne förut. Lasarus kyrka ligger nära Luxor, obehagligt nära Eldhovet. Marianna har sökt templet, säger hon, och Setiterna har kanske hittat henne.",
        },
      ],
      choices: [
        {
          id: "jamfora",
          label: "Lägg din teckning av stjärnkartan bredvid rullen.",
          intent: "Se om Camdens karta och kultens skrift pekar på samma kulle.",
          requires: [{ type: "item", key: "camdens-karta" }],
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "De stämmer. Korset, trappan i hörnet och korsvägen där fyra vägar möts lika. Och något mer, som ingen av dem visar ensam: en bakdörr i den norra korsarmen, under sanden, där trappan går ner. Omega ser det också. Hon ser på dig som på någon som har gett mer än hon fått.",
              effects: [
                { type: "flag", key: "viktoria.alexandria", value: true },
                { type: "flag", key: "viktoria.vet-om-bakdorren", value: true },
                { type: "flag", key: "viktoria.lilim-hjalp", value: true },
                { type: "legacy", key: "giovanni-3:jamforde-kartan-med-lilim" },
                { type: "release" },
              ],
            },
            failure: {
              next: "END",
              text: "Korset stämmer, och korsvägen. Men din teckning är för grov för resten. Du vet vilken del du måste se med egna ögon i Luxor.",
              effects: [{ type: "flag", key: "viktoria.alexandria", value: true }, { type: "release" }],
            },
          },
        },
        {
          id: "tacka",
          label: "Tacka henne, och lova att inte säga var de finns.",
          intent: "Hålla det de bad om.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon går tillbaka in i sanden med de andra, och de är borta innan stjärnfallet har slutat. Det enda som finns kvar är fotspår som vinden tar.",
              effects: [
                { type: "flag", key: "viktoria.alexandria", value: true },
                { type: "legacy", key: "giovanni-3:lilims-hemlighet" },
                {
                  type: "affected",
                  person: "Omega",
                  key: "viktoria.lilim",
                  kind: "lofte",
                  place: "alexandria",
                  note: "Lilim fick löftet att ingen skulle få veta var de möter främlingar i öknen.",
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

export const VAGEN_TILL_LUXOR: Story = {
  id: "vagen-till-luxor",
  version: 1,
  era: "1848",
  locked: true,
  title: "Vägen till Luxor",
  teaser: "Öknen eller floden. Båda går till samma ställe, och någon väntar vid båda.",
  type: "personal",
  register: "street",
  area: "egypten",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.alexandria" },
    { type: "flag", key: "viktoria.luxor", value: false },
  ],
  entry: "vagen",
  nodes: {
    vagen: {
      id: "vagen",
      text: "Det finns två vägar till Luxor. Den ena går sydost genom västra öknen: inga vägar, ingen flod att följa, sandstormar och Lupiners land. Det sägs också att det finns ett Assamittempel där ute. Det enda goda med den vägen är att ingen kan följa dig. Den andra går tillbaka till Kairo och sedan uppför Nilen med ångbåt, bekvämt, i sju nätter, där alla som vill kan se dig komma.",
      choices: [
        {
          id: "oknen",
          label: "Ta öknen.",
          intent: "Komma fram utan att Setiter eller Giovanni vet var du är.",
          outcomes: { auto: { next: "oknen" } },
        },
        {
          id: "nilen",
          label: "Ta ångbåten uppför Nilen.",
          intent: "Komma fram hel, och låta dem se dig.",
          outcomes: { auto: { next: "nilen" } },
        },
      ],
    },
    oknen: {
      id: "oknen",
      text: "Den fjärde natten hör du dem: ylanden som inte är schakalers, från tre håll. Sedan kommer de över krönet på en dyn, stora som hästar, gråbruna som sanden, med ögon som glöder i stjärnljuset. Lupiner. De river med klor som går rakt igenom det som blodet brukar läka, och de tål bara silver och eld ordentligt.",
      choices: [
        {
          id: "slass",
          label: "Stå emot dem.",
          intent: "Visa dem att du inte är byte.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: FOES.lupin.difficulty },
          outcomes: {
            success: {
              next: "luxor",
              text: "Det är en lång natt. Den största av dem får ditt blod på klorna och ditt märke i sidan, och den ylar och drar sig undan. De andra följer efter. Du har sår som inte läker förrän du har sovit många dagar.",
              effects: [
                { type: "blood", amount: -3 },
                { type: "legacy", key: "giovanni-3:drev-bort-lupinerna" },
              ],
            },
            failure: {
              next: "luxor",
              text: "De är för många. Du överlever bara för att solen är nära och för att de har bättre saker att göra än att jaga något som inte går att äta. Du gräver ner dig i sanden med sår som brinner.",
              effects: [{ type: "blood", amount: -5 }],
            },
          },
        },
        {
          id: "eld",
          label: "Tänd eld på kamelernas packning och håll dem borta med den.",
          intent: "Använda det de är rädda för.",
          roll: { pool: ["attributes.wits", "abilities.survival"], difficulty: 6 },
          outcomes: {
            success: {
              next: "luxor",
              text: "Elden tar fort i den torra packningen, och de stannar i ringen av ljus och ylar. Du står så nära elden att din egen fasa nästan tar dig, och du står kvar. Före gryningen går de.",
              effects: [{ type: "legacy", key: "giovanni-3:holl-lupinerna-med-eld" }],
            },
            failure: {
              next: "luxor",
              text: "Elden tar, men fel håll. Kamelerna flyr och lupinerna med dem, efter det lättare bytet. Du går resten av vägen till fots.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "sanden",
          label: "Smält ner i sanden och vänta tills de går.",
          intent: "Inte slåss med något som inte behöver förlora.",
          requires: [{ type: "trait", ref: "disciplines.protean", min: 3 }],
          outcomes: {
            auto: {
              next: "luxor",
              text: "Sanden tar emot dig som jorden gör. Du hör dem gräva ovanför, och sedan sluta, och sedan gå. Kamelerna hör du inte mer.",
            },
          },
        },
        {
          id: "kamelerna",
          label: "Släpp kamelerna åt dem, och gå vidare till fots medan de äter.",
          intent: "Köpa natten med packningen, och komma fram utan den.",
          outcomes: {
            auto: {
              next: "luxor",
              text: "Du skär av repen och driver djuren mot dynerna. Lupinerna tar dem. Du hör det länge efteråt. Du kommer fram till Luxor utan packning, utan proviant och utan att ha slagits.",
              effects: [
                { type: "legacy", key: "giovanni-3:offrade-kamelerna" },
                { type: "capital", amount: -1, note: "Packningen i öknen." },
              ],
            },
          },
        },
      ],
    },
    nilen: {
      id: "nilen",
      present: ["Jocalos budbärare", "Glycon"],
      text: "Ångbåten är engelsk och full av turister som ska se templen, och du sover i en låst hytt om dagarna. Den femte natten är det två nya passagerare vid relingen när du kommer upp. Den ena är en mörk man i en enkel vit dräkt som säger att han är Jocalos budbärare. Den andra är en lång, vacker man som heter Glycon och vars ögon är för lika en orms. De vet vem du är och vad du letar efter. De har inget brådskande ärende, säger de. De ville bara se dig.",
      choices: [
        {
          id: "tala",
          label: "Bjud dem att sitta ner, och fråga vad de egentligen vill.",
          intent: "Låta dem visa sina kort först.",
          outcomes: {
            auto: {
              next: "luxor",
              text: "De vill ingenting, säger de. Eller allt. Det beror på. Budbäraren säger att hans herre minns dig, eller har hört om dig. Glycon säger att Eldhovet är en plats där frågor besvaras, för den som klarar priset. Vid Luxor går de iland utan att säga adjö.",
              effects: [{ type: "flag", key: "viktoria.mot-setiterna", value: true }],
            },
          },
        },
        {
          id: "ignorera",
          label: "Gå tillbaka till din hytt.",
          intent: "Inte ge dem något, inte ens ett samtal.",
          outcomes: {
            auto: {
              next: "luxor",
              text: "Glycon skrattar mjukt bakom dig. Vid Luxor går de iland före dig och väntar på kajen.",
            },
          },
        },
      ],
    },
    luxor: {
      id: "luxor",
      present: ["Jocalos budbärare", "Glycon", "Alexei"],
      text: "Luxor: Karnaks tempel i månljus, kungagravarna på andra stranden och öknen som börjar där odlingarna slutar. Vid en korsväg där fyra vägar möts lika väntar de på dig: Jocalos budbärare, Glycon och en tredje, en reslig östeuropé som säger att han heter Alexei och är Tzimisce. Han har ett vetenskapsmans ögon. De bjuder dig till Eldhovet. Marianna är där, säger de, som gäst. Rossellini är på väg. Allt du vill veta om Lasarus grav vet Eldhovet. Det kostar något att få veta. De säger inte vad.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.mot-setiterna" }],
          text: "Luxor: Karnaks tempel i månljus och öknen som börjar där odlingarna slutar. Vid en korsväg där fyra vägar möts lika väntar budbäraren och Glycon från båten, och nu en tredje: en reslig östeuropé som säger att han heter Alexei och är Tzimisce. Han har ett vetenskapsmans ögon. De bjuder dig till Eldhovet, som de lovade. Marianna är där, som gäst. Rossellini är på väg. Allt du vill veta om Lasarus grav vet Eldhovet. Det kostar något att få veta.",
        },
      ],
      notices: [
        {
          when: [SER_DE_DODA],
          text: "Andarna här är inte som Londons. De är äldre, de bär linne och guld, och de ser på dig som en främling ser på en annan. Giovanni har inga vänner bland dem.",
        },
      ],
      choices: [
        {
          id: "frivilligt",
          label: "Följ dem frivilligt.",
          intent: "Gå in som gäst, så att du kan gå ut som en.",
          outcomes: {
            auto: {
              next: "END",
              text: "De sätter en huva över ditt huvud, artigt, och leder dig genom öknen. Efter en timme slår en stor järndörr igen bakom dig med ett eko som inte tar slut.",
              effects: [
                { type: "flag", key: "viktoria.luxor", value: true },
                { type: "legacy", key: "giovanni-3:gick-frivilligt-till-eldhovet" },
                { type: "release" },
                {
                  type: "move",
                  place: "eldhovet",
                  reason: "travel",
                  note: "Du gick in i Eldhovet med en huva över ögonen, och en järndörr slog igen bakom dig.",
                },
              ],
            },
          },
        },
        {
          id: "villkor",
          label: "Följ med, men kräv att Marianna får tala fritt med dig innan proven börjar.",
          intent: "Gå in som gäst med ett villkor, inte som byte.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Alexei ler, som åt ett bra drag. Budbäraren nickar: villkoret är godtaget, inför vittnen. De sätter en huva över ditt huvud, artigt, och leder dig genom öknen. Järndörren slår igen bakom dig.",
              effects: [
                { type: "flag", key: "viktoria.luxor", value: true },
                { type: "flag", key: "viktoria.marianna-villkor", value: true },
                { type: "legacy", key: "giovanni-3:gick-frivilligt-till-eldhovet" },
                { type: "legacy", key: "giovanni-3:villkor-for-eldhovet" },
                { type: "release" },
                {
                  type: "move",
                  place: "eldhovet",
                  reason: "travel",
                  note: "Du gick in i Eldhovet med ett villkor som hovet hade godtagit inför vittnen.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Glycon skrattar. Villkor, säger han, ställer den som har något att ställa dem med. Men du går med av egen vilja, och det räknas. Järndörren slår igen bakom dig.",
              effects: [
                { type: "flag", key: "viktoria.luxor", value: true },
                { type: "legacy", key: "giovanni-3:gick-frivilligt-till-eldhovet" },
                { type: "release" },
                {
                  type: "move",
                  place: "eldhovet",
                  reason: "travel",
                  note: "Du gick in i Eldhovet med en huva över ögonen, och en järndörr slog igen bakom dig.",
                },
              ],
            },
          },
        },
        {
          id: "lilim",
          label: "Vägra, och gå ut i öknen dit Lilim har lovat att visa vägen.",
          intent: "Använda det Omega är skyldig dig, så att de inte kan hämta dig.",
          requires: [{ type: "flag", key: "viktoria.lilim-hjalp" }],
          outcomes: {
            auto: {
              next: "bakdorren",
              text: "Alexei ser efter dig när du går, och han följer inte efter. Ute i sanden väntar en kvinna i blodröd kappa. Hon säger ingenting. Hon går före, och spåren hon lämnar fyller vinden igen bakom er.",
              effects: [{ type: "legacy", key: "giovanni-3:lilim-visade-vagen" }],
            },
          },
        },
        {
          id: "vagra",
          label: "Vägra. Du går till graven på egen hand.",
          intent: "Inte gå in i ormarnas bo, och ta risken att de inte låter dig gå.",
          risk: "Lyckas det inte bär de dig dit.",
          roll: { pool: ["attributes.stamina", "virtues.courage"], difficulty: 8 },
          outcomes: {
            // Ett lyckat nej håller (redaktionella genomgången 13 december): det leder till kyrkans bakdörr,
            // inte till samma hov nästa natt.
            success: {
              next: "bakdorren",
              text: "Alexei ler och bugar sig, och de går. Ingen följer efter, som du kan se. Du har natten på dig.",
            },
            failure: {
              next: "END",
              text: "Du hinner vända dig om. Sedan är det svart, och när du vaknar ligger du på stengolv med en huva över huvudet och kan knappt röra dig.",
              effects: [
                { type: "flag", key: "viktoria.luxor", value: true },
                { type: "legacy", key: "giovanni-3:tagen-till-eldhovet" },
                { type: "blood", amount: -3 },
                { type: "release" },
                {
                  type: "move",
                  place: "eldhovet",
                  reason: "kidnapped",
                  note: "Setiterna bar dig in i Eldhovet med en huva över huvudet.",
                },
              ],
            },
          },
        },
      ],
    },
    bakdorren: {
      id: "bakdorren",
      present: ["Rosaura Rossellini"],
      text: "Det tar två nätter. Den andra hittar du kullen, korsformad på en slätt där inga andar finns, och en dörr som ligger lägre än den borde, halvt dold av sand och skräp från den förra stormen. Någon kommer redan mot den från andra hållet. De är två, och den främsta håller lampan så att hon ser dina skor utan att du ser hennes ansikte. Det är Rosaura Rossellini och hennes bror. Det finns mer än en väg in. Du behöver bestämma om någon får följa efter.",
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.vet-om-bakdorren" }],
          text: "Det är dörren du såg på kartan, i Omegas lampljus. Du visste att den fanns. Rosaura visste det inte, för hon har grävt på fel sida.",
        },
        {
          when: [{ type: "flag", key: "viktoria.lilim-provar" }],
          text: "Högt uppe på en dyn står en kvinna i blodröd kappa och ser på er. Omega håller sitt ord: hon prövar dig. Hon gör ingenting. Ännu.",
        },
      ],
      choices: [
        {
          id: "ensam",
          label: "Gå in ensam, och lämna en falsk led åt syskonen.",
          intent: "Vara först i graven, utan sällskap.",
          roll: { pool: ["attributes.wits", "abilities.survival"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Du drar dem efter dig en bit åt fel håll, och sedan går du in genom dörren medan de gräver vid den norra armen. Du är först. Marianna sitter fortfarande i Setiternas bur, om hon sitter där, och du har valt graven före henne.",
              effects: [
                { type: "flag", key: "viktoria.bakdorren", value: true },
                { type: "flag", key: "viktoria.forst-i-graven", value: true },
                { type: "legacy", key: "giovanni-3:valde-graven-fore-marianna" },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du tog dig in i Lasarus kyrka genom en bakdörr under sanden, före alla andra.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Rosaura genomskådar den falska leden, men hon är för sen. Ni kommer in samtidigt, genom varsin öppning, och hon vet att du var där först.",
              effects: [
                { type: "flag", key: "viktoria.bakdorren", value: true },
                { type: "legacy", key: "giovanni-3:valde-graven-fore-marianna" },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du tog dig in i Lasarus kyrka genom en bakdörr under sanden, med Rosaura Rossellini i hälarna.",
                },
              ],
            },
          },
        },
        {
          id: "rosaura",
          label: "Gå fram till Rosaura och erbjud samarbete, i den här enda frågan.",
          intent: "Använda hennes kunskap om vägen in, och stå bredvid en fiende i stället för mot.",
          roll: { pool: ["attributes.manipulation", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon sänker lampan. Hon vet hur man får upp en del av vägen; hennes andar har letat i veckor. Hennes villkor är att få välja ett av fynden och att slippa bli vaktad. Ni går in tillsammans. Ingen av er vänder ryggen åt den andra.",
              effects: [
                { type: "flag", key: "viktoria.bakdorren", value: true },
                { type: "flag", key: "viktoria.med-rosaura", value: true },
                { type: "legacy", key: "giovanni-3:samarbetade-med-rosaura" },
                {
                  type: "affected",
                  person: "Rosaura Rossellini",
                  key: "viktoria.rosaura-avtal",
                  kind: "lofte",
                  place: "lasarus-kyrka",
                  note: "Rosaura Rossellini fick löftet att välja ett av fynden i graven, och att inte bli vaktad.",
                },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du gick in i Lasarus kyrka bredvid Rosaura Rossellini, med ett avtal mellan er.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon skrattar. Hennes bror drar sin pistol. Ni kommer in i kyrkan ändå, men som fiender, och var för sig.",
              effects: [
                { type: "flag", key: "viktoria.bakdorren", value: true },
                { type: "release" },
                {
                  type: "move",
                  place: "lasarus-kyrka",
                  reason: "travel",
                  note: "Du tog dig in i Lasarus kyrka med syskonen Rossellini som fiender i mörkret.",
                },
              ],
            },
          },
        },
        {
          id: "tillbaka",
          label: "Vänd tillbaka till korsvägen och gå till Eldhovet ändå, för Mariannas skull.",
          intent: "Inte lämna henne i buren för en grav.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du går tillbaka. Vid korsvägen står Alexei, som om han visste. Han frågar ingenting. Han sätter en huva över ditt huvud, artigt, och leder dig genom öknen.",
              effects: [
                { type: "flag", key: "viktoria.luxor", value: true },
                { type: "legacy", key: "giovanni-3:gick-frivilligt-till-eldhovet" },
                { type: "legacy", key: "giovanni-3:vande-for-mariannas-skull" },
                { type: "release" },
                {
                  type: "move",
                  place: "eldhovet",
                  reason: "travel",
                  note: "Du gick in i Eldhovet för Mariannas skull, efter att ha stått vid gravens dörr.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};
