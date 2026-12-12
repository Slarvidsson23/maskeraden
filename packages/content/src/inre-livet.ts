/**
 * Det inre livet, P1 och P2 (Björns underlag 12 december): frågan om vad som dröjer sig kvar efter att rollen har
 * skadat någon. Svaret blir en del av självbilden, och de inre rösterna påminner om den när det händer igen.
 * Spelservern sätter flaggan `inre.efterat` efter en skada som rollen bär själv.
 */
import type { Effect, Story } from "../../rules-engine/src/index.ts";

const svar = (key: string, title: string, text: string): Effect[] => [
  { type: "flag", key: "inre.efterat", value: false },
  { type: "insight", key: `reflektion.${key}`, title, text },
];

export const VAD_DROJER_KVAR: Story = {
  id: "vad-drojer-sig-kvar",
  version: 1,
  title: "Vad dröjer sig kvar?",
  teaser: "Det som hände är över. Något av det är inte det.",
  type: "personal",
  register: "private",
  area: "gamla-stan",
  themes: [],
  hours: 0,
  cooldown: "chapter",
  requires: [{ type: "flag", key: "inre.efterat" }],
  entry: "start",
  nodes: {
    start: {
      id: "start",
      text: "Du är ensam igen. Natten går vidare utan dig, som den brukar. Det som hände är över, och det är bara en sak av det som inte vill gå. Vad är det?",
      choices: [
        {
          id: "blicken",
          label: "Blicken, när hen förstod vad som hände.",
          intent: "Jag gjorde någon rädd för mig.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du blundar och ser den ändå. Den kommer att vara där nästa gång också. Det är kanske det som gör att det blir en nästa gång färre.",
              effects: svar(
                "blicken",
                "Blicken",
                "Det som dröjer kvar är blicken hos den jag skadade. Jag gjorde någon rädd för mig.",
              ),
            },
          },
        },
        {
          id: "kontroll",
          label: "Att jag borde ha kunnat sluta tidigare.",
          intent: "Jag måste lära mig att kontrollera det här.",
          outcomes: {
            auto: {
              next: "END",
              text: "Du räknar efter var du kunde ha slutat. Det var tidigare än du trodde. Nästa gång ska du veta var det är.",
              effects: [
                ...svar(
                  "kontroll",
                  "Kontrollen",
                  "Jag borde ha kunnat sluta tidigare. Jag måste lära mig att kontrollera det här.",
                ),
                { type: "willpower", amount: 1 },
              ],
            },
          },
        },
        {
          id: "kanslan",
          label: "Hur bra det kändes.",
          intent: "Det är det jag inte står ut med.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det kändes bra. Det är sant, och det är det som är svårt att säga, och du säger det ändå, högt, till ingen.",
              effects: svar(
                "kanslan",
                "Hur bra det kändes",
                "Det som dröjer kvar är hur bra det kändes. Det är det jag inte står ut med.",
              ),
            },
          },
        },
        {
          id: "varre",
          label: "Att det inte gick värre.",
          intent: "Jag gjorde vad jag behövde göra.",
          outcomes: {
            auto: {
              next: "END",
              text: "Det kunde ha gått mycket värre. Du vet exakt hur mycket. Det är en tröst, och du bestämmer dig för att den räcker.",
              effects: svar(
                "kunde-varit-varre",
                "Det kunde ha gått värre",
                "Det gick inte värre. Jag gjorde vad jag behövde göra.",
              ),
            },
          },
        },
        {
          id: "ingenting",
          label: "Ingenting särskilt.",
          intent: "Jag har andra saker att tänka på.",
          outcomes: {
            auto: {
              next: "END",
              text: "Ingenting särskilt. Du har andra saker att tänka på, och du tänker på dem, en efter en, tills natten är slut.",
              effects: svar(
                "ingenting",
                "Ingenting särskilt",
                "Det dröjer inte kvar något. Jag har andra saker att tänka på.",
              ),
            },
          },
        },
      ],
    },
  },
};

export const INRE_LIVET: readonly Story[] = [VAD_DROJER_KVAR];
