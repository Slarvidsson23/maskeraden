/**
 * Människor som kan bli rollens tjänare eller ghouls (steg 8). Var och en har en plats där hon brukar finnas, vad hen
 * är bra på och en replik för när hen säger ja. Ingen av dem är en bifigur med eget liv i berättelserna: de är
 * rollens egna.
 */
import type { RetainerTask } from "../../rules-engine/src/index.ts";

export interface Recruit {
  key: string;
  name: string;
  /** Vem hen är, i en mening. */
  who: string;
  /** Platsen där hen brukar finnas. */
  place: string;
  skills: Readonly<Record<RetainerTask, number>>;
  /** Det hen säger när hen tackar ja. */
  yes: string;
  /** Vad det kostar att anställa hen som tjänare, i K. En ghoul kostar blod i stället. */
  wageK: number;
}

export const RECRUITS: readonly Recruit[] = [
  {
    key: "hassan",
    name: "Hassan Amiri",
    who: "Nattvakten på Nattkliniken, som har jobbat där i nio år och märker allt.",
    place: "nattkliniken",
    skills: { spana: 3, tjana: 1, vakta: 3, blod: 3 },
    yes: "”Nio år har jag gått samma runda. Det vore skönt att gå en annan för någon som ser mig.”",
    wageK: 2,
  },
  {
    key: "kent",
    name: "Kent Åström",
    who: "Chauffören på nattbuss 4, som slutade stanna vid Söderport och sedan började igen.",
    place: "sodra-torget",
    skills: { spana: 3, tjana: 2, vakta: 1, blod: 1 },
    yes: "”Jag kör hela stan varje natt. Jag ser vem som stiger på var. Det har ingen frågat mig om förut.”",
    wageK: 2,
  },
  {
    key: "mona",
    name: "Mona Lind",
    who: "Städerskan på Stadsmuseet, som hör allt som sägs i Elysium efter att alla har gått.",
    place: "stadsmuseet",
    skills: { spana: 4, tjana: 1, vakta: 1, blod: 1 },
    yes: "”De pratar som om jag inte fanns. Det är det bästa med det här jobbet.”",
    wageK: 1,
  },
  {
    key: "dan",
    name: "Dan Ek",
    who: "Före detta boxare som sitter i Väntsalen för att han inte vill sova hemma.",
    place: "vantsalen",
    skills: { spana: 1, tjana: 2, vakta: 4, blod: 2 },
    yes: "”Jag behöver inte veta vad du är. Jag behöver bara veta vem jag ska stå framför.”",
    wageK: 2,
  },
  {
    key: "ingrid",
    name: "Ingrid Vass",
    who: "Revisor som arbetar nätter i hamnbolagets kontor och vet vart pengarna går.",
    place: "farjeterminalen",
    skills: { spana: 2, tjana: 4, vakta: 1, blod: 1 },
    yes: "”Siffror ljuger inte. Det gör människorna som skriver dem. Jag kan hjälpa dig med båda.”",
    wageK: 3,
  },
  {
    key: "sara",
    name: "Sara Holt",
    who: "Sjuksköterska på nattskift, trött på lönen och på att ingen tackar henne.",
    place: "nattkliniken",
    skills: { spana: 2, tjana: 2, vakta: 1, blod: 4 },
    yes: "”Jag vet var allt finns och vem som räknar. Säg vad du behöver.”",
    wageK: 2,
  },
];

export function recruitByKey(key: string): Recruit | undefined {
  return RECRUITS.find((r) => r.key === key);
}

/** Vad tjänaren rapporterar efter natten, i hens egen ton. */
export function retainerReport(name: string, task: RetainerTask, success: boolean, detail?: string): string {
  const first = name.split(" ")[0];
  if (!success)
    return {
      spana: `${first} kom tillbaka utan något. ”Hen gick inte ut i natt. Eller så såg hen mig.”`,
      tjana: `${first} fick inte ihop något i natt. ”Det blir bättre i morgon.”`,
      vakta: `${first} satt uppe hela natten utan att något hände, eller utan att hen märkte det.`,
      blod: `${first} kom tomhänt. ”De har börjat räkna påsarna.”`,
    }[task];
  return {
    spana: `${first} har följt efter någon åt dig. ${detail ?? ""}`.trim(),
    tjana: `${first} lägger ett kuvert på bordet. ”${detail ?? "Det är inte mycket, men det är ditt."}”`,
    vakta: `${first} satt vid dörren hela dagen. Ingen kom förbi som inte borde.`,
    blod: `${first} har ställt två påsar i kylen åt dig. ”Ingen saknar dem. Inte än.”`,
  }[task];
}
