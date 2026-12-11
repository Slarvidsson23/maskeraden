/**
 * Vägen in i hovet i tre steg (fjärde omtestet): namnet i Toves bok, Alva Hed som presenterar rollen, och den
 * formella presentationen som hovet avgör. Bara det sista ger erkännandet. Nattsidan och hovets sida läser samma
 * rad, så att de aldrig säger olika saker.
 */
export type Standing = "newcomer" | "guest" | "recognized" | "denied";

export interface CourtPath {
  /** Tove Svarte har skrivit rollens namn i boken. */
  book: boolean;
  /** Alva Hed har lovat att säga rollens namn i trapphallen. */
  herald: boolean;
}

export interface CourtStep {
  label: string;
  done: boolean;
}

export function courtSteps(standing: Standing | undefined, path: CourtPath | null | undefined): CourtStep[] {
  const s = standing ?? "newcomer";
  const steps: CourtStep[] = [
    { label: "Inskriven hos Tove", done: !!path?.book },
    { label: "Alva presenterar dig", done: !!path?.herald },
  ];
  if (s === "recognized") steps.push({ label: "Erkänd av hovet", done: true });
  else if (s === "guest")
    steps.push({ label: "Presentation begärd", done: true }, { label: "Beslut väntar", done: false });
  else if (s === "denied") steps.push({ label: "Avvisad, du kan begära igen", done: false });
  else steps.push({ label: "Presentation inte begärd", done: false });
  // Alvas steg är frivilligt: det visas bara när det har hänt.
  return steps.filter((x) => x.label !== "Alva presenterar dig" || x.done);
}

/** Raden som visas: det som är gjort, och sist det som återstår. "Inskriven hos Tove · Presentation begärd · Beslut väntar". */
export function courtLine(standing: Standing | undefined, path: CourtPath | null | undefined): string {
  const steps = courtSteps(standing, path);
  const last = steps[steps.length - 1]!;
  return [...steps.filter((x) => x.done && x !== last), last].map((x) => x.label).join(" · ");
}
