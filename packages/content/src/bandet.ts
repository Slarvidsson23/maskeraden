/**
 * Bandet är spelbart (M3 efter granskningen). Människan rollen inte vill förlora får tre återkommande möten och ett
 * avsked som speglar det rollen faktiskt gjorde:
 *
 * 1. **Svara innan hen slutar fråga.** Kostar ingen tid. Ett samtal, ett löfte eller tystnad.
 * 2. **Födelsedagen** (manniskan.ts): middagen, med lögnen och sanningen.
 * 3. **Vem vet om {band}?** Någon i natten har fått veta. Rollen kan be om hjälp, reda ut det själv eller ta en
 *    genväg som kostar senare. Hotet försvinner först när det hanteras.
 *
 * Sanningen ska ge tillit och kosta något. En bekväm lögn är billig i stunden och får ett sammanhängande pris senare.
 */
import type { Story } from "../../rules-engine/src/index.ts";
import type { NpcMove } from "./drag.ts";

export const SVARA_INNAN: Story = {
  id: "svara-innan",
  version: 1,
  title: "Svara innan hen slutar fråga",
  teaser: "{band} har skrivit igen. Tre meddelanden, det sista bara ett frågetecken.",
  type: "personal",
  register: "private",
  area: "soderport",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "tie", states: ["tryggt", "oroligt"], named: true },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Telefonen surrar mot låret. {band}: ”Lever du?” Sedan: ”Mamma frågar.” Sedan, en timme senare, bara: ”?” Du står i en port i Söderport och ser på skärmen tills den slocknar.",
      choices: [
        {
          id: "ring",
          label: "Ring upp, nu, och låt hen höra din röst.",
          intent: "Vara någon som svarar.",
          risk: "Hen kommer att fråga var du är. Du måste säga något.",
          outcomes: {
            auto: {
              next: "samtalet",
              text: "Det går fram två signaler. ”Äntligen.” Hen låter trött och glad på samma gång.",
            },
          },
        },
        {
          id: "lova",
          label: "Skriv att du kommer förbi i helgen.",
          intent: "Ge hen något att vänta på.",
          risk: "Ett löfte till {band} är ett löfte. Det kommer att räknas.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tre prickar, länge. Sedan: ”Ok. Jag håller dig till det.” Ett hjärta.",
              effects: [
                {
                  type: "later",
                  nights: 3,
                  note: "Du lovade {band} att komma förbi.",
                  effects: [
                    {
                      type: "unless",
                      flag: "band.kom-forbi",
                      promise: "Du lovade {band} att komma förbi i helgen.",
                    },
                    { type: "tie", state: "oroligt", note: "Du kom inte, fast du lovade." },
                  ],
                },
                { type: "flag", key: "band.lovat", value: true },
              ],
            },
          },
        },
        {
          id: "tyst",
          label: "Låt telefonen vara.",
          intent: "Hålla {band} utanför natten.",
          risk: "Tystnad är också ett svar.",
          outcomes: {
            auto: {
              next: "END",
              text: "Skärmen tänds en gång till, och sedan inte mer.",
              effects: [{ type: "tie", state: "oroligt", note: "Du svarade inte." }],
            },
          },
        },
      ],
    },
    samtalet: {
      id: "samtalet",
      text: "”Var är du? Det är mitt i natten.” I bakgrunden hör du en tv och någon som skrattar.",
      choices: [
        {
          id: "sant",
          label: "Säg att du jobbar natt nu, och att du saknar hen.",
          intent: "Säga det som är sant, utan att säga allt.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Jag saknar dig också, din idiot.” Ni pratar om ingenting i tio minuter. Det är det bästa du har gjort i natt.",
              effects: [
                { type: "tie", state: "tryggt", note: "Du ringde och sa att du saknade hen." },
                { type: "willpower", amount: 1 },
              ],
            },
          },
        },
        {
          id: "ljug",
          label: "Säg att du är hemma och inte kunde sova.",
          intent: "Låta det låta vanligt.",
          outcomes: {
            auto: {
              next: "END",
              text: "”Jaha.” En paus. ”Det låter som att du står utomhus.” Hen låter det vara.",
              sin: { level: 9, act: "Ljög för {band} om var du var" },
              breaks: ["ljuga"],
              effects: [{ type: "flag", key: "band.tvivlar", value: true }],
            },
          },
        },
      ],
    },
  },
};

