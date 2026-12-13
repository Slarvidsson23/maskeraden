/**
 * Giovannikrönikan, del III (G10): det som båda sekternas väg delar. Drömmen om borgen i Karpaterna, som kommer
 * till rollen vid något tillfälle före London: Durga Syn och blodägget, och en uppmaning att resa till det gamla
 * Londinium. Den som började i del III har aldrig sett borgen och drömmer om något annat.
 */
import type { Condition, StoryNode } from "../../../rules-engine/src/index.ts";

/** Rollen är en ny äldste i del III, utan del I och II bakom sig. */
export const NY_AELDSTE: Condition = { type: "legacy", key: "giovanni-3:nya-aldste" };
export const CAMARILLA: Condition = { type: "legacy", key: "giovanni-3:sekt-camarilla" };
export const SABBAT: Condition = { type: "legacy", key: "giovanni-3:sekt-sabbat" };
/** Rollen ser de döda: hon bär Japheths svepning, eller har lärt sig se dem ändå. */
export const SER_DE_DODA: Condition = { type: "legacy", key: "giovanni-3:bar-svepningen" };

/** Drömmen, som första nod i en berättelse. `next` är noden efter, `where` var rollen sover när den kommer. */
export function drommen(next: string, where: string): StoryNode {
  return {
    id: "drommen",
    text: `Du drömmer att du går mot en vind som skriker. Döda kroppar reser sig ur marken och kommer emot dig, och för varje du slår ner reser sig två. Till slut skymtar du eldsken genom dimman och springer dit. Det är borgen i Karpaterna. Grundarna står där som de stod för fyra hundra år sedan och dömer några skrämda barn, och ett av barnen är du. Den gamla zigenerskan Durga Syn knäcker ett ägg i en träskål, och det som rinner ut är blod. Sedan vänder hon sig mot dig, inte mot barnet du var, utan mot dig som står och ser på. Timmen närmar sig, säger hon. Res till det gamla Londinium och vänta på mig. ${where}`,
    variants: [
      {
        when: [NY_AELDSTE],
        text: `Du drömmer att du går mot en vind som skriker. Döda kroppar reser sig ur marken och kommer emot dig, och för varje du slår ner reser sig två. Till slut skymtar du eldsken genom dimman: en borg i bergen, där fem herrar och damer dömer några skrämda barn. Du har aldrig varit där. En gammal kvinna knäcker ett ägg i en träskål, och det som rinner ut är blod. Sedan vänder hon sig mot dig, som om hon har väntat på att du skulle komma. Timmen närmar sig, säger hon. Res till det gamla Londinium och vänta på mig. ${where}`,
      },
    ],
    choices: [
      {
        id: "minnas",
        label: "Vakna, och skriv ner det du såg.",
        intent: "Hålla fast vid drömmen innan den bleknar.",
        outcomes: {
          auto: {
            next,
            text: "Du vaknar i mörkret med blod i munnen, ditt eget, från tänderna. Du skriver ner allt du minns. När du läser det nästa natt är det mindre än du trodde, men orden om Londinium står kvar.",
            effects: [{ type: "legacy", key: "giovanni-3:dromde-om-borgen" }],
          },
        },
      },
      {
        id: "glomma",
        label: "Vakna, och låt den vara en dröm.",
        intent: "Inte låta en gammal kvinna bestämma vart du reser.",
        outcomes: {
          auto: {
            next,
            text: "Du har drömt om borgar förut. Du ligger stilla tills den sista bilden har bleknat, och sedan stiger du upp och går ut i natten som vanligt. Men ordet sitter kvar, som en sticka under en nagel: Londinium.",
          },
        },
      },
    ],
  };
}
