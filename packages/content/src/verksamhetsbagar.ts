/**
 * Verksamhetsbågar: berättelser för den som äger en rörelse. Varje rörelse har en människa som driver den och en
 * fråga som hör till henne (se katalogen). Här får frågan en scen. Bara ägaren ser bågen, och valen ändrar både
 * människan och rörelsen.
 */
import type { Story } from "../../rules-engine/src/index.ts";

/** Kafé Sundet: Marja Lind, 61 år. Hennes hjärta. Hon borde sluta jobba nätter. */
export const MARJAS_HJARTA: Story = {
  id: "marjas-hjarta",
  version: 1,
  title: "Marjas hjärta",
  teaser:
    "Marja Lind står med handen mot bröstet bakom disken på Kafé Sundet. Hon säger att det är halsbränna.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "business", slug: "kafe-sundet" }],
  nodes: {
    start: {
      id: "start",
      text: "Klockan är tre. Espressomaskinen väser. Marja sätter sig på pallen bakom kassan, vilket hon aldrig gör, och andas med öppen mun. ”Det går över”, säger hon. ”Det har gått över förut.” Du hör hennes hjärta. Det slår fel: två slag, en paus, ett slag som inte riktigt tar.",
      choices: [
        {
          id: "close",
          label: "Säg åt henne att sluta jobba nätter. Du ordnar någon annan.",
          intent: "Ge henne livet tillbaka, och betala för det.",
          risk: "Kaféet blir ett annat utan henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon protesterar en stund, och sedan gråter hon, mest av lättnad. En vecka senare står en ung man från Åbo bakom disken. Han gör sämre kaffe. Marja kommer förbi ibland, på dagtid, och lämnar bullar som du aldrig äter.",
              effects: [
                {
                  type: "business",
                  slug: "kafe-sundet",
                  loyalty: -1,
                  capital: -300,
                  note: "Marja slutar jobba nätter. En ny människa står bakom disken, och han känner dig inte.",
                },
                {
                  type: "insight",
                  key: "marja-dagtid",
                  title: "Marja lever på dagen nu",
                  text: "Jag gav bort något jag hade nytta av, för att en människa skulle få leva.",
                },
              ],
            },
          },
        },
        {
          id: "blood",
          label: "Ge henne av ditt blod. Bara lite, så att hjärtat orkar.",
          intent: "Behålla henne, och hålla henne vid liv.",
          risk: "Hon blir din på ett sätt hon inte har valt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du blandar det i hennes kaffe. Hon dricker utan att titta. Färgen kommer tillbaka i ansiktet nästan genast, och hon skrattar åt sig själv. Nästa natt väntar hon på dig vid dörren. Hon har aldrig väntat på någon förut.",
              effects: [
                { type: "humanity_check", reason: "Du band en människa till dig utan att fråga." },
                {
                  type: "business",
                  slug: "kafe-sundet",
                  loyalty: 2,
                  note: "Marja orkar igen. Hon väntar på dig nu, varje natt.",
                },
                { type: "flag", key: "marja.blod", value: true },
              ],
            },
          },
        },
        {
          id: "nothing",
          label: "Låt henne sitta. Det går nog över.",
          intent: "Inte lägga dig i.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det går över. Hon reser sig och torkar disken. Du går innan hon hinner tacka för att du stannade.",
              effects: [
                { type: "flag", key: "marja.ingenting", value: true },
                {
                  type: "later",
                  nights: 5,
                  note: "Marja Lind fördes till Sahlgrenska i natt med ambulans. Kaféet är stängt, med en handskriven lapp på dörren.",
                  effects: [
                    {
                      type: "business",
                      slug: "kafe-sundet",
                      loyalty: -2,
                      level: -1,
                      note: "Kafé Sundet stod stängt en vecka.",
                    },
                  ],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

/** Biograf Röda Kvarn: Sixten, maskinist, 74 år. Vem tar över när han dör? */
export const SIXTENS_ARV: Story = {
  id: "sixtens-arv",
  version: 1,
  title: "Sixtens arv",
  teaser:
    "Sixten har lagt fram ett kuvert i maskinrummet. Det står ditt namn på det, stavat som han tror att det stavas.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "business", slug: "roda-kvarn", minLoyalty: 2 }],
  nodes: {
    start: {
      id: "start",
      text: "I kuvertet ligger en nyckelknippa och en lapp. ”Läkaren säger våren. Jag vill att någon ska veta hur man lägger i en kolbåge. Noah är elva och barnbarn till min syster. Han kan sitta still i två timmar. Det kan ingen annan i den åldern.” Sixten står i dörren till maskinrummet och låtsas att han inte väntar på svar.",
      choices: [
        {
          id: "noah",
          label: "Säg ja. Noah får lära sig, på fredagarna, i den tidiga visningen.",
          intent: "Låta biografen överleva honom, i en människas händer.",
          risk: "Ett barn i ditt maskinrum, år efter år.",
          outcomes: {
            auto: {
              next: "END",
              text: "Sixten nickar som om det var självklart. Den första fredagen står Noah på en ölback för att nå projektorn och säger ”wow” när ljuset tänds. Du ser det från sista raden. Ingen av dem vet att du var där.",
              effects: [
                {
                  type: "business",
                  slug: "roda-kvarn",
                  loyalty: 2,
                  note: "Sixten lär Noah att köra projektorn. Röda Kvarn har en framtid.",
                },
                {
                  type: "insight",
                  key: "sixten-noah",
                  title: "Noah på ölbacken",
                  text: "Ett barn lär sig att tända ljuset i en salong där jag sitter i mörkret.",
                },
              ],
            },
          },
        },
        {
          id: "chain",
          label: "Säg att en kedja har hört av sig. Biografen kan byggas om, med digital projektor.",
          intent: "Göra något av den medan det går.",
          risk: "Det som gör stället till det det är försvinner.",
          outcomes: {
            auto: {
              next: "END",
              text: "Sixten säger ingenting. Han lägger tillbaka nycklarna i kuvertet och kuvertet i fickan. I februari river de sammetsstolarna. Det blir fler visningar och färre som stannar efter eftertexterna.",
              effects: [
                {
                  type: "business",
                  slug: "roda-kvarn",
                  loyalty: -2,
                  level: 1,
                  visibility: 1,
                  note: "Röda Kvarn byggs om. Fler kommer, men ingen av dem minns Sixten.",
                },
              ],
            },
          },
        },
        {
          id: "keys",
          label: "Ta nycklarna själv. Du lär dig.",
          intent: "Bära det själv, i mörkret där du ändå finns.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han visar dig hela natten: kolstavar, spolar, hur man hör att filmen är på väg att slita sig. Hans händer skakar och dina gör det inte. Vid gryningen säger han att du har fallenhet, och att han inte förstår varför du aldrig blir trött.",
              effects: [
                {
                  type: "insight",
                  key: "sixten-maskinen",
                  title: "Ljuset i maskinrummet",
                  text: "Jag kan köra en projektor från 1950. En gammal man lärde mig det, för att han trodde att jag skulle leva längre än han.",
                },
                {
                  type: "business",
                  slug: "roda-kvarn",
                  loyalty: 1,
                  note: "Sixten litar på dig med maskinen.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

/** Sjömanskyrkan: diakonen Elsa Berg. Att jaga bland dem som söker skydd. */
export const DE_SOM_INGEN_SAKNAR: Story = {
  id: "de-som-ingen-saknar",
  version: 1,
  title: "De som ingen saknar",
  teaser:
    "Diakonen Elsa Berg har börjat skriva upp namnen på dem som sover i värmestugan. Hon har märkt att några inte kommer tillbaka.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  entry: "start",
  requires: [{ type: "business", slug: "sjomanskyrkan", extraction: ["hart", "utsugning"] }],
  nodes: {
    start: {
      id: "start",
      text: "Pärmen ligger öppen på bordet i köket. Namn, datum, ibland bara ”mannen med hunden”. Bakom några har Elsa ritat ett litet kors med blyerts. ”Jag vet att de flyttar runt”, säger hon. ”Men Jonny har sovit här varje natt i tre år. Och nu har han inte kommit på en vecka.” Hon tittar på dig. Hon tror att du är den som betalar räkningarna.",
      choices: [
        {
          id: "stop",
          label: "Sluta jaga här. Säg att du ska höra med polisen.",
          intent: "Låta kyrkan vara det den är.",
          risk: "Du tar mindre ur den. Det kostar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Elsa tackar dig. Hon säger att hon har bett för det. Du går ut i snön och vet att du måste hitta mat någon annanstans i natt, och nästa natt, och natten efter den.",
              effects: [
                {
                  type: "business",
                  slug: "sjomanskyrkan",
                  loyalty: 2,
                  visibility: -1,
                  note: "Elsa slutar räkna. Värmestugan är ett skydd igen. Ta varsamt nu, annars var det förgäves.",
                },
                { type: "flag", key: "sjomanskyrkan.slutat", value: true },
              ],
            },
          },
        },
        {
          id: "pages",
          label: "Ta pärmen. Säg att du ska lämna den till rätt person.",
          intent: "Få bort spåren.",
          risk: "Elsa märker att hon aldrig får höra något mer.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon ger dig pärmen med båda händerna. Hemma bläddrar du i den. Under Jonnys namn har hon skrivit: ”Tycker om Cornelis. Har en dotter i Borås.” Du bränner den. Det tar lång tid för papper att brinna när man vill att det ska gå fort.",
              effects: [
                { type: "humanity_check", reason: "Du brände det sista som visste att de fanns." },
                {
                  type: "business",
                  slug: "sjomanskyrkan",
                  loyalty: -1,
                  visibility: -2,
                  note: "Pärmen finns inte längre. Elsa frågar inte efter den, men hon tittar annorlunda på dig.",
                },
              ],
            },
          },
        },
        {
          id: "truth",
          label: "Berätta något som är nästan sant: att någon jagar dem, och att du ska stoppa det.",
          intent: "Göra henne till en allierad.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Elsa lyssnar och nickar och säger att hon har vetat att något var fel. Från och med nu berättar hon för dig vem som inte har kommit, och vem som har frågat efter vem. Hon tror att ni är på samma sida. Ibland är ni det.",
              effects: [
                {
                  type: "business",
                  slug: "sjomanskyrkan",
                  loyalty: 1,
                  note: "Elsa berättar för dig vem som försvinner, och vem som frågar.",
                },
                {
                  type: "knowledge",
                  key: "sjomanskyrkan.elsa",
                  title: "Elsas pärm",
                  text: "Diakonen Elsa Berg håller ordning på vilka som sover i värmestugan, och berättar för dig när någon försvinner.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon hör att något inte stämmer. Hon säger inget, men nästa natt sitter en polis i värmestugan och dricker kaffe, och han stannar till gryningen.",
              effects: [
                {
                  type: "business",
                  slug: "sjomanskyrkan",
                  loyalty: -1,
                  visibility: 2,
                  note: "Elsa har pratat med polisen. Sjömanskyrkan syns.",
                },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VERKSAMHETSBAGAR: readonly Story[] = [MARJAS_HJARTA, SIXTENS_ARV, DE_SOM_INGEN_SAKNAR];