export const VEM_VET: Story = {
  id: "vem-vet",
  version: 1,
  title: "Vem vet om {band}?",
  teaser: "Någon i natten har skrivit ner namnet på den du inte vill förlora.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 1,
  cooldown: "once",
  requires: [{ type: "tie_threat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Tove Svartes bok ligger öppen på pulpeten när du kommer in. Hon stänger den inte. På den senaste sidan, i hennes raka handstil, står {band}s namn och en adress. Det är rätt adress.",
      choices: [
        {
          id: "nadja",
          label: "Gå till Nadja och be henne ta reda på vem som frågade.",
          intent: "Få hjälp av någon som kan staden bättre än du.",
          risk: "Nadja gör inget gratis. Du kommer att stå i skuld.",
          outcomes: {
            auto: {
              next: "END",
              text: "Nadja lyssnar utan att avbryta. ”Det var inte Tove som ville veta. Hon skriver bara.” Två nätter senare säger hon ett namn, och att det är ordnat. Du frågar inte hur.",
              effects: [
                { type: "tie_threat", active: false, note: "Nadja ordnade det." },
                {
                  type: "boon",
                  npc: "nadja",
                  direction: "owes_npc",
                  level: "minor",
                  terms: "Nadja tog reda på vem som frågade efter {band}, och ordnade det.",
                },
              ],
            },
          },
        },
        {
          id: "sjalv",
          label: "Gå till {band} i natt och säg att hen ska vara försiktig en tid.",
          intent: "Skydda hen själv, med det sanna du kan säga.",
          risk: "Hen kommer att vilja veta varför. Det kostar att inte ljuga.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hen öppnar i morgonrock. Du säger att någon du jobbar med är farlig, och att du är rädd. Det är sant. Hen ser på dig länge och nickar. ”Okej. Men du ringer varje dag.”",
              effects: [
                { type: "tie_threat", active: false, note: "Du varnade hen själv." },
                { type: "tie", state: "oroligt", note: "Hen vet att du är rädd för något." },
                { type: "willpower", amount: -1 },
              ],
            },
          },
        },
        {
          id: "genvag",
          label: "Riv ut sidan ur boken medan Tove ser på.",
          intent: "Få bort namnet, nu.",
          risk: "Tove glömmer inte. Hovet får veta att du har något att skydda.",
          outcomes: {
            auto: {
              next: "END",
              text: "Tove rör sig inte. ”Det står kvar här”, säger hon, och knackar sig på pannan. Men hon skriver inte om det. Inte än.",
              effects: [
                { type: "tie_threat", active: false, note: "Du rev ut sidan." },
                {
                  type: "npc",
                  npc: "tove-svarte",
                  delta: -2,
                  mark: "riven-sida",
                  note: "Rev en sida ur hennes bok.",
                },
                {
                  type: "later",
                  nights: 5,
                  note: "Tove minns sidan du rev ut.",
                  effects: [{ type: "tie", state: "hotat", note: "Tove skrev om sidan." }],
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const AVSKEDET: Story = {
  id: "avskedet",
  version: 1,
  title: "Avskedet",
  teaser: "{band} vill inte träffa dig mer. Hen har bett att få säga det en gång, ansikte mot ansikte.",
  type: "personal",
  register: "private",
  area: "soderport",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [{ type: "tie", states: ["forlorat"], named: true }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Ni ses på kaféet vid Södra torget, det som har öppet till två. Hen har inte tagit av sig jackan.",
      variants: [
        {
          when: [{ type: "flag", key: "band.tvivlar" }],
          text: "Ni ses på kaféet vid Södra torget, det som har öppet till två. Hen har inte tagit av sig jackan. ”Jag vet inte vad som är sant längre när du pratar”, säger hen. ”Det är det värsta. Inte att du ljög. Att jag inte vet när.”",
        },
        {
          when: [{ type: "flag", key: "band.lovat" }],
          text: "Ni ses på kaféet vid Södra torget, det som har öppet till två. Hen har inte tagit av sig jackan. ”Du sa att du skulle komma”, säger hen. ”Jag satt uppe. Jag har slutat sitta uppe.”",
        },
      ],
      choices: [
        {
          id: "lyssna",
          label: "Lyssna, och låt hen gå.",
          intent: "Ge hen det sista du kan ge: att slippa dig.",
          outcomes: {
            auto: {
              next: "END",
              text: "När dörren slår igen sitter du kvar tills de vänder stolarna upp på borden. Ingen ber dig gå.",
              effects: [
                {
                  type: "insight",
                  key: "bandet.avskedet",
                  title: "Du lät hen gå",
                  text: "{band} ville inte träffa dig mer, och du lät hen gå. Det var det enda som var kvar att göra rätt.",
                },
              ],
            },
          },
        },
        {
          id: "behall",
          label: "Ta hens hand och få hen att stanna.",
          intent: "Behålla hen, till vilket pris som helst.",
          themes: ["compulsion"],
          requires: [{ type: "trait", ref: "disciplines.presence", min: 1 }],
          sin: {
            level: 7,
            act: "Böjde viljan hos någon du älskade för att få behålla hen",
            breaks: "karlek",
          },
          outcomes: {
            auto: {
              next: "END",
              text: "Hen stannar. Hen ler, och det är inte hens leende. Du följer hen hem och går därifrån innan det ljusnar.",
              effects: [{ type: "flag", key: "band.tvungen", value: true }],
            },
          },
        },
      ],
    },
  },
};

/**
 * Den som inte har något band får en egen människa att komma tillbaka till: Elin Strand i kiosken vid
 * busstationen i Söderport. Mötet återkommer en gång per kapitel, kostar ingen tid och har egna vinster och risker
 * av samma storlek som bandets, så att ett tomt fält aldrig blir det bästa sättet att spela.
 */
export const KIOSKEN: Story = {
  id: "kiosken",
  version: 1,
  title: "Kiosken vid busstationen",
  teaser: "Elin Strand sitter i kiosken med sin kursbok, som vanligt. Hon känner igen dig nu.",
  type: "personal",
  register: "private",
  area: "soderport",
  themes: [],
  hours: 0,
  cooldown: "chapter",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "tie", states: ["forlorat"] },
    { type: "npc", npc: "elin-strand", met: true },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Elin tar av sig hörlurarna när du kommer. ”Du igen. Kaffe? Det är gratis efter två, ingen köper det ändå.” Hon har en tenta på fredag och har inte sovit.",
      choices: [
        {
          id: "prata",
          label: "Ta kaffet, och fråga om tentan.",
          intent: "Vara någon som frågar, en stund.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon förklarar njurarnas filtrering för dig med två sockerbitar och ett lock. Du förstår ingenting och skrattar ändå. Kaffet kallnar i din hand.",
              effects: [
                { type: "relation", npc: "elin-strand", trust: 1, note: "Frågade om tentan och lyssnade." },
                { type: "willpower", amount: 1 },
              ],
            },
          },
        },
        {
          id: "hjalpa",
          label: "Säg att hon ska sova en timme. Du håller kiosken.",
          intent: "Ge henne något, utan att ta något.",
          risk: "Någon kan komma förbi och undra vem du är.",
          outcomes: {
            auto: {
              next: "END",
              text: "Hon somnar på pallen bakom disken innan hon hunnit protestera. Du säljer två paket cigaretter och en kvällstidning. När hon vaknar har du gått, och kassan stämmer.",
              effects: [
                {
                  type: "relation",
                  npc: "elin-strand",
                  trust: 1,
                  loyalty: 1,
                  note: "Höll kiosken medan hon sov.",
                },
                {
                  type: "insight",
                  key: "kiosken.vakade",
                  title: "Du vakade över någon",
                  text: "En natt höll du Elins kiosk medan hon sov, och tog ingenting.",
                },
              ],
            },
          },
        },
        {
          id: "dricka",
          label: "Följ med henne ut på rökpausen, där ingen ser.",
          intent: "Få bort hungern.",
          requires: [{ type: "hungry" }],
          sin: { level: 7, act: "Drack av Elin, som litade på dig" },
          outcomes: {
            auto: {
              next: "END",
              text: "Efteråt sitter hon på trottoarkanten och undrar varför hon är så yr. Du köper en juice åt henne i hennes egen kiosk.",
              effects: [
                { type: "blood", amount: 2 },
                { type: "relation", npc: "elin-strand", trust: -1, note: "Blev yr på rökpausen, med dig." },
              ],
            },
          },
        },
      ],
    },
  },
};

/**
 * Svaret på brevet (omtestet 7 december): bandet tar själv nästa steg efter Brevet, och svaret beror på det som har
 * hänt mellan er. En tidigare lögn, ett ärligt brev, ett påhittat liv och ett hot mot bandet ger var sin början.
 */
export const SVARET: Story = {
  id: "svaret",
  version: 1,
  title: "Svaret",
  teaser: "Ett kuvert med {band}s handstil ligger i brevlådan. Det är tjockare än ditt var.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "once",
  requires: [
    { type: "flag", key: "brevet.skrivet" },
    { type: "tie", states: ["tryggt", "oroligt", "hotat"], named: true },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      variants: [
        {
          when: [{ type: "tie_threat" }],
          text: "{band} skriver kort. Någon har ringt och frågat efter dig, en kvinna med lugn röst som visste vad du heter och var {band} bor. ”Jag sa att jag inte vet var du är. Det är ju sant. Vem var det?”",
        },
        {
          when: [
            { type: "flag", key: "brevet.sant" },
            { type: "flag", key: "band.tvivlar" },
          ],
          text: "{band} har läst brevet. ”Du skriver att du är sjuk. Är det därför du lät som att du stod utomhus den där natten, fast du sa att du var hemma?” Längre ned, med annan penna: ”Jag är inte arg. Jag vill bara veta vad som är sant.”",
        },
        {
          when: [{ type: "flag", key: "brevet.logn" }],
          text: "{band} vill höra allt om det nya jobbet. Vad heter stället? Har du fått kollegor? ”Skicka en bild från resan, jag vill se hur det ser ut där.” Det är ett glatt brev. Det gör det värre.",
        },
      ],
      text: "{band} har läst brevet två gånger, skriver hen, och en tredje gång högt för sig själv. ”Jag vet inte vad du är sjuk i, och du behöver inte säga det. Men skriv igen. Och kom förbi när du orkar. Jag sitter uppe sent ändå.”",
      choices: [
        {
          id: "sant",
          label: "Skriv tillbaka det du kan säga, och inget mer.",
          intent: "Hålla fast vid det som är sant.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver att du inte kan förklara, men att du inte ljuger om att du saknar hen. Det är ett kort brev. Det tar hela natten.",
              effects: [
                { type: "tie", state: "tryggt", note: "Du svarade {band} med det som var sant." },
                {
                  type: "insight",
                  key: "svaret.sant",
                  title: "Andra brevet",
                  text: "Ett sant svar är kortare än en lögn. Det tar längre tid att skriva.",
                },
              ],
            },
          },
        },
        {
          id: "mer",
          label: "Hitta på mer: kollegor, en resa, en bild från nätet.",
          intent: "Låta {band} behålla bilden av ett vanligt liv.",
          risk: "En lögn till {band} är en lögn till {band}, hur snäll den än är.",
          outcomes: {
            auto: {
              next: "END",
              text: "Bilden är från en stad du aldrig har varit i. {band} svarar med tre utropstecken och frågar när du kommer hem.",
              sin: { level: 9, act: "Ljög för {band} om ditt liv" },
              breaks: ["ljuga"],
              effects: [
                { type: "tie", state: "oroligt", note: "{band} tror på en resa som aldrig blev av." },
                { type: "flag", key: "band.tvivlar", value: true },
              ],
            },
          },
        },
        {
          id: "ses",
          label: "Skriv att du kommer förbi en kväll i veckan.",
          intent: "Ge {band} mer än ett brev.",
          risk: "Ett löfte till {band} räknas.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du skriver en dag och en tid, och stryker under tiden. Det är första gången på länge som du har lovat något som du vill hålla.",
              effects: [
                {
                  type: "later",
                  nights: 3,
                  note: "Du lovade {band} att komma förbi.",
                  effects: [
                    {
                      type: "unless",
                      flag: "band.kom-forbi",
                      promise: "Du lovade {band} att komma förbi en kväll i veckan.",
                    },
                    { type: "tie", state: "oroligt", note: "Du kom inte, fast du lovade i brevet." },
                  ],
                },
                { type: "flag", key: "band.lovat", value: true },
              ],
            },
          },
        },
      ],
    },
  },
};

export const BANDET: readonly Story[] = [SVARA_INNAN, VEM_VET, AVSKEDET, KIOSKEN, SVARET];

/** Det drag som sätter hotet: någon i natten får veta. Händer en gång, efter första natten. */
export const BAND_MOVES: readonly NpcMove[] = [
  {
    key: "borta.tove.bandet",
    npc: "tove-svarte",
    requires: [
      { type: "flag", key: "fn.6" },
      { type: "flag", key: "band.tvivlar" },
      { type: "tie", states: ["tryggt", "oroligt"], named: true },
    ],
    text: "När du inte var där: Tove Svarte skrev en ny rad i sin bok. Ett namn som inte hör hemma bland de odöda, och en adress. Det är namnet på den du inte vill förlora.",
    effects: [{ type: "tie", state: "hotat", note: "Tove Svarte har skrivit ner namnet." }],
  },
];
