// Scener. Alla anrop görs som en rollperson (X-Character-Id).
//   POST /scenes/join   { placeId }
//   POST /scenes/post   { sceneId, mode: "say"|"emote"|"whisper"|"introduce", body, toPersonaId? }
//   POST /scenes/leave  { sceneId }
//   POST /scenes/hide   { sceneId }   Göm dig med Obfuscate (bara när ingen ser dig)
//   POST /scenes/reveal { sceneId }   Träd fram
//   POST /scenes/invite { sceneId, personaId }  Bjud in någon man känner hit
//   POST /scenes/summary { sceneId, body }      Skriv ett referat till dem som var med
//   POST /scenes/side-room { sceneId, name, personaIds }  Bjud in till ett sidorum. De andra säger ja eller nej
//   POST /scenes/side-room/answer { inviteId, accept }  Svara på en inbjudan till ett sidorum
//   POST /scenes/describe { sceneId, personaId }  Iaktta någon: det du uppfattar med dina sinnen
//   POST /scenes/approaches { sceneId, personaId }  Svarsförslag, formade av rollens färdigheter och dygder
//   POST /scenes/approach { sceneId, personaId, approachId }  Gör det, med ett slag. Bara mot bifigurer
//   POST /scenes/conflict { sceneId, personaId, goal, weapon, tactic, useBlood }  Anfall någon. Inte i Elysium
//   POST /scenes/conflict/declare { conflictId, turn, tactic, useBlood, yield?, weapon? }  Ditt val för turen
//   POST /scenes/conflict/settle { conflictId, turn }  Avgör turen när tiden är ute
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { describe } from "../../../packages/rules-engine/src/index.ts";
import { runDetections, runRecognitions } from "../_shared/perception.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { touchNight } from "../_shared/night.ts";
import { npcInScene, npcMood, npcRespond, npcSays, populatePlace, settleNpcs } from "../_shared/bifigurer.ts";
import {
  approachesFor,
  cryptoRng,
  generationLimits,
  hasMark,
  npcReply,
  npcTopicReply,
  resolveApproach,
  seedOf,
  situationOf,
  temporaryMark,
  type ApproachContext,
} from "../../../packages/rules-engine/src/index.ts";
import { personBySlug } from "../../../packages/content/src/index.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import { advanceConflict, startConflict, weaponKey } from "../_shared/konflikt.ts";
import {
  CONFLICT_GOALS,
  isDeclaration,
  type ConflictGoal,
} from "../../../packages/rules-engine/src/index.ts";
import { storyLock } from "../_shared/las.ts";

