// Människorna på platserna: bifigurer som kommer in på sin plats och svarar när en rollperson talar till dem
// eller använder en förmåga på dem. Svaren väljs av regelmotorn (bifigur.ts) ur profilerna i
// packages/content/src/manniskor.ts. Allt här körs med servicerollen.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { npcReply, seedOf, type NpcSituation } from "../../../packages/rules-engine/src/index.ts";
import { personBySlug } from "../../../packages/content/src/index.ts";

/**
 * När en bifigur talar till någon som inte vet vad hon heter presenterar hon sig: alla i rummet får veta hennes
 * namn, precis som när en spelare trycker på Presentera dig. Citattecknen runt repliken tas bort, eftersom
 * presentationen har egna.
 */
function asPost(
  reply: { mode: "say" | "emote"; text: string },
  introduce: boolean,
): { mode: string; body: string } {
  if (introduce && reply.mode === "say") {
    // Repliken kan sluta med en gest efter citatet: ”…” (står helt stilla, länge). Presentationen sätter egna
    // citattecken, så bara det sagda följer med (Björns speltest 12 december).
    const m = /^”([^”]*)”/.exec(reply.text.trim());
    return { mode: "introduce", body: m ? m[1]! : reply.text.replace(/^”/, "").replace(/”$/, "") };
  }
  return { mode: reply.mode, body: reply.text };
}

/** Första mötet, när repliken också sparar ett annat minne (ett ämne). */
async function rememberMet(db: SupabaseClient, npcId: string, characterId: string): Promise<void> {
  await db.rpc("remember", {
    p_npc: npcId,
    p_character: characterId,
    p_delta: 0,
    p_mark: "träffat",
    p_note: "Vi träffades.",
  });
}

/** Vet rollpersonen redan vad bifiguren heter? */
async function knowsName(db: SupabaseClient, characterId: string, personaId: string): Promise<boolean> {
  const { data } = await db
    .from("recognition")
    .select("name_known")
    .eq("observer_character_id", characterId)
    .eq("persona_id", personaId)
    .maybeSingle();
  return Boolean(data?.name_known);
}

/** Ställ platsens bifigurer i ordning innan en rollperson går in. Ett fel här stoppar inte inträdet. */
export async function populatePlace(db: SupabaseClient, placeId: string): Promise<void> {
  const { error } = await db.rpc("populate_place", { p_place: placeId });
  if (error) console.error("populate_place", error.message);
}

/** När den sista spelaren har gått går bifigurerna också. */
export async function settleNpcs(db: SupabaseClient, sceneId: string): Promise<void> {
  const { error } = await db.rpc("settle_npcs", { p_scene: sceneId });
  if (error) console.error("settle_npcs", error.message);
}

export interface PresentNpc {
  npcId: string;
  slug: string;
  characterId: string;
  personaId: string;
}

/** Bifigurer med profil som står i scenen just nu. */
async function npcsInScene(
  db: SupabaseClient,
  sceneId: string,
): Promise<{ npcs: PresentNpc[]; players: number }> {
  const { data: parts } = await db
    .from("scene_participant")
    .select("character_id, persona_id, character:character_id (is_npc)")
    .eq("scene_id", sceneId)
    .is("left_at", null);
  const npcParts = (parts ?? []).filter(
    (p) => (p.character as unknown as { is_npc: boolean } | null)?.is_npc,
  );
  const players = (parts ?? []).length - npcParts.length;
  if (npcParts.length === 0) return { npcs: [], players };
  const { data: npcs } = await db
    .from("npc")
    .select("id, slug, persona_id")
    .in(
      "persona_id",
      npcParts.map((p) => p.persona_id as string),
    );
  return {
    players,
    npcs: (npcs ?? [])
      .filter((n) => personBySlug(n.slug as string))
      .map((n) => ({
        npcId: n.id as string,
        slug: n.slug as string,
        personaId: n.persona_id as string,
        characterId: npcParts.find((p) => p.persona_id === n.persona_id)!.character_id as string,
      })),
  };
}

/**
 * Låt en bifigur svara. `targetPersonaId` är den rollen vände sig till. Saknas den svarar bifiguren bara
 * när rollen är ensam med henne, så att den som talar i ett rum med en enda människa får svar.
 */
