/**
 * Giovannikrönikan, del III, bok ett, slutet: kryptan (G10). Camdens grav under Valerius herrgård vid Themsen.
 * Ambrogino läser den tre timmar långa ritualen som John Dunsirn översatte. Rollen kan avbryta honom, och då går han
 * genom en port till skuggvärlden; eller vänta. Graven har sex vampyrskallar, Camdens kropp och ett brev på
 * grekiska som pekar mot Egypten och Lasarus, Kappadocius lärjunge, och mot en karta som stjärnorna ritar i taket
 * vart fyrtionde år. Sedan kommer Durga Syn, krokigare än för fyra hundra år sedan, och läser rollens öde med en
 * röd fjäder.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { NY_AELDSTE, SER_DE_DODA } from "./viktoria-gemensamt.ts";

export const KRYPTAN: Story = {
  id: "kryptan",
  version: 1,
  era: "1848",
  locked: true,
  title: "Kryptan",
  teaser: "Under Kammarherrens hus läser någon latin för de döda.",
  type: "personal",
  register: "private",
  area: "london",
  themes: ["violence"],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "viktoria.anfallet" },
    { type: "flag", key: "viktoria.bok1", value: false },
  ],
  entry: "nedgangen",
  nodes: {
    nedgangen: {
      id: "nedgangen",
      present: ["Ambrogino Giovanni", "Lucretia Giovanni"],
      text: "Kryptan är ett tomt förrådsrum av grå sten med runor på varje vägg. I mitten av golvet står Ambrogino Giovanni och läser, och runorna lyser svagt där han pekar. Lucretia står vid trappan med klingan dragen och ser på dig som på en gammal bekant. Ritualen har pågått i timmar. Något i golvet har börjat röra sig, en stenhäll som lyfter sig en tum i taget.",
      variants: [
        {
          when: [{ type: "flag", key: "viktoria.forst-i-kryptan" }],
          text: "Kryptan är ett tomt förrådsrum av grå sten med runor på varje vägg. I mitten av golvet står Ambrogino Giovanni och läser, och runorna lyser svagt där han pekar. Lucretia står vid trappan med klingan dragen. Du är tidig. Ritualen har nyss börjat, och han behöver tre timmar till. Han ser upp på dig och ser för första gången sedan London brann nästan förvånad ut.",
        },
      ],
      notices: [
        {
          when: [{ type: "flag", key: "viktoria.valerius-mandat" }],
          text: "Det står redan två av Valerius män i kyrkogården när du kommer. Han skickade dem hit efter att ha läst Mariannas brev. De nickar åt dig, och de går inte.",
        },
        {
          when: [SER_DE_DODA],
          text: "Rummet är tomt på andar. Det är det enda stället i London där du inte ser några. Något håller dem borta.",
        },
        {
          when: [{ type: "flag", key: "viktoria.dunsirn-varnad" }],
          text: "Lucretia nickar mot dig. Vi visste att du skulle komma, säger hon. Dunsirns andar såg dig i bryggeriet.",
        },
      ],
      choices: [
        {
          id: "avbryt",
          label: "Gå förbi Lucretia och bryt hans ritual.",
          intent: "Inte låta honom få det han söker.",
          roll: { pool: ["attributes.dexterity", "abilities.melee"], difficulty: 8 },
          outcomes: {
            success: {
              next: "oppna",
              text: "Du är förbi henne innan hon har förstått att du inte tänker slåss med henne. Din hand slår genom det han ritar i luften, och runorna slocknar. Ambrogino ser på dig utan vrede. Han säger något på ett språk som inte är latin, och luften bakom honom öppnar sig som ett sår: grå, kall och full av röster. Skuggvärlden. Han går in, och Lucretia går efter honom, och det stänger sig bakom dem.",
              effects: [
                { type: "flag", key: "viktoria.avbrot-ambrogino", value: true },
                { type: "legacy", key: "giovanni-3:avbrot-ambrogino" },
              ],
            },
            failure: {
              next: "graven",
              text: "Lucretia möter dig, och hon leker inte. När du har tagit dig förbi henne står Ambrogino redan nere i hålet i golvet. Han kommer upp med ett gulnat papper, läser det i lugn och ro, och lägger det tillbaka där det låg. Så att det blir rättvist, säger han. Sedan öppnar han luften bakom sig som ett sår och går in i skuggvärlden, och Lucretia följer efter.",
              effects: [
                { type: "legacy", key: "giovanni-3:ambrogino-last-forst" },
                { type: "blood", amount: -2 },
              ],
            },
          },
        },
        {
          id: "vittne",
          label: "Gå upp igen och hämta någon som kan vittna om vad som kommer ut ur graven.",
          intent: "Låta det som hittas här ha ett vittne, även om du inte stoppar öppningen.",
          roll: { pool: ["attributes.charisma", "abilities.leadership"], difficulty: 6 },
          outcomes: {
            success: {
              next: "graven",
              text: "Du hittar Lady Anne Bowesley i hallen, med två av Valerius män. Hon följer dig ner. När ni kommer tillbaka står Ambrogino nere i hålet i golvet med ett gulnat papper i handen. Han läser det, ser upp på er, och lägger det tillbaka. Så att det blir rättvist, säger han. Sedan öppnar han luften bakom sig som ett sår och går in i skuggvärlden, och Lucretia följer efter. Lady Anne har sett allt. Hon kan vägra att berätta det, men hon kan inte påstå att hon inte såg.",
              effects: [
                { type: "flag", key: "viktoria.anne-vittne", value: true },
                { type: "legacy", key: "giovanni-3:anne-vittnade-i-kryptan" },
                { type: "legacy", key: "giovanni-3:ambrogino-last-forst" },
              ],
            },
            failure: {
              next: "graven",
              text: "Det finns ingen i hallen som vill gå ner. När du kommer tillbaka ensam har Ambrogino redan läst och lagt papperet på hällen, och han är på väg in i luften bakom sig. Så att det blir rättvist, säger han.",
              effects: [{ type: "legacy", key: "giovanni-3:ambrogino-last-forst" }],
            },
          },
        },
        {
          id: "vanta",
          label: "Stanna i trappan och se vad han öppnar.",
          intent: "Låta honom göra arbetet, och ta det sedan.",
          outcomes: {
            auto: {
              next: "graven",
              text: "Han läser i en timme till. Sedan reser sig hällen, och han går ner. När han kommer upp har han ett gulnat papper i handen. Han läser det i lugn och ro, ser upp på dig, och lägger det på hällen. Så att det blir rättvist, säger han. Sedan öppnar han luften bakom sig som ett sår och går in i skuggvärlden, och Lucretia följer efter.",
              effects: [{ type: "legacy", key: "giovanni-3:ambrogino-last-forst" }],
            },
          },
        },
        {
          id: "obfuscate",
          label: "Gå ner i kryptan utan att någon ser dig.",
          intent: "Komma nära Ambrogino innan han vet att du är där.",
          requires: [{ type: "trait", ref: "disciplines.obfuscate", min: 1 }],
          roll: { pool: ["attributes.dexterity", "disciplines.obfuscate"], difficulty: 8 },
          outcomes: {
            success: {
              next: "graven",
              text: "Du går nedför trappan som en skugga går. Lucretia ser rakt genom dig. Ambrogino läser vidare, och du står så nära att du kan läsa runorna över hans axel.",
              effects: [
                { type: "blood", amount: -1 },
                { type: "legacy", key: "giovanni-kraft:kryptan-nedgangen-obfuscate" },
              ],
            },
            failure: {
              next: "graven",
              text: "Lucretia ser rakt genom dig, och sedan säger hon ditt namn, lugnt, utan att vända på huvudet. Hon har lärt sig att lyssna efter det man inte ser.",
              effects: [{ type: "blood", amount: -1 }],
            },
          },
        },
      ],
    },
    oppna: {
      id: "oppna",
      text: "Hällen ligger kvar i golvet, en tum ovanför de andra. Ritualen är bruten. Det finns tre timmars arbete i runorna på väggarna för den som kan läsa dem, och det är några timmar kvar till gryningen.",
      choices: [
        {
          id: "runorna",
          label: "Läs runorna och gör ritualen själv.",
          intent: "Öppna graven med de dödas egna ord.",
          requires: [{ type: "trait", ref: "disciplines.thaumaturgy", min: 3 }],
          roll: { pool: ["attributes.intelligence", "abilities.occult"], difficulty: 7 },
          outcomes: {
            success: {
              next: "graven",
              text: "Det tar nästan tre timmar. När du är klar har hällen fått handtag, som om den alltid haft dem.",
              effects: [{ type: "legacy", key: "giovanni-3:oppnade-graven-sjalv" }],
            },
            failure: {
              next: "graven",
              text: "Du gör ett fel i andra timmen, och det kostar dig blod att rätta det. Men hällen får handtag till slut.",
              effects: [{ type: "blood", amount: -2 }],
            },
          },
        },
        {
          id: "pachard",
          label: "Skicka efter Monsieur Pachard, som du lovade fragmentet.",
          intent: "Låta en trollkarl göra det, mot ett pris.",
          requires: [{ type: "legacy", key: "giovanni-3:lovade-pachard" }],
          outcomes: {
            auto: {
              next: "graven",
              text: "Han kommer på en halvtimme, med armen i en mitella, och ser ut som en man som har väntat på det här i hela sitt liv. Han gör ritualen på två timmar. Han vill ha andra valet av det som ligger i graven, säger han. Han får det.",
              effects: [{ type: "legacy", key: "giovanni-3:pachard-oppnade" }],
            },
          },
        },
        {
          id: "lyfta",
          label: "Lyft hällen med kraft.",
          intent: "Göra med styrka det andra gör med ord.",
          roll: { pool: ["attributes.strength", "abilities.athletics"], difficulty: 8 },
          outcomes: {
            success: {
              next: "graven",
              text: "Stenen är oerhört tung, och den gör motstånd som om den inte vill. Men den lyfter.",
            },
            failure: {
              next: "graven",
              text: "Det tar resten av natten och mer blod än du tycker om. Men den lyfter till slut.",
              effects: [{ type: "blood", amount: -3 }],
            },
          },
        },
        {
          id: "ghoulen",
          label: "Låt Ambroginos ghoul lyfta hällen åt dig, mot att han får gå härifrån levande.",
          intent: "Spara krafterna och ge en tjänare en väg ut, och låta honom veta vad som finns där nere.",
          outcomes: {
            auto: {
              next: "graven",
              text: "Han heter Silas, och hans herre lämnade honom här när luften öppnade sig. Han lyfter hällen med en hävstång och en gammal grävares vana, och han ser ner i mörkret innan du hinner hindra honom. Sedan går han, som ni kom överens om. Han vet nu vad som ligger där nere, och han har ingen herre att berätta det för.",
              effects: [
                { type: "legacy", key: "giovanni-3:slappte-silas" },
                {
                  type: "affected",
                  person: "Silas",
                  key: "viktoria.silas",
                  kind: "hjalp",
                  place: "sacred-heart",
                  note: "Silas, Ambroginos övergivna ghoul, fick gå levande ur kryptan mot att han lyfte hällen.",
                },
              ],
            },
          },
        },
      ],
    },
    graven: {
      id: "graven",
      text: "Under hällen finns en kammare, tre meter hög. Det doftar sött av begravningsblommor, märkligt nog fortfarande. Väggarna är av slät, mörk marmor. En sarkofag står mot ena väggen, och längs de andra står låga stenpelare. På varje pelare vilar en vampyrskalle, sex stycken, och deras ögonhålor stirrar ut i mörkret. I sarkofagen ligger Thomas Camden, Kappadocier och en gång kammarherre åt prinsen Mithras: torr och välbevarad, med huvudet avhugget och lagt tillrätta, i en mörkgrå kåpa från trettonhundratalet. I väggen sitter ett skrin av järn. I skrinet ligger ett enda gulnat brev, skrivet på klassisk grekiska.",
      notices: [
        {
          when: [{ type: "trait", ref: "disciplines.auspex", min: 3 }],
          text: "Du rör vid en av skallarna, och du ser. Sex Giovanni kom för att döda Camden. Han tog två av dem, den ena med huvudet och den andra med tänderna. De fyra andra såg sist en rasande Mithras komma ner över dem, efter att det redan var för sent för hans kammarherre.",
        },
      ],
      choices: [
        {
          id: "lasa",
          label: "Läs brevet själv.",
          intent: "Veta vad Camden ville att någon skulle veta.",
          requires: [{ type: "language", lang: "grekiska" }],
          outcomes: { auto: { next: "brevet" } },
        },
        {
          id: "tyda",
          label: "Tyd det du kan, ord för ord.",
          intent: "Få ut det viktigaste innan gryningen.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 7 },
          outcomes: {
            success: { next: "brevet", text: "Det går långsamt, men det går." },
            failure: {
              next: "brevet",
              text: "Du förstår hälften. Resten förstår du senare, när någon som kan grekiska har läst det för dig.",
            },
          },
        },
      ],
    },
    brevet: {
      id: "brevet",
      text: "Camden skrev det före sin död, till den som skulle hitta honom. Sargonfragmentet, eller det som återstår av hemligheten, finns i Egypten, i Lasarus lya. Lasarus var en av Kappadocius lärjungar. Var lyan ligger har Camden inte skrivit, för breven kan läsas av fel ögon. Men han har byggt en karta. Kristallerna i gravens tak fångar stjärnljuset en natt vart fyrtionde år och ritar en bild på sarkofagen. Den syntes senast i februari 1840. Den syns nästa gång i februari 1882.",
      choices: [
        {
          id: "ta",
          label: "Ta brevet, och lämna graven som den är.",
          intent: "Ha nyckeln, och låta de döda vara.",
          outcomes: {
            auto: {
              next: "durga",
              effects: [
                {
                  type: "item",
                  key: "camdens-brev",
                  name: "Camdens brev",
                  description:
                    "Ett gulnat brev på klassisk grekiska, från en Kappadocier till den som hittar honom.",
                  state: "dormant",
                },
                { type: "legacy", key: "giovanni-3:camdens-brev" },
              ],
            },
          },
        },
        {
          id: "kopiera",
          label: "Skriv av det och lägg tillbaka originalet.",
          intent: "Inte ta något från en grav som inte är din.",
          outcomes: {
            auto: {
              next: "durga",
              text: "Du skriver av det med din egen hand och lägger tillbaka brevet i skrinet. Det är Valerius hus. Det är Camdens grav.",
              effects: [{ type: "legacy", key: "giovanni-3:camdens-brev" }],
            },
          },
        },
      ],
    },
    durga: {
      id: "durga",
      present: ["Durga Syn"],
      text: "Hon står i trappan när du kommer upp. Durga Syn, bara krokigare och mer sliten än för fyra hundra år sedan; men det finns liv i hennes ögon, och hon utstrålar något som nästan är kraft. Hon luktar svagt av varg. Ödet har dragit dig hit, säger hon. Hon har kommit för att läsa din framtid, om du tillåter det. Det här är en farlig tid för dig, säger hon. Hjulet snurrar, och du är bunden vid det.",
      variants: [
        {
          when: [NY_AELDSTE],
          text: "Hon står i trappan när du kommer upp: den gamla kvinnan från din dröm, krokig och sliten, med liv i ögonen. Hon luktar svagt av varg. Du har aldrig sett henne vaken, men hon vet ditt namn. Ödet har dragit dig hit, säger hon, fast du inte var en av dem jag väntade på. Det gör ingenting. Hjulet tar den det vill ha. Hon har kommit för att läsa din framtid, om du tillåter det.",
        },
      ],
      choices: [
        {
          id: "lasa",
          label: "Låt henne läsa.",
          intent: "Veta vad hon ser, även om det kostar.",
          outcomes: { auto: { next: "synen" } },
        },
        {
          id: "avboja",
          label: "Avböj. Ditt öde är ditt eget.",
          intent: "Inte låta en gammal kvinna bestämma vad du är.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon blir inte förolämpad. Jag reser igen om tre nätter, säger hon. Ångrar du dig, fråga efter mig högt, så hittar jag dig. Innan hon går säger hon en sak till: Marianna går bland ökenormar nu, och de som jagar henne är inte långt efter.",
              effects: [
                { type: "flag", key: "viktoria.bok1", value: true },
                { type: "legacy", key: "giovanni-3:avbojde-durga" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
    synen: {
      id: "synen",
      present: ["Durga Syn"],
      text: "Hon använder inte blodägget den här gången. Hon tar fram en lång, lysande röd fjäder med gul och orange spets, sätter sig och sjunger, och viftar långsamt med fjädern tills hon är i trans. Rummet förvrids och faller ihop och blir svart. Sedan en ödemark. En huggorm lämnar slingrande spår i sanden. Du ser dig själv dricka ur en flod av levande blod som rinner ur en kropp, och kroppen är Claudius Giovannis. Bilden krusar sig som vatten när någon kastar en sten. Nu står du i en stad av stål och glas, större än London, bland vagnar utan hästar och människor i skrikiga kläder som inte ser dig. Varje yta har spindelvävsmönster av förstörelse. Slöjan mellan levande och döda är tunn, och bakom den samlas de döda i legioner. Sedan dånar mörkret ner, och en flod av brackigt blod väller ur ådrorna på en monstruös Augustus Giovanni och översvämmar gatorna. Blodet är äldre och starkare, och lukten av det tar andan ur dig.",
      choices: [
        {
          id: "vakna",
          label: "Vakna.",
          intent: "Komma tillbaka från det hon visade.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du ligger på golvet i trappan. Durga Syn sitter bredvid dig och stryker dig över håret som man gör med ett barn. Gehenna kommer, säger hon. Du ska vara där. Innan det: öknen, och floden ur Claudius. Marianna går bland ökenormar nu. Sedan reser hon sig och går, och du hör henne inte gå.",
              effects: [
                { type: "flag", key: "viktoria.bok1", value: true },
                { type: "legacy", key: "giovanni-3:sag-synen" },
                { type: "release" },
              ],
            },
          },
        },
      ],
    },
  },
};
