// Rollpersoner.
//   POST /characters/validate  { draft }                       Kontrollera ett utkast (samma regler som klienten visar)
//   POST /characters           { draft, concept, persona, contentLimits, gender? }  Skapa rollpersonen
//   POST /characters           { seasonZero: { choices, name, tieName }, gender, contentLimits? }  Rollen ur Säsong noll
//   POST /characters           { giovanni: { answers, name, clan? }, gender, contentLimits? }  Giovannikrönikan, del I
//   POST /characters           { giovanni: { part: 2|3, clan, name, estate, answers, purchases }, gender }  Ny i del II eller III
//   POST /characters           { interlude: { from, answers, purchases, moves } }  Mellanspelet: rollen går vidare
//   POST /characters           { premade, gender, contentLimits? }  En av de fyra färdiga rollpersonerna (en gäst väljer bland
//                                                               dem; utan val blir det Mira)
//   POST /characters/restart   {}                               Börja om: rollpersonen avslutas (bara i en egen stad)
//   POST /characters/xp        { group, key }  Köp en punkt för XP (X-Character-Id)
//   POST /characters/alias     { name, shortDesc, description?, cover: "none"|"disguise"|"mask" }  Nytt alias
//   POST /characters/persona   { personaId|null }  Bär ett alias (null = det egna namnet)
//   POST /characters/knowledge { personaId, field, value, certainty }  Egen anteckning i kontaktboken
//   POST /characters/story     { official, trueStory }  Officiell och sann berättelse
//   POST /characters/consequence { level }          Konsekvensnivå 1–3. En sänkning gäller från nästa kapitel
//   POST /characters/ambition  { ambition, tieName, tieRelation }  Det rollen vill, och människan hon inte vill förlora
//   POST /characters/vows      { vows }  Det rollen aldrig skulle göra, högst tre. Ges en gång
//   POST /characters/heal      { levels }  Läk slag- och dödlig skada med blod, en nivå per blodpoäng
//   POST /characters/block     { personaId, block }  Blockera kontot bakom en persona (alla dess personas)
//   POST /characters/evidence/give { evidenceId, personaId }  Lämna ett bevis till någon man vet namnet på
//   POST /characters/evidence/offer { evidenceId, personaId, terms, hours }  Be någon förvara ett bevis
//   POST /characters/evidence/answer { offerId, answer, text }  accept, decline, counter eller withdraw
//   POST /characters/evidence/fallback { offerId }  Lämna beviset hos Nadja efter ett nej eller utan svar
//   POST /characters/evidence/betray { offerId, personaId }  Ge ett förvarat bevis till någon annan (svek)
//   POST /characters/requests/send { kind, personaId, text, hours }  Be någon gå i god (vouch) eller vittna (witness)
//   POST /characters/requests/answer { requestId, answer, text?, knowledgeKey? }  accept, decline, counter, withdraw
//   POST /characters/facts/share   { factId, personaId }      Berätta något man vet; mottagaren får lägre säkerhet
//   POST /characters/phone/contacts {}                        Telefonens kontakter: de man har mött, och vem som har mobil
//   POST /characters/phone/send   { npc, body, via? }        sms, samtal (call) eller brev (letter); svaret kommer i hens ton
//   POST /characters/rest          {}                         Gå till vila: natten tar slut (bara i en egen stad)
//   POST /characters/shadow        { personaId }              Skugga någon man känner igen. Två timmar, en gång per natt
//   POST /characters/people        {}                         Personakterna: relationens fyra sidor, mål, oro och
//                                                               bifigurens egen berättelse så långt rollen har kommit
//   POST /characters/haven/official { areaId|null, name }      Uppge ett tillhåll för hovet. null: sanningen igen
//   POST /characters/retainers/candidates {}                  Människor som kan börja arbeta för rollen
//   POST /characters/retainers/recruit { key, kind, approved } Tjänare (lön) eller ghoul (blod; godkänd eller hemlig)
//   POST /characters/retainers/assign  { id, task, target? }   Uppdrag för natten: spana, tjana, vakta, blod
//   POST /characters/retainers/feed    { id }                  Ge en ghoul blod
//   POST /characters/dossier/investigate { npc, method }       Ta reda på något om en bifigur: ask (1 h) eller shadow (2 h)
//   POST /characters/dossier/press  { npc, secret }           Pressa en bifigur med en hemlighet ur hens akt
//   POST /characters/dossier/sell   { npc, secret }           Sälj en hemlighet vidare
//   POST /characters/blackmail/send   { entryId, amountK, words }  Pressa någon med en uppgift man har
//   POST /characters/blackmail/answer { blackmailId, pay }          Betala, eller vägra
//   POST /characters/blackmail/reveal { blackmailId }               Sprid hemligheten efter ett nej eller när tiden gått
//   POST /characters/openings/answer  { openingId, text }     Svara på en öppning
//   POST /characters/openings/decline { openingId }           Tacka nej, utan att någon får veta det
//
// Regelmotorn validerar allt. Klienten bestämmer aldrig värden själv.
import {
  AMBITIONS,
  CLANS,
  TIE_RELATIONS,
  VOWS,
  cryptoRng,
  demandProblem,
  seedOf,
  textMessageReply,
  disguise,
  shadow,
  investigateNpc,
  clanStart,
  KNOWN_BEFORE,
  dossierTraitBonus,
  meets,
  personalize,
  EMPTY_WORLD,
  type StoryContext,
  type StoryWorld,
  premadeDraft,
  premadeFor,
  type Gender,
  retainerNight,
  RETAINER_TASKS,
  type RetainerTask,
  pressNpc,
  secretPrice,
  INVESTIGATE,
  type DossierField,
  type ShadowFact,
  type ShadowField,
  mask,
  generationLimits,
  isDenied,
  purchase,
  validateCreation,
  DEFAULT_CREATION_RULES,
  type ClanId,
  type CreationDraft,
  type TraitKind,
  s0Character,
  S0_START_CLANS,
  s0Run,
  CONCEPT_CONVICTIONS,
  type S0Character,
  freebiesAllowed,
  type CharacterKind,
} from "../../../packages/rules-engine/src/index.ts";
import {
  BONDS,
  CLAN_LORE,
  CLAN_LORE_GAMLA,
  FACTIONS,
  NPCS,
  personBySlug,
  bondLevel,
  newsForNight,
  dossierBySlug,
  arcFor,
  arcStage,
  ARC_STAGES,
  relWord,
  RECRUITS,
  NPC_MOVES,
  BAND_MOVES,
  seasonEpilogue,
  recruitByKey,
  retainerReport,
  recruitMemory,
  clanStep,
  clanStepGammal,
  factionLevel,
  absenceLine,
  storyById,
  npcTime,
  SEASON_ZERO,
} from "../../../packages/content/src/index.ts";
import { corsHeaders, json, problem, readJson, subpath, UUID_RE } from "../_shared/http.ts";
import { earnTraits, insightKeys } from "../_shared/fortjanat.ts";
import { innerOf, socialOf, socialWork } from "../_shared/rykte.ts";
import { keepersReact } from "../_shared/folket.ts";
import { toSheet, type CharacterRow, type SheetRow } from "../_shared/sheet.ts";
import { dbError, requireOwnCharacter, requireUser, serviceClient } from "../_shared/supabase.ts";
import { touchNight } from "../_shared/night.ts";
import { storyLock } from "../_shared/las.ts";
import { createGiovanni } from "../_shared/giovanni.ts";
import { carryToNextPart, createInPart } from "../_shared/mellanspel.ts";

const CONTENT_THEMES = [
  "compulsion",
  "blood_bond",
  "body_horror",
  "torture",
  "sexual",
  "harassment",
] as const;
const CONTENT_LEVELS = ["ok", "fade", "no"] as const;

