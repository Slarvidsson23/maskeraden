// Rykte, epitet och statusar (12 december). Rykte-biblioteket i regelmotorn räknar allt ur loggen av handlingar;
// här läses loggen och rollens läge, och epitetens nya läge sparas när rollen går till vila.
import {
  circleLine,
  CIRCLE_LABEL,
  convictionLine,
  convictionStep,
  generationLimits,
  hungerStage,
  humanityTier,
  type Conviction,
  CIRCLES,
  EPITHETS,
  epithetNotice,
  epithetStep,
  isDeed,
  knownIn,
  reputation,
  rumors,
  statuses,
  trackWord,
  TRACKS,
  type Circle,
  type DeedEntry,
  type EpithetId,
  type EpithetInfo,
  type EpithetRecord,
  type EpithetState,
  type Gender,
} from "../../../packages/rules-engine/src/index.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";

const DAY = 86_400_000;
const nightOf = (d: string) => Math.floor(Date.parse(`${d}T00:00:00Z`) / DAY);
const dateOf = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);

interface Ground {
  now: number;
  log: DeedEntry[];
  records: EpithetRecord[];
  clan?: string;
  gender: Gender;
  standing: "newcomer" | "guest" | "recognized" | "denied";
  markers: { positive: number; negative: number };
  debts: string[];
  personaEpithet: string | null;
}

async function ground(db: SupabaseClient, characterId: string): Promise<Ground> {
  const [
    { data: today },
    { data: deeds },
    { data: recs },
    { data: c },
    { data: marks },
    { data: boons },
    { data: p },
  ] = await Promise.all([
    db.rpc("character_date", { p_character: characterId }),
    db.from("deed_log").select("deed, circles, night").eq("character_id", characterId).order("night"),
    db.from("epithet_record").select("epithet, state, since, reinforced").eq("character_id", characterId),
    db.from("character").select("true_clan, gender, court_standing").eq("id", characterId).single(),
    db
      .from("status_marker")
      .select("positive")
      .eq("subject_character_id", characterId)
      .in("status", ["active", "contested"]),
    db
      .from("boon")
      .select("creditor_persona_id")
      .eq("debtor_character_id", characterId)
      .in("status", ["active", "invoked"]),
    db.from("persona").select("epithet").eq("character_id", characterId).eq("is_primary", true).maybeSingle(),
  ]);
  const creditors = [...new Set((boons ?? []).map((b) => b.creditor_persona_id as string))];
  const names = new Map<string, string>();
  if (creditors.length) {
    const { data: ps } = await db.from("persona").select("id, display_name").in("id", creditors);
    for (const x of ps ?? []) names.set(x.id as string, x.display_name as string);
  }
  const row = c as { true_clan?: string; gender?: string; court_standing?: string } | null;
  return {
    now: nightOf(String(today ?? new Date().toISOString().slice(0, 10))),
    log: (deeds ?? [])
      .filter((d) => isDeed(String(d.deed)))
      .map((d) => ({
        deed: d.deed,
        night: nightOf(String(d.night)),
        circles: ((d.circles as string[] | null) ?? []).filter((x): x is Circle =>
          (CIRCLES as readonly string[]).includes(x),
        ),
      })) as DeedEntry[],
    records: (recs ?? [])
      .filter((r) => String(r.epithet) in EPITHETS)
      .map((r) => ({
        id: r.epithet as EpithetId,
        state: r.state as EpithetState,
        since: nightOf(String(r.since)),
        reinforced: nightOf(String(r.reinforced)),
      })),
    clan: row?.true_clan ?? undefined,
    gender: row?.gender === "man" ? "man" : "kvinna",
    standing: (row?.court_standing as Ground["standing"]) ?? "newcomer",
    markers: {
      positive: (marks ?? []).filter((m) => m.positive).length,
      negative: (marks ?? []).filter((m) => !m.positive).length,
    },
    debts: creditors.map((id) => names.get(id) ?? "någon i hovet"),
    personaEpithet: (p as { epithet?: string | null } | null)?.epithet ?? null,
  };
}

