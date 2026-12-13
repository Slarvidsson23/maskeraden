/**
 * Vinjettuppsättningar (G4). Samma mönster återkommer i Giovannikrönikan: plågoscenerna vid middagen, Grundarnas
 * motiv i akt III och Svarta klostrets äldste i del II. Rollen möter en bifigur som väljs efter regler i ordning
 * (oftast hennes klan), och har ingen regel träffat gäller en ersättning. Det som händer i de vinjetter ingen spelare
 * får (de andra gästernas öden) står som effekter som verkställs när vinjetten väljs.
 *
 * En uppsättning blir ett val i en nod: ett val per vinjett, där bara den första vars villkor uppfylls syns.
 */
import type { Choice, Condition, Effect, StoryContext } from "./story.ts";
import { meets } from "./story.ts";

export interface Vignette {
  id: string;
  /** Villkoren för att vinjetten väljs, till exempel rollens klan. Tom lista: ersättningen. */
  when: readonly Condition[];
  /** Noden vinjetten börjar i. */
  node: string;
  /** Valets text: det rollen gör när vinjetten börjar. */
  label: string;
  /** Avsikten bakom valet, som alla val har (scenmallen M6). */
  intent: string;
  /** Teman i vinjetten. En spelare som valt bort ett av dem får nästa vinjett som träffar, till sist ersättningen. */
  themes?: readonly string[];
}

export interface VignetteSet {
  id: string;
  /** I ordning: den första som träffar gäller. Den sista ska sakna villkor (ersättningen). */
  vignettes: readonly Vignette[];
  /** Det som händer utanför bild i de vinjetter som inte valdes, per vinjett. */
  offscreen?: Readonly<Record<string, readonly Effect[]>>;
}

/** Vilken vinjett rollen får. */
export function pickVignette(set: VignetteSet, ctx: StoryContext): Vignette {
  return (
    set.vignettes.find((v) => v.when.every((c) => meets(ctx, c))) ?? set.vignettes[set.vignettes.length - 1]!
  );
}

/** Problem med uppsättningen: ersättningen saknas, eller två vinjetter har samma id. */
export function vignetteProblems(set: VignetteSet): string[] {
  const out: string[] = [];
  const last = set.vignettes[set.vignettes.length - 1];
  if (!last || last.when.length > 0)
    out.push(`${set.id}: den sista vinjetten ska sakna villkor (ersättningen).`);
  if (new Set(set.vignettes.map((v) => v.id)).size !== set.vignettes.length)
    out.push(`${set.id}: samma vinjett två gånger.`);
  return out;
}

/**
 * Valen för en nod som delar ut vinjetterna. Noden ska vara `exclusive`, så att bara den första vinjett vars villkor
 * uppfylls erbjuds; ersättningen sist har inga villkor. Valet verkställer det som händer i de andra vinjetterna utanför
 * bild.
 */
export function vignetteChoices(set: VignetteSet): Choice[] {
  return set.vignettes.map((v) => {
    const offscreen = set.vignettes.filter((o) => o.id !== v.id).flatMap((o) => set.offscreen?.[o.id] ?? []);
    return {
      id: `vinjett-${v.id}`,
      label: v.label,
      intent: v.intent,
      ...(v.themes?.length ? { themes: v.themes } : {}),
      ...(v.when.length ? { requires: v.when } : {}),
      outcomes: { auto: { next: v.node, ...(offscreen.length ? { effects: offscreen } : {}) } },
    } as Choice;
  });
}
