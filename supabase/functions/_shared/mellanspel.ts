// Giovannikrönikan, mellanspelen (G8, G10). Två vägar in i en senare del:
//   carryToNextPart: rollen som spelat förra delen till slut förs över tidshoppet (222 år till del II, 182 till
//     del III). Svaren, köpen och flyttarna prövas här mot regelmotorn; klienten bestämmer inget själv. Databasen
//     kopierar rollen (carry_character) och pensionerar den gamla raden.
//   createInPart: en ny rollperson i del II eller III, i någon av de tretton klanerna, med delens fripoäng och arv.
// Rollen vaknar där mellanspelet, eller hennes svar, säger: i Rom hos Grundarna, hos Justitiarien i Paris eller hos
// Lady Astor i London.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2.47.10";
import {
  ageTierOf,
  applyInterlude,
  arrivalOf,
  checkInterludeAnswers,
  type ClanId,
  DEFAULT_CREATION_RULES,
  type Estate,
  grantPoints,
  type Interlude,
  type PointMove,
  type FreebiePurchase,
  quickstart,
  type SheetPoints,
  validateCreation,
} from "../../../packages/rules-engine/src/index.ts";
import { INTERLUDES, NEW_IN_PART, NEXT_PART, PART_ROMAN } from "../../../packages/content/src/index.ts";
import { json, problem, UUID_RE } from "./http.ts";
import { dbError } from "./supabase.ts";

const KINDS = ["attribute", "ability", "discipline", "background", "virtue", "humanity", "willpower"];

function purchasesOf(x: unknown): FreebiePurchase[] {
  if (!Array.isArray(x)) return [];
  return x.slice(0, 60).flatMap((p) => {
    if (!p || typeof p !== "object") return [];
    const o = p as Record<string, unknown>;
    if (typeof o.kind !== "string" || !KINDS.includes(o.kind) || typeof o.dots !== "number") return [];
    return [
      {
        kind: o.kind as FreebiePurchase["kind"],
        key: typeof o.key === "string" ? o.key : undefined,
        dots: o.dots,
      },
    ];
  });
}

function movesOf(x: unknown): PointMove[] {
  if (!Array.isArray(x)) return [];
  return x.slice(0, 20).flatMap((m) => {
    if (!m || typeof m !== "object") return [];
    const o = m as Record<string, unknown>;
    if (
      (o.kind !== "ability" && o.kind !== "background") ||
      typeof o.from !== "string" ||
      typeof o.to !== "string"
    )
      return [];
    if (typeof o.dots !== "number") return [];
    return [{ kind: o.kind, from: o.from, to: o.to, dots: o.dots }];
  });
}

function answersOf(x: unknown): Record<string, string> {
  if (!x || typeof x !== "object") return {};
  return Object.fromEntries(
    Object.entries(x as Record<string, unknown>)
      .filter(([, v]) => typeof v === "string")
      .slice(0, 20),
  ) as Record<string, string>;
}

async function newChronicle(db: SupabaseClient, template: string, era: string): Promise<string | Response> {
  const { data: chronicleId, error } = await db.rpc("chronicle_for_new_character", { p_template: template });
  if (error || !chronicleId) return problem("INTERNAL", "Krönikan finns inte.");
  const { data: ch } = await db
    .from("chronicle")
    .select("era")
    .eq("id", chronicleId as string)
    .single();
  if (ch?.era !== era)
    return problem(
      "DENIED",
      "Giovannikrönikan går bara att spela i en egen krönika, inte i den delade staden.",
    );
  return chronicleId as string;
}

async function summon(db: SupabaseClient, id: string, chronicleId: string, place: string, note: string) {
  const { data: target } = await db
    .from("place")
    .select("id")
    .eq("chronicle_id", chronicleId)
    .eq("slug", place)
    .single();
  if (target)
    await db.rpc("move_character", {
      p_character: id,
      p_place: target.id,
      p_reason: "summoned",
      p_note: note,
    });
  await db.rpc("touch_night", { p_character: id });
}

async function writeLegacy(db: SupabaseClient, accountId: string, id: string, keys: readonly string[]) {
  const rows = [...new Set(keys)].map((key) => ({ account_id: accountId, character_id: id, key }));
  if (rows.length)
    await db.from("legacy_key").upsert(rows, { onConflict: "character_id,key", ignoreDuplicates: true });
}

