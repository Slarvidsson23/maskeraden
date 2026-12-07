/**
 * Nödvägen (M4 efter granskningen). En roll med lite blod kan annars få färre försök precis när hon behöver fler. Två
 * dyra vägar tillbaka, högst en gång per kapitel var: Inez kylskåp kostar en timme och en tjänst, och den som inte
 * har några timmar kvar kan ringa Nadja och få en påse till nästa natt, mot en skuld. Starka roller får ingen fördel
 * av dem: de öppnas först vid två blod eller mindre.
 */
import type { Story } from "../../rules-engine/src/index.ts";

export const INEZ_KYLSKAP: Story = {
  id: "inez-kylskap",
  version: 1,
  title: "Inez kylskåp",
  teaser:
    "Du har nästan inget blod kvar. Inez Sand på Nattkliniken har ett kylskåp som inte står i några journaler.",
  type: "street",
  area: "farjelaget",
  themes: [],
  hours: 1,
  cooldown: "chapter",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "blood", min: 0, max: 2 },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Inez ser på dig över läsglasögonen och suckar. ”Du ser ut som de som kommer in efter en olycka.” Hon låser upp ett litet kylskåp under disken. ”En påse. Den här gången. Jag skriver upp det.”",
      choices: [
        {
          id: "ta",
          label: "Ta påsen och tacka.",
          intent: "Klara natten.",
          risk: "Du står i skuld till Inez, och hon räknar allt.",
          outcomes: {
            auto: {
              next: "END",
              text: "Blodet är kallt och smakar plast. Händerna slutar skaka.",
              effects: [
                { type: "blood", amount: 3 },
                {
                  type: "boon",
                  npc: "inez-sand",
                  direction: "owes_npc",
                  level: "trivial",
                  terms: "En påse ur kylskåpet under disken, en natt du hade nästan inget kvar.",
                },
              ],
            },
          },
        },
        {
          id: "nej",
          label: "Säg att du klarar dig.",
          intent: "Inte stå i skuld till någon.",
          outcomes: { auto: { next: "END", text: "Inez låser skåpet igen. ”Som du vill.”" } },
        },
      ],
    },
  },
};

export const RING_NADJA: Story = {
  id: "ring-nadja",
  version: 1,
  title: "Ring Nadja",
  teaser:
    "Natten är slut och du har nästan inget blod. Nadja svarar alltid, men hon glömmer aldrig vem som ringde.",
  type: "personal",
  register: "private",
  area: "soderport",
  themes: [],
  hours: 0,
  cooldown: "chapter",
  requires: [
    { type: "flag", key: "fn.6" },
    { type: "blood", min: 0, max: 2 },
  ],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Det går fram en signal. ”Du låter dålig”, säger Nadja innan du hunnit säga något. ”Gå hem och sov. Det står en påse utanför din dörr när du vaknar. Och du är skyldig mig.”",
      choices: [
        {
          id: "tack",
          label: "Tacka och gå hem.",
          intent: "Komma igenom till nästa natt.",
          risk: "Nadja säger till när hon vill ha något tillbaka.",
          outcomes: {
            auto: {
              next: "END",
              effects: [
                {
                  type: "later",
                  nights: 1,
                  note: "Nadja ställer en påse utanför din dörr.",
                  effects: [{ type: "blood", amount: 2 }],
                },
                {
                  type: "boon",
                  npc: "nadja",
                  direction: "owes_npc",
                  level: "minor",
                  terms: "Nadja ställde en påse utanför din dörr en natt du inte klarade dig själv.",
                },
              ],
            },
          },
        },
      ],
    },
  },
};

export const NODVAGEN: readonly Story[] = [INEZ_KYLSKAP, RING_NADJA];
