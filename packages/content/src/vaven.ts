/**
 * Uppdragsväven (steg 6). Två vävar av sidouppdrag där varje slut lämnar ett spår till nästa uppdrag, tills väven tar
 * slut. Ingen scen upprepas, och inget uppdrag leder ingenstans (se `webProblems` i regelmotorn, som körs i CI).
 *
 * Blodet som försvinner: påsar försvinner ur Nattklinikens blodlager. Polisen tror att det är missbrukare. Det är en
 * nyfödd som ingen har presenterat för hovet, och Inez Sand som säljer.
 *
 * Artikeln: Lea Nordin skriver om något som rör sig i hamnen på natten. Det ser ut att handla om vampyrer. Det handlar
 * om pengar, och om hennes egna skulder.
 */
import { followsLead, lead, type Story } from "../../rules-engine/src/index.ts";

const BLODET = { id: "blodet", title: "Blodet som försvinner" } as const;
const ARTIKELN = { id: "artikeln", title: "Artikeln" } as const;

/* ---------------------------------------------------------------------------------------------------------------
 * Blodet som försvinner
 * ------------------------------------------------------------------------------------------------------------- */

const TILL_KVINNAN = lead(
  "kvinnan-klockan-fyra",
  "Kvinnan klockan fyra",
  "En ung kvinna i för tunn jacka går förbi Nattklinikens lastport varje natt vid fyra. Hon tittar aldrig upp.",
);
const TILL_INEZ = lead(
  "inez-raknar",
  "Inez räknar själv",
  "Inez Sand gör inventeringen av blodlagret själv, varje natt, och rättar siffrorna efteråt.",
);
const TILL_RUTH = lead(
  "ruth-pa-varvet",
  "Ruth vill veta",
  "Sheriffen har hört att någon dricker ur klinikens lager. Hon sitter på varvet efter tre och väntar på den som vet mer.",
);
const TILL_GRYNINGEN = lead(
  "signes-forsta-gryning",
  "Signe har ingenstans att ta vägen",
  "Signe sover i ett omklädningsrum under Färjeläget. Någon måste bestämma vad som händer med henne innan hovet gör det.",
);

export const KYLRUMMET: Story = {
  id: "kylrummet",
  version: 1,
  title: "Kylrummet",
  teaser: "Det saknas blod på Nattkliniken. Vakten tror att det är narkomaner. Han har fel.",
  type: "street",
  register: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: BLODET,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      // Korrigeringsplanen 12 dec: Kylrummet minns kaffet och sveket, också när samvetet aldrig prövades.
      variants: [
        {
          when: [{ type: "flag", key: "hassan.svek" }],
          text: "Nattklinikens lastport står på glänt och släpper ut ljus som är för vitt för klockslaget. Hassan sitter därinne med pärmen, och en kollega står vid porten fast det inte är hans pass. Bara en mugg står framme. ”Fjorton påsar på tre veckor”, säger Hassan. ”Och nu somnar jag på passet. Jag har aldrig somnat på passet.” Han ser inte på dig när han säger det. Han slår upp pärmen och håller den så att du kan läsa, men han släpper den inte.",
        },
        {
          when: [{ type: "flag", key: "hassan.kaffet" }],
          text: "Nattklinikens lastport står på glänt och släpper ut ljus som är för vitt för klockslaget. Hassan lyser upp när han ser dig och häller upp i den andra muggen innan du hunnit säga något. ”Du kom tillbaka”, säger han. Sedan blir han allvarlig. ”Fjorton påsar på tre veckor. Polisen säger att det är knarkare. Knarkare tar morfin, inte blod.” Han slår upp pärmen och vänder den mot dig, för att det är du.",
        },
      ],
      text: "Nattklinikens lastport står på glänt och släpper ut ljus som är för vitt för klockslaget. Därinne sitter nattvakten Hassan med en termos och en pärm. ”Fjorton påsar på tre veckor”, säger han innan du har frågat. ”Polisen säger att det är knarkare. Knarkare tar morfin, inte blod. Jag har jobbat här i nio år. Ingen knarkare har någonsin brytt sig om kylen.” Han slår upp pärmen och vänder den mot dig, som om du vore den som skulle läsa den.",
      present: ["Hassan, nattvakt"],
      choices: [
        {
          id: "parmen",
          label: "Läs pärmen ordentligt.",
          intent: "Se vem som har varit i kylrummet.",
          roll: { pool: ["attributes.perception", "abilities.investigation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "logg",
              text: "Passerkorten står i en kolumn, nätterna i en annan. Ett kort återkommer varje natt det har försvunnit något, alltid tjugo minuter efter fyra.",
            },
            failure: {
              next: "logg",
              text: "Siffrorna flyter ihop. Det enda du ser säkert är att någon har rättat i kolumnen med blyerts.",
            },
          },
        },
        {
          id: "hassan",
          label: "Fråga Hassan vad han själv har sett.",
          intent: "Låt honom berätta det han inte har sagt till polisen.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "”En tjej”, säger han till slut. ”Hon går förbi porten vid fyra. Varje natt. Jag har sagt hej. Hon svarar inte. Hon har sådana där ögon … som när man inte har ätit på länge.” Han skäms över att han sa det.",
              effects: [TILL_KVINNAN],
            },
            failure: {
              next: "END",
              text: "Han stänger pärmen. ”Det är inte mitt problem egentligen. Fråga Inez, det är hon som räknar.”",
              effects: [TILL_INEZ],
            },
          },
        },
        {
          id: "ga",
          label: "Tacka för kaffet och gå.",
          intent: "Det här är någon annans sak. Men du minns adressen.",
          outcomes: {
            auto: {
              next: "END",
              text: "När du går hör du honom slå numret till polisen igen. Han kommer att ringa tills någon lyssnar, och då är det inte du som bestämmer vad de hittar.",
              effects: [TILL_RUTH],
            },
          },
        },
      ],
    },
    logg: {
      id: "logg",
      text: "Hassan lutar sig över axeln på dig. ”Det kortet”, säger han och lägger fingret på raden. ”Det är Inez. Administratören. Hon har nyckel till allt.” Han ser osäker ut. ”Men hon är den enda här som faktiskt bryr sig. Hon stannar kvar efter skiftet och räknar. Det kan inte vara hon.” Utanför porten går någon förbi, snabbt, med huvan uppe.",
      present: ["Hassan, nattvakt"],
      choices: [
        {
          id: "inez",
          label: "Säg att du vill tala med Inez själv.",
          intent: "Låt henne förklara siffrorna.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hassan skriver upp hennes arbetstider på baksidan av en lapp. ”Hon är här från tio. Säg inte att det var jag.”",
              effects: [TILL_INEZ],
            },
          },
        },
        {
          id: "huvan",
          label: "Gå ut och se vem det var som gick förbi.",
          intent: "Hinna ifatt personen med huvan.",
          roll: { pool: ["attributes.dexterity", "abilities.athletics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Du ser henne vid hörnet: ung, för tunt klädd för december, med händerna i fickorna. Hon vänder sig om, och det du ser i hennes ansikte känner du igen från spegeln. Hon försvinner mot terminalen.",
              effects: [TILL_KVINNAN],
            },
            failure: {
              next: "END",
              text: "Gatan är tom när du kommer ut. På asfalten ligger en tom blodpåse, hopvikt som ett brev.",
              effects: [TILL_KVINNAN],
            },
          },
        },
      ],
    },
  },
};