function str(v: unknown, min: number, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length >= min && t.length <= max ? t : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return problem("BAD_REQUEST", "Bara POST.");
  const accountId = await requireUser(req);
  if (!accountId) return problem("UNAUTHENTICATED", "Logga in först.");
  const b = await readJson(req);
  if (b && subpath(req, "characters") === "/xp") return await buyXp(req, b);
  // Allt utom att skapa och kontrollera en rollperson görs som en rollperson (X-Character-Id). En fast lista här
  // glömdes en gång bort för nya vägar, så att de svarade "Utkast saknas": därför går allt annat vidare.
  if (b && !["/", "/validate"].includes(subpath(req, "characters")))
    return await personas(req, subpath(req, "characters"), b);
  // En gäst väljer en av de fyra färdiga rollpersonerna (Björn, 7 december); utan val blir det Mira. Den som väljer en
  // färdig rollperson får dess utkast och namn.
  const { data: acc } = await serviceClient().from("account").select("is_guest").eq("id", accountId).single();
  const guest = acc?.is_guest === true;
  const gender: Gender | null = b?.gender === "man" ? "man" : b?.gender === "kvinna" ? "kvinna" : null;
  const picked = typeof b?.premade === "string" ? premadeFor(b.premade) : undefined;
  const premade = guest ? (picked ?? premadeFor(GUEST_CLAN)) : picked;
  if (b && premade && subpath(req, "characters") === "/") {
    const g: Gender = gender ?? GUEST_GENDER;
    b.draft = premadeDraft(premade);
    b.concept = premade.concept;
    b.persona = { name: premade.name[g], shortDesc: premade.shortDesc[g], appearance: premade.appearance[g] };
    b.gender = g;
  }
  // Säsong noll: spelservern spelar upp valen igen och bygger rollen ur dem. Klienten bestämmer inget själv.
  let zero: S0Character | null = null;
  if (b && !guest && typeof b.seasonZero === "object" && b.seasonZero && subpath(req, "characters") === "/") {
    const z = b.seasonZero as Record<string, unknown>;
    const choices = Array.isArray(z.choices)
      ? z.choices.filter((x): x is string => typeof x === "string")
      : [];
    const inputs = { name: str(z.name, 2, 60) ?? "", tieName: str(z.tieName, 2, 40) ?? "" };
    if (!inputs.name)
      return problem("BAD_REQUEST", "Namnet ska vara 2–60 tecken.", { field: "seasonZero.name" });
    if (!inputs.tieName)
      return problem("BAD_REQUEST", "Skriv namnet på den du bryr dig om.", { field: "seasonZero.tieName" });
    // Skaparna för klanerna som har kommit till staden (säsong II öppnar dem en i taget).
    const { data: open } = await serviceClient().rpc("open_clans");
    const clans = ((open as string[] | null) ?? S0_START_CLANS).filter((c): c is ClanId => c in CLANS);
    const run = s0Run(SEASON_ZERO, choices.slice(0, 60), { ...inputs, clans });
    if (run.error || !run.done) return problem("BAD_REQUEST", "Säsong noll är inte färdigspelad.");
    zero = s0Character(SEASON_ZERO, run.state, { ...inputs, clans });
    const g: Gender = gender ?? "kvinna";
    const look = premadeFor(zero.draft.clan);
    b.draft = zero.draft;
    b.concept = zero.concept;
    b.gender = g;
    b.persona = {
      name: inputs.name,
      shortDesc: look?.shortDesc[g] ?? "en främling i staden",
      appearance: look?.appearance[g] ?? "",
    };
    b.zeroInputs = { ...inputs, choices };
  }
  // Giovannikrönikan, del I (G4): förberättelsen i stället för ett utkast. Rollen börjar som människa i en egen krönika.
  // Gäster får spela Giovannikrönikan också, med ett namn ur listan.
  if (b && typeof b.giovanni === "object" && b.giovanni && subpath(req, "characters") === "/") {
    const lim: Record<string, string> = {};
    const raw = (b.contentLimits ?? {}) as Record<string, unknown>;
    for (const t of CONTENT_THEMES) {
      const v = raw[t];
      lim[t] = typeof v === "string" && (CONTENT_LEVELS as readonly string[]).includes(v) ? v : "fade";
    }
    const g = b.giovanni as Record<string, unknown>;
    // Del II med en ny rollperson (G8): någon av de tretton klanerna, med 25 extra fripoäng.
    if (g.part === 2 || g.part === 3 || g.part === 4)
      return await createInPart(serviceClient(), accountId, g, gender, lim, guest);
    return await createGiovanni(serviceClient(), accountId, g, gender, lim, guest);
  }
  // Mellanspelet (G8): rollen som spelat en del till slut går vidare till nästa.
  if (b && typeof b.interlude === "object" && b.interlude && subpath(req, "characters") === "/")
    return await carryToNextPart(serviceClient(), accountId, b.interlude as Record<string, unknown>);
  if (!b || typeof b.draft !== "object" || b.draft === null) return problem("BAD_REQUEST", "Utkast saknas.");
  const draft = b.draft as CreationDraft;

  // Klanerna som går att välja just nu står på krönikan (säsong II öppnar en i taget).
  const { data: openClans } = await serviceClient().rpc("open_clans");
  let report;
  try {
    report = validateCreation(draft, {
      ...DEFAULT_CREATION_RULES,
      openClans: (openClans as string[] | null) ?? undefined,
    });
  } catch {
    return problem("BAD_REQUEST", "Utkastet går inte att läsa.");
  }
  const path = subpath(req, "characters");
  if (path === "/validate") return json(report);
  if (path !== "/") return problem("NOT_FOUND", "Okänd väg.");
  if (!report.valid) return problem("DENIED", "Rollpersonen är inte klar.", { issues: report.issues });

  const p = (b.persona ?? {}) as Record<string, unknown>;
  const name = str(p.name, 2, 60);
  const shortDesc = str(p.shortDesc, 3, 140);
  const appearance = str(p.appearance ?? "", 0, 1000) ?? "";
  if (!name) return problem("BAD_REQUEST", "Namnet ska vara 2–60 tecken.", { field: "persona.name" });
  if (!shortDesc)
    return problem("BAD_REQUEST", "Skriv en kort beskrivning som andra ser innan de vet ditt namn.", {
      field: "persona.shortDesc",
    });

  const limits: Record<string, string> = {};
  const rawLimits = (b.contentLimits ?? {}) as Record<string, unknown>;
  for (const t of CONTENT_THEMES) {
    const v = rawLimits[t];
    limits[t] = typeof v === "string" && (CONTENT_LEVELS as readonly string[]).includes(v) ? v : "fade";
  }

  const db = serviceClient();
  // I enspelarläget får varje ny rollperson en egen stad, byggd ur startdatan.
  const { data: chronicleId, error: worldError } = await db.rpc("chronicle_for_new_character");
  if (worldError || !chronicleId) return problem("INTERNAL", "Staden finns inte.");
  const chronicle = { id: chronicleId as string };

  const data = {
    ...draft,
    concept: typeof b.concept === "string" ? b.concept.slice(0, 40) : null,
    derived: report.derived,
    merits: draft.merits ?? [],
    flaws: draft.flaws ?? [],
    st_required: report.stRequired,
    content_limits: limits,
    persona: { name, short_desc: shortDesc, appearance },
  };
  const { data: id, error } = await db.rpc("create_character", {
    p_account: accountId,
    p_chronicle: chronicle.id,
    p_data: data,
  });
  if (error) return dbError(error);
  // Klanens försprång: vem som redan känner rollen, vad hon vet och vad hon vet om några i staden.
  const start = clanStart(draft.clan);
  await db.rpc("start_character", {
    p_character: id,
    p_gender: (b.gender as string | undefined) ?? gender,
    // Den som kände rollen innan minns det: hon hälsar som en gammal bekant (fjärde omtestet).
    p_knows: start.knows.map((k) => ({ ...k, mark: KNOWN_BEFORE })),
    p_facts: start.facts,
    p_dossier: start.dossier.map((d) => {
      const akt = dossierBySlug(d.npc);
      const body =
        d.field === "home"
          ? akt?.home.text
          : d.field === "routine"
            ? akt?.routine
            : d.field === "income"
              ? akt?.income
              : akt?.hunts?.text;
      return { npc: d.npc, field: d.field, body: body ?? "" };
    }),
  });
  // Det rollen fortfarande tror på: ur Säsong noll, annars ur konceptet.
  const today = new Date().toISOString().slice(0, 10);
  const convictionKeys = zero
    ? zero.convictions.map((c) => c.key)
    : [...(CONCEPT_CONVICTIONS[typeof b.concept === "string" ? b.concept : ""] ?? [])];
  const update: Record<string, unknown> = {
    convictions: convictionKeys.map((key) => ({ key, state: "lever", checked: today })),
  };
  if (zero) {
    const zi = b.zeroInputs as { name: string; tieName: string; choices: string[] };
    update.origin = {
      sire: zero.sire,
      reason: zero.reason,
      choices: zi.choices,
    };
    if (zero.ambition || zero.tie)
      await db.rpc("choose_ambition", {
        p_character: id,
        p_ambition: zero.ambition ?? "sanningen",
        p_tie_name: zero.tie ? zi.tieName : null,
        p_tie_relation: zero.tie?.relation ?? null,
      });
    if (zero.tie) update.tie_state = zero.tie.state;
  }
  await db.from("character").update(update).eq("id", id);
  // Det rollen bär med sig från Säsong noll: minnen, skaparen, skälet och de första nätternas pris.
  if (zero) {
    const effects = [
      ...zero.memories.map((m) => ({ type: "insight", key: m.key, title: m.title, text: m.text })),
      {
        type: "insight",
        key: "s0.skaparen",
        title: `Din skapare: ${zero.sire.name}`,
        text: zero.sire.who,
      },
      ...(zero.reason
        ? [{ type: "insight", key: "s0.varfor-nu", title: zero.reason.title, text: zero.reason.text }]
        : []),
      ...(zero.humanity < 0
        ? [{ type: "humanity", amount: zero.humanity, reason: "De första nätterna som vampyr." }]
        : []),
    ];
    const { error: e2 } = await db.rpc("apply_story_effects", {
      p_character: id,
      p_effects: effects,
      p_area_slug: null,
      p_blood_max: generationLimits(13).maxBlood,
      p_title: "Säsong noll",
      p_source: "sasong-noll",
    });
    if (e2) console.error("sasong-noll", e2);
  }
  // Startresurs för en färdig rollperson: någon hon kände innan, som redan arbetar för henne.
  const helper = premade ? recruitByKey(premade.retainer) : undefined;
  if (helper)
    await db.rpc("retainer_start", {
      p_character: id,
      p_key: helper.key,
      p_name: helper.name,
      p_who: helper.who,
      p_skills: helper.skills,
    });
  return json({ id }, 201);
});

