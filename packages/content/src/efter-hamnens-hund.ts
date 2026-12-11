/**
 * Efter Hamnens hund: uppföljningen av Första natten i Vinterhamn. Det spelaren valde hos Ruth, hos Viktor och
 * i trapphallen ger var sitt nästa drag in i Vittnet från kaj 4. Två spelare som valt olika når samma stadskris
 * med olika minnen och olika ingångar.
 *
 * Tre steg (fe.1 … fe.3): först det Ruth satte igång, sedan Viktors läge, sist Alvas eller Toves väg till hovet.
 * Varje steg har flera versioner; villkoren gör att rollen får den som hör till hennes egen historia. Stegen
 * erbjuds bara medan kaj 4 pågår. Är frågan redan avgjord när rollen kommer dit får hon epilogen i stället.
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

const THREAD = { id: "efter-hamnens-hund", title: "Efter Hamnens hund" };
const KAJ4 = "vittnet-fran-kaj-4";
const VITTNESMAL = "kaj4.viktors-vittnesmal";

// ---------------------------------------------------------------------------------------------------------------
// Steg 1: det Ruth satte igång
// ---------------------------------------------------------------------------------------------------------------

export const FE_GRA_ROCKEN: Story = {
  id: "fe-gra-rocken",
  version: 1,
  title: "Mannen i grå rock",
  teaser: "En kioskbiträde vid Centralstationen minns en lång man som köpte en färjebiljett med kontanter.",
  type: "personal",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.hjalper-ruth" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation:
      "Du lovade Ruth att hålla ögonen öppna. Vid Centralstationen har någon sett en lång man i grå rock.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Pressbyrån i Centralstationens hall har öppet hela natten. Biträdet är en man i sextioårsåldern som läser korsord mellan kunderna. När du nämner en grå rock lägger han ner pennan. ”Lång. Betalade en färjebiljett med en femhundring och väntade inte på växeln. Han hade handskar fast det inte var kallt.” Han knackar på glasdisken. ”Klockan var tio över tre. Det står på kvittorullen.”",
      choices: [
        {
          id: "roll",
          label: "Be att få se kvittorullen.",
          intent: "Ett säkert klockslag och en destination.",
          roll: { pool: ["attributes.charisma", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "found",
              text: "Han river av en bit av kontrollremsan åt dig. 03.10, enkel biljett, Färjeläget till Visby, avgång 05.15.",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-biljetten",
                  title: "Mannen i grå rock köpte en färjebiljett",
                  text: "Natten efter kaj 4, kl. 03.10, köpte en lång man i grå rock och handskar en enkel färjebiljett till Visby, avgång 05.15, med kontanter vid Pressbyrån i Centralstationen.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "found",
              text: "”Det är inte din kvittorulle”, säger han och tar upp pennan igen. Men han säger ändå: ”Färjan. Den tidiga.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-biljetten",
                  title: "Mannen i grå rock köpte en färjebiljett",
                  text: "Natten efter kaj 4 köpte en lång man i grå rock en biljett till den tidiga färjan, vid Pressbyrån i Centralstationen.",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
        {
          id: "ask",
          label: "Fråga om han kom ensam.",
          outcomes: {
            auto: {
              next: "found",
              text: "”Ensam. Men någon ringde honom medan han stod här. Han sa bara ett ord: ’Klart.’ Sedan gick han.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.gra-rocken-samtalet",
                  title: "Någon ringde mannen i grå rock",
                  text: "Medan mannen i grå rock köpte sin färjebiljett ringde någon honom. Han svarade ett ord: ”Klart.”",
                  certainty: "trolig",
                },
              ],
            },
          },
        },
      ],
    },
    found: {
      id: "found",
      text: "Du står ute i hallen med det du vet. Ruth sa att du skulle komma till henne först. Hovet sammanträder i natt på Stadsmuseet, och där finns många som skulle betala för ett spår.",
      choices: [
        {
          id: "ruth",
          label: "Gå till Ruth först, som du lovade.",
          intent: "Hålla ditt löfte till sheriffen.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth lyssnar utan att avbryta. Sedan säger hon: ”Visby. Då kommer han inte tillbaka. Då har någon här betalat honom.” Hon ser på dig. ”Du kom hit först. Det glömmer jag inte.”",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: 1,
                  mark: "hollt-lofte",
                  note: "Kom till henne först med spåret efter mannen i grå rock.",
                },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: 1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Gav sheriffen spåret efter mannen i grå rock.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "court",
          label: "Gå till hovet med det. Löftet till Ruth får vänta.",
          risk: "Ruth kommer att få veta att du gick förbi henne.",
          outcomes: {
            auto: {
              next: "END",
              text: "Seneschalens sekreterare skriver ner allt och tackar dig med en nick som inte lovar något. När du går ut står Ruths bil parkerad på andra sidan torget.",
              effects: [
                {
                  type: "npc",
                  npc: "ruth",
                  delta: -2,
                  mark: "bröt-lofte",
                  note: "Gick till hovet med spåret i stället för till henne.",
                },
                {
                  type: "npc",
                  npc: "carl-holm",
                  delta: 1,
                  note: "Lämnade spåret efter mannen i grå rock till hovet.",
                },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: -1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Lämnade spåret efter mannen i grå rock till hovet.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "keep",
          label: "Behåll det för dig själv tills du vet vem som betalade honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du stoppar kvittoremsan i fickan. En sak vet du som ingen annan vet. Det är ett slags makt, och ett slags fara.",
              effects: [{ type: "flag", key: "fe.1", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_HOVETS_VAG: Story = {
  id: "fe-hovets-vag",
  version: 1,
  title: "Hovets väg",
  teaser: "Du sa till sheriffen att hovet borde få veta. Elysiums väktare kan berätta hur det går till.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.mot-ruth" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation:
      "Du sa till Ruth att hovet borde få veta. Tove Svarte på Stadsmuseet vet hur en granskning går till.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Tove Svarte står vid dörren till trapphallen, som alltid. ”Du vill att fursten prövar sheriffens mandat”, säger hon innan du hunnit fråga. ”Då ber du om audiens. Du lägger fram det du vet. Fursten avgör. Inte du, inte jag och inte Ruth.” Hon väntar en stund. ”Ruth har redan frågat efter dig på Sista Skiftet.”",
      choices: [
        {
          id: "how",
          label: "Fråga vad som räknas när fursten prövar ett mandat.",
          outcomes: {
            auto: {
              next: "decide",
              text: "”Det du själv har sett väger tyngst. Ett föremål väger nästan lika mycket. Det någon annan har sagt till dig väger lite, och det någon har sagt till någon som sagt det till dig väger ingenting.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.granskning",
                  title: "Hur hovet prövar ett mandat",
                  text: "Den som vill att fursten prövar ett mandat ber om audiens på Stadsmuseet och lägger fram det hon vet. Egen iakttagelse väger tyngst, sedan föremål. Andrahandsuppgifter väger lite. Fursten avgör.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Fråga vad Ruth ville.",
          outcomes: {
            auto: {
              next: "decide",
              text: "”Hon frågade om du hade sagt något till någon än. Inget annat.” Tove ser på dig. ”Hon frågade lugnt. Det är så hon frågar när hon är rädd.”",
            },
          },
        },
      ],
    },
    decide: {
      id: "decide",
      text: "Trapphallen är tom. Någonstans ovanför er stänger någon en dörr. Du kan begära audiens nu, eller gå härifrån med det du vet.",
      choices: [
        {
          id: "audience",
          label: "Säg att du vill begära audiens om sheriffens mandat.",
          intent: "Lägga saken hos den som har makt att avgöra den.",
          risk: "Ruth kommer att veta att det var du.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tove skriver ditt namn i en svart bok och stänger den. ”Hovet tar emot. Gå till Hov och lägg fram det du har.” Det är inte längre en tanke. Det är ett ärende.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Begärde audiens om sheriffens mandat den rätta vägen.",
                },
                { type: "npc", npc: "ruth", delta: -1, note: "Begärde audiens om hennes mandat." },
                { type: "clock", scenario: KAJ4, key: "sheriffen", by: -1 },
                { type: "contribution", scenario: KAJ4, note: "Begärde audiens om sheriffens mandat." },
                { type: "flag", key: "fe.begarde-audiens", value: true },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "wait",
          label: "Säg att du behöver tänka.",
          outcomes: {
            auto: {
              next: "END",
              text: "”De flesta behöver det”, säger Tove. ”De som inte gör det brukar ångra sig.”",
              effects: [{ type: "flag", key: "fe.1", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_NADJAS_FORSLAG: Story = {
  id: "fe-nadjas-forslag",
  version: 1,
  title: "Nadjas förslag",
  teaser: "Du ville inte lova Ruth något. Nadja har en tredje väg.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "flag", key: "fn.hjalper-ruth", value: false },
    { type: "flag", key: "fn.mot-ruth", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 1,
    invitation: "Du ville inte välja sida hos Ruth. Nadja på Sista Skiftet har ett förslag.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Nadja ställer fram ett glas vatten som ingen av er dricker. Sedan ställer hon ett till bredvid. ”Ruth vill ha filmen borta. Seneschalen vill ha den i sin byrålåda. Fursten vill inte veta att den finns.” Hon flyttar det ena glaset mot mitten av disken. ”Det finns en förvaltare. Tove Svarte förvarar saker som ingen får äga. Om tillräckligt många ber henne, gör hon det med filmen också.”",
      variants: [
        {
          when: [{ type: "npc", npc: "nadja", mark: "erkande" }],
          text: "Nadja ställer fram ett glas vatten som ingen av er dricker. ”Du sa det själv, med påsen. Det är därför jag pratar med dig nu och inte med någon annan.” Hon ställer ett glas till bredvid. ”Ruth vill ha filmen borta. Seneschalen vill ha den i sin byrålåda. Fursten vill inte veta att den finns.” Hon flyttar det ena glaset mot mitten av disken. ”Det finns en förvaltare. Tove Svarte förvarar saker som ingen får äga. Om tillräckligt många ber henne, gör hon det med filmen också.”",
        },
        {
          when: [{ type: "npc", npc: "nadja", mark: "stal" }],
          text: "Nadja ställer fram ett glas vatten. Bredvid det ställer hon fem blodpåsar i en rad. ”Sex när du gick. Fem när du kom. Vem ska jag säga det till?” Hon låter dem stå kvar medan hon pratar. ”Ruth vill ha filmen borta. Seneschalen vill ha den i sin byrålåda. Det finns en förvaltare. Tove Svarte förvarar saker som ingen får äga. Om tillräckligt många ber henne, gör hon det med filmen också.”",
        },
      ],
      choices: [
        {
          id: "support",
          label: "Säg att du står bakom en neutral förvaltare.",
          intent: "Ett tredje svar på frågan om sheriffens mandat.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja nickar och skriver något på baksidan av en ölbricka. ”En till. Tove räknar huvuden, inte röster.”",
              effects: [
                {
                  type: "npc",
                  npc: "nadja",
                  delta: 1,
                  note: "Ställde sig bakom en neutral förvaltare för filmen.",
                },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  note: "Nadja sa att hen står bakom en neutral förvaltare.",
                },
                { type: "clock", scenario: KAJ4, key: "maskeradkris", by: -1 },
                {
                  type: "contribution",
                  scenario: KAJ4,
                  note: "Ställde sig bakom en neutral förvaltare för filmen.",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
        {
          id: "owe",
          label: "Fråga vad det kostar dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Ingenting nu.” Nadja torkar bort en ring efter glaset. ”Men när Tove frågar vem som bad henne, säger jag ditt namn.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.forvaltaren",
                  title: "En neutral förvaltare",
                  text: "Tove Svarte, Elysiums väktare, kan ta hand om filmen från kaj 4 om tillräckligt många ber henne. Nadja samlar namn.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.1", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Steg 2: Viktors läge
// ---------------------------------------------------------------------------------------------------------------

export const FE_SJALV_FORST: Story = {
  id: "fe-sjalv-forst",
  version: 1,
  title: "Han vill säga det själv",
  teaser: "Viktor har sovit två nätter i Nadjas förråd. Nu vill han hem.",
  type: "personal",
  area: "soderport",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "flag", key: "fn.viktor-hos-nadja" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Viktor har sovit i Nadjas förråd i två nätter. Nu vill han gå hem.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Viktor sitter på en ölback i förrådet bakom Sista Skiftet, med jackan på. ”Du får vänta här”, säger han när du kommer in. ”Jag vill säga det till henne själv först. Annika. Hon tror att jag har gått ifrån henne.” Han ser på dig. ”Jag vet att ni tycker att jag ska hålla mig undan. Men hon har inte sovit heller.”",
      choices: [
        {
          id: "walk",
          label: "Följ honom hem och vänta utanför.",
          intent: "Låta honom göra det på sitt sätt, men inte ensam.",
          outcomes: {
            auto: {
              next: "home",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "foljde-hem",
                  note: "Följde honom hem och väntade utanför.",
                },
              ],
            },
          },
        },
        {
          id: "stay",
          label: "Säg att han måste stanna en natt till.",
          risk: "Han kanske går ändå, och då utan dig.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Han sätter sig igen. ”En natt”, säger han. ”Sedan går jag, med eller utan er.” Nadja ställer in en kopp kaffe åt honom. Han dricker den.",
              effects: [
                { type: "npc", npc: "viktor", note: "Bad honom stanna en natt till. Han stannade." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
            failure: {
              next: "END",
              text: "”Nej.” Han reser sig. ”Det här är inte ert liv.” När du kommer ut på gatan är han redan borta runt hörnet.",
              effects: [
                { type: "npc", npc: "viktor", delta: -1, note: "Försökte hålla kvar honom hos Nadja." },
                { type: "exposure", amount: 1 },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
    home: {
      id: "home",
      text: "Du står i trappuppgången utanför deras lägenhet i Ytterstaden. Genom dörren hör du Viktors röst, låg, och sedan Annikas, först arg och sedan inte. Efter en halvtimme öppnar hon dörren. Hon har inspektörsuniformen på sig, som om hon var på väg till jobbet. ”Är det du som har haft honom?”",
      choices: [
        {
          id: "truth",
          label: "Säg att han behövde en plats där ingen letade.",
          outcomes: {
            auto: {
              next: "END",
              text: "Annika ser på dig länge. ”Då vet du vad han såg.” Det är inte en fråga. ”Jag godkänner lasten vid kaj 4 varje vecka. Om någon där har betalat för hans tystnad vill jag veta vem.”",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: 1,
                  mark: "visste",
                  note: "Följde Viktor hem och var ärlig om varför.",
                },
                {
                  type: "knowledge",
                  key: "fe.annika",
                  title: "Annika Salo vill veta vem som betalade",
                  text: "Viktors sambo Annika Salo är hamninspektör och godkänner lasten vid kaj 4. Hon vill veta vem som betalade för Viktors tystnad.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "say-nothing",
          label: "Säg att du bara är en vän och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En vän.” Annika stänger dörren lugnt. Du hör henne vrida om låset två gånger.",
              effects: [
                { type: "npc", npc: "annika-salo", note: "Sa att hen bara var en vän." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// Viktors kopia av filmen. Den finns en gång; den som kommer efter hittar ett tomt skåp.
const KOPIAN: Effect = {
  type: "evidence",
  key: "kaj4.viktors-kopia",
  title: "Viktors kopia av filmen",
  text: "En kopia av filmen från kaj 4 på ett USB-minne, i en plastpåse ur Viktor Eds bagageskåp på Färjeläget.",
  copy: {
    title: "Skåp 41 är tomt",
    text: "Någon har redan tömt Viktors bagageskåp. Det enda som ligger kvar är en plastpåse från en mataffär.",
  },
};
const KOPIAN_BAND: Effect = {
  ...KOPIAN,
  text: "En kopia av filmen från kaj 4 på ett USB-minne. {band} hämtade den ur Viktor Eds bagageskåp på Färjeläget.",
};

/**
 * Kvällen vid färjan (version 2): förebilden för en natt i Vinterhamn. En öppning där något redan håller på att
 * hända, en vändning efter den första handlingen och ett slut med en bild av vad natten lämnade. Samma val ändrar
 * en människa (bandet), en annan spelares handlingsutrymme (färjan som hålls kvar, kopian som finns en gång) och
 * staden (borgen inför hovet). Ett misslyckat slag ger ett nytt läge: spelaren väljer vad som skyddas först.
 */