export async function npcRespond(
  db: SupabaseClient,
  args: {
    sceneId: string;
    actorCharacterId: string;
    targetPersonaId: string | null;
    situation: NpcSituation;
    said?: string;
  },
): Promise<void> {
  try {
    const { npcs: present, players } = await npcsInScene(db, args.sceneId);
    // Talar rollen till rummet svarar bifiguren bara om hon är den enda att tala med: ingen annan spelare
    // och ingen annan bifigur. Annars tar hon inte ordet från spelarna.
    const npc = args.targetPersonaId
      ? present.find((n) => n.personaId === args.targetPersonaId)
      : present.length === 1 && players === 1
        ? present[0]
        : undefined;
    if (!npc || npc.characterId === args.actorCharacterId) return;
    const profile = personBySlug(npc.slug)!;

    const [{ data: mem }, { data: gameDate }, { data: actor }] = await Promise.all([
      db
        .from("npc_memory")
        .select("attitude, marks, history")
        .eq("npc_id", npc.npcId)
        .eq("character_id", args.actorCharacterId)
        .maybeSingle(),
      db.rpc("character_date", { p_character: args.actorCharacterId }),
      db
        .from("scene_participant")
        .select("persona_id")
        .eq("scene_id", args.sceneId)
        .eq("character_id", args.actorCharacterId)
        .is("left_at", null)
        .maybeSingle(),
    ]);
    const historyLength = Array.isArray(mem?.history) ? mem.history.length : 0;
    const reply = npcReply(
      profile,
      args.situation,
      {
        attitude: (mem?.attitude as number | undefined) ?? 0,
        marks: (mem?.marks as string[] | undefined) ?? [],
      },
      {
        said: args.said,
        gameDate: String(gameDate ?? ""),
        seed: seedOf(
          `${args.sceneId}:${args.actorCharacterId}:${historyLength}:${args.said ?? args.situation}`,
        ),
      },
    );
    if (!reply) return;
    const post = asPost(reply, !(await knowsName(db, args.actorCharacterId, npc.personaId)));
    const { error } = await db.rpc("post_in_scene", {
      p_character: npc.characterId,
      p_scene: args.sceneId,
      p_mode: post.mode,
      p_body: post.body,
      p_to_persona: post.mode === "say" ? ((actor?.persona_id as string | undefined) ?? null) : null,
    });
    if (error) {
      console.error("npc post", error.message);
      return;
    }
    // Bara det som är värt att minnas hamnar i hennes minne och i spelarens lista över människor.
    if (reply.met) await rememberMet(db, npc.npcId, args.actorCharacterId);
    if (!reply.mark && !reply.delta) return;
    await db.rpc("remember", {
      p_npc: npc.npcId,
      p_character: args.actorCharacterId,
      p_delta: reply.delta ?? 0,
      p_mark: reply.mark ?? null,
      p_note: reply.mark === "träffat" ? "Vi träffades." : (reply.mark ?? "Det hände något."),
    });
  } catch (e) {
    // En bifigur som inte svarar är bättre än en spelare vars ord inte kom fram.
    console.error("npcRespond", e);
  }
}

/** Bifiguren bakom en persona i scenen, om personan är en bifigur med profil. */
export async function npcInScene(
  db: SupabaseClient,
  sceneId: string,
  personaId: string,
): Promise<(PresentNpc & { kind: string }) | null> {
  const { npcs } = await npcsInScene(db, sceneId);
  const n = npcs.find((x) => x.personaId === personaId);
  if (!n) return null;
  const { data } = await db.from("npc").select("kind").eq("id", n.npcId).single();
  return { ...n, kind: (data?.kind as string | undefined) ?? "human" };
}

export async function npcMood(db: SupabaseClient, npcId: string, characterId: string) {
  const { data } = await db
    .from("npc_memory")
    .select("attitude, marks")
    .eq("npc_id", npcId)
    .eq("character_id", characterId)
    .maybeSingle();
  return {
    attitude: (data?.attitude as number | undefined) ?? 0,
    marks: (data?.marks as string[] | undefined) ?? [],
  };
}

/** Låt en bifigur säga eller göra något i scenen, och minns det som är värt att minnas. */
export async function npcSays(
  db: SupabaseClient,
  args: { sceneId: string; npc: PresentNpc; actorCharacterId: string; actorPersonaId: string | null },
  reply: { mode: "say" | "emote"; text: string; mark?: string; delta?: number; met?: boolean },
  note?: string,
): Promise<void> {
  const post = asPost(reply, !(await knowsName(db, args.actorCharacterId, args.npc.personaId)));
  const { error } = await db.rpc("post_in_scene", {
    p_character: args.npc.characterId,
    p_scene: args.sceneId,
    p_mode: post.mode,
    p_body: post.body,
    p_to_persona: post.mode === "say" ? args.actorPersonaId : null,
  });
  if (error) console.error("npc post", error.message);
  if (reply.met) await rememberMet(db, args.npc.npcId, args.actorCharacterId);
  if (!reply.mark && !reply.delta && !note) return;
  await db.rpc("remember", {
    p_npc: args.npc.npcId,
    p_character: args.actorCharacterId,
    p_delta: reply.delta ?? 0,
    p_mark: reply.mark ?? null,
    p_note: note ?? (reply.mark === "träffat" ? "Vi träffades." : (reply.mark ?? "Det hände något.")),
  });
}