/** Gästens rollperson när hon inte har valt någon: Mira Lind. */
const GUEST_CLAN = "toreador";
const GUEST_GENDER: Gender = "kvinna";

const GROUPS = ["attributes", "abilities", "disciplines", "virtues", "humanity", "willpower"] as const;
type Group = (typeof GROUPS)[number];

async function buyXp(req: Request, b: Record<string, unknown>): Promise<Response> {
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const group = b.group as Group;
  const key = typeof b.key === "string" ? b.key : group;
  if (!GROUPS.includes(group)) return problem("BAD_REQUEST", "Okänd grupp.");
  const db = serviceClient();
  const [{ data: c }, { data: s }] = await Promise.all([
    db
      .from("character")
      .select(
        "true_clan, true_generation, temp_generation, kind, disciplines_locked, chronicle:chronicle_id(era)",
      )
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
  ]);
  if (!c || !s) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  // En människa kan inte köpa vampyrens egenskaper förrän hon är förvandlad (T56).
  if (!freebiesAllowed(c.kind as CharacterKind))
    return problem("DENIED", "Du är fortfarande människa. Det här kommer först efter förvandlingen.", {
      reason: "MORTAL",
    });
  // Låsta discipliner går inte att höja heller (T57).
  if (group === "disciplines" && c.disciplines_locked)
    return problem("DENIED", "Du vet ännu inte vad ditt blod kan. Någon måste visa dig först.", {
      reason: "DISCIPLINES_LOCKED",
    });
  // Giovannikrönikan (planen 14 december): rollen lär sig när hon vilar, mellan berättelserna, aldrig mitt i en
  // scen. Något hon saknar helt kräver en lärare i fiktionen (arvsnyckeln larare:<grupp>.<nyckel>).
  const era = (c.chronicle as unknown as { era: string | null } | null)?.era ?? "nutid";
  const chronicle = era !== "nutid";
  let teacher = false;
  if (chronicle) {
    const [{ data: running }, { data: legacy }] = await Promise.all([
      db.from("story_run").select("id").eq("character_id", characterId).eq("status", "active").limit(1),
      db.rpc("legacy_for", { p_character: characterId }),
    ]);
    if ((running ?? []).length > 0)
      return problem("DENIED", "Du lär dig nytt när du vilar, mellan berättelserna. Inte mitt i en scen.", {
        reason: "IN_SCENE",
      });
    teacher = ((legacy as string[] | null) ?? []).some((k) => k.endsWith(`:larare:${group}.${key}`));
  }
  const gen = c.true_generation ?? 13;
  const cap = generationLimits(gen).maxTrait;
  let current: number;
  let kind: TraitKind;
  let maxTrait = cap;
  switch (group) {
    case "attributes":
      current = Number(s.attributes?.[key] ?? NaN);
      kind = "attribute";
      if (key === "appearance" && c.true_clan === "nosferatu")
        return problem("DENIED", "Nosferatu har alltid Appearance 0.");
      break;
    case "abilities":
      current = Number(s.abilities?.[key] ?? 0);
      kind = "ability";
      break;
    case "disciplines": {
      current = Number(s.disciplines?.[key] ?? 0);
      const clan = CLANS[c.true_clan as ClanId];
      kind = clan?.disciplines.includes(key as never) ? "clanDiscipline" : "otherDiscipline";
      break;
    }
    case "virtues":
      current = Number(s.virtues?.[key] ?? NaN);
      kind = "virtue";
      maxTrait = 5;
      break;
    case "humanity":
      // Mänskligheten går inte att köpa tillbaka. Fallet är rollens (Björns beslut 6 december 2026).
      return problem("DENIED", "Mänskligheten går inte att köpa tillbaka.");
    case "willpower":
      current = s.willpower_perm;
      kind = "willpower";
      maxTrait = 10;
      break;
  }
  if (!Number.isInteger(current)) return problem("BAD_REQUEST", "Okänd egenskap.");
  // Ny Ability kräver ett lärandetillfälle i spelet: träning eller studier som nått tröskeln.
  let learned = false;
  if (current === 0 && group === "abilities") {
    const { data: met } = await db.rpc("learning_met", {
      p_character: characterId,
      p_ability: key,
      p_target: 1,
    });
    learned = met === true;
  }
  if (chronicle && current === 0 && (group === "abilities" || group === "disciplines")) learned = teacher;
  const p = purchase({
    kind,
    current,
    xpUnspent: s.xp_unspent,
    maxTrait,
    hasLearningRecord: learned,
    // I krönikan är läraren den som gav av sitt blod; utan lärare går en främmande disciplin inte att börja på.
    hasTastedDiscipline: chronicle && teacher,
  });
  if (isDenied(p)) return problem("DENIED", p.reason, { reason: p.code });
  const { data, error } = await db.rpc("buy_trait", {
    p_character: characterId,
    p_group: group,
    p_key: key,
    p_from: p.from,
    p_to: p.to,
    p_cost: p.cost,
  });
  if (error) return dbError(error);
  return json(data);
}

const FIELDS = [
  "namn",
  "klan",
  "sekt",
  "ämbete",
  "tillhåll",
  "sire",
  "generation",
  "väsen",
  "alias",
  "övrigt",
];

