/**
 * Giovannikrönikan, del III, bok ett: anfallet (G10). Natten mellan festen och konklavet. Sabbat slår till mot
 * Ventrue, Giovanni har byggt blodhusen och ger anfallet de dödas ögon, och greve Dunlop går mot Valerius med sina
 * barn i vargform. Camarillans äldste kan vakta Kammarherren eller slå först mot blodhuset i Nottingham Dale.
 * Sabbats äldste är på Strecks krigsfest i Agar Town och väljer där: delta, stoppa honom för Lady Astors skull,
 * eller släppa fångarna. Allt detta är ett skynke. Medan London slåss går Ambrogino ner i Camdens grav.
 *
 * Fångarna i blodhusen skildras utan detaljer. Valet att släppa dem finns alltid.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { CAMARILLA, SABBAT } from "./viktoria-gemensamt.ts";

export const ANFALLET: Story = {
  id: "anfallet",
  version: 1,
  era: "1848",
  locked: true,
  title: "Anfallet",
  teaser: "Natten före konklavet. Sabbat har valt sin stund, och någon annan har valt samma.",
  type: "personal",
  register: "street",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.festen" },
    { type: "flag", key: "viktoria.anfallet", value: false },
  ],
  entry: "natten",
  nodes: {
    natten: {
      id: "natten",
      text: "Det kommer två nätter efter festen, en natt före konklavet, och det kommer med tre bud samtidigt. Brevet från Valerius har en fläck av köksfett från den som bar ut det: Sabbat är ute i natt, och han går till sitt tillhåll norr om Hampstead. Det andra budet är en pojke från Nottingham Dale som har sprungit hela vägen: det har kommit vagnar till huset på kyrkans mark. Den tredje budbäraren har ingen lapp. Han säger bara att dörren redan står öppen vid herrgården vid Themsen, där hundarna skulle ha skällt. Alla tre väntar på att få veta vem du skickar tillbaka, och vart du själv går. Du hinner till ett av ställena innan det avgörs.",
      variants: [
        {
          when: [SABBAT],
          text: "Det kommer två nätter efter festen, en natt före konklavet, och det kommer med tre bud. Ordet går bland Londons upproriska Sabbat: Strecks krigsparti samlas i blodhuset i Agar Town, i stadens värsta slum, och i natt blir det av. Lady Astor skickar ett sista bud. Hon vill inte att Sabbats blod spills. Men hon har inget emot att rebellerna förintas, om du tycker att det behövs. Dimman är så tjock att gaslyktorna bara är gula fläckar.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.marcel-kalla" }],
          text: "Det du lovade Marcel i Paris har gett dig det Valerius saknar: platsen. Agar Town. Flocken samlas där i natt, och de unga från Paris med dem.",
        },
        {
          when: [{ type: "flag", key: "viktoria.marcel-protokoll" }],
          text: "Violettas protokoll ligger i din rock. Agar Town står i det, med Marcels ord. Han är aska nu.",
        },
        {
          when: [{ type: "flag", key: "viktoria.marcel-tvingad" }],
          text: "Det Marcel sa när din vilja höll honom är sant: Agar Town. Han är aska nu, och det var inte han som valde att säga det.",
        },
        {
          when: [{ type: "flag", key: "viktoria.marcel" }],
          text: "Marcel kommer till dig i skymningen. Han har hört var de samlas, från de unga som var med i Paris. Agar Town, säger han, och han ser ut som om han vill följa med och slå ihjäl någon.",
        },
      ],
      choices: [
        {
          id: "vakta",
          label: "Gå till Valerius och stå vid hans sida. Skicka pojken tillbaka med en varning.",
          intent: "Skydda Kammarherren, för han är målet. Fångarna och kryptan får klara sig utan dig.",
          requires: [CAMARILLA],
          outcomes: { auto: { next: "valerius" } },
        },
        {
          id: "nottingham",
          label:
            "Sätt de fångna först: gå till huset i Nottingham Dale. Skicka Valerius bud tillbaka med en varning.",
          intent: "Rädda människorna på plats. Valerius får klara sig på varningen, och kryptan får vänta.",
          requires: [CAMARILLA, { type: "flag", key: "viktoria.nottingham" }],
          outcomes: { auto: { next: "blodhuset" } },
        },
        {
          id: "agar",
          label: "Gå till Strecks krigsfest i Agar Town.",
          intent: "Vara där det börjar.",
          requires: [SABBAT],
          outcomes: { auto: { next: "agar" } },
        },
        {
          id: "kryptan",
          label: "Gå till kryptan. Ge budbäraren namnet på den du vill att han hjälper i ditt ställe.",
          intent:
            "Vara först där Giovanni egentligen vill in. Valerius och fångarna får klara sig med det du skickar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Medan staden brinner i små eldar på tio ställen tar du dig ut till herrgården vid Themsen. Vakterna vid järndörren är döda. Hundarna är döda. Dörren står öppen, och från djupet hörs en röst som läser latin.",
              effects: [
                { type: "flag", key: "viktoria.anfallet", value: true },
                { type: "flag", key: "viktoria.forst-i-kryptan", value: true },
                // Valerius öde avgörs utan rollen: Geoffrey Leigh står i hans dörr i hennes ställe.
                { type: "flag", key: "viktoria.valerius-lever", value: true },
                { type: "flag", key: "viktoria.valerius-utan-dig", value: true },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    blodhuset: {
      id: "blodhuset",
      present: ["Catherine Baker"],
      text: "Huset i Nottingham Dale är nybyggt, på kyrkans gamla mark, av virke som köptes i mängder ingen förklarade. Vakterna är ghouler och slåss därefter. Inne i fållorna står människor som har hållits som boskap, för svaga för att springa. Det är Giovanni som har byggt det här åt Sabbat, som deras bidrag till anfallet. Andarna som vaktar huset flyr när du kommer in.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.catherine-skyddad" }],
          text: "Huset i Nottingham Dale är nybyggt, på kyrkans gamla mark, av virke som köptes i mängder som stod i Catherine Bakers andra bok. Hon står vid hörnet när du kommer, i sin grå klänning, med en lykta. Hon kom för att se det med egna ögon, säger hon, och för att visa dig bakdörren. Vakterna är ghouler. Inne i fållorna står människor som har hållits som boskap, för svaga för att springa. Andarna som vaktar huset flyr när du kommer in.",
        },
        {
          when: [{ type: "flag", key: "viktoria.catherine" }],
          text: "Huset i Nottingham Dale är nybyggt, på kyrkans gamla mark. Vakterna är ghouler och slåss därefter. Inne i fållorna står människor som har hållits som boskap, för svaga för att springa, och bland dem står Catherine Baker i sin grå klänning med svart kant. Hon förstod för mycket av siffrorna och gick hit för att se själv. Hon ser på dig och känner igen dig från kontoret. Det är Giovanni som har byggt det här åt Sabbat. Andarna som vaktar huset flyr när du kommer in.",
        },
      ],
      choices: [
        {
          id: "slappa",
          label: "Bryt upp fållorna och få ut alla.",
          intent: "Rädda dem som går att rädda, nu.",
          outcomes: {
            auto: {
              next: "valerius",
              text: "Det tar en timme. Några kan gå själva, andra måste bäras ut i dimman. Du lämnar dem vid en kyrka där en präst öppnar utan att fråga. Sedan är det dags att gå till Valerius; Sabbat är redan på väg.",
              effects: [
                { type: "legacy", key: "giovanni-3:slappte-fangarna" },
                {
                  type: "affected",
                  person: "Fångarna i blodhusen",
                  key: "viktoria.fangarna",
                  kind: "hjalp",
                  place: "agar-town",
                  note: "Människorna i fållorna i Nottingham Dale bars ut i dimman och lämnades vid en kyrka där en präst öppnade.",
                },
              ],
            },
          },
        },
        {
          id: "branna",
          label: "Få ut människorna och sätt eld på huset.",
          intent: "Se till att det inte går att använda igen.",
          risk: "En brand i London syns i hela staden.",
          outcomes: {
            auto: {
              next: "valerius",
              text: "Du bär ut dem först. Sedan tar elden virket fort. Brandkåren kommer för sent, och tidningarna skriver i morgon om en eldsvåda på ett bygge. De skriver inte om fållorna. Andarna som flydde har redan berättat för sin herre.",
              effects: [
                { type: "legacy", key: "giovanni-3:brande-blodhuset" },
                { type: "exposure", amount: 1 },
                {
                  type: "affected",
                  person: "Fångarna i blodhusen",
                  key: "viktoria.fangarna",
                  kind: "hjalp",
                  place: "agar-town",
                  note: "Människorna i Nottingham Dale bars ut innan huset brann, och ingen av dem kom tillbaka dit.",
                },
              ],
            },
          },
        },
      ],
    },
    agar: {
      id: "agar",
      present: ["Doktor Streck", "Marron"],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.med-streck" }],
          text: "Streck tar emot dig i dörren som en av sina egna. Det var du som höll med honom hos Lady Astor. Flocken vet det.",
        },
        {
          when: [{ type: "flag", key: "viktoria.streck-villkor" }],
          text: "Fållorna är färre än du hade väntat. Streck höll en del av villkoret: hälften av fångarna släpptes i går natt. Den andra hälften står kvar. Han ser på dig som om han vill veta om hälften räcker.",
        },
        {
          when: [{ type: "flag", key: "viktoria.streck-litar" }],
          text: "Han litar på dig. Han säger det inte, men han låter dig stå bakom honom.",
        },
      ],
      text: "Blodhuset i Agar Town är ett lagerhus i stadens värsta slum, utan avlopp och utan polis. De fattiga håller sig undan, för de vet att något fruktansvärt pågår där. Krigsfesten är i full gång. Fångarna hålls i fållor, och deras munnar är tysta på ett sätt som du inte vill se närmare på. Streck och hans flock dricker inför anfallet. Han ser på dig som en jämlike och skålar för dig. Han talar om den Antediluvianska Camarillans brott, och han använder Presence för att elda sina följeslagare; det syns. Marron har gjort festen till en pjäs med fångarna som skådespelare. Streck själv deltar inte. Han vill tala med dig om vad du tycker om Sabbat.",
      choices: [
        {
          id: "slappa",
          label: "Öppna fållorna medan de dricker, och få ut så många du kan.",
          intent: "Rädda fångarna, mitt i Sabbats egen fest.",
          risk: "Marron märker det. Han tycker inte om att bli avbruten.",
          roll: { pool: ["attributes.dexterity", "abilities.stealth"], difficulty: 7 },
          outcomes: {
            success: {
              next: "valerius",
              text: "Du för ut dem genom en sidodörr, två och tre i taget, och lämnar dem i dimman på andra sidan kanalen. Ingen märker det förrän flocken går ut för att börja. Streck ser på de tomma fållorna, sedan på dig, och ler som åt något han har lärt sig.",
              effects: [
                { type: "legacy", key: "giovanni-3:slappte-fangarna" },
                {
                  type: "affected",
                  person: "Fångarna i blodhusen",
                  key: "viktoria.fangarna",
                  kind: "hjalp",
                  place: "agar-town",
                  note: "Fångarna i Agar Town släpptes ut genom en sidodörr under Sabbats krigsfest och lämnades i dimman på andra sidan kanalen.",
                },
              ],
            },
            failure: {
              next: "valerius",
              text: "Du får ut några stycken innan Marron står i dörren. Han ser besviken ut, som en regissör vars skådespelare har gått. Streck lägger en hand på hans arm. Låt dem gå, säger han. Natten är lång. De andra blir kvar.",
              effects: [
                {
                  type: "affected",
                  person: "Fångarna i blodhusen",
                  key: "viktoria.fangarna",
                  kind: "hjalp",
                  place: "agar-town",
                  note: "Några av fångarna i Agar Town kom ut innan Marron stod i dörren. De andra blev kvar.",
                },
              ],
            },
          },
        },
        {
          id: "stoppa",
          label: "Ställ dig framför flocken och säg att det är slut, i Lady Astors namn.",
          intent: "Stoppa anfallet utan att spilla Sabbats blod.",
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 8 },
          outcomes: {
            success: {
              next: "valerius",
              text: "Hälften av dem lyssnar. Det räcker. Flocken splittras i dörren, och de som går gör det i små grupper, utan plan. Streck ser på dig utan vrede. Paris lärde mig allt jag behövde, säger han, och det här lärde mig resten. Han går ensam ut i dimman. Men Dunlop och hans barn har redan gått, säger Marron, och de lyssnar inte på någon.",
              effects: [
                { type: "flag", key: "viktoria.streck-stoppad", value: true },
                { type: "legacy", key: "giovanni-3:stoppade-streck" },
              ],
            },
            failure: {
              next: "valerius",
              text: "De skrattar. Streck skrattar inte; han skakar på huvudet, nästan sorgset. Flocken går ut i natten, och du står kvar bland fållorna. Dunlop och hans barn har redan gått, säger Marron i förbifarten. De går mot Kammarherren.",
            },
          },
        },
        {
          id: "folja",
          label: "Följ Streck ut när anfallet börjar.",
          intent: "Vara med där det avgörs.",
          outcomes: {
            auto: {
              next: "gaiman",
              text: "Flocken tar sig ut i dimman i små grupper. Streck går med dig, och han berättar vart: till en Ventrue som heter Joseph Gaiman, som har kontor på Oxford Street och som inte tror att Sabbat har mod att slåss.",
              effects: [{ type: "legacy", key: "giovanni-3:foljde-streck" }],
            },
          },
        },
      ],
    },
    gaiman: {
      id: "gaiman",
      present: ["Joseph Gaiman", "Doktor Streck"],
      text: "Joseph Gaiman sitter i sitt privata kontor på Oxford Street. Han har skickat hem alla sina människor för att ta hand om det anfallet kan ställa till med. Bara en ung Ventrue och tre ghouler är kvar hos honom. Han tror inte att Sabbat har magen för en strid, och det är därför han blir överraskad. Han är ett sekel äldre än du och av samma blod, och han är mycket stark i Dominate och Presence. Byggnaden sväljer ljud som en grav.",
      variants: [
        {
          when: [{ type: "legacy", key: "giovanni-2:raddade-gaiman" }],
          text: "Joseph Gaiman sitter i sitt privata kontor på Oxford Street. Han har skickat hem alla sina människor. Bara en ung Ventrue och tre ghouler är kvar hos honom. Han tror inte att Sabbat har magen för en strid. Sedan ser han dig i dörren, och han känner igen dig. Det var du som drog honom ur ett brinnande hus 1666. Han säger ditt namn, och det finns ingen rädsla i rösten, bara förvåning.",
        },
      ],
      choices: [
        {
          id: "anfall",
          label: "Gå på honom, med Streck vid din sida.",
          intent: "Ta en av Ventrue ur spelet i natt.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "valerius",
              text: "Han försöker vända er mot varandra med sin vilja, och för ett ögonblick ser Streck på dig med fel blick. Men du är äldre än hans makt. Gaiman faller, och Streck slår en påle genom hans hjärta och lämnar honom för Lady Astors folk att hitta. Han ska inte förintas, säger Streck. En fånge säger mer än en död.",
              effects: [{ type: "legacy", key: "giovanni-3:tog-gaiman" }],
            },
            failure: {
              next: "valerius",
              text: "Hans vilja slår in i din som en hammare, och för ett ögonblick vill du inget hellre än att skydda honom. När det släpper är han borta genom en bakdörr, med ett svärd i handen och den unga Ventrue efter sig. Han är på väg till Valerius. Streck svär.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "lat",
          label: "Stå still i dörren och låt honom gå förbi dig.",
          intent: "Ge honom en chans, oavsett vad Streck vill.",
          outcomes: {
            auto: {
              next: "valerius",
              text: "Han ser på dig en sekund för länge, och går. Streck ser också på dig. Han säger ingenting, men han kommer att minnas det, och han kommer att berätta det för andra.",
              effects: [
                { type: "legacy", key: "giovanni-3:lat-gaiman-ga" },
                {
                  type: "affected",
                  person: "Joseph Gaiman",
                  key: "viktoria.gaiman",
                  kind: "hjalp",
                  place: "woolwich",
                  note: "Joseph Gaiman fick gå förbi en Sabbatäldste i sin egen dörr, natten då Sabbat kom till Oxford Street.",
                },
              ],
            },
          },
        },
      ],
    },
    valerius: {
      id: "valerius",
      present: ["Valerius", "Greve Dunlop"],
      text: "Valerius har gömt sig i sitt hemliga tillhåll norr om Hampstead, och Giovannis andar hittar honom inte där. Men greve Dunlop gör det. Han och hans barn har lagt en ritual som låter dem spåra sitt byte i en hel vecka, och de har väntat. Nu kommer de i vargform genom dimman, tysta, fyra skuggor mellan träden. Valerius står i dörren med sina hundar.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.dunlop-avslojad" }],
          text: "Valerius har gömt sig i sitt hemliga tillhåll norr om Hampstead, och efter festen litar han inte på greven: han har fler vakter än vanligt och hundarna lösa. Det hjälper inte helt. Greve Dunlop och hans barn har lagt en ritual som låter dem spåra sitt byte i en hel vecka. Nu kommer de i vargform genom dimman, fyra skuggor mellan träden. Valerius står i dörren och väntar på dem.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.leigh-misstanker" }],
          text: "Geoffrey Leigh står vid grinden. Han ser dig, och han vet vem du är nu. Han väljer att inte säga något. Inte i natt.",
        },
      ],
      choices: [
        {
          id: "sla",
          label: "Ställ dig bredvid Valerius och möt vargarna.",
          intent: "Hålla Kammarherren vid liv till gryningen.",
          roll: { pool: ["attributes.strength", "abilities.brawl"], difficulty: 7 },
          outcomes: {
            success: {
              next: "budet",
              text: "Det är en kort och smutsig strid i mörkret. Arthur, den yngste, faller och reser sig inte. Dunlop drar sig tillbaka med de andra två, blödande, och försvinner i dimman. Valerius lever. Han säger ingenting, men han lägger en hand på din axel innan han går in.",
              effects: [
                { type: "flag", key: "viktoria.valerius-lever", value: true },
                { type: "legacy", key: "giovanni-3:raddade-valerius" },
                { type: "blood", amount: -2 },
              ],
            },
            failure: {
              next: "budet",
              text: "De är för många och för snabba. Dunlop når Valerius i dörren, och när det är över ligger Kammarherren i torpor, och greven och hans barn är borta i dimman. Lady Anne Bowesley kommer före gryningen med en Nosferatu som bär honom. Det är hon som håller London nu.",
              effects: [
                { type: "flag", key: "viktoria.valerius-lever", value: false },
                { type: "legacy", key: "giovanni-3:valerius-foll" },
                { type: "blood", amount: -3 },
              ],
            },
          },
        },
        {
          id: "varna",
          label: "Skrik en varning och dra Valerius in genom bakdörren.",
          intent: "Få honom därifrån utan att slåss.",
          roll: { pool: ["attributes.wits", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "budet",
              text: "Ni är ute genom köket och över muren innan vargarna når dörren. Hundarna stannar kvar och slåss, och ingen av dem överlever. Valerius ser tillbaka på huset en gång. Sedan går han, med dig, mot staden.",
              effects: [
                { type: "flag", key: "viktoria.valerius-lever", value: true },
                { type: "legacy", key: "giovanni-3:raddade-valerius" },
              ],
            },
            failure: {
              next: "budet",
              text: "Du hinner inte. Vargarna är inne innan dörren är stängd. När det är över ligger Valerius i torpor. Lady Anne Bowesley kommer före gryningen och tar hand om honom. Det är hon som håller London nu.",
              effects: [
                { type: "flag", key: "viktoria.valerius-lever", value: false },
                { type: "legacy", key: "giovanni-3:valerius-foll" },
              ],
            },
          },
        },
        {
          id: "se",
          label: "Stå kvar i dimman och låt greven göra det han kom för.",
          intent: "Låta Camarillan förlora sin kammarherre utan att Sabbats blod spills.",
          requires: [SABBAT],
          outcomes: {
            auto: {
              next: "budet",
              text: "Det går fort. När det är över ligger Valerius i torpor i sin egen dörr, och greven och hans barn är borta. Lady Anne Bowesley kommer före gryningen och tar hand om sin skapare. Det är hon som håller London nu, och hon vet inte vem som stod i dimman.",
              effects: [
                { type: "flag", key: "viktoria.valerius-lever", value: false },
                { type: "legacy", key: "giovanni-3:valerius-foll" },
              ],
            },
          },
        },
      ],
    },
    budet: {
      id: "budet",
      text: "Det är några timmar kvar till gryningen när budet kommer, från en av Valerius män, eller från en av Lady Astors skuggor: herrgården vid Themsen. Vakterna vid järndörren är döda, hundarna också. Dörren står öppen. Någon är nere i kryptan, och har varit det sedan midnatt.",
      choices: [
        {
          id: "ga",
          label: "Gå dit, nu.",
          intent: "Hinna fram innan det han söker är hans.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du tar dig genom en stad som brinner i små eldar på tio ställen, ut mot herrgården vid Themsen.",
              effects: [{ type: "flag", key: "viktoria.anfallet", value: true }, { type: "release" }],
            },
          },
        },
      ],
    },
  },
};
