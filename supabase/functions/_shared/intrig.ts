// Staden utan dig: spelservern gör berättelsernas belägg till bevis om rätt bifigur, ur stadens lottade intrig.
// Lotten stannar här och i game_private; klienten ser bara de bevis rollen har hittat.
import { drawIntrigue, evidenceKey, INTRIGUE, intrigueName } from "../../../packages/content/src/index.ts";
import {
  cryptoRng,
  type Effect,
  type IntrigueRole,
  type StoryContext,
} from "../../../packages/rules-engine/src/index.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

type Draw = Record<IntrigueRole, { culprit: string; decoy: string }>;

async function drawFor(db: SupabaseClient, characterId: string): Promise<Draw | null> {
  const { data, error } = await db.rpc("intrigue_draw", {
    p_character: characterId,
    p_draw: drawIntrigue(cryptoRng()),
  });
  return error ? null : (data as Draw);
}

/**
 * Översätter intrigens effekter till vanliga: ett belägg blir ett bevis och flaggor, en prövning blir kunskap, och en
 * anklagelse blir utfallet. Svarar med effekterna och raderna att visa.
 */
export async function resolveIntrigue(
  db: SupabaseClient,
  characterId: string,
  ctx: StoryContext,
  effects: readonly Effect[],
): Promise<{ effects: Effect[]; notes: string[] }> {
  if (!effects.some((e) => e.type === "intrigue_clue" || e.type === "intrigue_accuse"))
    return { effects: [...effects], notes: [] };
  const draw = await drawFor(db, characterId);
  const out: Effect[] = [];
  const notes: string[] = [];
  for (const e of effects) {
    if (e.type !== "intrigue_clue" && e.type !== "intrigue_accuse") {
      out.push(e);
      continue;
    }
    if (!draw) continue;
    const q = INTRIGUE[e.role];
    const d = draw[e.role];
    if (e.type === "intrigue_clue" && e.kind !== "verify") {
      const npc = e.kind === "culprit" ? d.culprit : d.decoy;
      const text = q.clue[npc] ?? "";
      const title = `Belägg: ${intrigueName(npc)}`;
      out.push(
        {
          type: "evidence",
          key: evidenceKey(e.role, npc),
          title,
          text,
          copy: { title: `Avskrift: ${title}`, text },
        },
        { type: "flag", key: "intrig.belagg", value: true },
        { type: "flag", key: `intrig.belagg.${e.role}`, value: true },
      );
      continue;
    }
    if (e.type === "intrigue_clue") {
      // Prövningen: för varje belägg rollen har om frågan, håller det eller är det ett falskt spår?
      for (const npc of q.candidates) {
        if (!(ctx.world?.evidence ?? []).includes(evidenceKey(e.role, npc))) continue;
        const holds = npc === d.culprit;
        out.push({
          type: "knowledge",
          key: `intrig.prov.${e.role}.${npc}`,
          title: holds
            ? `Belägget mot ${intrigueName(npc)} håller`
            : `Belägget mot ${intrigueName(npc)} är ett falskt spår`,
          text: holds
            ? `Du har prövat belägget mot ${intrigueName(npc)}. Det håller.`
            : `Du har prövat belägget mot ${intrigueName(npc)}. Någon ville att det skulle hittas.`,
          certainty: "säker",
        } as Effect);
      }
      continue;
    }
    // Anklagelsen inför hovet.
    const right = e.npc === d.culprit;
    out.push(
      { type: "flag", key: right ? "intrig.ratt" : "intrig.fel", value: true },
      {
        type: "relation",
        npc: "carl-holm",
        respect: right ? 1 : -1,
        note: right ? "Anklagade rätt person inför hovet." : "Anklagade fel person inför hovet.",
      },
      {
        type: "npc",
        npc: e.npc,
        delta: -2,
        mark: "anklagad",
        note: right ? "Blev avslöjad inför hovet." : "Blev oskyldigt anklagad inför hovet.",
      },
    );
    notes.push(
      right
        ? `Det stämde. ${intrigueName(e.npc)} försöker inte ens förneka det.`
        : `Det var inte ${intrigueName(e.npc)}. Det vet hovet inom en natt, och det vet du nu.`,
    );
  }
  return { effects: out, notes };
}