/** Hur staden ser rollen: en rad per krets, epiteten, statusarna och ryktena som går. */
export async function socialOf(db: SupabaseClient, characterId: string) {
  const g = await ground(db, characterId);
  const rep = reputation(g.log, g.now, g.clan);
  return {
    circles: CIRCLES.map((c) => ({
      circle: c,
      known: knownIn(g.log, c),
      line: circleLine(c, rep, knownIn(g.log, c)),
      words: TRACKS.map((t) => trackWord(t, rep[c][t])).filter((w): w is string => !!w),
    })),
    epithets: g.records
      .filter((r) => r.state !== "forlorat")
      .map((r) => ({
        id: r.id,
        text: EPITHETS[r.id].text[g.gender],
        giver: EPITHETS[r.id].giver,
        circle: EPITHETS[r.id].circle,
        state: r.state,
        scar: (EPITHETS[r.id] as EpithetInfo).scar === true,
        fade: EPITHETS[r.id].fade,
      })),
    statuses: statuses({
      now: g.now,
      log: g.log,
      standing: g.standing,
      markers: g.markers,
      debts: g.debts,
      clan: g.clan,
    }),
    rumors: rumors(g.log, g.now).map((r) => ({
      claim: r.claim,
      strength: r.strength,
      circles: r.circles,
    })),
  };
}

/** Vid vilan: epiteten viskas, fäster, bleknar eller förloras. Ett hovepitet som har fäst blir personans. */
export async function socialWork(db: SupabaseClient, characterId: string): Promise<void> {
  const g = await ground(db, characterId);
  await convictionsWork(db, characterId, g);
  const { records, events } = epithetStep(g.records, g.log, g.now, {
    clan: g.clan,
    gender: g.gender,
    forgotten: statuses({ now: g.now, log: g.log, standing: g.standing, markers: g.markers }).some(
      (s) => s.id === "bortglomd",
    ),
  });
  const same =
    events.length === 0 &&
    records.length === g.records.length &&
    records.every((r) => {
      const o = g.records.find((x) => x.id === r.id);
      return o && o.state === r.state && o.since === r.since && o.reinforced === r.reinforced;
    });
  if (same) return;
  const court = records.find((r) => r.state === "fast" && EPITHETS[r.id].circle === "hovet");
  const courtText = court ? EPITHETS[court.id].text[g.gender] : null;
  const lost = events
    .filter((e) => e.kind === "blekt" || e.kind === "forlorat" || e.kind === "borta")
    .map((e) => e.text)
    .find((t) => t === g.personaEpithet);
  await db.rpc("epithet_save", {
    p_character: characterId,
    p_records: records.map((r) => ({
      id: r.id,
      state: r.state,
      since: dateOf(r.since),
      reinforced: dateOf(r.reinforced),
    })),
    p_events: events.map((e) => ({ kind: e.kind, epithet: e.id, text: epithetNotice(e) })),
    p_persona_epithet: courtText && courtText !== g.personaEpithet ? courtText : null,
    p_clear_epithet: lost ?? null,
  });
}

/** Det rollen fortfarande tror på prövas mot det hon har gjort sedan senast (overtygelser.ts). */
async function convictionsWork(db: SupabaseClient, characterId: string, g: Ground): Promise<void> {
  const { data: c } = await db
    .from("character")
    .select("convictions, tie_name")
    .eq("id", characterId)
    .single();
  const raw = ((c as { convictions?: unknown } | null)?.convictions ?? []) as {
    key: string;
    state: Conviction["state"];
    checked?: string;
  }[];
  if (!Array.isArray(raw) || raw.length === 0) return;
  const tieName = (c as { tie_name?: string | null } | null)?.tie_name ?? null;
  const before: Conviction[] = raw.map((x) => ({
    key: x.key,
    state: x.state,
    checked: x.checked ? nightOf(x.checked) : g.now - 1,
  }));
  const step = convictionStep(before, g.log, g.now, (t) =>
    t.replaceAll("{band}", tieName ?? "den du älskar"),
  );
  const same = step.events.length === 0 && step.convictions.every((x, i) => x.state === before[i]!.state);
  if (same && raw.every((x) => x.checked === dateOf(g.now))) return;
  await db.rpc("convictions_save", {
    p_character: characterId,
    p_convictions: step.convictions.map((x) => ({ key: x.key, state: x.state, checked: dateOf(x.checked) })),
    p_events: step.events.map((e) => ({ key: e.key, kind: e.kind, text: e.text })),
    p_willpower: step.willpower,
  });
}

