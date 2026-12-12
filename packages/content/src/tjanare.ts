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
  /**
   * Det hen minns av rollen från berättelserna (Mänsklighet och korrigeringsplan, 12 dec): samma person i scenen,
   * i rekryteringen och i rapporterna. Den första flaggan som är satt gäller.
   */
  memory?: readonly RecruitMemory[];
}

export interface RecruitMemory {
  flag: string;
  /** Vad rollen ser när hen står bland kandidaterna. */
  note: string;
  /** Hen vill inte arbeta åt rollen. */
  refuses?: boolean;
  /** Det hen säger när hen tackar ja, i stället för den vanliga repliken. */
  yes?: string;
}

/** Det kandidaten minns av rollen, av hennes flaggor. */
export function recruitMemory(r: Recruit, flags: ReadonlySet<string>): RecruitMemory | null {
  return r.memory?.find((m) => flags.has(m.flag)) ?? null;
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
    memory: [
      {
        flag: "hassan.erkant",
        note: "Han vet vad du gjorde vid lastporten. Pärmen ligger hos en kollega, och han tar inga uppdrag av dig.",
        refuses: true,
      },
      {
        flag: "hassan.svek",
        note: "Han har bett en kollega gå med honom om nätterna. Han vill inte gå någon runda för dig.",
        refuses: true,
      },
      {
        flag: "hassan.kaffet",
        note: "Han minns att du tog emot den andra muggen.",
        yes: "”Du kom tillbaka för kaffet. Då kan jag gå en runda för dig. Men jag vill veta vad jag letar efter.”",
      },
    ],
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

/**
 * Egna röster för tjänarna (Perspektiv och vampyrålder, 12 dec): vad hen gjorde, vad det kostade hen, och vad hen
 * vill nästa gång. En avlönad tjänare kan sätta en gräns; en hemlig ghoul berättar mindre och vill ha mer blod.
 * `{detail}` ersätts med det spaningen gav.
 */
type Voice = Partial<Record<RetainerTask, { ok: string; fail?: string }>>;
const VOICES: Readonly<Record<string, { servant: Voice; ghoul: Voice }>> = {
  hassan: {
    servant: {
      spana: {
        ok: "Hassan har skrivit det i sin pärm, med tider. {detail} Längst ner står det: ”Jag lämnade porten olåst i tio minuter för att hinna. Det har jag aldrig gjort förut.”",
      },
      vakta: {
        ok: "Hassan satt vid din dörr som han sitter vid lastporten, med termosen. ”Ingen kom. Jag sa hej till grannen. Hon blev rädd.”",
      },
      blod: {
        ok: "Hassan ställer två påsar i kylen och ser inte på dem. ”Jag skrev in dem som kasserade. Jag vill inte göra det fler gånger än jag måste.”",
        fail: "Hassan kom tomhänt. ”Inez räknar själv nu. Jag tänker inte ljuga för henne. Be mig om något annat.”",
      },
      tjana: { ok: "Hassan räcker dig ett kuvert. ”Extrapass. Jag sa att det var till dottern.”" },
    },
    ghoul: {
      blod: {
        ok: "Två påsar i kylen. Hassan står kvar i dörren lite för länge. ”Får jag … det du gav mig förra gången?” Han skäms när han frågar.",
      },
    },
  },
  sara: {
    servant: {
      blod: {
        ok: "Sara lägger två påsar i kylen. ”Jag skrev av dem på en patient som skrevs ut. Det håller en gång.”",
      },
      spana: {
        ok: "Sara har frågat runt på avdelningen. {detail} ”Folk berättar saker för en sköterska klockan fyra på morgonen.”",
      },
    },
    ghoul: {
      blod: {
        ok: "Två påsar i kylen, utan kort. Sara svarar inte förrän nästa kväll: ”Jag fick ta en kollegas pass för att hinna. Nästa gång vill jag att det gäller en annan avdelning.”",
        fail: "Sara kom tomhänt och darrade. ”De räknar. Jag behöver mer av dig först.”",
      },
      spana: {
        ok: "Sara skriver kort: {detail} Hon frågar inte vad du ska ha det till. Det gjorde hon förut.",
      },
    },
  },
};

/** Vad tjänaren rapporterar efter natten, i hens egen ton. */
export function retainerReport(
  name: string,
  task: RetainerTask,
  success: boolean,
  detail?: string,
  who?: { key: string; kind: "servant" | "ghoul" },
): string {
  const first = name.split(" ")[0];
  const v = who ? (VOICES[who.key]?.[who.kind][task] ?? VOICES[who.key]?.servant[task]) : undefined;
  const own = v ? (success ? v.ok : v.fail) : undefined;
  if (own)
    return own
      .replace("{detail}", detail ?? "")
      .replace(/\s+/g, " ")
      .trim();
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