/** Personas och kontaktbok. Förklädnad och mask slås av regelmotorn; styrkan sparas som källdata. */
async function personas(req: Request, path: string, b: Record<string, unknown>): Promise<Response> {
  const characterId = await requireOwnCharacter(req);
  if (!characterId) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const db = serviceClient();
  if (path === "/persona") {
    const id = b.personaId === null ? null : b.personaId;
    if (id !== null && (typeof id !== "string" || !UUID_RE.test(id)))
      return problem("BAD_REQUEST", "Ogiltig persona.");
    const { data, error } = await db.rpc("switch_persona", { p_character: characterId, p_persona: id });
    if (error) return dbError(error);
    return json({ activePersonaId: data });
  }
  if (path === "/story") {
    const { error } = await db.rpc("set_character_story", {
      p_character: characterId,
      p_official: str(b.official, 0, 4000) ?? "",
      p_true: str(b.trueStory, 0, 8000) ?? "",
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/ambition") {
    if (typeof b.ambition !== "string" || !(b.ambition in AMBITIONS))
      return problem("BAD_REQUEST", "Välj en ambition.");
    const name = typeof b.tieName === "string" ? b.tieName.trim() : "";
    if (name && (name.length < 2 || name.length > 40))
      return problem("BAD_REQUEST", "Namnet ska vara 2–40 tecken.");
    if (name && (typeof b.tieRelation !== "string" || !(b.tieRelation in TIE_RELATIONS)))
      return problem("BAD_REQUEST", "Vad är hen för dig?");
    const { error } = await db.rpc("choose_ambition", {
      p_character: characterId,
      p_ambition: b.ambition,
      p_tie_name: name || null,
      p_tie_relation: name ? b.tieRelation : null,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/factions") return json(await factionsOf(db, characterId));
  if (path === "/social") return json(await socialOf(db, characterId));
  if (path === "/inner") return json(await innerOf(db, characterId));
  if (path === "/clans") return json(await clansOf(db, characterId));
  if (path === "/vows") {
    const vows = Array.isArray(b.vows) ? b.vows : [];
    if (vows.length > 3 || !vows.every((v) => typeof v === "string" && v in VOWS))
      return problem("BAD_REQUEST", "Välj högst tre löften.");
    const { error } = await db.rpc("choose_vows", { p_character: characterId, p_keys: vows });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/heal") {
    const levels = Number(b.levels);
    if (!Number.isInteger(levels) || levels < 1 || levels > 7)
      return problem("BAD_REQUEST", "Hur många nivåer?");
    const { data, error } = await db.rpc("heal_wounds", { p_character: characterId, p_levels: levels });
    if (error) return dbError(error);
    return json(data);
  }
  if (path === "/consequence") {
    const level = Number(b.level);
    if (![1, 2, 3].includes(level)) return problem("BAD_REQUEST", "Välj nivå 1, 2 eller 3.");
    const { data, error } = await db.rpc("set_consequence_level", {
      p_character: characterId,
      p_level: level,
    });
    if (error) return dbError(error);
    return json(data);
  }
  const isId = (x: unknown): x is string => typeof x === "string" && UUID_RE.test(x);
  if (path === "/evidence/give") {
    if (!isId(b.evidenceId) || !isId(b.personaId))
      return problem("BAD_REQUEST", "Vilket bevis, och till vem?");
    const { error } = await db.rpc("give_evidence", {
      p_character: characterId,
      p_evidence: b.evidenceId,
      p_persona: b.personaId,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/evidence/offer") {
    const terms = typeof b.terms === "string" ? b.terms.trim().slice(0, 300) : "";
    const hours = Number(b.hours);
    if (!isId(b.evidenceId) || !isId(b.personaId) || terms.length < 3 || !Number.isInteger(hours))
      return problem("BAD_REQUEST", "Vad, till vem, och vad lovar du?");
    const { data, error } = await db.rpc("offer_evidence", {
      p_character: characterId,
      p_evidence: b.evidenceId,
      p_persona: b.personaId,
      p_terms: terms,
      p_hours: Math.max(6, Math.min(48, hours)),
    });
    if (error?.code === "23505") return problem("CONFLICT", "Du har redan ett öppet erbjudande om det här.");
    if (error) return dbError(error);
    return json({ offerId: data }, 201);
  }
  if (path === "/evidence/answer") {
    const answer = String(b.answer);
    if (!isId(b.offerId) || !["accept", "decline", "counter", "withdraw"].includes(answer))
      return problem("BAD_REQUEST", "Vilket svar?");
    const { data, error } = await db.rpc("answer_offer", {
      p_character: characterId,
      p_offer: b.offerId,
      p_answer: answer,
      p_text: typeof b.text === "string" ? b.text.trim().slice(0, 300) : "",
    });
    if (error) return dbError(error);
    return json({ status: data });
  }
  if (path === "/evidence/fallback") {
    if (!isId(b.offerId)) return problem("BAD_REQUEST", "Vilket erbjudande?");
    const { error } = await db.rpc("offer_fallback", { p_character: characterId, p_offer: b.offerId });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/evidence/betray") {
    if (!isId(b.offerId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Vilket bevis, och till vem?");
    const { error } = await db.rpc("evidence_betray", {
      p_character: characterId,
      p_offer: b.offerId,
      p_persona: b.personaId,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/requests/send") {
    const hours = Number(b.hours);
    if (
      (b.kind !== "vouch" && b.kind !== "witness") ||
      !isId(b.personaId) ||
      typeof b.text !== "string" ||
      !Number.isInteger(hours)
    )
      return problem("BAD_REQUEST", "Vad ber du om, och vem?");
    const { data, error } = await db.rpc("request_send", {
      p_character: characterId,
      p_kind: b.kind,
      p_persona: b.personaId,
      p_text: b.text.trim().slice(0, 300),
      p_hours: hours,
    });
    if (error) return dbError(error);
    return json({ id: data });
  }
  if (path === "/requests/answer") {
    const answer = String(b.answer);
    if (!isId(b.requestId) || !["accept", "decline", "counter", "withdraw"].includes(answer))
      return problem("BAD_REQUEST", "Vilket svar?");
    const { data, error } = await db.rpc("request_answer", {
      p_character: characterId,
      p_request: b.requestId,
      p_answer: answer,
      p_text: typeof b.text === "string" ? b.text.trim().slice(0, 300) : "",
      p_knowledge: typeof b.knowledgeKey === "string" ? b.knowledgeKey.slice(0, 120) : null,
    });
    if (error) return dbError(error);
    return json({ status: data });
  }
  if (path === "/phone/contacts") {
    // De rollen har mött. Telefonen visar vem som går att skriva till och vem man får nå på annat sätt.
    const { data: met } = await db
      .from("npc_memory")
      .select("attitude, npc:npc_id (slug, name, short_desc)")
      .eq("character_id", characterId);
    return json(
      (met ?? []).flatMap((m) => {
        const n = m.npc as unknown as { slug: string; name: string; short_desc: string } | null;
        if (!n) return [];
        const p = personBySlug(n.slug);
        return [{ npc: n.slug, name: n.name, shortDesc: n.short_desc, phone: p?.phone ?? "ingen" }];
      }),
    );
  }
  if (path === "/phone/send") {
    const npc = typeof b.npc === "string" ? b.npc : "";
    const body = typeof b.body === "string" ? b.body.trim() : "";
    const via = b.via === "call" || b.via === "letter" ? b.via : "sms";
    if (!npc || body.length < 1 || body.length > 600)
      return problem("BAD_REQUEST", "Skriv något, högst 600 tecken.");
    const { data: c } = await db.from("character").select("chronicle_id").eq("id", characterId).single();
    const { data: n } = await db
      .from("npc")
      .select("id, name")
      .eq("chronicle_id", c?.chronicle_id ?? "")
      .eq("slug", npc)
      .maybeSingle();
    const { data: mem } = n
      ? await db
          .from("npc_memory")
          .select("attitude, marks")
          .eq("npc_id", n.id)
          .eq("character_id", characterId)
          .maybeSingle()
      : { data: null };
    const profile = personBySlug(npc);
    if (!n || !mem || !profile) return problem("NOT_FOUND", "Du har inte hens nummer.");
    const { data: gameDate } = await db.rpc("character_date", { p_character: characterId });
    const r = textMessageReply(
      profile,
      { attitude: Number(mem.attitude ?? 0), marks: (mem.marks as string[] | null) ?? [] },
      { said: body, gameDate: String(gameDate ?? ""), seed: seedOf(`${characterId}:${npc}:${body}`), via },
    );
    if (r.kind === "none") return problem("DENIED", r.why);
    const { error } = await db.rpc("phone_exchange", {
      p_character: characterId,
      p_npc_slug: npc,
      p_body: body,
      p_reply: r.kind === "text" ? r.text : null,
      p_via: via,
    });
    if (error) return dbError(error);
    await db.rpc("remember", {
      p_npc: n.id,
      p_character: characterId,
      p_delta: r.kind === "text" ? (r.delta ?? 0) : 0,
      p_mark: r.kind === "text" ? (r.mark ?? null) : null,
      p_note: `${via === "call" ? "Ringde" : via === "letter" ? "Skrev ett brev" : "Skrev"}: ”${body.slice(0, 80)}${body.length > 80 ? "…" : ""}”`,
    });
    return json({
      // Ett brev besvaras nästa natt.
      reply: r.kind === "text" && via !== "letter" ? r.text : null,
      read: r.kind === "read",
      later: via === "letter",
    });
  }
  if (path === "/restart") {
    const { error } = await db.rpc("retire_character", { p_character: characterId });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/rest") {
    // I en låst berättelse finns ingen vila (G4).
    const locked = await storyLock(db, characterId);
    if (locked) return locked;
    // Kapitlets sista natt sammanträder hovet. Den som inte har varit där får välja: gå dit, eller utebli och låta
    // hovet besluta utan henne (genomspelningarna 12 dec).
    const { data: pending } = await db.rpc("court_pending", { p_character: characterId });
    if (pending === true) {
      if (b.skipCourt !== true)
        return problem(
          "CONFLICT",
          "Hovet sammanträder i natt, innan kapitlet avräknas. Gå dit först, eller välj att utebli: då beslutar hovet utan dig, och det märks.",
          { court: true },
        );
      const { error: absent } = await db.rpc("court_absent", { p_character: characterId });
      if (absent) return dbError(absent);
    }
    const { data, error } = await db.rpc("rest", { p_character: characterId });
    if (error) return dbError(error);
    // Tjänarna har arbetat medan rollen sov, och människorna i staden har gjort sina egna drag.
    await retainersWork(db, characterId);
    await npcMoves(db, characterId);
    // Staden har pratat om det rollen gjort: epiteten viskas, fäster eller bleknar. Föreståndarna gör sitt vid
    // kapitelskiftet.
    await socialWork(db, characterId);
    // Det rollen har gjort kan ha gett henne en egenskap.
    const traits = await earnTraits(db, characterId);
    // Säsongens slut i en egen stad: när säsongens huvudfrågor är avgjorda och kapitlet tar slut stänger spelservern
    // säsongen, med en epilog ur det som hände, och nästa säsong börjar. Ingen spelledare behövs.
    const chapterDone = !!(data as { chapter_done?: boolean } | null)?.chapter_done;
    // Kapitlet utan dig: rörde rollen inte stadens huvudfråga under kapitlet får hon veta vad hovet gjorde med den
    // (fjärde omtestet). Före säsongens slut, så att beskedet gäller frågan som den stod.
    // Föreståndarna gör det deras läge säger: berättar mer, döljer, pratar, slutar eller anmäler.
    if (chapterDone) await keepersReact(db, characterId).catch((e) => console.error("keepers", e));
    // I en egen stad avgör fursten huvudfrågan när kapitlet tar slut, med det förslag som finns (Björn, 12 december).
    if (chapterDone)
      await db.rpc("solo_resolve_scenarios", { p_character: characterId }).then(({ error }) => {
        if (error) console.error("solo_resolve_scenarios", error);
      });
    if (chapterDone)
      await chapterWithoutYou(db, characterId).catch((e) => console.error("chapter_without_you", e));
    const season = chapterDone ? await closeSoloSeason(db, characterId) : null;
    // Den som har ett falskt tillhåll i protokollet kan bli påkommen: en natt på tio.
    const { data: h } = await db
      .from("haven")
      .select("area_id, official_area_id")
      .eq("character_id", characterId)
      .maybeSingle();
    if (h?.official_area_id && h.official_area_id !== h.area_id && cryptoRng().d10() === 1)
      await db.rpc("haven_lie_found", { p_character: characterId });
    // Tidningen har kommit ut när rollen vaknar: stadens vardag, vid sidan av följderna av det hon har gjort.
    const { data: c } = await db.from("character").select("chronicle_id").eq("id", characterId).single();
    if (c) {
      const { data: old } = await db.from("news_item").select("headline").eq("chronicle_id", c.chronicle_id);
      const date = String((data as { date?: string } | null)?.date ?? "");
      const items = newsForNight(
        [...date].reduce((a, ch) => a + ch.charCodeAt(0), 0),
        (old ?? []).map((o) => o.headline as string),
      );
      if (items.length)
        await db.rpc("publish_daily_news", {
          p_chronicle: c.chronicle_id,
          p_items: items.map((n) => ({ headline: n.headline, body: n.body, area: n.area ?? null })),
        });
    }
    // Den nya natten öppnas när rollen vaknar, så att nattens timmar syns direkt i stället för vid första
    // handlingen (omtestet 7 december, NG4). Ett fel här stoppar inte vilan; natten öppnas då vid nästa handling.
    await touchNight(db, characterId).catch((e) => console.error("touch_night", e));
    return json({ ...(data as Record<string, unknown>), traits, season });
  }
  if (path === "/shadow") {
    if (!isId(b.personaId)) return problem("BAD_REQUEST", "Vem skuggar du?");
    const [{ data: setup, error: e1 }, { data: c }, { data: sh }] = await Promise.all([
      db.rpc("shadow_setup", { p_character: characterId, p_persona: b.personaId }),
      db.from("character").select("*").eq("id", characterId).single(),
      db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    ]);
    if (e1) return dbError(e1);
    if (!c || !sh) return problem("NOT_FOUND", "Rollpersonen finns inte.");
    // Timmarna dras när skuggningen verkställs. Räcker natten inte svarar databasen NO_HOURS.
    const t = setup as { perception: number; alertness: number; facts: ShadowFact[]; known: ShadowField[] };
    const out = shadow(toSheet(c as CharacterRow, sh as SheetRow), t, t.known, cryptoRng());
    const { error: e2 } = await db.rpc("shadow_apply", {
      p_character: characterId,
      p_persona: b.personaId,
      p_learned: out.learned,
      p_noticed: out.noticed,
    });
    if (e2) return dbError(e2);
    // Bara det rollen såg går tillbaka. Rörelsens nyckel är en intern hänvisning och stannar här.
    return json({
      result: out.roll.result,
      dice: out.roll.dice,
      difficulty: out.roll.difficulty,
      learned: out.learned.map((f) => ({ field: f.field, value: f.value })),
      noticed: out.noticed,
    });
  }
  if (path === "/people") {
    const [{ data: mem }, { data: facts }, { data: runs }, { data: c }, { data: known }, { data: lore }] =
      await Promise.all([
        db
          .from("npc_memory")
          .select(
            "attitude, trust, respect, loyalty, marks, beliefs, history, looked_into, updated_at, npc:npc_id (id, slug, name, short_desc, kind)",
          )
          .eq("character_id", characterId)
          .order("updated_at", { ascending: false }),
        db
          .from("npc_dossier_fact")
          .select("npc_id, field, secret_key, body, value, gives, used, learned_at")
          .eq("character_id", characterId)
          .order("learned_at"),
        db.from("story_run").select("story_id").eq("character_id", characterId).eq("status", "done"),
        db.rpc("character_date", { p_character: characterId }),
        // Belägg för vampyrernas tid: bara rollens egna kunskaper och arkivfynd (Perspektiv och vampyrålder, 12 dec).
        db.from("knowledge_item").select("key, certainty, source_label").eq("character_id", characterId),
        db.from("lore_fragment").select("lore_id, title").eq("character_id", characterId),
      ]);
    const done = (runs ?? []).map((r) => r.story_id as string);
    const evidence = {
      knowledge: (known ?? []) as { key: string; certainty: string | null; source_label: string | null }[],
      lore: (lore ?? []) as { lore_id: string; title: string }[],
    };
    return json({
      people: (mem ?? []).map((m) => {
        const n = m.npc as unknown as {
          id: string;
          slug: string;
          name: string;
          short_desc: string;
          kind: string;
        };
        const f = (facts ?? []).filter((x) => x.npc_id === n.id);
        const arc = arcFor(n.slug);
        const rel = {
          attitude: Number(m.attitude),
          trust: Number(m.trust),
          respect: Number(m.respect),
          loyalty: Number(m.loyalty),
        };
        const stage = arcStage(
          {
            ...rel,
            marks: (m.marks as string[]) ?? [],
            beliefs: (m.beliefs as string[]) ?? [],
            facts: f.map((x) => ({ field: x.field as string, used: (x.used as string | null) ?? null })),
            storiesDone: done,
          },
          arc?.finale,
        );
        return {
          slug: n.slug,
          name: n.name,
          short_desc: n.short_desc,
          kind: n.kind,
          rel: Object.fromEntries(
            (Object.keys(rel) as (keyof typeof rel)[]).map((k) => [
              k,
              { value: rel[k], word: relWord(k, rel[k]) },
            ]),
          ),
          beliefs: m.beliefs,
          history: m.history,
          looked_into_tonight: m.looked_into != null && m.looked_into === c,
          facts: f.map((x) => ({
            field: x.field,
            key: x.secret_key || null,
            body: x.body,
            value: x.value,
            gives: x.gives,
            used: x.used,
          })),
          // Det officiella målet vet alla. Det personliga och oron når klienten först när rollen har kommit nära.
          official: arc?.official ?? null,
          personal: arc && stage >= 3 ? arc.personal : null,
          worry: arc && stage >= 2 && rel.trust >= 1 ? arc.worry : null,
          stage,
          stages: ARC_STAGES,
          arc: arc ? arc.arc.slice(0, stage) : [],
          // Klan, ålder och ämbete hålls isär: ålder i staden är hovets räkning, tiden visas bara med belägg.
          time: n.kind === "vampire" ? npcTime(n.slug, evidence) : null,
        };
      }),
    });
  }
  if (path === "/haven/official") {
    const area = b.areaId === null ? null : b.areaId;
    const name = area === null ? null : str(b.name, 2, 60);
    if ((area !== null && !isId(area)) || (area !== null && !name))
      return problem("BAD_REQUEST", "Var, och vad kallar du det?");
    const { error } = await db.rpc("haven_official", {
      p_character: characterId,
      p_area: area,
      p_name: name,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/retainers/candidates") {
    const [{ data }, flags] = await Promise.all([
      db.rpc("my_retainers", { p_character: characterId }),
      recruitFlags(db, characterId),
    ]);
    const mine = new Set(
      ((data ?? []) as { key: string; status: string }[])
        .filter((r) => r.status === "active")
        .map((r) => r.key),
    );
    return json({
      candidates: RECRUITS.filter((r) => !mine.has(r.key)).map((r) => ({
        key: r.key,
        name: r.name,
        who: r.who,
        place: r.place,
        skills: r.skills,
        wageK: r.wageK,
        // Samma person som i berättelserna: vad hen minns av rollen, och om hen vill (korrigeringsplanen 12 dec).
        memory: recruitMemory(r, flags)?.note ?? null,
        refuses: recruitMemory(r, flags)?.refuses ?? false,
      })),
    });
  }
  if (path === "/retainers/recruit") {
    const r = typeof b.key === "string" ? recruitByKey(b.key) : undefined;
    const kind = b.kind === "ghoul" ? "ghoul" : b.kind === "servant" ? "servant" : null;
    if (!r || !kind) return problem("BAD_REQUEST", "Vem, och som vad?");
    const memory = recruitMemory(r, await recruitFlags(db, characterId));
    if (memory?.refuses) return problem("DENIED", memory.note);
    const { data, error } = await db.rpc("retainer_recruit", {
      p_character: characterId,
      p_key: r.key,
      p_name: r.name,
      p_who: r.who,
      p_kind: kind,
      p_approved: b.approved === true,
      p_skills: r.skills,
      p_wage_k: r.wageK,
    });
    if (error) return dbError(error);
    return json({ id: data, yes: memory?.yes ?? r.yes });
  }
  if (path === "/retainers/assign") {
    const task = b.task === null ? null : (b.task as RetainerTask);
    if (!isId(b.id) || (task !== null && !(task in RETAINER_TASKS)))
      return problem("BAD_REQUEST", "Vilket uppdrag?");
    if (task === "spana" && !(typeof b.target === "string" && dossierBySlug(b.target)))
      return problem("BAD_REQUEST", "Vem ska hen spana på?");
    const { error } = await db.rpc("retainer_assign", {
      p_character: characterId,
      p_id: b.id,
      p_task: task,
      p_target: task === "spana" ? (b.target as string) : null,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/retainers/feed") {
    if (!isId(b.id)) return problem("BAD_REQUEST", "Vem?");
    const { error } = await db.rpc("retainer_feed", { p_character: characterId, p_id: b.id });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/dossier/investigate") {
    const d = typeof b.npc === "string" ? dossierBySlug(b.npc) : undefined;
    const method = b.method === "shadow" ? "shadow" : b.method === "ask" ? "ask" : null;
    if (!d || !method) return problem("BAD_REQUEST", "Vem, och hur?");
    const [{ data: k, error: e1 }, { data: c }, { data: sh }] = await Promise.all([
      db.rpc("dossier_known", { p_character: characterId, p_npc: d.slug }),
      db.from("character").select("*").eq("id", characterId).single(),
      db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    ]);
    if (e1) return dbError(e1);
    if (!c || !sh) return problem("NOT_FOUND", "Rollpersonen finns inte.");
    const known = k as {
      met: boolean;
      tonight: boolean;
      fields: DossierField[];
      secrets: Record<string, string>;
    };
    if (!known?.met) return problem("DENIED", "Du vet för lite om hen för att veta var du ska börja.");
    if (known.tonight)
      return problem("DENIED", "Du har redan tagit reda på något om hen i natt. Fler frågor skulle märkas.");
    const unknownSecret = d.secrets.find((x) => !(x.key in known.secrets));
    const available: DossierField[] = [
      "home",
      "routine",
      "income",
      ...(d.hunts ? (["hunts"] as const) : []),
      ...(unknownSecret ? (["secret"] as const) : []),
    ];
    const out = investigateNpc(
      toSheet(c as CharacterRow, sh as SheetRow),
      method,
      available,
      known.fields,
      cryptoRng(),
      dossierTraitBonus({ insights: await insightKeys(db, characterId) }, "investigate"),
    );
    const f = out.learned;
    const body =
      f === "home"
        ? d.home.text
        : f === "routine"
          ? d.routine
          : f === "income"
            ? d.income
            : f === "hunts"
              ? (d.hunts?.text ?? "")
              : f === "secret"
                ? (unknownSecret?.text ?? "")
                : null;
    const { error: e2 } = await db.rpc("dossier_learn", {
      p_character: characterId,
      p_npc: d.slug,
      p_hours: INVESTIGATE[method].hours,
      p_field: f,
      p_secret_key: f === "secret" ? (unknownSecret?.key ?? "") : "",
      p_body: body,
      p_value: f === "secret" ? (unknownSecret?.value ?? null) : null,
      p_gives: f === "secret" ? (unknownSecret?.gives ?? null) : null,
    });
    if (e2) return dbError(e2);
    return json({
      result: out.roll.result,
      dice: out.roll.dice,
      difficulty: out.roll.difficulty,
      learned: f ? { field: f, body } : null,
    });
  }
  if (path === "/dossier/press" || path === "/dossier/sell") {
    const d = typeof b.npc === "string" ? dossierBySlug(b.npc) : undefined;
    const secret = d?.secrets.find((x) => x.key === b.secret);
    if (!d || !secret) return problem("BAD_REQUEST", "Vilken hemlighet?");
    if (path === "/dossier/sell") {
      const { data, error } = await db.rpc("npc_sell_secret", {
        p_character: characterId,
        p_npc: d.slug,
        p_secret: secret.key,
        p_price_k: secretPrice(secret.value),
      });
      if (error) return dbError(error);
      return json({ priceK: secretPrice(secret.value), found: data === true });
    }
    const [{ data: c }, { data: sh }] = await Promise.all([
      db.from("character").select("*").eq("id", characterId).single(),
      db.from("character_sheet").select("*").eq("character_id", characterId).single(),
    ]);
    if (!c || !sh) return problem("NOT_FOUND", "Rollpersonen finns inte.");
    const out = pressNpc(
      toSheet(c as CharacterRow, sh as SheetRow),
      d,
      secret,
      cryptoRng(),
      clanStart((c as { true_clan?: string }).true_clan).dice.press +
        dossierTraitBonus({ insights: await insightKeys(db, characterId) }, "press"),
    );
    const { error } = await db.rpc("npc_press", {
      p_character: characterId,
      p_npc: d.slug,
      p_secret: secret.key,
      p_yields: out.yields,
      p_retaliates: out.retaliates,
      p_pays_k: out.pays,
      p_tells: out.yields && secret.gives === "berättar" && secret.tells ? secret.tells : null,
    });
    if (error) return dbError(error);
    return json({
      result: out.roll.result,
      dice: out.roll.dice,
      difficulty: out.roll.difficulty,
      yields: out.yields,
      retaliates: out.retaliates,
      gives: out.yields ? secret.gives : null,
      paysK: out.pays,
      tells: out.yields && secret.gives === "berättar" ? (secret.tells ?? null) : null,
    });
  }
  if (path === "/blackmail/send") {
    const amount = Number(b.amountK);
    const bad = demandProblem(amount);
    if (!isId(b.entryId) || typeof b.words !== "string" || bad)
      return problem("BAD_REQUEST", bad ?? "Vad vet du, vad kräver du och vad säger du?");
    const { data, error } = await db.rpc("blackmail_send", {
      p_character: characterId,
      p_entry: b.entryId,
      p_amount_k: amount,
      p_words: b.words.trim().slice(0, 600),
    });
    if (error) return dbError(error);
    return json({ id: data });
  }
  if (path === "/blackmail/answer") {
    if (!isId(b.blackmailId) || typeof b.pay !== "boolean") return problem("BAD_REQUEST", "Betalar du?");
    const { data, error } = await db.rpc("blackmail_answer", {
      p_character: characterId,
      p_id: b.blackmailId,
      p_pay: b.pay,
    });
    if (error) return dbError(error);
    return json({ status: data });
  }
  if (path === "/blackmail/reveal") {
    if (!isId(b.blackmailId)) return problem("BAD_REQUEST", "Vilken?");
    const { error } = await db.rpc("blackmail_reveal", { p_character: characterId, p_id: b.blackmailId });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/facts/share") {
    if (!isId(b.factId) || !isId(b.personaId)) return problem("BAD_REQUEST", "Vad, och till vem?");
    const { error } = await db.rpc("share_knowledge", {
      p_character: characterId,
      p_item: b.factId,
      p_persona: b.personaId,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/openings/answer") {
    const text = str(b.text, 2, 1000);
    if (!isId(b.openingId) || !text) return problem("BAD_REQUEST", "Skriv ett svar.");
    const { error } = await db.rpc("answer_opening", {
      p_character: characterId,
      p_opening: b.openingId,
      p_text: text,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/openings/decline") {
    if (!isId(b.openingId)) return problem("BAD_REQUEST", "Vilken öppning?");
    const { error } = await db.rpc("decline_opening", { p_character: characterId, p_opening: b.openingId });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/block") {
    if (typeof b.personaId !== "string" || !UUID_RE.test(b.personaId)) return problem("BAD_REQUEST", "Vem?");
    const { error } = await db.rpc("block_persona", {
      p_character: characterId,
      p_persona: b.personaId,
      p_block: b.block !== false,
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path === "/knowledge") {
    const value = str(b.value, 1, 200);
    if (
      typeof b.personaId !== "string" ||
      !UUID_RE.test(b.personaId) ||
      !value ||
      !FIELDS.includes(String(b.field))
    )
      return problem("BAD_REQUEST", "Ange vem, vad och värdet.");
    const { error } = await db.rpc("note_knowledge", {
      p_character: characterId,
      p_persona: b.personaId,
      p_field: b.field,
      p_value: value,
      p_certainty: b.certainty === "claimed" ? "claimed" : "suspicion",
    });
    if (error) return dbError(error);
    return json({ ok: true });
  }
  if (path !== "/alias") return problem("NOT_FOUND", "Okänd väg.");
  const name = str(b.name, 2, 60);
  const shortDesc = str(b.shortDesc, 3, 140);
  if (!name || !shortDesc) return problem("BAD_REQUEST", "Ge aliaset ett namn och en kort beskrivning.");
  const cover = b.cover === "disguise" || b.cover === "mask" ? b.cover : "none";
  const [{ data: c }, { data: s }] = await Promise.all([
    db
      .from("character")
      .select("id, kind, true_clan, true_generation, temp_generation, domitor_character_id")
      .eq("id", characterId)
      .single(),
    db.from("character_sheet").select("*").eq("character_id", characterId).single(),
  ]);
  if (!c || !s) return problem("NOT_FOUND", "Rollpersonen finns inte.");
  const sheet = toSheet(c as CharacterRow, s as SheetRow);
  let kind = "base";
  let strength = 0;
  let rollView: { dice: number[]; result: string } | null = null;
  if (cover !== "none") {
    const r = cover === "mask" ? mask(sheet, cryptoRng()) : disguise(sheet, c.true_clan ?? "", cryptoRng());
    if (!r)
      return problem(
        "DENIED",
        cover === "mask" ? "Det kräver Obfuscate 3." : "Ditt utseende går inte att dölja med vanliga medel.",
      );
    kind = cover === "mask" ? "obfuscate_mask" : "mundane_disguise";
    strength = r.strength;
    rollView = { dice: r.roll.dice, result: r.roll.result };
  }
  const { data, error } = await db.rpc("create_alias", {
    p_character: characterId,
    p_name: name,
    p_short_desc: shortDesc,
    p_description: str(b.description, 0, 1000) ?? "",
    p_kind: kind,
    p_strength: strength,
  });
  if (error) return dbError(error);
  // Hur väl förklädnaden sitter vet spelaren bara ungefär.
  const quality = cover === "none" ? null : strength === 0 ? "tunn" : strength <= 2 ? "god" : "mycket god";
  return json({ personaId: data, roll: rollView, quality }, 201);
}

type Db = ReturnType<typeof serviceClient>;

/** Det rollen vet: bifigurerna hon har mött och hennes kunskapsposter med säkerhet. */
/** Rollens satta flaggor, för vad kandidaterna minns av henne. */
async function recruitFlags(db: Db, characterId: string): Promise<Set<string>> {
  const { data } = await db
    .from("character_flag")
    .select("key")
    .eq("character_id", characterId)
    .eq("value", true);
  return new Set((data ?? []).map((f) => f.key as string));
}

async function knownOf(db: Db, characterId: string) {
  const [{ data: memories }, { data: items }] = await Promise.all([
    db.from("npc_memory").select("npc:npc_id (slug)").eq("character_id", characterId),
    db.from("knowledge_item").select("key, certainty").eq("character_id", characterId),
  ]);
  const met = new Set(
    (memories ?? [])
      .map((m) => (m as unknown as { npc: { slug: string } | null }).npc?.slug)
      .filter((x): x is string => !!x),
  );
  const known = new Map((items ?? []).map((i) => [i.key as string, i.certainty as string]));
  return { met, known };
}

const npcName = (slug: string) => NPCS.find((n) => n.slug === slug)?.name ?? slug;

/**
 * Grupperingarna och banden, så långt rollen har sett. Sanningen skickas bara när rollen vet den; misstanken bara
 * när hon har skäl att misstänka. Medlemmar hon inte har mött nämns aldrig.
 */
async function factionsOf(db: Db, characterId: string) {
  const { met, known } = await knownOf(db, characterId);
  const factions = FACTIONS.flatMap((f) => {
    const level = factionLevel(f, met, known);
    if (level === 0) return [];
    return [
      {
        slug: f.slug,
        name: f.name,
        kind: f.kind,
        level,
        said: f.said,
        members: f.members.filter((m) => met.has(m)).map(npcName),
        meets: level >= 2 ? f.meets : null,
        suspicion: level >= 2 ? f.suspicion : null,
        truth: level >= 3 ? f.truth : null,
      },
    ];
  });
  const bonds = BONDS.flatMap((b) => {
    const level = bondLevel(b, met, known);
    if (level === 0) return [];
    return [{ from: npcName(b.from), to: npcName(b.to), said: b.said, truth: level >= 2 ? b.truth : null }];
  });
  return { factions, bonds };
}

/** Klanerna, steg för steg. Bara stegen rollen har nått skickas. */
async function clansOf(db: Db, characterId: string) {
  const [{ data: ch }, { data: entries }, { data: items }] = await Promise.all([
    db
      .from("character")
      .select("true_clan, kind, chronicle:chronicle_id (era)")
      .eq("id", characterId)
      .single(),
    db
      .from("knowledge_entry")
      .select("persona_id, value")
      .eq("observer_character_id", characterId)
      .eq("field", "klan"),
    db.from("knowledge_item").select("key").eq("character_id", characterId).like("key", "klan.%"),
  ]);
  const own = (ch?.true_clan as string | null) ?? null;
  const keys = new Set((items ?? []).map((i) => i.key as string));
  // Giovannikrönikan: de gamla nätternas klaner, och ingen klan alls för en människa (feedbacken 13 december).
  const era = (ch?.chronicle as { era?: string | null } | null)?.era ?? "nutid";
  const old = era !== "nutid";
  const mortal = ch?.kind === "mortal_pc";
  return {
    mortal,
    clans: (old ? CLAN_LORE_GAMLA : CLAN_LORE).flatMap((c) => {
      const noted = new Set(
        (entries ?? [])
          .filter((e) => String(e.value).toLowerCase().includes(c.name.toLowerCase()))
          .map((e) => e.persona_id as string),
      ).size;
      const step = old
        ? clanStepGammal(c, own, noted, keys.has(`klan.${c.slug}`), mortal)
        : clanStep(c, own, noted, keys.has(`klan.${c.slug}`));
      if (step === 0) return [];
      return [
        {
          slug: c.slug,
          name: c.name,
          epithet: c.epithet,
          own: !mortal && c.slug === own,
          step,
          steps: c.steps.slice(0, step),
        },
      ];
    }),
  };
}

/** Tjänarnas och ghoulernas natt: varje uppdrag slås och bokförs. Körs när rollen har gått till vila. */
async function retainersWork(db: ReturnType<typeof serviceClient>, characterId: string): Promise<void> {
  const [{ data }, { data: c }] = await Promise.all([
    db.rpc("my_retainers", { p_character: characterId }),
    db.from("character").select("true_generation, temp_generation").eq("id", characterId).single(),
  ]);
  const bloodMax = generationLimits(
    Number(
      (c as { temp_generation?: number; true_generation?: number } | null)?.temp_generation ??
        (c as { true_generation?: number } | null)?.true_generation ??
        13,
    ),
  ).maxBlood;
  const rows = (data ?? []) as {
    id: string;
    key: string;
    name: string;
    kind: "servant" | "ghoul";
    approved: boolean;
    loyalty: number;
    skills: Record<RetainerTask, number>;
    task: RetainerTask | null;
    target: string | null;
    status: string;
    unfed_nights: number | null;
  }[];
  for (const r of rows) {
    if (r.status !== "active") continue;
    const task = r.task;
    const out = retainerNight(
      {
        kind: r.kind,
        skill: task ? (r.skills[task] ?? 1) : 1,
        loyalty: r.loyalty,
        unfedNights: r.unfed_nights ?? 0,
        secret: r.kind === "ghoul" && !r.approved,
      },
      cryptoRng(),
    );
    let text = task
      ? retainerReport(r.name, task, out.success, undefined, { key: r.key, kind: r.kind })
      : `${r.name.split(" ")[0]} väntade på besked från dig hela natten.`;
    let dossier: Record<string, unknown> | null = null;
    let capitalK = 0;
    let blood = 0;
    if (task && out.success) {
      if (task === "tjana") capitalK = 1;
      if (task === "blod") blood = 2;
      if (task === "spana" && r.target) {
        const d = dossierBySlug(r.target);
        const { data: k } = await db.rpc("dossier_known", { p_character: characterId, p_npc: r.target });
        const known = k as { met: boolean; fields: string[]; secrets: Record<string, string> } | null;
        if (d && known?.met) {
          const secret = d.secrets.find((x) => !(x.key in known.secrets));
          const order: [string, string | undefined][] = [
            ["home", d.home.text],
            ["routine", d.routine],
            ["income", d.income],
            ["hunts", d.hunts?.text],
          ];
          const next = order.find(([f, t]) => t && !known.fields.includes(f));
          if (out.roll.total >= 3 && secret)
            dossier = {
              npc: d.slug,
              field: "secret",
              secret_key: secret.key,
              body: secret.text,
              value: secret.value,
              gives: secret.gives,
            };
          else if (next) dossier = { npc: d.slug, field: next[0], body: next[1] };
          text = retainerReport(
            r.name,
            "spana",
            true,
            dossier ? `Det står i akten nu.` : "Men det fanns inget nytt att hitta.",
            { key: r.key, kind: r.kind },
          );
        }
      }
    }
    // Det uppdraget gav står i rapporten, så att saldot går att följa (genomspelningarna 12 dec).
    if (capitalK > 0) text += ` (+${capitalK} K)`;
    if (blood > 0) text += ` (+${blood} blod)`;
    if (out.lost) text = `${r.name} har slutat arbeta för dig. Hen lämnade nyckeln på bordet.`;
    await db.rpc("retainer_report", {
      p_character: characterId,
      p_id: r.id,
      p_text: text,
      p_capital_k: capitalK,
      p_blood: blood,
      p_blood_max: bloodMax,
      p_loyalty: out.loyalty,
      p_lost: out.lost,
      p_noticed: out.noticed,
      p_dossier: dossier,
    });
  }
}

/**
 * Bifigurernas egna drag medan rollen sov: högst två per natt, bland dem vars villkor är uppfyllda och som inte har hänt
 * förut. Vem som rör sig avgörs av slumpen, men aldrig samma bifigur två gånger samma natt.
 */
/**
 * Kapitlet som just tog slut: för varje huvudfråga i staden som rollen inte rörde (ingen berättelse i frågan och
 * inget bidrag under kapitlet) kommer ett besked i nattloggen, en gång per kapitel och fråga.
 */
async function chapterWithoutYou(db: ReturnType<typeof serviceClient>, characterId: string): Promise<void> {
  const { data: c } = await db.from("character").select("chronicle_id").eq("id", characterId).single();
  if (!c) return;
  const [{ data: chapter }, { data: scenarios }] = await Promise.all([
    db
      .from("chapter")
      .select("id, number, starts_at, ends_at")
      .eq("chronicle_id", c.chronicle_id)
      .neq("status", "open")
      .order("number", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("scenario")
      .select("id, slug, question, scenario_clock (label, value, steps, is_public)")
      .eq("chronicle_id", c.chronicle_id)
      .eq("kind", "main")
      .eq("status", "active"),
  ]);
  if (!chapter || !scenarios?.length) return;
  const [{ data: runs }, { data: parts }] = await Promise.all([
    db
      .from("story_run")
      .select("story_id")
      .eq("character_id", characterId)
      .gte("started_at", chapter.starts_at),
    db
      .from("scenario_contribution")
      .select("scenario_id")
      .eq("character_id", characterId)
      .gte("created_at", chapter.starts_at),
  ]);
  const touched = new Set([
    ...(runs ?? []).map((r) => storyById(r.story_id as string)?.scenario).filter((x): x is string => !!x),
    ...(parts ?? []).map((p) => p.scenario_id as string),
  ]);
  for (const sc of scenarios) {
    if (touched.has(sc.slug as string) || touched.has(sc.id as string)) continue;
    const clocks = (
      (sc.scenario_clock ?? []) as { label: string; value: number; steps: number; is_public: boolean }[]
    ).filter((k) => k.is_public);
    const line = absenceLine(sc.slug as string, sc.question as string, clocks);
    await db.rpc("npc_move", {
      p_character: characterId,
      p_key: `kapitlet-utan-dig:${chapter.id}:${sc.slug}`,
      p_npc: line.npc,
      p_text: line.text,
      p_sms: null,
      p_effects: [],
      p_blood_max: 10,
    });
  }
}

async function npcMoves(db: ReturnType<typeof serviceClient>, characterId: string): Promise<void> {
  const [{ data: world }, { data: seen }, { data: c }, { data: flags }, { count: havens }] =
    await Promise.all([
      db.rpc("story_world", { p_character: characterId }),
      db.rpc("place_events_seen", { p_character: characterId }),
      db
        .from("character")
        .select("true_clan, true_generation, temp_generation, tie_name, tie_relation, tie_state, tie_threat")
        .eq("id", characterId)
        .single(),
      db.rpc("my_flags", { p_character: characterId }),
      // Ett drag som går förbi tillhållet kräver att det finns ett (Björns speltest 12 december).
      db.from("haven").select("character_id", { count: "exact", head: true }).eq("character_id", characterId),
    ]);
  const t = c as {
    tie_name?: string | null;
    tie_relation?: string;
    tie_state?: string;
    tie_threat?: boolean;
  } | null;
  const ctx = {
    tie: t?.tie_name
      ? {
          name: t.tie_name,
          relation: t.tie_relation ?? "van",
          state: t.tie_state ?? "tryggt",
          threat: !!t.tie_threat,
        }
      : null,
    clan: (c as { true_clan?: string } | null)?.true_clan ?? "",
    selfControl: 0,
    flags: (flags ?? {}) as Record<string, boolean>,
    hasHaven: (havens ?? 0) > 0,
    world: { ...EMPTY_WORLD, ...((world ?? {}) as Partial<StoryWorld>) },
  } as unknown as StoryContext;
  const done = new Set((seen as string[] | null) ?? []);
  const open = [...NPC_MOVES, ...BAND_MOVES].filter(
    (m) => !done.has(m.key) && m.requires.every((r) => meets(ctx, r)),
  );
  const rng = cryptoRng();
  const picked: typeof open = [];
  for (const m of [...open].sort(() => rng.d10() - 5.5)) {
    if (picked.length >= 2) break;
    if (picked.some((p) => p.npc === m.npc)) continue;
    picked.push(m);
  }
  const bloodMax = generationLimits(
    Number(
      (c as { temp_generation?: number; true_generation?: number } | null)?.temp_generation ??
        (c as { true_generation?: number } | null)?.true_generation ??
        13,
    ),
  ).maxBlood;
  for (const m of picked) {
    const effects = m.effects ?? [];
    const { error } = await db.rpc("npc_move", {
      p_character: characterId,
      p_key: m.key,
      p_npc: m.npc,
      // Bandets namn i dragets text, som i berättelserna.
      p_text: personalize(m.text, ctx.tie),
      p_sms: m.sms ? personalize(m.sms, ctx.tie) : null,
      p_effects: effects.filter((e) => e.type !== "relation"),
      p_blood_max: bloodMax,
    });
    if (error) continue;
    for (const e of effects)
      if (e.type === "relation")
        await db.rpc("relate", {
          p_character: characterId,
          p_npc: e.npc,
          p_trust: e.trust ?? 0,
          p_belief: e.belief ?? "",
          p_note: e.note ?? "",
          p_respect: e.respect ?? 0,
          p_loyalty: e.loyalty ?? 0,
        });
  }
}

/** Stänger säsongen i rollens egen stad när dess huvudfrågor är avgjorda. Svarar med säsongens nummer, eller null. */
async function closeSoloSeason(
  db: ReturnType<typeof serviceClient>,
  characterId: string,
): Promise<number | null> {
  const { data: c } = await db.from("character").select("chronicle_id").eq("id", characterId).single();
  if (!c) return null;
  const { data: ch } = await db.from("chronicle").select("mode").eq("id", c.chronicle_id).single();
  if (ch?.mode !== "solo") return null;
  const { data: se } = await db
    .from("season")
    .select("id, number, title")
    .eq("chronicle_id", c.chronicle_id)
    .eq("status", "active")
    .maybeSingle();
  if (!se) return null;
  const { data: mains } = await db
    .from("scenario")
    .select("slug, status, outcome:outcome_id (key)")
    .eq("season_id", se.id)
    .eq("kind", "main")
    // Säsongens sista akt ger epilogen (Tiondet efter Budgivningen).
    .order("ended_at", { ascending: false, nullsFirst: false });
  if (
    !mains?.length ||
    mains.some((m) => ["draft", "planned", "active", "resolution"].includes(m.status as string))
  )
    return null;
  const outcome = (mains[0]!.outcome as unknown as { key: string } | null)?.key ?? null;
  const epilogue = seasonEpilogue(Number(se.number), outcome);
  const { error } = await db.rpc("close_season", { p_chronicle: c.chronicle_id, p_epilogue: epilogue });
  return error ? null : Number(se.number);
}