const MODES = ["say", "emote", "whisper", "introduce"] as const;
const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  // Första aktiviteten under natten kostar 1 blod.
  if (
    !["/leave", "/summary", "/describe", "/approaches", "/conflict/declare", "/conflict/settle"].includes(
      subpath(req, "scenes"),
    )
  ) {
    const e = await touchNight(db, characterId);
    if (e) return e;
  }

  switch (subpath(req, "scenes")) {
    case "/join": {
      // I en låst berättelse byter ingen plats (G4).
      const locked = await storyLock(serviceClient(), characterId);
      if (locked) return locked;
      if (!isId(b.placeId)) return problem("BAD_REQUEST", "placeId saknas.");
      // Människorna på platsen kommer in först, så att de redan är där när rollen kliver in.
      await populatePlace(db, b.placeId);
      const { data, error } = await db.rpc("join_scene", {
        p_character: characterId,
        p_place: b.placeId,
        p_hidden: b.hidden === true,
      });
      if (error) return dbError(error);
      await runDetections(db, data as string);
      await runRecognitions(db, data as string);
      return json({ sceneId: data });
    }
    case "/post": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const mode = b.mode as (typeof MODES)[number];
      if (!MODES.includes(mode)) return problem("BAD_REQUEST", "Okänt läge.");
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (mode !== "introduce" && (body.length < 1 || body.length > 4000))
        return problem("BAD_REQUEST", "Skriv något, högst 4000 tecken.");
      if (body.length > 4000) return problem("BAD_REQUEST", "Högst 4000 tecken.");
      const to = b.toPersonaId === undefined || b.toPersonaId === null ? null : b.toPersonaId;
      if (to !== null && !isId(to)) return problem("BAD_REQUEST", "Ogiltig mottagare.");
      if (mode === "whisper" && to === null) return problem("BAD_REQUEST", "Välj vem du viskar till.");
      const { data, error } = await db.rpc("post_in_scene", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_mode: mode,
        p_body: body,
        p_to_persona: to,
      });
      if (error) return dbError(error);
      // En bifigur som någon talar till svarar. Gestaltningar och rykten lämnar hon åt rollen.
      if (mode !== "emote")
        await npcRespond(db, {
          sceneId: b.sceneId,
          actorCharacterId: characterId,
          targetPersonaId: to,
          situation: situationOf(mode, body),
          said: body,
        });
      return json({ postId: data });
    }
    case "/hide": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("hide_in_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      await runDetections(db, b.sceneId);
      return json({ ok: true });
    }
    case "/side-room": {
      const name = typeof b.name === "string" ? b.name.trim() : "";
      const ids = Array.isArray(b.personaIds) ? b.personaIds.filter(isId) : [];
      if (!isId(b.sceneId) || name.length < 2 || name.length > 60 || ids.length === 0)
        return problem("BAD_REQUEST", "Ge rummet ett namn och välj vilka som följer med.");
      // De andra får en inbjudan och säger själva ja eller nej. Bifigurer följer med direkt.
      const { data, error } = await db.rpc("propose_side_room", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_name: name,
        p_personas: ids,
      });
      if (error) return dbError(error);
      const d = data as { roomSceneId: string | null; invited: number };
      return json({ sceneId: d.roomSceneId, invited: d.invited }, d.roomSceneId ? 201 : 202);
    }
    case "/side-room/answer": {
      if (!isId(b.inviteId)) return problem("BAD_REQUEST", "Vilken inbjudan?");
      const { data, error } = await db.rpc("answer_side_room", {
        p_character: characterId,
        p_invite: b.inviteId,
        p_accept: b.accept === true,
      });
      if (error) return dbError(error);
      return json({ sceneId: data });
    }
    case "/approaches":
    case "/approach": {
      if (!isId(b.sceneId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Vem?");
      const setup = await approachSetup(db, characterId, b.sceneId, b.personaId);
      if (!setup) return problem("NOT_FOUND", "Hen är inte här.");
      if (subpath(req, "scenes") === "/approaches") return json({ approaches: approachesFor(setup.ctx) });
      if (!setup.npc)
        return problem("DENIED", "Mot en annan spelare är förslagen utkast. Skriv repliken själv.");
      const id = typeof b.approachId === "string" ? b.approachId : "";
      const profile = personBySlug(setup.npc.slug);
      const [{ data: gameDate }, mood] = await Promise.all([
        db.rpc("character_date", { p_character: characterId }),
        npcMood(db, setup.npc.npcId, characterId),
      ]);
      const date = String(gameDate ?? "");
      // Samma sak mot samma bifigur går att försöka en gång per natt.
      if (hasMark(mood, `förslag:${id}`, date))
        return problem("DENIED", "Det har du redan försökt med hen i natt. Försök något annat.");
      const r = resolveApproach(id, setup.ctx, profile, cryptoRng());
      if (!r) return problem("DENIED", "Det förslaget har du inte.");
      // Rollens egen replik eller handling först.
      const { error: e1 } = await db.rpc("post_in_scene", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_mode: r.view.mode,
        p_body: r.view.line,
        p_to_persona: r.view.mode === "say" ? b.personaId : null,
      });
      if (e1) return dbError(e1);
      // Sedan bifigurens svar.
      const seed = seedOf(`${b.sceneId}:${characterId}:${id}:${r.dice.join("")}`);
      const reply =
        r.success && r.effect.opensTopic && profile
          ? npcTopicReply(profile, mood, seed)
          : profile
            ? npcReply(profile, r.effect.situation, mood, { gameDate: date, seed })
            : null;
      const args = {
        sceneId: b.sceneId,
        npc: setup.npc,
        actorCharacterId: characterId,
        actorPersonaId: setup.actorPersonaId,
      };
      if (reply) await npcSays(db, args, { ...reply, delta: (reply.delta ?? 0) + (r.effect.delta ?? 0) });
      await db.rpc("remember", {
        p_npc: setup.npc.npcId,
        p_character: characterId,
        p_delta: 0,
        p_mark: temporaryMark(`förslag:${id}`, date),
        p_note: `${r.view.label}: ${r.success ? "det gick" : "det gick inte"}.`,
      });
      return json({
        label: r.view.label,
        success: r.success,
        dice: r.dice,
        difficulty: r.view.roll?.difficulty ?? null,
        insight: r.insight ?? null,
      });
    }
    case "/describe": {
      if (!isId(b.sceneId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Vem?");
      const d = await describePersona(db, characterId, b.sceneId, b.personaId);
      if (!d) return problem("NOT_FOUND", "Du ser ingen sådan här.");
      return json(d);
    }
    case "/invite": {
      if (!isId(b.sceneId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Välj vem du bjuder in.");
      const { error } = await db.rpc("invite_to_scene", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_persona: b.personaId,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/summary": {
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (!isId(b.sceneId) || body.length < 10 || body.length > 4000)
        return problem("BAD_REQUEST", "Ett referat är 10–4000 tecken.");
      const { data, error } = await db.rpc("write_summary", {
        p_character: characterId,
        p_scene: b.sceneId,
        p_body: body,
      });
      if (error) return dbError(error);
      return json({ summaryId: data }, 201);
    }
    case "/reveal": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("reveal_in_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/conflict": {
      if (!isId(b.sceneId) || !isId(b.personaId))
        return problem("BAD_REQUEST", "sceneId och personaId saknas.");
      if (typeof b.goal !== "string" || !(b.goal in CONFLICT_GOALS))
        return problem("BAD_REQUEST", "Välj ett mål.");
      const declaration = { tactic: b.tactic, useBlood: b.useBlood === true };
      if (!isDeclaration(declaration)) return problem("BAD_REQUEST", "Välj hur du slåss.");
      return await startConflict(db, characterId, {
        sceneId: b.sceneId,
        personaId: b.personaId,
        goal: b.goal as ConflictGoal,
        weapon: weaponKey(b.weapon),
        declaration,
      });
    }
    case "/conflict/declare": {
      if (!isId(b.conflictId) || typeof b.turn !== "number")
        return problem("BAD_REQUEST", "conflictId och turn saknas.");
      const declaration = { tactic: b.tactic, useBlood: b.useBlood === true, yield: b.yield === true };
      if (!isDeclaration(declaration)) return problem("BAD_REQUEST", "Välj hur du slåss.");
      return await advanceConflict(db, characterId, b.conflictId, b.turn, {
        ...declaration,
        weapon: weaponKey(b.weapon),
      });
    }
    case "/conflict/settle": {
      if (!isId(b.conflictId) || typeof b.turn !== "number")
        return problem("BAD_REQUEST", "conflictId och turn saknas.");
      return await advanceConflict(db, characterId, b.conflictId, b.turn, null);
    }
    case "/leave": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      const { error } = await db.rpc("leave_scene", { p_character: characterId, p_scene: b.sceneId });
      if (error) return dbError(error);
      await settleNpcs(db, b.sceneId);
      return json({ ok: true });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});

/** Sinnesbeskrivning av en annan persona i scenen, så som den här rollpersonen uppfattar henne. */
async function describePersona(db: SupabaseClient, me: string, sceneId: string, personaId: string) {
  const { data: rows } = await db
    .from("scene_participant")
    .select("character_id, persona_id, hidden_level, seen_by")
    .eq("scene_id", sceneId)
    .is("left_at", null);
  const mine = rows?.find((r) => r.character_id === me);
  const target = rows?.find((r) => r.persona_id === personaId);
  if (!mine || !target || target.character_id === me) return null;
  const detected = (target.seen_by as string[] | null)?.includes(me) ?? false;
  const obfuscated = target.hidden_level === 0 ? "no" : detected ? "detected" : "unseen";
  const ids = [me, target.character_id as string];
  const [{ data: chars }, { data: sheets }, { data: persona }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .in("id", ids),
    db.from("character_sheet").select("*").in("character_id", ids),
    db
      .from("persona")
      .select("short_desc, appearance:appearance_id (description)")
      .eq("id", personaId)
      .single(),
  ]);
  const sheetOf = (id: string) => {
    const c = chars?.find((x) => x.id === id) as CharacterRow | undefined;
    const s = sheets?.find((x) => x.character_id === id) as SheetRow | undefined;
    return c && s
      ? {
          sheet: toSheet(c, s),
          merits: (s as SheetRow & { merits?: { id: string; approved: boolean | null }[] }).merits ?? [],
        }
      : null;
  };
  const o = sheetOf(me);
  const t = sheetOf(target.character_id as string);
  if (!o || !t || !persona) return null;
  return describe(o.sheet, {
    shortDesc: persona.short_desc as string,
    appearance: ((persona.appearance as unknown as { description: string } | null)?.description ?? "").trim(),
    sheet: t.sheet,
    blush: t.merits.some((m) => m.id === "blush_of_health" && m.approved !== false),
    obfuscated,
    presenceActive: false,
  });
}

/** Det som behövs för svarsförslagen: rollens blad och dygder, platsen och vem målet är. */
async function approachSetup(db: SupabaseClient, me: string, sceneId: string, personaId: string) {
  const [{ data: here }, { data: c }, { data: sh }, { data: scene }] = await Promise.all([
    db
      .from("scene_participant")
      .select("persona_id, character_id")
      .eq("scene_id", sceneId)
      .is("left_at", null),
    db
      .from("character")
      .select("id, kind, true_generation, temp_generation, domitor_character_id")
      .eq("id", me)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", me).single(),
    db.from("scene").select("place:place_id (is_elysium)").eq("id", sceneId).single(),
  ]);
  const mine = (here ?? []).find((p) => p.character_id === me);
  if (!mine || !c || !sh || !(here ?? []).some((p) => p.persona_id === personaId && p.character_id !== me))
    return null;
  const npc = await npcInScene(db, sceneId, personaId);
  const [{ data: name }, { data: known }, { data: gameDate }, mood] = await Promise.all([
    db.rpc("persona_label", { p_observer: me, p_persona: personaId }),
    db.from("knowledge_item").select("key").eq("character_id", me),
    db.rpc("character_date", { p_character: me }),
    npc ? npcMood(db, npc.npcId, me) : Promise.resolve(null),
  ]);
  const bloodMax = generationLimits((c.temp_generation ?? c.true_generation ?? 13) as number).maxBlood;
  const ctx: ApproachContext = {
    sheet: toSheet(c as CharacterRow, sh as SheetRow),
    virtues: (sh.virtues ?? {}) as Record<string, number>,
    elysium: Boolean((scene?.place as unknown as { is_elysium: boolean } | null)?.is_elysium),
    target: npc
      ? { kind: "npc", name: String(name ?? "hen"), mortal: npc.kind === "human" }
      : { kind: "player", name: String(name ?? "hen") },
    // Läget och målen: hunger, stress, Natur och det rollen vet formar vad hon har att välja på.
    state: {
      blood: Number(sh.blood_cur ?? 0) / bloodMax,
      willpowerCur: Number(sh.willpower_cur ?? 0),
      nature: (sh.nature as string | null) ?? null,
      knows: (known ?? []).map((k) => k.key as string),
    },
    topics: npc ? (personBySlug(npc.slug)?.topics ?? []) : undefined,
    // Det hen redan minns: prövade förslag försvinner och följdfrågor kommer fram.
    memory: mood ? { marks: mood.marks, gameDate: String(gameDate ?? "") } : undefined,
    // Ordningen varierar med scenen och hur mycket som redan sagts, inte med slumpen.
    seed: seedOf(`${sceneId}:${personaId}:${mood?.marks.length ?? 0}`),
  };
  return { ctx, npc, actorPersonaId: mine.persona_id as string };
}
