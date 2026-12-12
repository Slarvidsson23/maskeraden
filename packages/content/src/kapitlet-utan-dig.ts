/**
 * Kapitlet utan dig (fjärde omtestet). När ett kapitel tar slut och rollen inte har rört stadens huvudfråga under
 * kapitlet, får hon ett besked i nattloggen: vad hovet gjorde med frågan och vem som tjänar på att hon höll sig
 * undan. Raderna säger bara det som är sant i spelet: frågan står öppen, klockorna har gått och vad som händer om
 * ingen gör något.
 */

export interface AbsenceLine {
  /** Bifiguren som står för beskedet i nattloggen. */
  npc: string;
  /** Beskedet. `{klockor}` ersätts med klockornas läge, till exempel "Brist: 2 av 6". */
  text: string;
}

export const CHAPTER_WITHOUT_YOU: Readonly<Record<string, AbsenceLine>> = {
  "vittnet-fran-kaj-4": {
    npc: "carl-holm",
    text: "När du inte var där tog kapitlet slut utan att du tog ställning om kaj 4. Carl Holm skrev frågan överst i protokollet igen. Den som vinner på varje kapitel utan svar är mannen i grå rock: så länge ingen tar ställning frågar ingen vem som höll upp reservporten. Avgör ingen frågan reser Viktor, och tidningen skriver om en olycka. {klockor}",
  },
  budgivningen: {
    npc: "carl-holm",
    text: "När du inte var där tog kapitlet slut utan att du gick i borgen för något anbud. Carl Holm skrev i protokollet att hovet räknar med att fursten själv blir garant om ingen annan blir det. Då är det hon som bestämmer villkoren för hamnen, och den som höll sig undan har inget att säga om dem. {klockor}",
  },
  tiondet: {
    npc: "carl-holm",
    text: "När du inte var där tog kapitlet slut utan att du sa något om tiondet. Carl Holm skrev i protokollet att boken förs som förut tills någon säger något annat. Den som tjänar på det är han: varje kvartal utan fråga går en container till Holm & Söner, och ersättningen från 2009 väntar ett år till. {klockor}",
  },
  sandebudet: {
    npc: "carl-holm",
    text: "När du inte var där tog kapitlet slut utan att någon av natten talade med arkonten. Carl Holm åt middag med henne två gånger. Arkonten frågar inte längre vem som talar för Vinterhamn; hon frågar vem som skulle förvalta den. {klockor}",
  },
};

/** Beskedet för en fråga, med klockornas läge. Saknas en egen rad blir det ett allmänt besked med frågan. */
export function absenceLine(
  slug: string,
  question: string,
  clocks: readonly { label: string; value: number; steps: number }[],
): AbsenceLine {
  const own = CHAPTER_WITHOUT_YOU[slug];
  const state = clocks.map((c) => `${c.label}: ${c.value} av ${c.steps}.`).join(" ");
  const base = own ?? {
    npc: "carl-holm",
    text: `När du inte var där tog kapitlet slut utan att du rörde frågan ”${question}”. Carl Holm skrev den överst i protokollet igen. Den som vill ha ett visst svar har nu ett kapitel till på sig, och du har ett mindre. {klockor}`,
  };
  return { npc: base.npc, text: base.text.replace("{klockor}", state).trim() };
}
