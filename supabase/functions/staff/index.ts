// Spelledarens verktyg. Kräver en plattformsroll (spelledare, huvudspelledare, moderator eller admin).
// Alla anrop loggas i audit_log. Insyn kräver en anledning.
//
//   POST /staff/me                                        Mina roller
//   POST /staff/npcs                                      Bifigurer
//   POST /staff/npcs/create  { name, shortDesc, clan, concept }
//   POST /staff/npc/join     { npcId, placeId, hidden? }
//   POST /staff/npc/post     { npcId, sceneId, mode, body, toPersonaId? }
//   POST /staff/npc/leave    { npcId, sceneId }
//   POST /staff/npc/view     { npcId }                   Scenen så som bifiguren uppfattar den
//   POST /staff/scenes                                    Öppna scener
//   POST /staff/insight      { sceneId, reason }          Allt i en scen: verkliga deltagare, alla inlägg och slag
//   POST /staff/queue                                     Bedömningskön
//   POST /staff/resolve      { kind, refId, note }
//   POST /staff/decide       { caseId, decision, note, office }   Avgör en presentation i en bifigurs namn
//   POST /staff/edict        { title, body }              Kungör ett påbud i furstens namn
//   POST /staff/areas                                     Områden med exakta värden
//   POST /staff/areas/update { areaId, exposure?, capacityLeft? }
//   Scenarier, ämbeten, status, tjänsteskulder och sanktioner: se pilot.ts.
//   Förhandsgranskning av stories för olika sorters roller: se preview.ts.
import { quickstart, validateCreation, type ClanId } from "../../../packages/rules-engine/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { runDetections } from "../_shared/perception.ts";
import { audit, requireStaff } from "../_shared/staff.ts";
import { dbError, serviceClient } from "../_shared/supabase.ts";
import { pilotRoutes } from "./pilot.ts";
import { previewRoutes } from "./preview.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const db = serviceClient();
  const staff = await requireStaff(req, db);
  if (!staff) return problem("NOT_FOUND", "Finns inte.");
  const b = (await readJson(req)) ?? {};
  const path = subpath(req, "staff");
  const { data: chronicle } = await db.from("chronicle").select("id").eq("slug", "vinterhamn").single();
  const chronicleId = chronicle?.id as string;

  const npcOk = async (id: unknown) => {
    if (!isId(id)) return false;
    const { data } = await db.from("character").select("id").eq("id", id).eq("is_npc", true).maybeSingle();
    return !!data;
  };

  switch (path) {
    case "/me":
      return json({ roles: staff.roles });

    case "/npcs": {
      const { data } = await db
        .from("character")
        .select(
          "id, true_clan, persona!persona_character_id_fkey (id, display_name, short_desc), scene_participant (scene_id, left_at, hidden_level)",
        )
        .eq("is_npc", true)
        .eq("chronicle_id", chronicleId);
      return json(data ?? []);
    }

    case "/npcs/memory": {
      // Vad varje bifigur minns av rollpersonerna, så att den som spelar bifiguren gör det i takt med vad som hänt.
      const { data, error } = await db.rpc("npc_memories", { p_chronicle: chronicleId });
      if (error) return dbError(error);
      return json(data ?? []);
    }

    case "/npcs/create": {
      const name = typeof b.name === "string" ? b.name.trim() : "";
      const shortDesc = typeof b.shortDesc === "string" ? b.shortDesc.trim() : "";
      const clan = (b.clan as ClanId) ?? "ventrue";
      if (name.length < 2 || shortDesc.length < 3)
        return problem("BAD_REQUEST", "Namn och kort beskrivning krävs.");
      const draft = quickstart(typeof b.concept === "string" ? b.concept : "arvtagaren", clan);
      const report = validateCreation(draft, { phase: 3, freebies: 15, maxGenerationBackground: 2 });
      const { data: c, error } = await db
        .from("character")
        .insert({
          chronicle_id: chronicleId,
          is_npc: true,
          kind: "vampire",
          status: "active",
          true_clan: clan,
          true_sect: "camarilla",
          true_generation: report.derived.generation,
          court_standing: "recognized",
        })
        .select("id")
        .single();
      if (error || !c) return dbError(error);
      await db.from("character_sheet").insert({
        character_id: c.id,
        attributes: draft.attributes,
        abilities: draft.abilities,
        disciplines: draft.disciplines,
        backgrounds: draft.backgrounds,
        virtues: draft.virtues,
        humanity: report.derived.humanity,
        willpower_perm: report.derived.willpower,
        willpower_cur: report.derived.willpower,
        blood_cur: report.derived.bloodMax,
        nature: draft.nature,
        demeanor: draft.demeanor,
      });
      await db.from("persona").insert({
        character_id: c.id,
        display_name: name,
        short_desc: shortDesc,
        is_primary: true,
        claimed_clan: clan,
      });
      await audit(db, staff.accountId, "npc.create", "Ny bifigur", { id: c.id, name });
      return json({ id: c.id }, 201);
    }

    case "/npc/join": {
      if (!(await npcOk(b.npcId)) || !isId(b.placeId))
        return problem("BAD_REQUEST", "npcId och placeId krävs.");
      const { data, error } = await db.rpc("join_scene", {
        p_character: b.npcId,
        p_place: b.placeId,
        p_hidden: b.hidden === true,
      });
      if (error) return dbError(error);
      await runDetections(db, data as string);
      await audit(db, staff.accountId, "npc.join", "Spelar bifigur", { npc: b.npcId, scene: data });
      return json({ sceneId: data });
    }

    case "/npc/post": {
      if (!(await npcOk(b.npcId)) || !isId(b.sceneId))
        return problem("BAD_REQUEST", "npcId och sceneId krävs.");
      const body = typeof b.body === "string" ? b.body.trim() : "";
      const mode = typeof b.mode === "string" ? b.mode : "say";
      if (mode !== "introduce" && (body.length < 1 || body.length > 4000))
        return problem("BAD_REQUEST", "Skriv något.");
      const { data, error } = await db.rpc("post_in_scene", {
        p_character: b.npcId,
        p_scene: b.sceneId,
        p_mode: mode,
        p_body: body,
        p_to_persona: isId(b.toPersonaId) ? b.toPersonaId : null,
      });
      if (error) return dbError(error);
      return json({ postId: data });
    }

    case "/npc/leave": {
      if (!(await npcOk(b.npcId)) || !isId(b.sceneId))
        return problem("BAD_REQUEST", "npcId och sceneId krävs.");
      const { error } = await db.rpc("leave_scene", { p_character: b.npcId, p_scene: b.sceneId });
      if (error) return dbError(error);
      return json({ ok: true });
    }

    case "/npc/view": {
      if (!(await npcOk(b.npcId))) return problem("BAD_REQUEST", "npcId krävs.");
      const npcId = b.npcId as string;
      const { data: me } = await db
        .from("scene_participant")
        .select(
          "scene_id, persona_id, hidden_level, scene:scene_id (place:place_id (name, mood, is_elysium))",
        )
        .eq("character_id", npcId)
        .is("left_at", null)
        .maybeSingle();
      if (!me) return json({ scene: null });
      const { data: rows } = await db
        .from("scene_participant")
        .select("character_id, persona_id, hidden_level, seen_by")
        .eq("scene_id", me.scene_id)
        .is("left_at", null);
      const visible = (rows ?? []).filter(
        (r) => r.character_id === npcId || r.hidden_level === 0 || (r.seen_by as string[]).includes(npcId),
      );
      const participants = await Promise.all(
        visible.map(async (r) => ({
          persona_id: r.persona_id,
          is_me: r.character_id === npcId,
          label: (await db.rpc("persona_label", { p_observer: npcId, p_persona: r.persona_id }))
            .data as string,
        })),
      );
      const { data: feed } = await db
        .from("observation")
        .select("id, scene_id, template, params, channel, observed_at, shown_persona_ids")
        .eq("recipient_character_id", npcId)
        .eq("scene_id", me.scene_id)
        .order("id", { ascending: true })
        .limit(200);
      const place = (me.scene as unknown as { place: { name: string; mood: string; is_elysium: boolean } })
        .place;
      return json({
        scene: { scene_id: me.scene_id, place, hidden: me.hidden_level > 0, participants },
        feed: feed ?? [],
      });
    }

    case "/scenes": {
      const { data } = await db
        .from("scene")
        .select("id, created_at, place:place_id (name), scene_participant (character_id, left_at)")
        .eq("status", "open")
        .eq("chronicle_id", chronicleId)
        .order("created_at", { ascending: false });
      return json(
        (data ?? []).map((s) => ({
          id: s.id,
          place: (s.place as unknown as { name: string } | null)?.name,
          created_at: s.created_at,
          present: (s.scene_participant as { left_at: string | null }[]).filter((p) => !p.left_at).length,
        })),
      );
    }

    case "/insight": {
      const reason = typeof b.reason === "string" ? b.reason.trim() : "";
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      if (reason.length < 5) return problem("BAD_REQUEST", "Ange en anledning. Insyn loggas.");
      await audit(db, staff.accountId, "insight.scene", reason, { scene: b.sceneId });
      const [{ data: people }, { data: posts }, { data: actions }] = await Promise.all([
        db
          .from("scene_participant")
          .select(
            "character_id, persona_id, joined_at, left_at, hidden_level, seen_by, persona:persona_id (display_name), character:character_id (true_clan, is_npc, account:account_id (signum))",
          )
          .eq("scene_id", b.sceneId)
          .order("joined_at"),
        db
          .from("post")
          .select(
            "id, mode, body, addressed_to, created_at, author_character_id, persona:author_persona_id (display_name)",
          )
          .eq("scene_id", b.sceneId)
          .order("created_at"),
        db
          .from("action")
          .select(
            "id, card_id, created_at, actor_character_id, targets, choices, roll (pool, difficulty, dice, result)",
          )
          .eq("scene_id", b.sceneId)
          .order("created_at"),
      ]);
      const outcomes = actions?.length
        ? (await db.rpc("staff_action_outcomes", { p_ids: actions.map((a) => a.id) })).data
        : [];
      return json({ people, posts, actions, outcomes });
    }

    case "/queue": {
      const { data } = await db.rpc("staff_queue", { p_chronicle: chronicleId });
      return json(data ?? {});
    }

    case "/resolve": {
      const kind = b.kind as string;
      const note = typeof b.note === "string" ? b.note.trim() : "";
      if (!["humanity", "trace", "report"].includes(kind) || !isId(b.refId) || note.length < 2)
        return problem("BAD_REQUEST", "kind, refId och note krävs.");
      const { error } = await db
        .from("staff_resolution")
        .insert({ kind, ref_id: b.refId, note, resolved_by: staff.accountId });
      if (error) return dbError(error);
      if (kind === "report")
        await db
          .from("report")
          .update({
            status: b.dismiss === true ? "dismissed" : "resolved",
            note,
            resolved_at: new Date().toISOString(),
          })
          .eq("id", b.refId);
      await audit(db, staff.accountId, `resolve.${kind}`, note, { ref: b.refId });
      return json({ ok: true });
    }

    case "/decide": {
      if (!isId(b.caseId)) return problem("BAD_REQUEST", "caseId saknas.");
      const office = b.office === "seneschal" ? "seneschal" : "prince";
      const { data: holder } = await db
        .from("mandate")
        .select("office:office_id!inner (kind, name, chronicle_id), persona:holder_persona_id (display_name)")
        .is("revoked_at", null)
        .eq("office.kind", office)
        .eq("office.chronicle_id", chronicleId)
        .maybeSingle();
      const h = holder as unknown as { office: { name: string }; persona: { display_name: string } } | null;
      const label = h ? `${h.persona.display_name}, ${h.office.name}` : "Hovet";
      const { error } = await db.rpc("decide_case", {
        p_case: b.caseId,
        p_decision: b.decision,
        p_note: typeof b.note === "string" ? b.note.trim() : "",
        p_by_label: label,
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "court.decide", `Presentation: ${b.decision}`, {
        case: b.caseId,
        as: label,
      });
      return json({ ok: true, as: label });
    }

    case "/edict": {
      const title = typeof b.title === "string" ? b.title.trim() : "";
      const body = typeof b.body === "string" ? b.body.trim() : "";
      if (title.length < 3 || body.length < 3) return problem("BAD_REQUEST", "Rubrik och text krävs.");
      const { data: prince } = await db
        .from("mandate")
        .select("office:office_id!inner (kind, name, chronicle_id), persona:holder_persona_id (display_name)")
        .is("revoked_at", null)
        .eq("office.kind", "prince")
        .eq("office.chronicle_id", chronicleId)
        .maybeSingle();
      const p = prince as unknown as { office: { name: string }; persona: { display_name: string } } | null;
      const label = p ? `${p.persona.display_name}, ${p.office.name}` : "Hovet";
      const { data, error } = await db.rpc("publish_edict", {
        p_chronicle: chronicleId,
        p_label: label,
        p_title: title,
        p_body: body,
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "court.edict", title, { edict: data });
      return json({ id: data });
    }

    case "/merit": {
      // Spelledningens beslut om en Merit eller Flaw som kräver bedömning.
      if (typeof b.characterId !== "string" || !UUID_RE.test(b.characterId) || typeof b.id !== "string")
        return problem("BAD_REQUEST", "Rollperson och val krävs.");
      const { error } = await db.rpc("decide_merit", {
        p_character: b.characterId,
        p_id: b.id,
        p_approved: b.approved === true,
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "merit.decide", String(b.reason ?? ""), {
        character: b.characterId,
        id: b.id,
        approved: b.approved === true,
      });
      return json({ ok: true });
    }

    case "/areas": {
      const { data } = await db
        .from("area")
        .select(
          "id, name, status, hunt_difficulty, hunt_capacity, capacity_left, exposure, district:district_id!inner (name, chronicle_id)",
        )
        .eq("district.chronicle_id", chronicleId)
        .order("name");
      return json(data ?? []);
    }

    case "/areas/update": {
      if (!isId(b.areaId)) return problem("BAD_REQUEST", "areaId saknas.");
      const patch: Record<string, number> = {};
      if (Number.isInteger(b.exposure)) patch.exposure = Math.max(0, Math.min(10, b.exposure as number));
      if (Number.isInteger(b.capacityLeft)) patch.capacity_left = Math.max(0, b.capacityLeft as number);
      const { error } = await db.from("area").update(patch).eq("id", b.areaId);
      if (error) return dbError(error);
      await audit(db, staff.accountId, "world.area", "Justering av område", { area: b.areaId, ...patch });
      return json({ ok: true });
    }
  }
  const pilot = await pilotRoutes(path, b, db, staff, chronicleId);
  if (pilot) return pilot;
  const preview = previewRoutes(path, b);
  if (preview) return preview;
  return problem("NOT_FOUND", "Okänd väg.");
});