/** Rollen från förra delen förs över till nästa. */
export async function carryToNextPart(
  db: SupabaseClient,
  accountId: string,
  input: Record<string, unknown>,
): Promise<Response> {
  const from = typeof input.from === "string" && UUID_RE.test(input.from) ? input.from : null;
  if (!from) return problem("BAD_REQUEST", "Vilken rollperson ska gå vidare?", { field: "interlude.from" });
  const { data: old } = await db
    .from("character")
    .select("id, account_id, status, kind, true_clan, languages, chronicle:chronicle_id (era)")
    .eq("id", from)
    .single();
  if (!old || old.account_id !== accountId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const era = (old.chronicle as unknown as { era: string } | null)?.era;
  const next = era ? (NEXT_PART[era] ?? null) : null;
  const interlude: Interlude | undefined = next ? INTERLUDES[next] : undefined;
  if (!interlude) return problem("DENIED", "Det finns ingen nästa del för den här rollpersonen än.");
  if (old.status !== "active" || old.kind !== "vampire")
    return problem("DENIED", "Bara en vampyr som lever kan gå vidare till nästa del.");
  const { data: done } = await db
    .from("legacy_key")
    .select("id")
    .eq("character_id", from)
    .eq("key", `giovanni-${interlude.from}:del-${PART_ROMAN[interlude.from]}-slut`)
    .not("sealed_at", "is", null)
    .maybeSingle();
  if (!done)
    return problem(
      "DENIED",
      `Del ${PART_ROMAN[interlude.from]!.toUpperCase()} är inte slut för den här rollpersonen.`,
    );

  const { data: legacyRaw } = await db.rpc("legacy_for", { p_character: from });
  const legacy = (legacyRaw as string[] | null) ?? [];
  const answers = checkInterludeAnswers(interlude, answersOf(input.answers), legacy);
  if (!answers.ok) return problem("BAD_REQUEST", answers.error ?? "Svara på frågorna.");

  const { data: row } = await db
    .from("character_sheet")
    .select("attributes, abilities, disciplines, backgrounds, virtues, humanity, willpower_perm")
    .eq("character_id", from)
    .single();
  if (!row) return problem("INTERNAL", "Rollformuläret saknas.");
  const clan = old.true_clan as ClanId;
  const rules = { freebies: interlude.freebies, moveLimit: interlude.moveLimit, era: interlude.era, clan };
  const base: SheetPoints = {
    attributes: row.attributes ?? {},
    abilities: row.abilities ?? {},
    disciplines: row.disciplines ?? {},
    backgrounds: row.backgrounds ?? {},
    virtues: row.virtues ?? {},
    humanity: row.humanity,
    willpower: row.willpower_perm,
  };
  const granted = grantPoints(
    base,
    answers.chosen.flatMap((o) => o.grants ?? []),
    rules,
  );
  const result = applyInterlude(granted, purchasesOf(input.purchases), movesOf(input.moves), rules);
  if (!result.ok) return problem("BAD_REQUEST", result.issues.join(" "));

  const languages = [
    ...new Set([
      ...((old.languages as string[] | null) ?? []),
      ...answers.chosen.flatMap((o) => o.languages ?? []),
    ]),
  ].slice(0, 12);
  const chronicleId = await newChronicle(db, interlude.template, interlude.era);
  if (chronicleId instanceof Response) return chronicleId;
  const { data: id, error } = await db.rpc("carry_character", {
    p_old: from,
    p_chronicle: chronicleId,
    p_sheet: result.sheet,
    p_age_tier: ageTierOf(interlude),
    p_languages: languages,
    p_years: interlude.years,
  });
  if (error) return dbError(error);
  await writeLegacy(
    db,
    accountId,
    id as string,
    answers.chosen.flatMap((o) => o.legacy ?? []),
  );
  await summon(db, id as string, chronicleId, arrivalOf(interlude, answers.chosen), interlude.outro);
  return json({ id, spent: result.spent, moved: result.moved }, 201);
}

const START_CONCEPT: Record<Estate, string> = {
  adel: "arvtagaren",
  borgare: "journalisten",
  prast: "lakarstudenten",
  bonde: "hamnarbetaren",
};

/** En ny rollperson i en senare del. */
export async function createInPart(
  db: SupabaseClient,
  accountId: string,
  input: Record<string, unknown>,
  gender: string | null,
  limits: Record<string, string>,
  guest: boolean,
): Promise<Response> {
  const entry = typeof input.part === "number" ? NEW_IN_PART[input.part] : undefined;
  if (!entry) return problem("BAD_REQUEST", "Den delen går inte att börja i.", { field: "giovanni.part" });
  const NEW = entry.interlude;
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 60)
    return problem("BAD_REQUEST", "Namnet ska vara 2–60 tecken.", { field: "giovanni.name" });
  if (guest && ![...entry.names.kvinna, ...entry.names.man].includes(name))
    return problem("BAD_REQUEST", "Välj ett av namnen.", { field: "giovanni.name" });
  const clan = typeof input.clan === "string" ? input.clan : "";
  if (!(entry.clans as readonly string[]).includes(clan))
    return problem("BAD_REQUEST", "Välj en av de tretton klanerna.", { field: "giovanni.clan" });
  const estate =
    (["adel", "borgare", "prast", "bonde"] as const).find((e) => e === input.estate) ?? "borgare";
  const answers = checkInterludeAnswers(NEW, answersOf(input.answers), []);
  if (!answers.ok) return problem("BAD_REQUEST", answers.error ?? "Svara på frågorna.");

  const draft = quickstart(START_CONCEPT[estate], clan as ClanId, NEW.era);
  const report = validateCreation(draft, {
    ...DEFAULT_CREATION_RULES,
    openClans: [clan as ClanId],
    era: NEW.era,
  });
  if (!report.valid) return problem("INTERNAL", "Rollen gick inte att bygga.");
  const rules = {
    // Skaparens femton fripoäng som snabbstarten inte använde, och delens egna.
    freebies: NEW.freebies + Math.max(0, report.freebies.available - report.freebies.spent),
    moveLimit: 0,
    era: NEW.era,
    clan: clan as ClanId,
  };
  const base: SheetPoints = {
    attributes: { ...draft.attributes },
    abilities: Object.fromEntries(Object.entries(draft.abilities).map(([k, v]) => [k, v ?? 0])),
    disciplines: Object.fromEntries(Object.entries(draft.disciplines).map(([k, v]) => [k, v ?? 0])),
    backgrounds: Object.fromEntries(Object.entries(draft.backgrounds).map(([k, v]) => [k, v ?? 0])),
    virtues: { ...draft.virtues },
    humanity: report.derived.humanity,
    willpower: report.derived.willpower,
  };
  const granted = grantPoints(
    base,
    answers.chosen.flatMap((o) => o.grants ?? []),
    rules,
  );
  const result = applyInterlude(granted, purchasesOf(input.purchases), [], rules);
  if (!result.ok) return problem("BAD_REQUEST", result.issues.join(" "));

  const chronicleId = await newChronicle(db, NEW.template, NEW.era);
  if (chronicleId instanceof Response) return chronicleId;
  const { data: id, error } = await db.rpc("create_character", {
    p_account: accountId,
    p_chronicle: chronicleId,
    p_data: {
      ...draft,
      ...result.sheet,
      concept: null,
      derived: { ...report.derived, humanity: result.sheet.humanity, willpower: result.sheet.willpower },
      merits: [],
      flaws: [],
      st_required: report.stRequired,
      content_limits: limits,
      persona: {
        name,
        short_desc:
          gender === "man"
            ? "en främling med en kallelse han inte bett om"
            : "en främling med en kallelse hon inte bett om",
        appearance: "",
      },
    },
  });
  if (error) return dbError(error);
  const languages = [...new Set([entry.language, ...answers.chosen.flatMap((o) => o.languages ?? [])])];
  await db
    .from("character")
    .update({ languages, literate: estate !== "bonde", estate, gender, age_tier: ageTierOf(NEW) })
    .eq("id", id as string);
  await writeLegacy(
    db,
    accountId,
    id as string,
    answers.chosen.flatMap((o) => o.legacy ?? []),
  );
  await summon(db, id as string, chronicleId, arrivalOf(NEW, answers.chosen), NEW.outro);
  return json({ id, clan, spent: result.spent }, 201);
}
