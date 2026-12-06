// Spelledarens verktyg för Pilot A: scenarioredigeraren, ämbeten, statusmarkörer, utestående tjänsteskulder,
// sanktioner och moderering av OOC. Varje ingrepp loggas med anledning.
//
//   POST /staff/scenarios                                   Alla scenarier, med klockor
//   POST /staff/scenario          { id }                    Ett scenario med alla delar
//   POST /staff/scenario/save     { id?, slug, title, premise, question, kind, isPublic, publicSummary, maxChapters }
//   POST /staff/scenario/part     { table, op: "upsert"|"delete", row }   klocka, krok, ledtråd, agenda, följd
//   POST /staff/scenario/status   { id, status }            Planera, starta, upplös, epilog, arkivera
//   POST /staff/scenario/phase    { id, phase }             Ny fas: nya krokar skickas
//   POST /staff/scenario/clock    { id, key, by }           Flytta en klocka
//   POST /staff/scenario/resolve  { id, outcomeId, text }   Avgörandet
//   POST /staff/scenario/agenda   { agendaId, status }      Hindra en agenda (prevented) eller släpp den igen
//   POST /staff/scenario/credit   { id, personaId, note }   Räkna någon som bidragande
//   POST /staff/seasons                                     Säsonger, med arvet från de avslutade
//   POST /staff/season/close      { epilogue }              Avsluta säsongen och börja nästa
//   POST /staff/test/next-night                             Provspel: nya timmar och följder för de egna rollpersonerna
//   POST /staff/offices                                     Ämbeten med innehavare
//   POST /staff/appoint           { officeId, personaId|null, reason }
//   POST /staff/marker            { personaId, positive, label, event, issuerLabel }   Ett yttrande i hovets namn
//   POST /staff/marker/decide     { markerId, uphold, reason }
//   POST /staff/boon/decide       { boonId, status, reason }    paid, settled, forgiven eller broken
//   POST /staff/sanctions                                   Aktiva sanktioner
//   POST /staff/sanction          { signum, kind, reason, days? }
//   POST /staff/sanction/lift     { id, reason }
//   POST /staff/ooc/remove        { postId, reason }
//   POST /staff/tip/handled       { tipId, note }           Ett tips som en bifigurs sheriff har tagit hand om
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import { json, problem, UUID_RE } from "../_shared/http.ts";
import { audit } from "../_shared/staff.ts";
import { dbError } from "../_shared/supabase.ts";
import { turnProblem } from "../../../packages/rules-engine/src/scenario.ts";

const isId = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Fält som spelledaren får sätta i varje del av ett scenario. Allt annat ignoreras. */
const PARTS: Record<string, readonly string[]> = {
  scenario_clock: ["key", "label", "steps", "value", "per_chapter", "is_public"],
  scenario_hook: ["phase", "target_kind", "target_value", "from_label", "body"],
  scenario_clue: ["phase", "place_id", "title", "body", "requirement", "hint"],
  scenario_agenda: ["actor_label", "intent", "after_nights", "due_at", "effects"],
  scenario_outcome: ["key", "title", "description", "effects"],
  scenario_turn: ["key", "clock_key", "at", "direction", "title", "public_text", "effects"],
  scenario_ripple: [
    "key",
    "threshold",
    "medium",
    "headline",
    "body",
    "area_slug",
    "rumor_claim",
    "rumor_teller",
    "rumor_reach",
    "effects",
    "receipt",
  ],
};

const EFFECT_TYPES = [
  "clock",
  "exposure",
  "revoke_mandate",
  "edict",
  "news",
  "phase",
  "propose",
  "opening",
  "rumor",
];

function validEffects(v: unknown): boolean {
  return (
    Array.isArray(v) &&
    v.every((e) => typeof e === "object" && e && EFFECT_TYPES.includes((e as { type: string }).type))
  );
}