export const KVINNAN_KLOCKAN_FYRA: Story = {
  id: "kvinnan-klockan-fyra",
  version: 1,
  title: "Kvinnan klockan fyra",
  teaser: "Hon går förbi klinikens lastport varje natt. Hon tittar aldrig upp.",
  type: "street",
  register: "private",
  area: "farjelaget",
  themes: ["hunger"],
  hours: 1,
  cooldown: "once",
  web: BLODET,
  requires: [followsLead("kvinnan-klockan-fyra")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Klockan är fyra och terminalen är tom. Hon kommer som Hassan sa, med huvan uppe, och stannar vid lastporten för att lyssna. Sedan går hon vidare ner mot omklädningsrummen under färjeläget, där personalen slutade byta om för flera år sedan. När du kommer ner sitter hon på en bänk med en blodpåse i knät. Hon har inte öppnat den. ”Jag tar bara en”, säger hon utan att vända sig om. ”Jag lovade mig själv. Bara en per natt.”",
      present: ["en ung kvinna"],
      choices: [
        {
          id: "sitt",
          label: "Sätt dig bredvid henne och fråga vad hon heter.",
          intent: "Få henne att lita på dig.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 5 },
          outcomes: {
            success: { next: "signe" },
            failure: {
              next: "signe",
              text: "Hon drar sig undan till bänkens andra ände, men hon går inte.",
            },
          },
        },
        {
          id: "krav",
          label: "Säg åt henne att hon jagar på någon annans mark.",
          intent: "Visa att det finns regler i staden.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "signe",
              text: "Hon ser upp, rädd på riktigt. ”Vems mark? Ingen har sagt något. Ingen har sagt något alls.”",
            },
            failure: {
              next: "END",
              text: "Hon springer. Påsen blir liggande på bänken. Du vet var hon sover nu, men inte vad hon kommer att göra när hungern tar slut på löftet.",
              effects: [TILL_RUTH],
            },
          },
        },
      ],
    },
    signe: {
      id: "signe",
      text: "Hon heter Signe. För tre månader sedan träffade hon en man på en bar i Söderport som var snäll mot henne och sedan inte. Hon vaknade i ett badkar på ett hotell, och mannen var borta. Ingen har berättat något. Hon vet inte att det finns ett hov, eller att hon borde ha presenterats för det. ”Kvinnan på kliniken låter mig ta en påse”, säger hon. ”Hon säger att det är billigare än att jag tar någon på gatan. Jag betalar med pengar jag inte har.”",
      present: ["Signe"],
      choices: [
        {
          id: "inez",
          label: "Fråga vad hon betalar Inez med.",
          intent: "Ta reda på vad Inez får ut av det.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Min lön från kiosken. Och ibland ber hon mig bära saker. Paket. Till en man vid terminalen.” Signe tittar ner. ”Jag vet inte vad som är i dem.”",
              effects: [
                TILL_INEZ,
                {
                  type: "knowledge",
                  key: "vaven.signe",
                  title: "Signe",
                  text: "En nyfödd som ingen har presenterat för hovet sover under Färjeläget. Hennes sire lämnade henne. Inez Sand säljer blod till henne.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "lova",
          label: "Lova att hitta ett ställe där hon kan sova.",
          intent: "Ta ansvar för henne, i alla fall i natt.",
          binding: { confirm: "Jag lovar", witnesses: "Bara Signe hör det." },
          audience: "private",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon säger ingenting. Hon lägger blodpåsen i din hand, som för att visa att hon menar allvar med att vänta. Det är det första hon har gett bort sedan badkaret.",
              effects: [
                TILL_GRYNINGEN,
                {
                  type: "insight",
                  key: "vaven.signe-lofte",
                  title: "Någon måste",
                  text: "Du lovade en främling en plats att sova. Det kostade ingenting ännu.",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Säg att sheriffen måste få veta.",
          intent: "Det finns regler, också för henne.",
          risk: "Signe kanske inte finns kvar när du kommer tillbaka.",
          outcomes: {
            auto: {
              next: "END",
              text: "Signe nickar långsamt, som någon som har väntat sig det hela tiden. ”Då vet jag i alla fall vem som bestämmer.”",
              effects: [TILL_RUTH],
            },
          },
        },
      ],
    },
  },
};

export const INEZ_RAKNAR: Story = {
  id: "inez-raknar",
  version: 1,
  title: "Inez räknar",
  teaser:
    "Administratören stannar kvar efter skiftet för att räkna blodpåsar. Siffrorna stämmer alltid till slut.",
  type: "job",
  register: "private",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: BLODET,
  requires: [followsLead("inez-raknar")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Inez Sand står i kylrummet med en surfplatta och en penna bakom örat. Hon räknar högt, tyst, som en bön. När hon ser dig slutar hon inte räkna. ”Tjugotre, tjugofyra. Om du kommer från försäkringsbolaget har jag redan sagt allt.” Hon ser upp. Sedan ser hon en gång till, längre. ”Nej. Du kommer inte från försäkringsbolaget.” Hennes hand letar efter något i rockfickan, och hittar det inte.",
      present: ["Inez Sand"],
      notices: [
        {
          when: [{ type: "knows", key: "vaven.signe" }],
          text: "Hon har ett paket i kartong på hyllan bakom sig, märkt med en adress vid terminalen.",
        },
      ],
      choices: [
        {
          id: "rakt",
          label: "Säg rakt ut att du vet att hon säljer blod.",
          intent: "Få henne att sluta ljuga.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 7 },
          outcomes: {
            success: {
              next: "herre",
              effects: [
                {
                  type: "relation",
                  npc: "inez-sand",
                  trust: -1,
                  belief: "farlig",
                  note: "Du sa rakt ut vad hon gjorde.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "”Jag har ingen aning om vad du pratar om”, säger hon, och räknar vidare tills du går. Men vid tjugoåtta tappar hon räkningen. Hon ser mot hyllan där paketen står. Paketen ska till terminalen.",
              effects: [
                TILL_KVINNAN,
                {
                  type: "relation",
                  npc: "inez-sand",
                  trust: -1,
                  belief: "farlig",
                  note: "Du kom och frågade om blodet.",
                },
              ],
            },
          },
        },
        {
          id: "hjalpa",
          label: "Säg att du inte är här för att stoppa henne.",
          intent: "Få henne att berätta varför.",
          roll: { pool: ["attributes.charisma", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "herre",
              effects: [
                {
                  type: "relation",
                  npc: "inez-sand",
                  trust: 1,
                  note: "Du sa att du inte var där för att stoppa henne.",
                },
              ],
            },
            failure: {
              next: "herre",
              text: "Hon tror dig inte, men hon är för trött för att låtsas.",
            },
          },
        },
      ],
    },
    herre: {
      id: "herre",
      text: "”Jag tar inte pengar för min egen skull”, säger Inez. Hon låter som om hon har sagt det till sig själv många gånger. ”Jag har en … arbetsgivare. Han behöver blod till någon han håller gömd, och han betalar för att det ska gå tyst. Den lilla flickan fick jag på köpet. Hon skulle ha tagit någon på gatan annars.” Hon tittar på dig. ”Fursten vet. Det är furstens sak.” Det låter som en lögn hon har lärt sig utantill.",
      present: ["Inez Sand"],
      choices: [
        {
          id: "fursten",
          label: "Fråga om det verkligen är fursten.",
          intent: "Se om hon står fast vid det.",
          roll: { pool: ["attributes.perception", "abilities.empathy"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon blinkar en gång för mycket. Det är inte fursten. Hennes arbetsgivare är någon som vill att man ska tro att det är fursten, och det är värre. Men Signe, flickan, är den som inte har någon som skyddar henne.",
              effects: [
                TILL_GRYNINGEN,
                {
                  type: "knowledge",
                  key: "vaven.inez-ljuger",
                  title: "Inez ljuger om fursten",
                  text: "Inez Sand säger att fursten vet om blodet hon säljer. Det är inte sant. Någon annan använder furstens namn.",
                  certainty: "trolig",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon håller blicken. Du kan inte avgöra om hon ljuger. Men hon nämner flickan igen innan du går, nästan som om hon ville att någon skulle ta henne härifrån.",
              effects: [TILL_GRYNINGEN],
            },
          },
        },
        {
          id: "sheriffen",
          label: "Säg att sheriffen kommer att få veta.",
          intent: "Lägg det i rätt händer.",
          risk: "Inez minns vem som sa det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Inez skrattar, kort. ”Ruth? Gör det. Hon har sina egna nätter att förklara.” Hon räknar vidare, och den här gången stämmer siffrorna.",
              effects: [
                TILL_RUTH,
                {
                  type: "relation",
                  npc: "inez-sand",
                  trust: -1,
                  belief: "angivare",
                  note: "Du hotade med sheriffen.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const RUTH_PA_VARVET: Story = {
  id: "ruth-pa-varvet",
  version: 1,
  title: "Ruth på varvet",
  teaser: "Sheriffen sitter på varvet efter tre och väntar på den som vet mer om blodet.",
  type: "street",
  register: "street",
  area: "kajerna",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: BLODET,
  requires: [followsLead("ruth-pa-varvet")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Ruth sitter på en uppochnedvänd båt med en kaffemugg som ånar fast hon inte dricker ur den. Vattnet är svart och stilla. ”Fjorton påsar”, säger hon. ”Antingen är det en nyfödd ingen har presenterat, eller så är det någon som tror att de kan sälja blod i min stad utan att jag märker det. Jag hoppas på det första. Det är lättare att döda.” Hon räcker dig muggen, som om det vore ett test.",
      present: ["Ruth"],
      choices: [
        {
          id: "berattar",
          label: "Berätta om Signe.",
          intent: "Ge Ruth det hon behöver.",
          requires: [{ type: "knows", key: "vaven.signe" }],
          showWhenUnavailable: true,
          lockedText: "Du vet inte vem som dricker ur lagret.",
          risk: "Ruth bestämmer vad som händer med Signe.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ruth lyssnar utan att avbryta. ”Lämnad i ett badkar.” Hon ställer ner muggen. ”Då är det hennes sire jag vill ha. Men henne tar jag först, om ingen annan tar ansvar för henne innan gryningen.” Det låter som en tidsfrist.",
              effects: [
                TILL_GRYNINGEN,
                {
                  type: "relation",
                  npc: "ruth",
                  trust: 1,
                  belief: "håller ord",
                  note: "Berättade om den nyfödda.",
                },
              ],
            },
          },
        },
        {
          id: "inez",
          label: "Säg att det är Inez Sand som säljer.",
          intent: "Peka ut den som tjänar på det.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Inez.” Ruth säger namnet som om hon smakade på det. ”Hon är någons ghoul, och inte furstens. Jag har vetat det länge och väntat på att hon skulle göra ett misstag.” Hon reser sig. ”Den som hon säljer till sover under Färjeläget. Ta reda på vad du vill göra med henne innan jag gör det.”",
              effects: [TILL_GRYNINGEN, { type: "npc", npc: "ruth", delta: 1, note: "Pekade ut Inez Sand." }],
            },
          },
        },
        {
          id: "tiga",
          label: "Säg att du inte vet något än.",
          intent: "Köpa tid.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 7 },
          outcomes: {
            success: {
              next: "END",
              text: "Ruth tittar länge på dig och bestämmer sig för att tro dig, eller för att låtsas. ”Då har du till gryningen att få veta.”",
              effects: [TILL_GRYNINGEN],
            },
            failure: {
              next: "END",
              text: "”Du ljuger dåligt”, säger Ruth, utan ilska. ”Men du ljuger för någons skull, och det är något. Ta hand om det innan gryningen.”",
              effects: [
                TILL_GRYNINGEN,
                { type: "relation", npc: "ruth", trust: -1, belief: "ljuger", note: "Ljög om blodet." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const SIGNES_FORSTA_GRYNING: Story = {
  id: "signes-forsta-gryning",
  version: 1,
  title: "Signes första gryning",
  teaser: "Signe har ingenstans att ta vägen, och gryningen kommer.",
  type: "personal",
  register: "private",
  area: "farjelaget",
  themes: [],
  hours: 2,
  cooldown: "once",
  web: { ...BLODET, final: true },
  requires: [followsLead("signes-forsta-gryning")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Omklädningsrummet luktar klor och fuktig betong. Signe har packat allt hon äger i en sportbag: två tröjor, en telefon utan laddare, ett foto av en hund. ”Någon var här i natt”, säger hon. ”En kvinna med kort hår. Hon sa att jag hade till gryningen.” Hon ser på dig. Det är frågan som inte ställs som hörs högst: vad ska jag göra nu? Klockan på väggen har stannat på tjugo i sex, men den riktiga gryningen är bara en timme bort.",
      present: ["Signe"],
      choices: [
        {
          id: "hovet",
          label: "Ta henne till Carl Holm och be att hon blir presenterad.",
          intent: "Göra henne till en del av staden, med regler och skydd.",
          risk: "Det blir din sak om hon bryter mot dem.",
          binding: { confirm: "Jag går i god för henne", witnesses: "Seneschalen antecknar det." },
          audience: "public",
          roll: { pool: ["attributes.charisma", "abilities.etiquette"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Carl Holm skriver hennes namn i protokollet med samma handstil som alla andras. ”Presenterad under ansvar”, läser han högt, och tittar på dig över glasögonen. Signe skakar, men hon står kvar. Det är första gången på tre månader som någon har skrivit ner att hon finns.",
              effects: [
                {
                  type: "boon",
                  npc: "carl-holm",
                  direction: "owes_npc",
                  level: "trivial",
                  terms: "Seneschalen tog emot en nyfödd utan sire, på ditt ansvar.",
                },
                {
                  type: "relation",
                  npc: "ruth",
                  trust: 1,
                  belief: "tar ansvar",
                  note: "Tog ansvar för den nyfödda.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Carl Holm skriver hennes namn, men i marginalen. ”Utan sire”, antecknar han. ”Under prövning.” Signe är presenterad, men alla som läser protokollet kommer att se hur nära det var.",
              effects: [
                {
                  type: "boon",
                  npc: "carl-holm",
                  direction: "owes_npc",
                  level: "minor",
                  terms: "Seneschalen tog emot en nyfödd utan sire, trots allt.",
                },
              ],
            },
          },
        },
        {
          id: "nadja",
          label: "Ta henne till Nadja på Sista Skiftet.",
          intent: "Ge henne ett ställe att gömma sig, utan hovet.",
          risk: "Ruth kommer att leta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja ser på Signe, sedan på dig. ”Lagret bakom bardisken”, säger hon. ”Hon diskar. Hon dricker vad jag ger henne. Och när sheriffen frågar har jag aldrig sett henne.” Hon räcker dig en flaska vatten, för syns skull. ”Du är skyldig mig.”",
              effects: [
                {
                  type: "boon",
                  npc: "nadja",
                  direction: "owes_npc",
                  level: "minor",
                  terms: "Nadja gömmer en nyfödd utan sire i lagret bakom baren.",
                },
                {
                  type: "relation",
                  npc: "ruth",
                  trust: -1,
                  belief: "döljer saker",
                  note: "Den nyfödda försvann innan gryningen.",
                },
              ],
            },
          },
        },
        {
          id: "ruth",
          label: "Låt Ruth hämta henne.",
          intent: "Det är sheriffens sak, inte din.",
          sin: { level: 7, act: "Lämna en hjälplös åt den som tänker döda henne." },
          outcomes: {
            auto: {
              next: "END",
              text: "Du går upp till terminalen och väntar. När Ruth kommer ner för trappan nickar hon åt dig, och du nickar tillbaka. Det hörs ingenting nedifrån. Det är det som är värst.",
              effects: [
                {
                  type: "humanity_check",
                  reason: "Lät sheriffen hämta en nyfödd som ingen hade lärt något.",
                },
                { type: "relation", npc: "ruth", trust: 1, note: "Lät henne göra sitt jobb." },
              ],
            },
          },
        },
      ],
    },
  },
};

/* ---------------------------------------------------------------------------------------------------------------
 * Artikeln
 * ------------------------------------------------------------------------------------------------------------- */

const TILL_KORTSPELET = lead(
  "torsdagens-kortspel",
  "Torsdagens kortspel",
  "Lea Nordins utkast nämner ett kortspel i lagret bakom Centralstationen. Hon har strukit under ordet ”skulder” tre gånger.",
);
const TILL_INKASSOT = lead(
  "inkassot",
  "Någon ringer Leas mamma",
  "Två män har börjat ringa Lea Nordins mamma om pengar. De har sagt att de kommer förbi på fredag.",
);
const TILL_ARKIVET = lead(
  "arkivet",
  "Ljus i arkivet",
  "Någon har varit i Stadsarkivet efter stängning tre nätter i rad. Lea Nordin har ett lånekort dit.",
);
const TILL_ARTIKELN = lead(
  "artikeln",
  "Artikeln går i tryck",
  "Lea Nordins artikel om hamnen går i tryck i morgon natt. Hon sitter på redaktionen och skriver om slutet.",
);

export const REDAKTIONEN: Story = {
  id: "redaktionen",
  version: 1,
  title: "Redaktionen klockan två",
  teaser:
    "Lea Nordin har lämnat ett utkast på sitt skrivbord. Rubriken är ”De som rör sig i hamnen på natten”.",
  type: "street",
  register: "street",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: ARTIKELN,
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Vinterhamns Tidnings redaktion ligger på tredje våningen, och nattvakten har somnat framför en fotbollsmatch i repris. Lea Nordins skrivbord är lätt att hitta: det är det enda med en katt som tittar ut från en skärmsläckare. Bredvid tangentbordet ligger ett utkast, utskrivet och fullt av understrykningar. Rubriken lyder ”De som rör sig i hamnen på natten”. Du läser första stycket två gånger. Hon skriver om människor som syns på kajerna efter midnatt och aldrig på dagen.",
      choices: [
        {
          id: "las",
          label: "Läs hela utkastet.",
          intent: "Ta reda på hur mycket hon vet.",
          roll: { pool: ["attributes.intelligence", "abilities.academics"], difficulty: 6 },
          outcomes: {
            success: {
              next: "utkast",
              text: "Du läser fort, och sedan en gång till långsamt.",
            },
            failure: {
              next: "utkast",
              text: "Hennes handstil i marginalen är svår att läsa, men det mesta går att förstå.",
            },
          },
        },
        {
          id: "ta",
          label: "Ta utkastet med dig.",
          intent: "Se till att det inte går i tryck i den här formen.",
          risk: "Hon kommer att märka att det är borta.",
          outcomes: {
            auto: {
              next: "END",
              text: "Utkastet får plats i innerfickan. På vägen ut ser du att hon har skrivit ett namn på en post-it-lapp på skärmen: ”Mamma, ring tillbaka!!”, och under det ett telefonnummer som inte är hennes mammas.",
              effects: [
                TILL_INKASSOT,
                {
                  type: "relation",
                  npc: "lea-nordin",
                  trust: -1,
                  belief: "tjuv",
                  note: "Någon tog hennes utkast.",
                },
              ],
            },
          },
        },
      ],
    },
    utkast: {
      id: "utkast",
      text: "Artikeln handlar inte om vampyrer. Den ser ut att göra det i tre stycken: människor som bara syns på natten, en container på varvet som någon bor i, en kvinna med handskar. Sedan svänger den. Den handlar om pengar som går genom hamnen utan att passera någon bokföring, om ett kortspel på torsdagar där hamnfolk spelar bort sina löner, och om ett rederi som betalar inspektörer i kuvert. Hon nämner inga namn. Men hon har skrivit ”Bo?” i marginalen, och ”kolla arkivet, Holm & S.” längst ner.",
      choices: [
        {
          id: "kort",
          label: "Följ spåret till kortspelet.",
          intent: "Se vad Lea har sett.",
          outcomes: { auto: { next: "END", effects: [TILL_KORTSPELET] } },
        },
        {
          id: "arkiv",
          label: "Följ spåret till arkivet.",
          intent: "Ta reda på vad Holm & S. betyder för henne.",
          outcomes: { auto: { next: "END", effects: [TILL_ARKIVET] } },
        },
        {
          id: "lapp",
          label: "Läs lappen på skärmen.",
          intent: "Förstå varför hon skriver det här just nu.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Mamma, ring tillbaka!!” Under det ett nummer, och ett belopp: 70 000. Det är inte en artikel för tidningen. Det är en artikel för att få betalt.",
              effects: [TILL_INKASSOT],
            },
          },
        },
      ],
    },
  },
};

export const TORSDAGENS_KORTSPEL: Story = {
  id: "torsdagens-kortspel",
  version: 1,
  title: "Torsdagens kortspel",
  teaser: "I lagret bakom Centralstationen spelar hamnfolk bort sina löner. Någon för bok.",
  type: "street",
  register: "street",
  area: "centralstationen",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: ARTIKELN,
  requires: [followsLead("torsdagens-kortspel")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Lagret luktar diesel och cigarrer. Runt ett bord av lastpallar sitter sex män och en kvinna, och i hörnet står en ung man med anteckningsblock som inte spelar. Bo Vik sitter med ryggen mot dörren och förlorar. Han har förlorat länge, ser det ut som. När han ser dig blir han blek, och sedan arg på sig själv för att han blev blek. ”Det här är privat”, säger kvinnan som delar ut korten, utan att se upp.",
      present: ["Bo Vik", "sex spelare", "en man med anteckningsblock"],
      notices: [
        {
          when: [{ type: "npc", npc: "bo-vik", dossier: "secret" }],
          text: "Du vet vad Bo betalade sin förra skuld med. Han vet att du vet.",
        },
      ],
      choices: [
        {
          id: "spela",
          label: "Sätt dig och spela en hand.",
          intent: "Bli en av dem en stund, och lyssna.",
          roll: { pool: ["attributes.wits", "abilities.streetwise"], difficulty: 6 },
          outcomes: {
            success: {
              next: "block",
              text: "Du vinner lagom mycket, förlorar lagom mycket, och efter en halvtimme har de glömt att du är ny.",
            },
            failure: {
              next: "block",
              text: "Du förlorar fyrahundra kronor och får respekt för det.",
            },
          },
        },
        {
          id: "bo",
          label: "Ta Bo åt sidan.",
          intent: "Fråga vad Lea vill honom.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ute på lastkajen tänder Bo en cigarett med händer som skakar. ”Lea? Hon har varit här två gånger. Hon tror att det är vi som är historien.” Han skrattar utan glädje. ”Vi är bara skulderna. Historien är den som köper dem. Den killen med blocket. Han för bok åt någon, och den någon tar betalt i annat än pengar.”",
              effects: [
                TILL_ARKIVET,
                {
                  type: "relation",
                  npc: "bo-vik",
                  trust: 1,
                  note: "Pratade med honom ute på kajen i stället för inne vid bordet.",
                },
              ],
            },
          },
        },
      ],
    },
    block: {
      id: "block",
      text: "Mannen med blocket skriver ner varje förlust. När spelet tar paus går han ut för att ringa, och blocket ligger kvar på en lastpall. Det är inte siffror i det. Det är namn, och bredvid namnen står saker: ”passerkort”, ”nyckel kaj 4”, ”tidtabell”. Någon samlar på tjänster som spelskulder betalas med. Längst ner på sidan står Lea Nordins namn, med en fråga efter.",
      choices: [
        {
          id: "foto",
          label: "Fotografera sidan.",
          intent: "Ta med beviset.",
          roll: { pool: ["attributes.dexterity", "abilities.larceny"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Telefonen är tyst och kameran snabb. När mannen kommer tillbaka ligger blocket som det låg.",
              effects: [
                TILL_ARKIVET,
                {
                  type: "knowledge",
                  key: "vaven.blocket",
                  title: "Boken över skulderna",
                  text: "Någon för bok över hamnfolkets spelskulder och tar betalt i passerkort, nycklar och tidtabeller. Lea Nordin står i boken, med ett frågetecken.",
                  certainty: "säker",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Han kommer tillbaka för tidigt. Du hinner lägga ner blocket, men han ser vilken sida det ligger uppslaget på. Han ringer ett nytt samtal och tittar på dig hela tiden.",
              effects: [TILL_INKASSOT, { type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "lamna",
          label: "Lämna blocket och gå innan han kommer tillbaka.",
          intent: "Inte bli ett namn i det.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du minns tre av namnen. Ett av dem är Leas. Det räcker för att förstå att hon inte skriver om spelet. Hon skriver om sig själv.",
              effects: [TILL_INKASSOT],
            },
          },
        },
      ],
    },
  },
};

export const INKASSOT: Story = {
  id: "inkassot",
  version: 1,
  title: "Inkassot",
  teaser: "Två män har börjat ringa Lea Nordins mamma. De har sagt att de kommer förbi.",
  type: "street",
  register: "street",
  area: "soderport",
  themes: ["violence"],
  hours: 1,
  cooldown: "once",
  web: ARTIKELN,
  requires: [followsLead("inkassot")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Lea Nordins mamma bor i ett trevåningshus vid Södra torget, med blommor i fönstren som någon vattnar varje dag. Utanför står en svart Volvo med motorn igång. Två män sitter i den och äter hamburgare. Den ene har en pärm i knät, den andre ett basebollträ i baksätet, synligt, som en visitkortshållare. Klockan är halv tolv. Det lyser i köksfönstret på tredje våningen.",
      present: ["två män i en Volvo"],
      choices: [
        {
          id: "skramma",
          label: "Knacka på bilrutan och be dem åka hem.",
          intent: "Få dem att förstå att de har valt fel kvarter.",
          roll: { pool: ["attributes.manipulation", "abilities.intimidation"], difficulty: 6 },
          outcomes: {
            success: {
              next: "parmen",
              text: "Den ene tappar sin hamburgare. Den andre lägger handen på ratten och låter den ligga kvar.",
            },
            failure: {
              next: "END",
              text: "”Vem fan är du?” Den ene kliver ur. Du hinner se att pärmen har en logotyp: ett ankare och ett N. Sedan står ni för nära varandra, och någon i huset tänder i trapphuset.",
              effects: [TILL_ARKIVET, { type: "exposure", amount: 1 }],
            },
          },
        },
        {
          id: "betala",
          label: "Erbjud dig att betala Leas skuld.",
          intent: "Köp henne fri, och köp hennes tacksamhet.",
          risk: "Det kostar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Mannen med pärmen räknar på det. ”Det är inte pengarna vi vill ha”, säger han till slut. ”Det är det hon skriver. Men vi tar pengarna också.” Han ger dig ett kontonummer och en adress: ett rederi vid Färjeläget, Norrström. Sedan kör de.",
              effects: [
                TILL_ARTIKELN,
                {
                  type: "relation",
                  npc: "lea-nordin",
                  trust: 2,
                  belief: "hjälper mig",
                  note: "Någon betalade hennes skuld.",
                },
              ],
            },
          },
        },
        {
          id: "vanta",
          label: "Vänta och se vad de gör.",
          intent: "Lär dig vem de arbetar för.",
          outcomes: {
            auto: {
              next: "END",
              text: "De gör ingenting. De sitter i bilen tills lampan i köket släcks, och sedan kör de till Färjeläget och parkerar utanför ett kontor med ett ankare på dörren. Det lyser där också. Någon i Vinterhamn arbetar lika sent som du.",
              effects: [TILL_ARKIVET],
            },
          },
        },
      ],
    },
    parmen: {
      id: "parmen",
      text: "Mannen bakom ratten räcker dig pärmen utan att du har bett om den. Det är en skuldsedel, med Lea Nordins underskrift och ett rederis logotyp, och ett papper till: en lista med frågor. ”Vem äger Holm & Söner?” står överst. ”Varför lånar Hamnbolaget av dem?” Under det, med en annan penna: ”Om hon slutar fråga är skulden betald.”",
      choices: [
        {
          id: "behall",
          label: "Behåll pärmen.",
          intent: "Det här är ett bevis på att någon köper tystnad.",
          outcomes: {
            auto: {
              next: "END",
              text: "De kör utan pärmen. Det är ett tecken på att de har fler.",
              effects: [
                TILL_ARTIKELN,
                {
                  type: "knowledge",
                  key: "vaven.parmen",
                  title: "Leas skuld",
                  text: "Lea Nordins skuld ägs av Rederiet Norrström. Den efterskänks om hon slutar fråga vem som äger Holm & Söner.",
                  certainty: "säker",
                },
              ],
            },
          },
        },
        {
          id: "ge",
          label: "Ge tillbaka pärmen och säg att de har tre nätter på sig att försvinna.",
          intent: "Visa att du inte behöver bevis.",
          outcomes: {
            auto: {
              next: "END",
              text: "De försvinner fortare än så. Men du såg frågan överst, och du vet var svaret finns: i Stadsarkivet, där Lea har ett lånekort.",
              effects: [TILL_ARKIVET],
            },
          },
        },
      ],
    },
  },
};

export const ARKIVET: Story = {
  id: "arkivet",
  version: 1,
  title: "Arkivet",
  teaser: "Någon har varit i Stadsarkivet efter stängning tre nätter i rad.",
  type: "job",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  web: ARTIKELN,
  requires: [followsLead("arkivet")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Stadsarkivets läsesal har höga fönster som släpper in gatlyktornas ljus i långa gula ränder. Vid ett av borden sitter Lea Nordin med en ficklampa i munnen och en kartong framför sig. Hon har inte hört dig. Hon bläddrar i registreringsbevis från fyrtiotalet, och hennes händer är svarta av damm. I dörren längst bort, den till arkivets inre rum, lyser det också. Där sitter Carl Holm. Han har hört dig.",
      present: ["Lea Nordin", "Carl Holm, i rummet bredvid"],
      notices: [
        {
          when: [{ type: "knows", key: "akt.carl.holm-och-soner" }],
          text: "Du vet vad hon letar efter. Du vet att mannen i rummet bredvid är svaret.",
        },
      ],
      choices: [
        {
          id: "lea",
          label: "Gå fram till Lea och säg hennes namn.",
          intent: "Få henne härifrån innan Carl bestämmer sig för vad han ska göra.",
          roll: { pool: ["attributes.charisma", "abilities.empathy"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon spottar ut ficklampan. ”Fan. Du skrämde mig.” Sedan ser hon på dig ordentligt. ”Du är den som har följt efter mig.” Hon tror att du är på hennes sida, och du låter henne tro det. Ni går ut genom personalingången, och hon tar med sig ett enda papper: Holm & Söners registreringsbevis, med en underskrift från 1946.",
              effects: [
                TILL_ARTIKELN,
                {
                  type: "relation",
                  npc: "lea-nordin",
                  trust: 1,
                  belief: "hjälper mig",
                  note: "Fick henne ut ur arkivet.",
                },
              ],
            },
            failure: {
              next: "END",
              text: "Hon skriker till och kartongen välter. I rummet bredvid reser sig Carl Holm. När ni är ute på gatan har Lea fortfarande dammiga händer och inga papper, och hon är rädd för dig nu också.",
              effects: [
                TILL_ARTIKELN,
                { type: "relation", npc: "lea-nordin", trust: -1, note: "Skrämde henne i arkivet." },
              ],
            },
          },
        },
        {
          id: "carl",
          label: "Gå in till Carl Holm först.",
          intent: "Höra vad han tänker göra med henne.",
          outcomes: {
            auto: {
              next: "carl",
            },
          },
        },
      ],
    },
    carl: {
      id: "carl",
      text: "Carl Holm lägger ner pennan. Han har ett protokoll framför sig, men det är inte hovets: det är skrivet i en annan bok, med en annan färg på pärmen. ”Hon har kommit hit i tre nätter”, säger han. ”Hon letar efter ett namn som jag bar innan jag dog. Hon kommer att hitta det i morgon, om ingen hindrar henne.” Han ser på dig utan att blinka. ”Jag har inte bestämt mig för om jag vill att någon hindrar henne. Det är ett namn jag saknar, ibland.”",
      present: ["Carl Holm"],
      choices: [
        {
          id: "skydda",
          label: "Säg att Lea står under ditt skydd.",
          intent: "Ta ansvar för det hon skriver.",
          binding: { confirm: "Hon står under mitt skydd", witnesses: "Seneschalen hör det, och antecknar." },
          audience: "private",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl skriver en rad i sin egen bok. ”Då är det din sak vad som står i tidningen i morgon.” Han stänger boken. ”Jag hoppas att du vet vad hon tänker skriva.”",
              effects: [
                TILL_ARTIKELN,
                {
                  type: "relation",
                  npc: "carl-holm",
                  trust: 1,
                  belief: "tar ansvar",
                  note: "Tog ansvar för journalisten.",
                },
              ],
            },
          },
        },
        {
          id: "lat",
          label: "Säg att det inte är din sak.",
          intent: "Låt seneschalen och journalisten göra upp själva.",
          outcomes: {
            auto: {
              next: "END",
              text: "Carl nickar som om han hade väntat sig det. ”Då får vi se vad hon skriver.” När du går ser du Lea genom glasdörren, fortfarande med ficklampan i munnen. Hon har hittat något. Det syns på hur stilla hon sitter.",
              effects: [TILL_ARTIKELN],
            },
          },
        },
      ],
    },
  },
};

export const ARTIKELN_GAR_I_TRYCK: Story = {
  id: "artikeln",
  version: 1,
  title: "Artikeln går i tryck",
  teaser: "Lea Nordin sitter på redaktionen och skriver om slutet. Tryckeriet väntar till tre.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 2,
  cooldown: "once",
  web: { ...ARTIKELN, final: true },
  requires: [followsLead("artikeln")],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Redaktionen är tom utom Lea. Hon har tagit av sig skorna och sitter med fötterna på stolen och en kopp kaffe som har kallnat för länge sedan. Skärmen visar en artikel med en ny rubrik: ”Vem äger hamnen?” Hon ser upp när du kommer in, och hon är inte förvånad. ”Jag har fyrtio minuter på mig”, säger hon. ”Sedan går den till tryck. Säg något som får mig att ändra den, eller säg ingenting.”",
      variants: [
        {
          when: [{ type: "npc", npc: "lea-nordin", trustMin: 2 }],
          text: "Redaktionen är tom utom Lea. Hon har tagit av sig skorna och sitter med fötterna på stolen. När du kommer in ler hon för första gången sedan ni träffades. ”Jag har sparat en stol åt dig”, säger hon, och skjuter fram den med foten. På skärmen står en ny rubrik: ”Vem äger hamnen?” ”Fyrtio minuter. Jag vill att du läser den innan någon annan gör det.”",
        },
      ],
      present: ["Lea Nordin"],
      choices: [
        {
          id: "battre",
          label: "Ge henne en bättre historia: Rederiet Norrström och kuverten till inspektörerna.",
          intent: "Låt henne skriva sanningen om pengarna, och inte om nätterna.",
          requires: [{ type: "knows", key: "vaven.parmen" }],
          showWhenUnavailable: true,
          lockedText: "Du vet inte vem som äger hennes skuld.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon skriver om de tre första styckena medan du ser på. Containern på varvet försvinner. Kvinnan med handskarna försvinner. Kvar blir ett rederi som köper inspektörer, och en journalist som inte längre har en skuld att vara rädd för. ”Det här är bättre”, säger hon. ”Det är sant, dessutom.”",
              effects: [
                {
                  type: "news",
                  medium: "Vinterhamns Tidning",
                  headline: "Rederi misstänks ha mutat hamninspektörer",
                  body: "Vinterhamns Tidning har tagit del av uppgifter om att Rederiet Norrström under flera år betalat kontanter till personal vid hamnen. Rederiet har inte svarat på frågor.",
                },
                { type: "exposure", amount: -1 },
                {
                  type: "relation",
                  npc: "lea-nordin",
                  trust: 1,
                  belief: "källa",
                  note: "Gav henne historien om rederiet.",
                },
              ],
            },
          },
        },
        {
          id: "stryk",
          label: "Be henne stryka allt om nätterna.",
          intent: "Skydda maskeraden, och be om det som en tjänst.",
          roll: { pool: ["attributes.manipulation", "abilities.subterfuge"], difficulty: 6 },
          outcomes: {
            success: {
              next: "END",
              text: "Hon tvekar länge. Sedan markerar hon tre stycken och trycker på delete. ”Jag gör det för att jag inte kan bevisa det”, säger hon. ”Inte för att jag tror att du har fel.” Det sista hon säger innan du går: ”Du är skyldig mig en riktig historia.”",
              effects: [
                {
                  type: "boon",
                  npc: "lea-nordin",
                  direction: "owes_npc",
                  level: "trivial",
                  terms: "Lea Nordin strök det hon hade skrivit om nätterna i hamnen.",
                },
                { type: "exposure", amount: -1 },
              ],
            },
            failure: {
              next: "END",
              text: "”Nej”, säger hon. ”Det är det enda i artikeln som jag vet är sant.” Artikeln går i tryck med containern, kvinnan med handskarna och människorna som bara syns på natten. Det blir en kuriositet på sidan tolv. Men någon kommer att läsa den.",
              effects: [
                {
                  type: "news",
                  medium: "Vinterhamns Tidning",
                  headline: "De som rör sig i hamnen på natten",
                  body: "En reportageserie om Vinterhamns nattliv börjar i dag med kajerna, där en del bara syns efter midnatt.",
                },
                { type: "exposure", amount: 1 },
              ],
            },
          },
        },
        {
          id: "radera",
          label: "Vänta tills hon går och hämtar kaffe, och radera artikeln.",
          intent: "Se till att ingenting går i tryck.",
          risk: "Hon kommer att veta att det var du.",
          sin: { level: 9, act: "Förstöra någons arbete i smyg." },
          outcomes: {
            auto: {
              next: "END",
              text: "Det tar fyra sekunder. När hon kommer tillbaka står du kvar, och hon ser på den tomma skärmen och sedan på dig. Hon säger ingenting. Hon tar på sig skorna och går. Tidningen kommer ut i morgon med en annons på sidan tolv.",
              effects: [
                {
                  type: "relation",
                  npc: "lea-nordin",
                  trust: -2,
                  belief: "förrädare",
                  note: "Raderade hennes artikel.",
                },
                { type: "humanity_check", reason: "Raderade en journalists arbete medan hon hämtade kaffe." },
              ],
            },
          },
        },
      ],
    },
  },
};

export const VAVEN: readonly Story[] = [
  KYLRUMMET,
  KVINNAN_KLOCKAN_FYRA,
  INEZ_RAKNAR,
  RUTH_PA_VARVET,
  SIGNES_FORSTA_GRYNING,
  REDAKTIONEN,
  TORSDAGENS_KORTSPEL,
  INKASSOT,
  ARKIVET,
  ARTIKELN_GAR_I_TRYCK,
];
