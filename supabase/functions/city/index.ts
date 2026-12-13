// Livet i staden. Alla anrop görs som en rollperson (X-Character-Id) och kostar nattens timmar där det sägs.
//   POST /city/haven/create   { areaId, name }                   1 timme
//   POST /city/haven/improve  { field }                          2 timmar, slag
//   POST /city/haven/room     { room: "training" | "library" }   2 timmar
//   POST /city/train          { ability, teacher? }              2 timmar, slag
//   POST /city/routines/save  { kind, params }
//   POST /city/routines/delete { routineId }
//   POST /city/routines/resume { routineId }
//   POST /city/letters/send   { toPersonaId, body }
//   POST /city/rumors/tell    { claim, source?, parentVersionId?, sceneId? | toPersonaId? }
//   POST /city/events/create  { placeId, title, description?, startsAt, hours, visibility, invite? }
//   POST /city/events/rsvp    { eventId, status, note?, proposedAt? }   status: yes, maybe, no, proxy, propose
//   POST /city/meeting        { title, description?, placeId? | newPlace + mood?, startsAt, hours, visibility, invite? }
//   POST /city/search         { sceneId }                    Undersök platsen du är på. 1 timme
import {
  abilityInEra,
  cryptoRng,
  canSeek,
  HUNT_METHODS,
  isKnowledge,
  seekClue,
  type ClueRequirement,
  roll,
  train,
  trainingThreshold,
  type Attribute,
} from "../../../packages/rules-engine/src/index.ts";
import { NPCS, PEOPLE } from "../../../packages/content/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { touchNight } from "../_shared/night.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { dbError, requireOwnCharacter, serviceClient } from "../_shared/supabase.ts";
import { eraOfCharacter } from "../_shared/moduler.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const text = (v: unknown, min: number, max: number): string | null => {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
};

/** Vad som slås när tillhållet förbättras. Svårigheten stiger med nivån. */
const HAVEN_ROLL: Record<string, [Attribute, string]> = {
  security: ["wits", "larceny"],
  discretion: ["manipulation", "streetwise"],
  daylight: ["intelligence", "crafts"],
  storage: ["intelligence", "crafts"],
};