export async function pilotRoutes(
  path: string,
  b: Record<string, unknown>,
  db: SupabaseClient,
  staff: { accountId: string; roles: string[] },
  chronicleId: string,
): Promise<Response | null> {
  const owns = async (scenarioId: unknown) => {
    if (!isId(scenarioId)) return false;
    const { data } = await db
      .from("scenario")
      .select("id")
      .eq("id", scenarioId)
      .eq("chronicle_id", chronicleId)
      .maybeSingle();
    return !!data;
  };

  switch (path) {
    case "/scenarios": {
      const { data } = await db
        .from("scenario")
        .select(
          "id, slug, title, kind, status, is_public, phase, chapters_run, max_chapters, end_proposal, scenario_clock (key, label, value, steps, is_public)",
        )
        .eq("chronicle_id", chronicleId)
        .order("created_at");
      return json(data ?? []);
    }
    case "/scenario": {
      if (!(await owns(b.id))) return problem("NOT_FOUND", "Scenariot finns inte.");
      const { data } = await db
        .from("scenario")
        .select(
          "*, scenario_clock (*), scenario_hook (*), scenario_clue (*, scenario_clue_found (character_id)), scenario_agenda (*), scenario_outcome (*), scenario_turn (*), scenario_ripple (*, ripple_mark (count)), scenario_contribution (kind, note, character:character_id (persona!persona_character_id_fkey (display_name, is_primary)))",
        )
        .eq("id", b.id)
        .single();
      return json(data);
    }
    case "/scenario/save": {
      const row = {
        chronicle_id: chronicleId,
        slug: str(b.slug, 60),
        title: str(b.title, 80),
        premise: str(b.premise, 2000),
        question: str(b.question, 300),
        kind: ["main", "side", "personal", "player", "intro"].includes(String(b.kind)) ? b.kind : "side",
        is_public: b.isPublic === true,
        public_summary: str(b.publicSummary, 1000),
        max_chapters: Math.max(1, Math.min(12, Number(b.maxChapters) || 4)),
        updated_at: new Date().toISOString(),
      };
      if (isId(b.id) && !(await owns(b.id))) return problem("NOT_FOUND", "Scenariot finns inte.");
      const q = isId(b.id)
        ? db.from("scenario").update(row).eq("id", b.id).select("id").single()
        : db.from("scenario").insert(row).select("id").single();
      const { data, error } = await q;
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.save", row.title, { scenario: data.id });
      return json({ id: data.id });
    }
    case "/scenario/part": {
      const table = String(b.table);
      const fields = PARTS[table];
      const row = (b.row ?? {}) as Record<string, unknown>;
      if (!fields || !(await owns(row.scenario_id))) return problem("BAD_REQUEST", "Okänd del.");
      if (b.op === "delete") {
        if (!isId(row.id)) return problem("BAD_REQUEST", "id saknas.");
        const { error } = await db.from(table).delete().eq("id", row.id).eq("scenario_id", row.scenario_id);
        if (error) return dbError(error);
        return json({ ok: true });
      }
      const clean: Record<string, unknown> = { scenario_id: row.scenario_id };
      for (const f of fields) if (row[f] !== undefined) clean[f] = row[f];
      if ("effects" in clean && !validEffects(clean.effects)) return problem("BAD_REQUEST", "Okänd följd.");
      if (
        (table === "scenario_turn" || table === "scenario_ripple") &&
        turnProblem(clean.effects as { type: string }[])
      )
        return problem("BAD_REQUEST", turnProblem(clean.effects as { type: string }[])!);
      const q = isId(row.id)
        ? db
            .from(table)
            .update(clean)
            .eq("id", row.id)
            .eq("scenario_id", row.scenario_id)
            .select("id")
            .single()
        : db.from(table).insert(clean).select("id").single();
      const { data, error } = await q;
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.part", table, { scenario: row.scenario_id, id: data.id });
      return json({ id: data.id });
    }
    case "/scenario/status": {
      if (!(await owns(b.id))) return problem("NOT_FOUND", "Scenariot finns inte.");
      const { error } = await db.rpc("scenario_set_status", { p_scenario: b.id, p_status: b.status });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.status", String(b.status), { scenario: b.id });
      return json({ ok: true });
    }
    case "/scenario/phase": {
      if (!(await owns(b.id))) return problem("NOT_FOUND", "Scenariot finns inte.");
      const { data, error } = await db.rpc("scenario_set_phase", {
        p_scenario: b.id,
        p_phase: Number(b.phase),
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.phase", String(b.phase), { scenario: b.id });
      return json({ hooksSent: data });
    }
    case "/scenario/clock": {
      if (!(await owns(b.id))) return problem("NOT_FOUND", "Scenariot finns inte.");
      const { error } = await db.rpc("apply_world_effects", {
        p_scenario: b.id,
        p_effects: [{ type: "clock", key: String(b.key), by: Number(b.by) || 0 }],
        p_label: "Spelledningen",
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.clock", `${b.key} ${b.by}`, { scenario: b.id });
      return json({ ok: true });
    }
    case "/scenario/resolve": {
      if (!(await owns(b.id)) || !isId(b.outcomeId)) return problem("NOT_FOUND", "Scenariot finns inte.");
      const words = str(b.text, 2000);
      if (words.length < 3) return problem("BAD_REQUEST", "Skriv hur det slutade.");
      const { data, error } = await db.rpc("scenario_resolve", {
        p_scenario: b.id,
        p_outcome: b.outcomeId,
        p_text: words,
        p_label: "Spelledningen",
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.resolve", words, { scenario: b.id, outcome: b.outcomeId });
      return json(data);
    }
    case "/scenario/agenda": {
      if (!isId(b.agendaId) || !["pending", "prevented"].includes(String(b.status)))
        return problem("BAD_REQUEST", "Ogiltig begäran.");
      const { error } = await db
        .from("scenario_agenda")
        .update({ status: b.status })
        .eq("id", b.agendaId)
        .neq("status", "done");
      if (error) return dbError(error);
      await audit(db, staff.accountId, "scenario.agenda", String(b.status), { agenda: b.agendaId });
      return json({ ok: true });
    }
    case "/scenario/credit": {
      if (!(await owns(b.id)) || !isId(b.personaId)) return problem("NOT_FOUND", "Finns inte.");
      const { data: p } = await db.from("persona").select("character_id").eq("id", b.personaId).single();
      const { error } = await db
        .from("scenario_contribution")
        .upsert({ scenario_id: b.id, character_id: p?.character_id, kind: "staff", note: str(b.note, 300) });
      if (error) return dbError(error);
      return json({ ok: true });
    }
    case "/seasons": {
      const { data } = await db
        .from("season")
        .select("id, number, title, public_summary, status, started_at, ended_at, epilogue, legacy")
        .eq("chronicle_id", chronicleId)
        .order("number");
      return json(data ?? []);
    }
    case "/season/close": {
      const words = str(b.epilogue, 2000);
      if (words.length < 3) return problem("BAD_REQUEST", "Skriv en epilog.");
      const { data, error } = await db.rpc("close_season", { p_chronicle: chronicleId, p_epilogue: words });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "season.close", words, data as Record<string, unknown>);
      return json(data);
    }
    case "/test/next-night": {
      const { data, error } = await db.rpc("staff_test_next_night", { p_account: staff.accountId });
      if (error) return dbError(error);
      await audit(
        db,
        staff.accountId,
        "test.next_night",
        "Spolade fram till nästa natt för sina egna rollpersoner.",
        data as Record<string, unknown>,
      );
      return json(data);
    }
    case "/offices": {
      const [{ data: offices }, { data: people }] = await Promise.all([
        db
          .from("office")
          .select(
            "id, kind, name, piece, scope_clan, mandate (holder_persona_id, revoked_at, persona:holder_persona_id (display_name))",
          )
          .eq("chronicle_id", chronicleId)
          .order("sort"),
        db
          .from("persona")
          .select("id, display_name, character:character_id!inner (chronicle_id, status, is_npc, true_clan)")
          .eq("is_primary", true)
          .eq("character.chronicle_id", chronicleId)
          .eq("character.status", "active"),
      ]);
      return json({ offices: offices ?? [], people: people ?? [] });
    }
    case "/appoint": {
      if (!isId(b.officeId)) return problem("BAD_REQUEST", "officeId saknas.");
      const reason = str(b.reason, 300);
      if (reason.length < 3) return problem("BAD_REQUEST", "Ange en anledning.");
      if (b.personaId === null) {
        const { error } = await db.rpc("vacate_office", { p_office: b.officeId });
        if (error) return dbError(error);
      } else {
        if (!isId(b.personaId)) return problem("BAD_REQUEST", "Välj en person.");
        const { data: p } = await db.from("persona").select("character_id").eq("id", b.personaId).single();
        const { error } = await db.rpc("appoint_office", {
          p_office: b.officeId,
          p_character: p?.character_id,
        });
        if (error) return dbError(error);
      }
      await audit(db, staff.accountId, "court.appoint", reason, { office: b.officeId, persona: b.personaId });
      return json({ ok: true });
    }
    case "/marker": {
      const label = str(b.label, 40);
      const event = str(b.event, 300);
      if (!isId(b.personaId) || label.length < 2 || event.length < 3)
        return problem("BAD_REQUEST", "Ange vem, vad och varför.");
      const { data, error } = await db.rpc("give_status_marker", {
        p_issuer: null,
        p_issuer_label: str(b.issuerLabel, 80) || "Hovet",
        p_subject_persona: b.personaId,
        p_positive: b.positive === true,
        p_label: label,
        p_event_text: event,
        p_event_key: `staff:${event.toLowerCase().slice(0, 80)}`,
        p_circle: "camarilla",
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "status.marker", event, { persona: b.personaId, marker: data });
      return json({ markerId: data });
    }
    case "/marker/decide": {
      if (!isId(b.markerId)) return problem("BAD_REQUEST", "markerId saknas.");
      const { error } = await db.rpc("decide_marker_contest", {
        p_marker: b.markerId,
        p_uphold: b.uphold === true,
      });
      if (error) return dbError(error);
      await audit(db, staff.accountId, "status.contest", str(b.reason, 300), {
        marker: b.markerId,
        uphold: b.uphold,
      });
      return json({ ok: true });
    }
    case "/boon/decide": {
      const status = String(b.status);
      if (!isId(b.boonId) || !["paid", "settled", "forgiven", "broken"].includes(status))
        return problem("BAD_REQUEST", "Ogiltig begäran.");
      const { data: boon, error } = await db
        .from("boon")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", b.boonId)
        .eq("status", "disputed")
        .select("debtor_persona_id, witness_status")
        .single();
      if (error) return dbError(error);
      // En Harpyas bedömning att skulden är bruten ger samma sociala kostnad som en vägran.
      if (status === "broken" && boon.witness_status === "confirmed")
        await db.rpc("give_status_marker", {
          p_issuer: null,
          p_issuer_label: "Hovet",
          p_subject_persona: boon.debtor_persona_id,
          p_positive: false,
          p_label: "Löftesbrytare",
          p_event_text: "En tjänsteskuld bedömdes som bruten.",
          p_event_key: `boon:${b.boonId}`,
          p_circle: "camarilla",
        });
      await audit(db, staff.accountId, "boon.decide", str(b.reason, 300), { boon: b.boonId, status });
      return json({ ok: true });
    }
    case "/sanctions": {
      const { data } = await db
        .from("sanction")
        .select("id, kind, reason, until, created_at, account:account_id (signum)")
        .is("lifted_at", null)
        .order("created_at", { ascending: false });
      return json(data ?? []);
    }
    case "/sanction": {
      const kind = String(b.kind);
      const reason = str(b.reason, 1000);
      const days = Number(b.days);
      if (!["warning", "suspension", "ban"].includes(kind) || reason.length < 3)
        return problem("BAD_REQUEST", "Ange slag och anledning.");
      if (kind === "ban" && !staff.roles.some((r) => r === "admin" || r === "head_storyteller"))
        return problem("DENIED", "Permanent avstängning kräver huvudspelledare eller admin.");
      if (kind === "suspension" && !(Number.isInteger(days) && days >= 1 && days <= 90))
        return problem("BAD_REQUEST", "En avstängning gäller 1–90 dygn.");
      const { data: acc } = await db
        .from("account")
        .select("id")
        .eq("signum", str(b.signum, 40))
        .maybeSingle();
      if (!acc) return problem("NOT_FOUND", "Inget konto med det signumet.");
      const { data, error } = await db
        .from("sanction")
        .insert({
          account_id: acc.id,
          kind,
          reason,
          until: kind === "suspension" ? new Date(Date.now() + days * 86_400_000).toISOString() : null,
          created_by: staff.accountId,
        })
        .select("id")
        .single();
      if (error) return dbError(error);
      await audit(db, staff.accountId, `moderation.${kind}`, reason, { account: acc.id, sanction: data.id });
      return json({ id: data.id }, 201);
    }
    case "/sanction/lift": {
      if (!isId(b.id)) return problem("BAD_REQUEST", "id saknas.");
      const { error } = await db
        .from("sanction")
        .update({ lifted_at: new Date().toISOString(), lifted_by: staff.accountId })
        .eq("id", b.id);
      if (error) return dbError(error);
      await audit(db, staff.accountId, "moderation.lift", str(b.reason, 300), { sanction: b.id });
      return json({ ok: true });
    }
    case "/tip/handled": {
      if (!isId(b.tipId)) return problem("BAD_REQUEST", "tipId saknas.");
      const { error } = await db
        .from("tip")
        .update({ handled_at: new Date().toISOString() })
        .eq("id", b.tipId);
      if (error) return dbError(error);
      await audit(db, staff.accountId, "sheriff.tip", str(b.note, 300), { tip: b.tipId });
      return json({ ok: true });
    }
    case "/ooc/remove": {
      if (!isId(b.postId)) return problem("BAD_REQUEST", "postId saknas.");
      const { error } = await db
        .from("ooc_post")
        .update({ removed_at: new Date().toISOString() })
        .eq("id", b.postId);
      if (error) return dbError(error);
      await audit(db, staff.accountId, "moderation.ooc_remove", str(b.reason, 300), { post: b.postId });
      return json({ ok: true });
    }
  }
  return null;
}