export const FE_FARJAN: Story = {
  id: "fe-farjan",
  version: 2,
  title: "Kvällen vid färjan",
  teaser: "”Jag står vid färjan. Kommer du?” Viktor skrev kvart över fyra.",
  type: "personal",
  area: "farjelaget",
  themes: [],
  hours: 2,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "flag", key: "fn.viktor-reser" },
    { type: "flag", key: "fn.viktor-hos-nadja", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "”Jag står vid färjan. Kommer du?” Viktor väntar vid gate 3 på Färjeläget.",
  },
  nodes: {
    // Öppningen: grinden håller redan på att gå igen.
    start: {
      id: "start",
      text: "När du når Färjeläget håller en vakt i gul väst på att dra igen grinden till gate 3. Viktor står på fel sida om den, med en sportbag och två biljetter, och ser sig om efter någon. ”Kopian”, säger han när han ser dig. ”Jag lade den i ett bagageskåp i terminalen. Nummer 41. Jag ville inte ha den på mig ombord.”",
      variants: [
        {
          when: [{ type: "knows", key: "fe.gra-rocken-biljetten" }],
          text: "När du når Färjeläget håller en vakt i gul väst på att dra igen grinden till gate 3. Viktor står på fel sida om den. Längre bort, vid bagageskåpen, står en lång man med handskar och läser en tidning. Du vet vilken färja han har biljett till. ”Kopian”, säger Viktor när han ser dig. ”Jag lade den i ett bagageskåp. Nummer 41.”",
        },
      ],
      choices: [
        {
          id: "hold",
          label: "Be vakten hålla grinden en kvart.",
          intent: "Köpa tid åt Viktor, och åt dig.",
          risk: "Vakten kommer att minnas att någon bad om det.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "viktor",
              text: "”En kvart”, säger vakten och tittar på klockan. ”Sedan går den, vem som än står på kajen.”",
              effects: [
                { type: "flag", key: "fe.holl-farjan", value: true },
                // Färjan ligger kvar för alla som kommer hit i natt, inte bara för dig.
                { type: "clock", scenario: KAJ4, key: "farjan", by: 1 },
                {
                  type: "later",
                  nights: 1,
                  note: "Färjan från gate 3 gick till slut, en kvart sen.",
                  effects: [{ type: "clock", scenario: KAJ4, key: "farjan", by: -1 }],
                },
              ],
            },
            failure: {
              next: "viktor",
              text: "Vakten skakar på huvudet. ”Tidtabellen är inte min.” Grinden går igen med ett metalliskt ljud.",
            },
          },
        },
        {
          id: "viktor",
          label: "Gå fram till Viktor.",
          intent: "Höra vad han vill innan du bestämmer något.",
          outcomes: { auto: { next: "viktor" } },
        },
        {
          id: "copy",
          label: "Gå först till bagageskåpet.",
          intent: "Säkra kopian innan någon annan gör det.",
          risk: "Viktor står ensam vid gaten medan du är borta.",
          outcomes: { auto: { next: "skap" } },
        },
      ],
    },

    // Vändningen: Nadja har skrivit, och någon annan har också frågat.
    viktor: {
      id: "viktor",
      text: "Viktor ser lättad ut, sedan inte. ”Nadja skrev just. Någon har frågat i terminalen efter skåp 41. En man med handskar.” Högtalarna ropar ut ombordstigningen. Han håller fortfarande Annikas biljett i handen.",
      variants: [
        {
          when: [{ type: "flag", key: "fe.holl-farjan" }],
          text: "Viktor ser lättad ut, sedan inte. ”Nadja skrev just. Någon har frågat i terminalen efter skåp 41. En man med handskar.” Bakom honom står grinden fortfarande på glänt, och vakten tittar på klockan.",
        },
      ],
      choices: [
        {
          id: "board",
          label: "Följ Viktor ombord och se till att han kommer iväg.",
          intent: "Viktor först.",
          risk: "Under tiden blir kopian kvar i skåp 41.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du står kvar vid relingen tills hamnljusen blir små. Viktor somnar på en bänk med sportbagen som kudde. När du kliver av vid första anlöpet har någon skrivit ett nummer i imman på terminalens glasdörr: 41.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "reste",
                  note: "Följde honom ombord på färjan.",
                },
                { type: "flag", key: "fe.viktor-sakrad", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "both",
          label: "Få Viktor genom grinden och spring sedan till skåpet.",
          intent: "Hinna med båda.",
          risk: "Hinner du inte måste du välja på vägen.",
          requires: [{ type: "flag", key: "fe.holl-farjan" }],
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 5 },
          outcomes: {
            success: { next: "bada" },
            failure: { next: "valet" },
          },
        },
        {
          id: "both-closed",
          label: "Få Viktor genom grinden och spring sedan till skåpet.",
          intent: "Hinna med båda, fast grinden redan är stängd.",
          risk: "Hinner du inte måste du välja på vägen.",
          requires: [{ type: "flag", key: "fe.holl-farjan", value: false }],
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 8 },
          outcomes: {
            success: { next: "bada" },
            failure: { next: "valet" },
          },
        },
        {
          id: "borgen",
          label: "Ring hovets sekreterare och gå i borgen för Viktor.",
          intent: "Han stannar i staden under ditt namn. Hovet ser vem som tar ansvar.",
          risk: "Du svarar för allt han säger och gör härefter.",
          requires: [{ type: "ambition", ambitions: ["hovet"] }],
          binding: {
            confirm: "Gå i borgen för Viktor inför hovet",
            witnesses:
              "Hovets sekreterare protokollför det. Hela hovet kan läsa det, och Viktor hör dig säga det.",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Sekreteraren upprepar ditt namn två gånger för att vara säker. ”Det blir protokollfört.” Viktor ser på dig som om du hade gett honom en nyckel han inte vet vart den går. Färjan går utan honom. I terminalen har någon redan tömt skåp 41, men det spelar mindre roll nu: vittnet står kvar, och hela hovet vet vem som ansvarar för honom.",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 2,
                  mark: "borgen",
                  note: "Gick i borgen för honom inför hovet.",
                },
                {
                  type: "knowledge",
                  key: "fe.borgen-viktor",
                  title: "Din borgen för Viktor Ed",
                  text: "Du gick i borgen för Viktor Ed inför hovet: han stannar i Vinterhamn, och du svarar för vad han säger och gör. Hovets sekreterare har protokollfört det.",
                  certainty: "säker",
                },
                {
                  type: "rumor",
                  claim: "Någon har gått i borgen för vittnet från kaj 4. Det står i hovets protokoll.",
                  source: "hovets sekreterare",
                  teller: "en röst i trapphallen",
                },
                { type: "contribution", scenario: KAJ4, note: "Gick i borgen för vittnet inför hovet." },
                { type: "flag", key: "fe.borgen", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "band",
          label: "Ring {band} och be hen hämta en väska ur skåp 41.",
          intent: "Be en människa du bryr dig om ta en risk för din skull.",
          risk: "Hen kommer att fråga varför.",
          requires: [{ type: "tie", states: ["tryggt", "oroligt"] }],
          outcomes: { auto: { next: "band" } },
        },
        {
          id: "pass",
          label: "Låt det ske och gå därifrån.",
          intent: "Inte välja åt Viktor.",
          risk: "Om du går nu kliver han på eller inte, utan dig. Kopian ligger kvar i skåpet.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du hör inte om han kliver på. På vägen hem passerar du terminalens glasdörrar. Skåp 41 står öppet, och tomt.",
              effects: [
                { type: "npc", npc: "viktor", delta: -1, mark: "lamnad", note: "Gick därifrån vid färjan." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },

    // Halvsegern efter ett misslyckat slag: vad skyddas först?
    valet: {
      id: "valet",
      text: "Du hinner inte. Grinden slår igen mellan dig och Viktor, och inne i terminalen hör du en skåpdörr. Du har ett par sekunder.",
      choices: [
        {
          id: "gate",
          label: "Ropa till vakten att släppa igenom Viktor.",
          intent: "Viktor först.",
          risk: "Kopian är borta när du kommer fram.",
          outcomes: {
            auto: {
              next: "END",
              text: "Vakten öppnar en glipa. Viktor vinkar inte, han springer. När du kommer fram till skåp 41 hänger dörren öppen, och på golvet ligger ett par läderhandskar som någon tappat i brådskan.",
              effects: [
                { type: "npc", npc: "viktor", delta: 1, mark: "reste", note: "Fick honom genom grinden." },
                {
                  type: "knowledge",
                  key: "fe.handskarna",
                  title: "Handskarna vid skåp 41",
                  text: "Den som tömde Viktors skåp på Färjeläget tappade ett par läderhandskar. De är dyra, och för stora för de flesta.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.viktor-sakrad", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "skap",
          label: "Spring till skåpet.",
          intent: "Kopian först.",
          risk: "Viktor blir kvar på kajen.",
          outcomes: { auto: { next: "skap" } },
        },
      ],
    },

    bada: {
      id: "bada",
      text: "Viktor glider igenom grinden i sista stund. Du hinner till skåp 41 före någon annan. Kopian ligger i en plastpåse från en mataffär.",
      choices: [
        {
          id: "take",
          label: "Ta kopian.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går ut ur terminalen ligger färjan redan ute i sundet. I fickan väger plastpåsen nästan ingenting. Det är märkligt, med tanke på vad den kan kosta.",
              effects: [
                KOPIAN,
                {
                  type: "npc",
                  npc: "viktor",
                  delta: 1,
                  mark: "reste",
                  note: "Fick honom ombord och tog hand om kopian.",
                },
                { type: "flag", key: "fe.viktor-sakrad", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },

    skap: {
      id: "skap",
      text: "Terminalen är nästan tom. Skåp 41 sitter längst ner i raden, och nyckeln Viktor gav dig går trögt. Kopian ligger i en plastpåse från en mataffär.",
      choices: [
        {
          id: "take",
          label: "Ta kopian och gå tillbaka till gaten.",
          outcomes: { auto: { next: "omvag", effects: [KOPIAN] } },
        },
      ],
    },

    // Omvägen: Viktor har redan gått ombord, eller blivit kvar. Ett nytt läge, inte ett stängt.
    omvag: {
      id: "omvag",
      text: "Grinden är stängd. Motorn hörs fortfarande ute i sundet. Vid räcket står kvinnan från biljettluckan och röker med uniformsjackan över axlarna.",
      choices: [
        {
          id: "ask",
          label: "Fråga vad hon såg.",
          intent: "Få veta om Viktor kom med.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Han som stod med två biljetter? Han gick ombord. Den andra lämnade han hos mig. Han sa att en Annika kanske skulle fråga.” Hon fimpar. ”Det gör de sällan.”",
              effects: [
                {
                  type: "npc",
                  npc: "viktor",
                  mark: "reste",
                  note: "Hann inte fram till gaten innan färjan gick.",
                },
                {
                  type: "knowledge",
                  key: "fe.annikas-biljett",
                  title: "Annikas färjebiljett",
                  text: "Viktor Ed lämnade en färjebiljett till sin sambo Annika Salo hos kvinnan i biljettluckan på Färjeläget.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Gå därifrån med kopian.",
          intent: "Det du kom för har du.",
          outcomes: {
            auto: {
              next: "END",
              text: "På vägen ut ser du dig själv i terminalens glasdörr, med en plastpåse i handen. Bakom dig släcker någon ljuset över gate 3.",
              effects: [{ type: "flag", key: "fe.2", value: true }],
            },
          },
        },
      ],
    },

    // Människan: att be någon man älskar om en risk. Hen minns vad du har gjort förut.
    band: {
      id: "band",
      text: "{band} svarar på andra signalen. ”Klockan fem? Är du okej?” Du hör en radio i bakgrunden, och någon som sover.",
      variants: [
        {
          when: [{ type: "flag", key: "band.tvivlar" }],
          text: "{band} svarar på andra signalen. ”Klockan fem?” En paus. ”Förra gången du bad mig om något kom jag hem och visste inte varför jag hade sagt ja.” Hen låter lugn. Det är värre än om hen hade varit arg. ”Jag hjälper dig. Men jag vill höra det från Viktor själv.”",
        },
      ],
      choices: [
        {
          id: "viktor-talar",
          label: "Ge telefonen till Viktor.",
          intent: "Låt {band} höra det från någon annan än dig.",
          risk: "Det tar tid. Färjan väntar inte.",
          requires: [{ type: "flag", key: "band.tvivlar" }],
          outcomes: {
            auto: {
              next: "END",
              text: "Viktor pratar länge, om kaj 4, om Annika, om att han är rädd. Färjan går medan han pratar. När han lämnar tillbaka telefonen säger {band}: ”Jag är där om tjugo minuter.” Viktor sätter sig på sin sportbag och ser på vattnet. ”Det blir en annan färja”, säger han.",
              effects: [
                KOPIAN_BAND,
                { type: "tie", state: "tryggt", note: "{band} hörde det från Viktor och kom ändå." },
                {
                  type: "npc",
                  npc: "viktor",
                  mark: "kvar",
                  note: "Missade färjan för att prata med {band}.",
                },
                { type: "flag", key: "band.tvivlar", value: false },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "ord",
          label: "”Jag ger dig mitt ord att det inte är farligt.”",
          intent: "Få hjälpen nu.",
          sin: { level: 8, act: "Att ljuga för någon man älskar för att få hjälp", breaks: "ljuga" },
          outcomes: {
            auto: {
              next: "END",
              text: "”Okej.” {band} kommer i taxi och går rakt in i terminalen. Hen kommer ut med plastpåsen och ett par läderhandskar som någon har tappat bredvid skåpet. ”Vems är de här?” Du svarar inte. Färjan med Viktor är redan ute i sundet.",
              effects: [
                KOPIAN_BAND,
                {
                  type: "tie",
                  state: "oroligt",
                  note: "{band} hämtade något åt dig vid färjeläget och såg handskarna.",
                },
                { type: "npc", npc: "viktor", delta: 1, mark: "reste", note: "Följde honom till färjan." },
                { type: "flag", key: "fe.viktor-sakrad", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "behov",
          label: "”Du får lita på att vi behöver varandra nu.”",
          intent: "Be om tilliten, utan att förklara.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det blir tyst länge. ”Det där sa du förra julen också.” Men hen kommer. Hen lämnar plastpåsen till dig utan att titta på dig och åker hem i samma taxi. Viktor hann med färjan.",
              effects: [
                KOPIAN_BAND,
                { type: "tie", state: "oroligt", note: "{band} hjälpte dig men ville inte se på dig." },
                { type: "npc", npc: "viktor", delta: 1, mark: "reste", note: "Följde honom till färjan." },
                { type: "flag", key: "fe.viktor-sakrad", value: true },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "radd",
          label: "”Säg först vad du är rädd för.”",
          intent: "Lyssna innan du ber om något.",
          risk: "Kopian hinner försvinna medan ni pratar.",
          outcomes: {
            auto: {
              next: "END",
              text: "{band} är rädd för att du ska försvinna, och säger det. Du lyssnar. När ni lägger på står skåp 41 öppet och tomt, och Viktor vinkar från relingen. Du ber inte om något. Det känns som det första riktiga samtalet ni har haft sedan i somras.",
              effects: [
                {
                  type: "tie",
                  state: "tryggt",
                  note: "{band} fick säga vad hen var rädd för, och du lyssnade.",
                },
                {
                  type: "insight",
                  key: "farjan.lyssnade",
                  title: "Du frågade först",
                  text: "Vid färjan kunde du ha bett {band} om hjälp. Du frågade vad hen var rädd för i stället, och lät kopian gå.",
                },
                { type: "npc", npc: "viktor", delta: 1, mark: "reste", note: "Såg honom gå ombord." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

/**
 * Färjan ligger kvar: den andra sidan av kvällen vid färjan. Någon har bett vakten hålla gate 3. Den som kommer hit
 * i ett annat ärende ser förändringen men inte vem som orsakade den, och får ett val som annars hade varit stängt.
 */
export const FE_FARJAN_LIGGER_KVAR: Story = {
  id: "fe-farjan-ligger-kvar",
  version: 1,
  title: "Färjan ligger kvar",
  teaser: "Klockan är över fem, men färjan vid gate 3 har inte gått.",
  type: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  scenario: KAJ4,
  requires: [
    { type: "scenario", scenario: KAJ4, clock: { key: "farjan", min: 1 } },
    { type: "flag", key: "fe.holl-farjan", value: false },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Du är på Färjeläget för något helt annat. Tavlan säger att färjan vid gate 3 gick för tjugo minuter sedan, men den ligger kvar med motorn igång. Vakten i gul väst står vid grinden och tittar på klockan, som om han väntade på någon.",
      choices: [
        {
          id: "ask",
          label: "Fråga vakten varför den inte har gått.",
          intent: "Få veta vem som ordnade det.",
          risk: "Han kommer att minnas att du frågade.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”Någon bad mig vänta en kvart. För en kille med sportbag.” Han rycker på axlarna. ”Ansiktet minns jag. Namnet sa de inte.” Han ser på dig en gång till, som för att jämföra.",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.nagon-holl-farjan",
                  title: "Någon höll färjan",
                  text: "Någon bad vakten vid gate 3 på Färjeläget att hålla färjan en kvart, för en man med sportbag. Vakten minns ansiktet, men fick inget namn.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Tekniskt fel”, säger han, och vänder dig ryggen. Det är inget tekniskt fel.",
            },
          },
        },
        {
          id: "board",
          label: "Kliv ombord innan den går.",
          intent: "Se vem det är som får vänta.",
          risk: "Färjan går med dig ombord. Ingen annan hinner med den i natt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Grinden slår igen bakom dig. I salongen sitter en man med sportbag och två biljetter, den ena oanvänd. Han ser sig om hela tiden. När han ser att du tittar tittar han bort, och sedan tillbaka.",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.mannen-med-sportbagen",
                  title: "Mannen med sportbagen",
                  text: "På färjan från gate 3 satt en man med sportbag och två biljetter, den ena oanvänd. Någon hade fått färjan att vänta på honom.",
                  certainty: "säker",
                },
                { type: "clock", scenario: KAJ4, key: "farjan", by: -1 },
              ],
            },
          },
        },
        {
          id: "pass",
          label: "Låt det vara. Det är inte ditt ärende.",
          intent: "Göra det du kom för.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går därifrån hör du grinden öppnas igen. Någon springer.",
            },
          },
        },
      ],
    },
  },
};

export const FE_BANKEN_IGEN: Story = {
  id: "fe-banken-igen",
  version: 1,
  title: "Bänken igen",
  teaser: "Bänken vid reservporten står kvar. Frågan är vem som sitter där nu.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "knows", key: VITTNESMAL },
    { type: "flag", key: "fn.viktor-hos-nadja", value: false },
    { type: "flag", key: "fn.viktor-reser", value: false },
  ],
  entry: "start",
  thread: { ...THREAD, step: 2, invitation: "Bänken vid reservporten står kvar. Någon sitter där i natt." },
  nodes: {
    start: {
      id: "start",
      text: "Viktor sitter på bänken, med en enda kaffekopp den här gången. Han ser upp när du kommer. ”Har du sagt det till någon?” frågar han. Han ser ut att ha väntat på att få fråga.",
      variants: [
        {
          when: [{ type: "flag", key: "fn.viktor-glomde" }],
          text: "Viktor sitter inte på bänken. Det gör en kvinna i hamninspektörens uniform. ”Han sover på nätterna nu”, säger hon utan att du har frågat. ”Det har han inte gjort på en vecka. Och han minns inte varför.” Hon ser på dig. ”Han sa att en främling satt här med honom. Var det du?”",
        },
        {
          when: [{ type: "npc", npc: "viktor", mark: "hotad" }],
          text: "Viktor sitter på bänken. När han ser dig reser han sig, ställer sig med ryggen mot grinden och håller kaffekoppen mellan er som en sköld. ”Jag har inte sagt något till någon”, säger han. ”Inte efter förra gången.”",
        },
      ],
      choices: [
        {
          id: "honest",
          label: "Säg som det är: vem du har berättat det för, och varför.",
          outcomes: {
            auto: {
              next: "END",
              text: "Han lyssnar och nickar. ”Okej.” Det låter inte som förlåtelse, men inte som det motsatta heller.",
              effects: [
                { type: "npc", npc: "viktor", delta: 1, note: "Var ärlig om vem hen hade berättat för." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "annika",
          label: "Fråga vem kvinnan i uniformen är.",
          requires: [{ type: "flag", key: "fn.viktor-glomde" }],
          outcomes: {
            auto: {
              next: "END",
              text: "”Annika Salo. Jag är hans sambo, och jag är hamninspektör.” Hon reser sig. ”Om du har gjort något med honom får du svara för det. Om du har hjälpt honom vill jag veta vad du hjälpte honom med.”",
              effects: [
                {
                  type: "npc",
                  npc: "annika-salo",
                  delta: -1,
                  mark: "misstanke",
                  note: "Satt med Viktor natten innan han glömde.",
                },
                {
                  type: "knowledge",
                  key: "fe.annika",
                  title: "Annika Salo vill veta vad som hände",
                  text: "Viktors sambo Annika Salo är hamninspektör. Hon märker att han har glömt något och vill veta vad.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "leave",
          label: "Säg ingenting och gå.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bakom dig hör du hur någon häller ut kaffe på asfalten.",
              effects: [{ type: "flag", key: "fe.2", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const FE_LEIF: Story = {
  id: "fe-leif",
  version: 1,
  title: "Någon annan såg",
  teaser: "Viktor ville inte berätta. Men han var inte den enda som var vaken vid kaj 4.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.1" },
    { type: "knows", key: VITTNESMAL, value: false },
    { type: "flag", key: "fn.viktor-reser", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 2,
    invitation: "Viktor berättade aldrig vad han såg. Nattväktaren vid kaj 4 har gått sitt pass i tjugo år.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Nattväktaren vid kaj 4 heter Leif och röker vid grinden med ryggen mot vinden. ”Du var den som satt med Viktor”, säger han. ”Han berättade inget för dig. Det märktes på honom efteråt.” Han fimpar. ”Jag har inte samma anledning att vara rädd som han.”",
      variants: [
        {
          when: [{ type: "npc", npc: "viktor", mark: "bett" }],
          text: "Nattväktaren vid kaj 4 heter Leif och röker vid grinden. Han ser på dig länge innan han säger något. ”Viktor kom hem med ett märke på halsen. Hans sambo ringde kliniken.” Han fimpar. ”Jag vet inte vad du är. Men jag vet vad jag såg den natten, och jag är inte rädd för dig.”",
        },
      ],
      choices: [
        {
          id: "listen",
          label: "Be honom berätta vad han såg.",
          outcomes: {
            auto: {
              next: "END",
              text: "”En lång man i grå rock. Han sköt kvinnan som jagade någon mellan containrarna. Hon låg stilla en minut. Sedan reste hon sig och gick. Mannen gick åt andra hållet, mot Gamla stan.” Leif ser ut över vattnet. ”Mer än så såg jag inte. Viktor stod närmare.”",
              effects: [
                {
                  type: "knowledge",
                  key: "fe.leifs-vittnesmal",
                  title: "Vad Leif såg vid kaj 4",
                  text: "Nattväktaren Leif såg en lång man i grå rock skjuta en kvinna vid kaj 4. Hon låg stilla en minut och reste sig. Mannen gick mot Gamla stan. Viktor Ed stod närmare.",
                  certainty: "säker",
                },
                { type: "contribution", scenario: KAJ4, note: "Fick nattväktarens vittnesmål om kaj 4." },
                { type: "flag", key: "fe.2", value: true },
              ],
            },
          },
        },
        {
          id: "viktor",
          label: "Fråga hur Viktor mår.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Han sitter inte på bänken längre. Det är väl ett svar.” Leif tänder en ny cigarett. ”Om du vill honom väl, låt honom vara.”",
              effects: [{ type: "flag", key: "fe.2", value: true }],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Steg 3: vägen till hovet
// ---------------------------------------------------------------------------------------------------------------

export const FE_ALVA_TAR_BETALT: Story = {
  id: "fe-alva-tar-betalt",
  version: 1,
  title: "Alva tar betalt",
  teaser: "Alva Hed lovade att presentera dig. Nu vill hon ha det hon blev lovad.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.2" },
    { type: "flag", key: "fn.alva-presenterar" },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation: "Alva Hed väntar på Stadsmuseet. Hon lovade att presentera dig, och nu vill hon ha betalt.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Alva står under valskelettet med samma anteckningsbok som förra gången. ”Du gav mig en tjänst”, säger hon och läser innantill: ”’Du blir skyldig mig något, som jag bestämmer när jag vill ha.’ Nu vill jag ha det.” Hon stänger boken. ”Ta ett brev till seneschalen. Lämna det i hans egen hand. Läs det inte.”",
      variants: [
        {
          when: [{ type: "flag", key: "fn.gav-viktor" }],
          text: "Alva står under valskelettet med samma anteckningsbok som förra gången. ”Nattarbetaren”, säger hon och läser innantill: ”’Viktor Ed, Nattkliniken, natten mot onsdag.’ Det var ditt pris för en presentation.” Hon stänger boken. ”Nu vill jag säga det högt. Vid nästa audiens berättar jag för hela trapphallen att sheriffens vittne ligger på en klinik och skakar. Jag vill att du står bredvid mig och nickar.”",
        },
      ],
      choices: [
        {
          id: "pay-viktor",
          label: "Stå bredvid henne och nicka när hon berättar om Viktor.",
          requires: [{ type: "flag", key: "fn.gav-viktor" }],
          risk: "Det du gör för Alva gör du inför hela hovet, och Viktor får veta det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva ler. ”Bra. Då presenterar jag dig nästa gång fursten tar emot. Erkännandet är furstens att ge, inte mitt. Men ingen kommer att fråga varför du står där.” Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "betalade",
                  note: "Lovade att stå bredvid henne inför hovet.",
                },
                { type: "npc", npc: "viktor", delta: -1, note: "Hans namn sägs högt i trapphallen." },
                { type: "clock", scenario: KAJ4, key: "maskeradkris", by: 1 },
                { type: "flag", key: "fe.betalade-alva", value: true },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "pay-letter",
          label: "Ta brevet till seneschalen, oläst.",
          requires: [{ type: "flag", key: "fn.gav-viktor", value: false }],
          risk: "Du vet inte vad du bär, och seneschalen vet att du bar det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl Holm tar emot brevet utan att öppna det, och tackar dig med ditt namn, fast du aldrig sagt det till honom. När du kommer tillbaka stryker Alva en rad i sin bok. ”Då presenterar jag dig nästa gång fursten tar emot. Erkännandet är furstens att ge, inte mitt.” Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: 1,
                  mark: "betalade",
                  note: "Bar hennes brev till seneschalen.",
                },
                { type: "npc", npc: "carl-holm", note: "Bar ett brev till honom från Alva Hed." },
                {
                  type: "knowledge",
                  key: "fe.alvas-brev",
                  title: "Alvas brev till seneschalen",
                  text: "Du bar ett förseglat brev från Alva Hed till seneschalen Carl Holm. Han visste ditt namn innan du sa det.",
                  certainty: "säker",
                },
                { type: "flag", key: "fe.betalade-alva", value: true },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "refuse",
          label: "Säg nej. Det här var inte vad du gick med på.",
          risk: "Alva glömmer inte en bruten överenskommelse.",
          outcomes: {
            auto: {
              next: "END",
              text: "Alva skriver något i boken. Sedan ser hon upp. ”Det var precis vad du gick med på. Du läste bara inte det finstilta.” Hon går. Nästa natt hör du att någon har kallat dig opålitlig i trapphallen.",
              effects: [
                {
                  type: "npc",
                  npc: "alva-hed",
                  delta: -2,
                  mark: "svek",
                  note: "Vägrade betala det hen var skyldig.",
                },
                {
                  type: "rumor",
                  claim: "Den nya från Söderport håller inte sina överenskommelser. Fråga Alva Hed.",
                  source: "",
                  teller: "en röst i trapphallen",
                },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const FE_VAR_MAN_STAR: Story = {
  id: "fe-var-man-star",
  version: 1,
  title: "Var man står",
  teaser: "Tove Svarte visar dig var de nya ställer sig när fursten tar emot.",
  type: "personal",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  scenario: KAJ4,
  requires: [
    { type: "flag", key: "fe.2" },
    { type: "flag", key: "fn.alva-presenterar", value: false },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 3,
    invitation: "Tove Svarte kan visa dig var de nya står när fursten tar emot.",
  },
  nodes: {
    start: {
      id: "start",
      text: "Tove Svarte leder dig till en kalksten i golvet nedanför trappan, slitet blankt av alla som stått där. ”Här. Du säger ditt namn, din klan och vem som gjorde dig. Sedan väntar du. Fursten kan låta dig vänta i tre nätter.” Hon ser upp mot balustraden. ”Alva Hed brukar stå där uppe och räkna vilka som kommer utan henne.”",
      variants: [
        {
          when: [{ type: "knows", key: "fn.elysium" }],
          text: "Tove Svarte känner igen dig. ”Du som frågade mig i stället för att köpa.” Hon leder dig till en kalksten i golvet nedanför trappan, slitet blankt av alla som stått där. ”Här. Det är samma sten för alla. Det är hela poängen.” Hon ser upp mot balustraden, där Alva Hed står och räknar.",
        },
      ],
      choices: [
        {
          id: "stand",
          label: "Ställ dig på stenen och vänta.",
          intent: "Bli presenterad utan att vara skyldig någon.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du står kvar tills ljusen i trapphallen släcks. Ingen säger något till dig. Det är meningen. Nästa gång fursten tar emot står ditt namn på Toves lista. Gå till Hov och be om att bli presenterad.",
              effects: [
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: 1,
                  mark: "stod",
                  note: "Ställde sig på stenen och väntade.",
                },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
        {
          id: "alva",
          label: "Gå upp till Alva och fråga vad hon räknar.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Skulder”, säger Alva utan att ta blicken från trapphallen. ”Och vilka som inte har några. Du har inga hos mig. Det är ovanligt.” Hon ler. ”Det kan ändras.”",
              effects: [
                { type: "npc", npc: "alva-hed", note: "Kom upp och frågade vad hon räknade." },
                { type: "flag", key: "fe.3", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

// ---------------------------------------------------------------------------------------------------------------
// Epilog: om staden redan har avgjort kaj 4
// ---------------------------------------------------------------------------------------------------------------

export const FE_EFTER_AVGORANDET: Story = {
  id: "fe-efter-avgorandet",
  version: 1,
  title: "Efter avgörandet",
  teaser: "Frågan om kaj 4 är avgjord. Ruth sitter på samma pollare som förra gången.",
  type: "personal",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "scenario", scenario: KAJ4, status: ["epilogue", "archived"] },
  ],
  entry: "start",
  thread: {
    ...THREAD,
    step: 4,
    invitation: "Frågan om kaj 4 är avgjord. Ruth väntar vid kajen, som förra gången.",
  },
  nodes: {
    start: {
      id: "start",
      // Det som faktiskt hände, i den ordning utfallen kan inträffa. Grundtexten gäller när spelledningen avgjorde
      // frågan med egna ord. Ett ledigt eller förlorat ämbete går före allt annat, eftersom det syns på jackan.
      text: "Ruth sitter på samma pollare. Hon har stjärnan på jackan. ”Det är över”, säger hon. ”Inte som jag ville, och inte som de ville. Det brukar vara ett tecken på att det blev rätt.” Hon ser ut över vattnet.",
      variants: [
        {
          when: [{ type: "office", office: "sheriff", holder: ["vacant", "player"] }],
          text: "Ruth sitter på samma pollare. Stjärnan är borta från jackan, och det är ett ljusare märke i läderet där den satt. ”Fursten tog den”, säger hon. ”Det var inte filmen som gjorde det. Det var att jag inte sa något.” Hon ser ut över vattnet. ”Den som har den nu ärver Viktor. Hoppas de vet det.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["keep"] }],
          text: "Ruth sitter på samma pollare. Hon har fortfarande stjärnan på jackan. ”Fursten lät mig behålla den”, säger hon. ”Någon gick i borgen för mig. Jag vet inte om det var du.” Hon ser ut över vattnet. ”Det spelar ingen roll. Nu är jag skyldig någon, och den som är skyldig någon är aldrig riktigt sheriff.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["neutral"] }],
          text: "Ruth sitter på samma pollare. Stjärnan sitter kvar. ”Filmen ligger hos hovets förvaltare nu”, säger hon. ”Ingen av oss fick den. Så vann ingen, och så förlorade ingen heller.” Hon ser ut över vattnet. ”Viktor ringer mig ibland. Han frågar om det är över. Jag säger ja.”",
        },
        {
          when: [{ type: "scenario", scenario: KAJ4, outcome: ["nobody"] }],
          text: "Ruth sitter på samma pollare. Stjärnan sitter kvar, men hon rör vid den som om den vore lånad. ”Viktor åkte”, säger hon. ”Till systern, säger de. Ingen gick i borgen för någon, och ingen bad honom stanna.” Hon ser ut över vattnet. ”Det finns en tom koj på kaj 4 nu. Folk ställer inte sina saker där.”",
        },
      ],
      choices: [
        {
          id: "sit",
          label: "Sätt dig bredvid henne en stund.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ni säger ingenting. Ett fartyg går ut. När du reser dig säger Ruth: ”Mannen i grå rock kommer tillbaka. Sådana gör det.”",
              effects: [
                { type: "npc", npc: "ruth", delta: 1, note: "Satt med henne vid kajen efter avgörandet." },
                { type: "flag", key: "fe.4", value: true },
              ],
            },
          },
        },
        {
          id: "go",
          label: "Lämna henne ifred.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du ser dig om sitter hon kvar. Hon ser ut som någon som väntar på ett skott till.",
              effects: [{ type: "flag", key: "fe.4", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const EFTER_HAMNENS_HUND: readonly Story[] = [
  FE_GRA_ROCKEN,
  FE_HOVETS_VAG,
  FE_NADJAS_FORSLAG,
  FE_SJALV_FORST,
  FE_FARJAN,
  FE_BANKEN_IGEN,
  FE_LEIF,
  FE_ALVA_TAR_BETALT,
  FE_VAR_MAN_STAR,
  FE_EFTER_AVGORANDET,
];