/** Brev tar en stund att nå fram, som en budbärare genom natten. */
const LETTER_DELAY = "15 minutes";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const b = await readJson(req);
  if (!b) return problem("BAD_REQUEST", "Ogiltig JSON.");
  const db = serviceClient();
  const tn = await touchNight(db, characterId);
  if (tn) return tn;
  const path = subpath(req, "city");

  const loadSheet = async () => {
    const [{ data: c }, { data: s }] = await Promise.all([
      db
        .from("character")
        .select("id, kind, true_generation, temp_generation, domitor_character_id")
        .eq("id", characterId)
        .single(),
      db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    ]);
    return c && s ? toSheet(c as CharacterRow, s as SheetRow) : null;
  };

  switch (path) {
    case "/haven/create": {
      const name = text(b.name, 2, 60);
      if (!isId(b.areaId) || !name)
        return problem("BAD_REQUEST", "Välj ett område och ge tillhållet ett namn.");
      const { data, error } = await db.rpc("create_haven", {
        p_character: characterId,
        p_area: b.areaId,
        p_name: name,
      });
      if (error) return dbError(error);
      return json({ havenId: data }, 201);
    }
    case "/haven/improve": {
      const field = String(b.field);
      const spec = HAVEN_ROLL[field];
      if (!spec) return problem("BAD_REQUEST", "Okänd egenskap.");
      const [sheet, { data: haven }] = await Promise.all([
        loadSheet(),
        db.from("haven").select("*").eq("character_id", characterId).maybeSingle(),
      ]);
      if (!sheet || !haven) return problem("NOT_FOUND", "Du har inget tillhåll.");
      const level = Number(haven[field] ?? 0);
      const r = roll(
        {
          pool: sheet.attributes[spec[0]] + (sheet.abilities[spec[1]] ?? 0),
          difficulty: Math.min(9, 5 + level),
        },
        cryptoRng(),
      );
      const { data, error } = await db.rpc("improve_haven", {
        p_character: characterId,
        p_haven: haven.id,
        p_field: field,
        p_success: r.result === "success",
        p_hours: 2,
        p_roll: r,
      });
      if (error) return dbError(error);
      // Svårigheten är dold: spelaren ser tärningarna och resultatet.
      return json({ ...(data as object), roll: { dice: r.dice, result: r.result } });
    }
    case "/haven/room": {
      if (b.room !== "training" && b.room !== "library") return problem("BAD_REQUEST", "Okänt rum.");
      const { data, error } = await db.rpc("add_haven_room", { p_character: characterId, p_room: b.room });
      if (error) return dbError(error);
      return json({ rooms: data });
    }
    case "/train": {
      const ability = String(b.ability);
      // Bara förmågor som finns i krönikans epok går att öva.
      if (!abilityInEra(ability, await eraOfCharacter(db, characterId)))
        return problem("BAD_REQUEST", "Okänd förmåga.");
      const [sheet, { data: haven }] = await Promise.all([
        loadSheet(),
        db.from("haven").select("rooms").eq("character_id", characterId).maybeSingle(),
      ]);
      if (!sheet) return problem("NOT_FOUND", "Rollpersonen finns inte.");
      const current = sheet.abilities[ability] ?? 0;
      // En lärare är ännu en överenskommelse mellan spelare, som spelledningen kan granska i efterhand.
      const t = train(
        sheet,
        ability,
        {
          teacher: b.teacher === true,
          room: (haven?.rooms ?? []).includes(isKnowledge(ability) ? "library" : "training"),
        },
        cryptoRng(),
      );
      const { data, error } = await db.rpc("record_training", {
        p_character: characterId,
        p_ability: ability,
        p_target: current + 1,
        p_threshold: trainingThreshold(current),
        p_gained: t.gained,
        p_hours: t.hours,
        p_via_routine: false,
        p_roll: t.roll,
      });
      if (error) return dbError(error);
      return json({
        ...(data as object),
        gained: t.gained,
        roll: { dice: t.roll.dice, result: t.roll.result },
      });
    }
    case "/routines/save": {
      const kind = b.kind;
      const p = (b.params ?? {}) as Record<string, unknown>;
      let params: Record<string, unknown>;
      if (kind === "hunt") {
        if (!isId(p.areaId) || !(String(p.method) in HUNT_METHODS))
          return problem("BAD_REQUEST", "Välj område och sätt att jaga.");
        params = { areaId: p.areaId, method: p.method };
      } else if (kind === "business") {
        params = { style: p.style === "manipulation" ? "manipulation" : "intelligence" };
      } else if (kind === "train") {
        if (!abilityInEra(String(p.ability), await eraOfCharacter(db, characterId)))
          return problem("BAD_REQUEST", "Okänd förmåga.");
        params = { ability: p.ability };
      } else return problem("BAD_REQUEST", "Okänd rutin.");
      const { data, error } = await db.rpc("save_routine", {
        p_character: characterId,
        p_kind: kind,
        p_params: params,
      });
      if (error) return dbError(error);
      return json({ routineId: data }, 201);
    }
    case "/routines/delete":
    case "/routines/resume": {
      if (!isId(b.routineId)) return problem("BAD_REQUEST", "routineId saknas.");
      const fn = path === "/routines/delete" ? "delete_routine" : "resume_routine";
      const { error } = await db.rpc(fn, { p_character: characterId, p_routine: b.routineId });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/letters/send": {
      const body = text(b.body, 1, 4000);
      if (!isId(b.toPersonaId) || !body) return problem("BAD_REQUEST", "Välj mottagare och skriv något.");
      const { data, error } = await db.rpc("send_letter", {
        p_character: characterId,
        p_to_persona: b.toPersonaId,
        p_body: body,
        p_delay: LETTER_DELAY,
      });
      if (error) return dbError(error);
      return json({ letterId: data }, 201);
    }
    case "/rumors/tell": {
      const claim = text(b.claim, 5, 600);
      const source = b.source === undefined ? "" : text(b.source, 0, 200);
      if (!claim || source === null) return problem("BAD_REQUEST", "Ett rykte är 5–600 tecken.");
      const parent = b.parentVersionId ?? null;
      const scene = b.sceneId ?? null;
      const to = b.toPersonaId ?? null;
      if (
        (parent !== null && !isId(parent)) ||
        (scene !== null && !isId(scene)) ||
        (to !== null && !isId(to))
      )
        return problem("BAD_REQUEST", "Ogiltig begäran.");
      if ((scene === null) === (to === null))
        return problem("BAD_REQUEST", "Berätta i rummet eller för en person.");
      const { data, error } = await db.rpc("tell_rumor", {
        p_character: characterId,
        p_parent: parent,
        p_claim: claim,
        p_source: source,
        p_scene: scene,
        p_to_persona: to,
      });
      if (error) return dbError(error);
      return json({ versionId: data }, 201);
    }
    case "/events/create": {
      const title = text(b.title, 3, 80);
      const description = b.description === undefined ? "" : text(b.description, 0, 1000);
      const starts = new Date(String(b.startsAt));
      const hours = Number(b.hours);
      const visibility = b.visibility === "invite" ? "invite" : "public";
      const invite = Array.isArray(b.invite) ? b.invite.filter(isId).slice(0, 50) : [];
      if (!isId(b.placeId) || !title || description === null || Number.isNaN(starts.getTime()))
        return problem("BAD_REQUEST", "Välj plats, titel och tid.");
      if (!Number.isInteger(hours) || hours < 1 || hours > 12)
        return problem("BAD_REQUEST", "Längden ska vara 1–12 timmar.");
      const { data, error } = await db.rpc("create_event", {
        p_character: characterId,
        p_place: b.placeId,
        p_title: title,
        p_description: description,
        p_starts: starts.toISOString(),
        p_ends: new Date(starts.getTime() + hours * 3600_000).toISOString(),
        p_visibility: visibility,
        p_invite: invite,
      });
      if (error) return dbError(error);
      return json({ eventId: data }, 201);
    }
    case "/events/rsvp": {
      if (!isId(b.eventId) || !["yes", "maybe", "no", "proxy", "propose"].includes(String(b.status)))
        return problem("BAD_REQUEST", "Ogiltigt svar.");
      const proposed = b.proposedAt ? new Date(String(b.proposedAt)) : null;
      if (b.status === "propose" && (!proposed || Number.isNaN(proposed.getTime())))
        return problem("BAD_REQUEST", "Föreslå en tid.");
      const { error } = await db.rpc("rsvp_event_full", {
        p_character: characterId,
        p_event: b.eventId,
        p_status: b.status,
        p_note: text(b.note, 0, 300) ?? "",
        p_proposed: proposed ? proposed.toISOString() : null,
      });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/meeting": {
      const title = text(b.title, 3, 80);
      const starts = new Date(String(b.startsAt));
      const hours = Number(b.hours);
      const newPlace = isId(b.placeId) ? null : text(b.newPlace, 2, 60);
      if (!title || Number.isNaN(starts.getTime()) || !Number.isInteger(hours) || hours < 1 || hours > 12)
        return problem("BAD_REQUEST", "Ange titel, tid och längd (1–12 timmar).");
      if (!isId(b.placeId) && !newPlace) return problem("BAD_REQUEST", "Välj en plats eller beskriv en ny.");
      const { data, error } = await db.rpc("create_meeting", {
        p_character: characterId,
        p_title: title,
        p_description: text(b.description, 0, 1000) ?? "",
        p_place: isId(b.placeId) ? b.placeId : null,
        p_new_place: newPlace,
        p_mood: text(b.mood, 0, 200) ?? "",
        p_starts: starts.toISOString(),
        p_hours: hours,
        p_visibility: b.visibility === "public" ? "public" : "invite",
        p_invite: Array.isArray(b.invite) ? b.invite.filter(isId).slice(0, 30) : [],
      });
      if (error) return dbError(error);
      return json(data, 201);
    }
    case "/search": {
      if (!isId(b.sceneId)) return problem("BAD_REQUEST", "sceneId saknas.");
      // Man undersöker platsen man faktiskt är på.
      const { data: sp } = await db
        .from("scene_participant")
        .select("scene:scene_id (place_id, status)")
        .eq("scene_id", b.sceneId)
        .eq("character_id", characterId)
        .is("left_at", null)
        .maybeSingle();
      const scene = sp?.scene as unknown as { place_id: string; status: string } | null;
      if (!scene || scene.status !== "open") return problem("DENIED", "Du är inte där.");
      const [sheet, { data: clues }] = await Promise.all([
        loadSheet(),
        db.rpc("seekable_clues", { p_character: characterId, p_place: scene.place_id }),
      ]);
      if (!sheet) return problem("NOT_FOUND", "Rollpersonen finns inte.");
      const rows = (
        (clues ?? []) as { clue_id: string; requirement: ClueRequirement; searched_tonight: boolean }[]
      ).filter((c) => !c.searched_tonight && canSeek(sheet, c.requirement));
      const rng = cryptoRng();
      const results = rows.map((c) => {
        const r = seekClue(sheet, c.requirement, rng);
        return {
          clue_id: c.clue_id,
          found: r.found,
          roll: r.roll ? { dice: r.roll.dice, result: r.roll.result } : null,
        };
      });
      // Ett sök kostar en timme även när det inte finns något att hitta: spelaren vet inte i förväg.
      const { data, error } = await db.rpc("record_clue_search", {
        p_character: characterId,
        p_results: results,
      });
      if (error) return dbError(error);
      // En timme ger alltid något (fjärde omtestet): hittar rollen inget nytt lär hon sig åtminstone vem som brukar
      // vara här, så att nästa drag blir ett samtal och inte ett nytt sök.
      const found = ((data as { found?: unknown[] } | null)?.found ?? []).length;
      let lead: string | null = null;
      if (found === 0) {
        const { data: place } = await db.from("place").select("slug, name").eq("id", scene.place_id).single();
        const regulars = PEOPLE.filter((p) => p.presence.some((x) => x.place === place?.slug))
          .map((p) => NPCS.find((n) => n.slug === p.slug)?.name)
          .filter((n): n is string => !!n);
        lead = regulars.length
          ? `Du hittar inget nytt, men du lär dig vem som brukar vara här: ${listSv(regulars)}. Den som vet något om platsen är oftast någon som står här varje natt. Det som utspelar sig här står under Här i natt.`
          : "Du hittar inget nytt här i natt. Ingen står här regelbundet; det som utspelar sig här står under Här i natt, och kartan visar var människorna finns.";
      }
      return json({ ...(data as object), searched: results.length, lead });
    }
  }
  return problem("NOT_FOUND", "Okänd väg.");
});

/** "A", "A och B", "A, B och C". */
function listSv(xs: string[]): string {
  return xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} och ${xs[xs.length - 1]}`;
}