/** Rollens statusar som id:n för berättelserna: `utfryst:<krets>` och `favorit:<namn>` där det gäller. */
export async function statusIdsOf(db: SupabaseClient, characterId: string): Promise<string[]> {
  const g = await ground(db, characterId);
  return statuses({
    now: g.now,
    log: g.log,
    standing: g.standing,
    markers: g.markers,
    debts: g.debts,
    clan: g.clan,
  }).map((s) =>
    s.id === "utfryst"
      ? `utfryst:${CIRCLES.find((c) => s.about === CIRCLE_LABEL[c].toLowerCase()) ?? "hovet"}`
      : s.id === "favorit" && s.about
        ? `favorit:${s.about.replace(/^hos /, "")}`
        : s.id,
  );
}

/**
 * Det inre livet: det rollen har gjort mot människor de senaste nätterna, med hur många nätter sedan, och hur ofta
 * hon har gjort varje sorts handling. Nätterna läses ur handlingsloggen, som skrivs i samma steg som följden.
 */
export async function innerTracesOf(
  db: SupabaseClient,
  characterId: string,
): Promise<{
  traces: { person: string; kind: string; place: string; note: string; nightsAgo: number }[];
  deedCounts: Record<string, number>;
}> {
  const [{ data: today }, { data: traces }, { data: deeds }] = await Promise.all([
    db.rpc("character_date", { p_character: characterId }),
    db
      .from("person_trace")
      .select("person, kind, place, note, created_at")
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(10),
    db
      .from("deed_log")
      .select("deed, night, created_at")
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(400),
  ]);
  const now = nightOf(String(today ?? new Date().toISOString().slice(0, 10)));
  const log = (deeds ?? []) as { deed: string; night: string; created_at: string }[];
  const deedCounts: Record<string, number> = {};
  for (const d of log) deedCounts[d.deed] = (deedCounts[d.deed] ?? 0) + 1;
  const out = [];
  for (const t of (traces ?? []) as {
    person: string;
    kind: string;
    place: string;
    note: string;
    created_at: string;
  }[]) {
    const at = Date.parse(t.created_at);
    const match = log.find((d) => Math.abs(Date.parse(d.created_at) - at) < 5000);
    if (!match) continue;
    out.push({
      person: t.person,
      kind: t.kind,
      place: t.place,
      note: t.note,
      nightsAgo: now - nightOf(match.night),
    });
  }
  return { traces: out.filter((t) => t.nightsAgo <= 7), deedCounts };
}

/**
 * Sidan Det inre livet: hungern just nu, det rollen tror på och hur det står till med det, vad som har hänt
 * människor nyligen, och minnena (människolivet och det som dröjer sig kvar). Allt är rollens eget.
 */
export async function innerOf(db: SupabaseClient, characterId: string) {
  const [{ data: sh }, { data: c }, { data: ins }, { traces }] = await Promise.all([
    db.from("character_sheet").select("blood_cur, humanity").eq("character_id", characterId).single(),
    db
      .from("character")
      .select("convictions, true_generation, temp_generation")
      .eq("id", characterId)
      .single(),
    db
      .from("insight")
      .select("key, title, text, created_at")
      .eq("character_id", characterId)
      .order("created_at", { ascending: false })
      .limit(200),
    innerTracesOf(db, characterId),
  ]);
  const gen = Number(c?.temp_generation ?? c?.true_generation ?? 13);
  const hunger = hungerStage(Number(sh?.blood_cur ?? 0), generationLimits(gen).maxBlood);
  const humanity = Number(sh?.humanity ?? 7);
  const memories = ((ins ?? []) as { key: string; title: string; text: string }[]).filter(
    (i) => i.key.startsWith("s0.") || i.key.startsWith("reflektion.") || i.key.startsWith("minne."),
  );
  return {
    hunger: { name: hunger.name, does: hunger.does, level: hunger.level },
    humanity: humanityTier(humanity),
    convictions: ((c?.convictions ?? []) as unknown as Conviction[]).map((x) => ({
      key: x.key,
      state: x.state,
      text: convictionLine(x),
    })),
    traces: traces.map((t) => ({ person: t.person, note: t.note, nightsAgo: t.nightsAgo })),
    memories: memories.map((m) => ({ key: m.key, title: m.title, text: m.text })),
  };
}
