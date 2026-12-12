/**
 * Bifigurernas motor: vem en bifigur är, var hon finns under natten och vad hon svarar när en rollperson
 * talar till henne eller använder en förmåga på henne. Ren: samma indata ger samma svar. Slumpen kommer
 * utifrån som ett frö.
 *
 * En bifigur har drag (personlighet, känslor, åsikter) som är antingen tillfälliga eller kroniska.
 * Kroniska drag är den hon är. Tillfälliga drag är hur hon mår i natt, och de kan uppstå av det spelaren
 * gör: den som har blivit skrämd i natt är rädd resten av natten, inte för alltid.
 */

export type Duration = "tillfällig" | "kronisk";

export interface NpcTrait {
  text: string;
  duration: Duration;
}

/** Det som får en bifigur att svara. */
export type NpcSituation =
  /** Rollen presenterar sig eller kommer fram till henne. */
  | "greeting"
  /** Första mötet i spelet med någon som kände rollen innan (klanens försprång): hon minns något särskilt. */
  | "known"
  /** Rollen säger något till henne. */
  | "addressed"
  /** Rollen frågar något. */
  | "question"
  /** Rollen viskar till henne. */
  | "whisper"
  /** Hon känner inte för att prata med rollen (inställning under 0). */
  | "cold"
  /** Hon gillar rollen (inställning 2 eller mer). */
  | "warm"
  /** Hon är rädd för rollen i natt. */
  | "afraid"
  /** Dominate: befallningen tog. */
  | "obeys"
  /** Presence: vördnad. */
  | "awed"
  /** Presence: skräckblicken. */
  | "terrified"
  /** En förmåga på henne misslyckades. Hon märker kanske något. */
  | "resisted";

export interface NpcTopic {
  /** Ord som väcker ämnet, i gemener. Ett räcker. */
  words: readonly string[];
  replies: readonly string[];
  /** Ett minne som bifiguren sparar när ämnet tas upp, till exempel "frågade om Viktor". */
  mark?: string;
  /** Bara om inställningen är minst så här. Annars svarar hon undvikande. */
  minAttitude?: number;
  /**
   * Ämnet som ett svarsförslag: vad rollen frågar, med orden som väcker ämnet i repliken. Med `needs`
   * föreslås frågan bara för den som vet något (en kunskapsnyckel) och därför har anledning att fråga.
   */
  ask?: { label: string; line: string; needs?: string };
}

export interface NpcPresence {
  /** Platsens slug. */
  place: string;
  /** Timme på natten, 0–23, i Vinterhamns tid. `from` 22 och `to` 3 betyder 22.00–02.59. */
  from: number;
  to: number;
}

export interface NpcProfile {
  /** Samma nyckel som i bifigurregistret och databasens npc-tabell. */
  slug: string;
  /**
   * Telefonen: en mobil man kan skriva till, en fast telefon på ett ställe, eller ingen alls. De äldre har ingen;
   * dem når man med brev eller ett besök. Saknas den räknas det som ingen.
   */
  phone?: "mobil" | "fast" | "ingen";
  /** Vad hon gör och var, i en rad. */
  role: string;
  voice: {
    /** Hur hon låter: kort, torr, varm. */
    tone: string;
    /** Uttryck hon återkommer till. */
    phrases: readonly string[];
    /** Maner och gester, skrivna som scenanvisningar: "torkar av samma glas". */
    mannerisms: readonly string[];
  };
  values: readonly string[];
  opinions: readonly string[];
  goals: readonly string[];
  memories: readonly string[];
  scars: readonly string[];
  /** Personlighet och känslor, tillfälliga eller kroniska. */
  traits: readonly NpcTrait[];
  /**
   * Det som driver henne, som i Förvaltningen: vad hon vill, vad hon egentligen behöver, lögnen hon tror på
   * och såret som gav henne lögnen. Styr hennes motdrag och de scener där rollen får se henne på nytt.
   */
  inner?: { want: string; need: string; lie: string; ghost: string };
  relations: readonly { npc: string; text: string }[];
  presence: readonly NpcPresence[];
  replies: Readonly<Partial<Record<NpcSituation, readonly string[]>>>;
  topics?: readonly NpcTopic[];
}

/** Minnet som klanens försprång ger dem som kände rollen innan spelet börjar. */
export const KNOWN_BEFORE = "känner sedan förut";

/** Vad bifiguren vet om rollen, från hennes minne. */
export interface NpcMood {
  attitude: number;
  marks: readonly string[];
}

export interface NpcReply {
  mode: "say" | "emote";
  text: string;
  /** Ett minne att spara, om något. */
  mark?: string;
  /** Hur inställningen ändras. */
  delta?: number;
  /** Första mötet, när minnet ovan är ett annat (ett ämne): de har också träffats nu. */
  met?: boolean;
}

/** Ett tillfälligt minne gäller bara den spelnatt det är märkt med: "rädd@2026-12-06". */
export function temporaryMark(name: string, gameDate: string): string {
  return `${name}@${gameDate}`;
}

export function hasMark(mood: NpcMood, name: string, gameDate: string): boolean {
  return mood.marks.includes(name) || mood.marks.includes(temporaryMark(name, gameDate));
}

/** Är bifiguren på platsen den här timmen? */
export function isPresent(p: NpcProfile, place: string, hour: number): boolean {
  return p.presence.some((s) =>
    s.place !== place
      ? false
      : s.from <= s.to
        ? hour >= s.from && hour <= s.to
        : hour >= s.from || hour <= s.to,
  );
}

/** Ett tal ur fröet för ett visst val. Ingen slump i motorn: fröet räknas fram av servern. */
function pick<T>(list: readonly T[], seed: number): T | undefined {
  if (list.length === 0) return undefined;
  return list[Math.abs(Math.trunc(seed)) % list.length];
}

/** En enkel och stabil hash av en text, för att välja svar utan slump. */
export function seedOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function withMannerism(p: NpcProfile, text: string, seed: number): string {
  const m = pick(p.voice.mannerisms, seed >> 3);
  return m && seed % 3 === 0 ? `${text} (${m})` : text;
}

/**
 * Vad bifiguren gör när rollen talar till henne eller använder en förmåga på henne.
 * `said` är det rollen sa, om något. `gameDate` avgör vilka tillfälliga minnen som gäller.
 */
export function npcReply(
  p: NpcProfile,
  situation: NpcSituation,
  mood: NpcMood,
  opts: { said?: string; gameDate: string; seed: number },
): NpcReply | null {
  const { seed, gameDate } = opts;
  const r = (s: NpcSituation) => p.replies[s] ?? [];

  // Förmågor går före allt annat. Hon minns rädslan resten av natten.
  if (situation === "obeys" || situation === "awed") {
    const t = pick(r(situation), seed);
    return t ? { mode: "emote", text: t } : null;
  }
  if (situation === "terrified") {
    const t = pick(r("terrified"), seed);
    return t ? { mode: "emote", text: t, mark: temporaryMark("rädd", gameDate), delta: -1 } : null;
  }
  if (situation === "resisted") {
    const t = pick(r("resisted"), seed);
    return t ? { mode: "emote", text: t, mark: "märkte något" } : null;
  }

  // Hon är rädd för rollen i natt: hon svarar kort, eller inte alls.
  if (hasMark(mood, "rädd", gameDate)) {
    const t = pick(r("afraid"), seed);
    return t ? { mode: "emote", text: t } : null;
  }

  const first = !mood.marks.includes("träffat");
  // Ett ämne hon kan något om går före vanligt prat. Det är också ett möte: nästa replik är ingen hälsning
  // (Björns speltest 12 december).
  const said = (opts.said ?? "").toLowerCase();
  if (said && p.topics) {
    // Flera ämnen kan passa. Det rollen inte redan har hört om går först, så att en följdfråga får ett
    // nytt svar och inte samma som förra gången.
    const matching = p.topics.filter((t) => t.words.some((w) => said.includes(w)));
    const ordered = [
      ...matching.filter((t) => !t.mark || !mood.marks.includes(t.mark)),
      ...matching.filter((t) => t.mark && mood.marks.includes(t.mark)),
    ];
    for (const topic of ordered) {
      if (topic.minAttitude !== undefined && mood.attitude < topic.minAttitude) {
        const t = pick(r("cold"), seed) ?? "Det vet jag inget om.";
        return { mode: "say", text: t, mark: first ? "träffat" : undefined };
      }
      const t = pick(topic.replies, seed);
      if (t)
        return {
          mode: "say",
          text: withMannerism(p, t, seed),
          mark: topic.mark ?? (first ? "träffat" : undefined),
          met: first && !!topic.mark ? true : undefined,
        };
    }
  }

  let s: NpcSituation = situation;
  if (situation === "addressed" || situation === "question" || situation === "whisper") {
    if (mood.attitude < 0) s = "cold";
    else if (mood.attitude >= 2 && r("warm").length > 0) s = "warm";
    else if (situation === "question" && r("question").length === 0) s = "addressed";
    else if (situation === "whisper" && r("whisper").length === 0) s = "addressed";
  }
  if (first && situation !== "greeting" && r("greeting").length > 0 && mood.attitude >= 0) s = "greeting";
  // Den som kände rollen innan hälsar som en gammal bekant, inte som en främling (fjärde omtestet).
  if (first && s === "greeting" && mood.marks.includes(KNOWN_BEFORE) && r("known").length > 0) s = "known";
  const t = pick(r(s), seed) ?? pick(r("addressed"), seed);
  if (!t) return null;
  const phrase = s === "greeting" || s === "known" ? undefined : pick(p.voice.phrases, seed >> 5);
  const text = phrase && seed % 4 === 1 ? `${t} ${phrase}` : t;
  return { mode: "say", text: withMannerism(p, text, seed), mark: first ? "träffat" : undefined };
}

/** Vad i det rollen sa som avgör situationen. */
export function situationOf(mode: "say" | "whisper" | "introduce" | "emote", body: string): NpcSituation {
  if (mode === "introduce") return "greeting";
  if (mode === "whisper") return "whisper";
  return body.trim().endsWith("?") ? "question" : "addressed";
}

/** Saknas något i en profil som gör henne stum? Används av innehållstesterna. */
export function profileProblems(p: NpcProfile): string[] {
  const out: string[] = [];
  for (const s of [
    "greeting",
    "addressed",
    "cold",
    "afraid",
    "obeys",
    "awed",
    "terrified",
    "resisted",
  ] as const)
    if (!p.replies[s] || p.replies[s]!.length === 0) out.push(`${p.slug}: saknar svar för ${s}`);
  if (p.presence.length === 0) out.push(`${p.slug}: finns ingenstans`);
  if (p.traits.length === 0) out.push(`${p.slug}: saknar drag`);
  if (!p.traits.some((t) => t.duration === "kronisk")) out.push(`${p.slug}: saknar kroniska drag`);
  return out;
}

/**
 * Ett ämne bifiguren tar upp när rollen har fått henne att tala (en lyckad fråga, press eller list):
 * det första ämnet rollen inte redan har hört, oavsett inställning.
 */
export function npcTopicReply(p: NpcProfile, mood: NpcMood, seed: number): NpcReply | null {
  const topics = p.topics ?? [];
  const fresh = topics.find((t) => !t.mark || !mood.marks.includes(t.mark)) ?? topics[0];
  if (!fresh) return null;
  const t = pick(fresh.replies, seed);
  return t ? { mode: "say", text: t, mark: fresh.mark } : null;
}

export type TextReply =
  | { kind: "text"; text: string; mark?: string; delta?: number }
  | { kind: "read" }
  | { kind: "none"; why: string };

/**
 * Ett sms till en bifigur. Den som har en mobil svarar i sin egen ton, med samma minne och samma ämnen som i en scen,
 * men utan gester: en handling i stället för ett svar blir "läst". Den som saknar mobil kan inte nås så.
 */
export function textMessageReply(
  p: NpcProfile,
  mood: NpcMood,
  opts: { said: string; gameDate: string; seed: number; via?: "sms" | "call" | "letter" },
): TextReply {
  const via = opts.via ?? "sms";
  // Ett brev når alla, också den som saknar telefon. Ett samtal når den som har telefon, fast eller mobil.
  if (via === "letter" || (via === "call" && p.phone && p.phone !== "ingen")) {
    const r = npcReply(p, opts.said.trim().endsWith("?") ? "question" : "addressed", mood, opts);
    if (!r) return { kind: "read" };
    const text =
      r.mode === "emote"
        ? via === "call"
          ? `(Tystnad i luren. Sedan klickar det.)`
          : `(Brevet kommer tillbaka oöppnat.)`
        : r.text.replace(/^”|”$/g, "").trim();
    return { kind: "text", text, mark: r.mark, delta: r.delta };
  }
  if (via === "call") return { kind: "none", why: "Hen har ingen telefon. Skriv ett brev, eller gå dit." };
  if (p.phone !== "mobil")
    return {
      kind: "none",
      why:
        p.phone === "fast"
          ? "Hen har bara en fast telefon, och svarar inte på meddelanden. Gå dit, eller skriv ett brev."
          : "Hen har ingen telefon. Den som vill nå hen skriver ett brev eller går dit.",
    };
  const r = npcReply(p, opts.said.trim().endsWith("?") ? "question" : "addressed", mood, opts);
  if (!r || r.mode === "emote") return { kind: "read" };
  const text = r.text
    .replace(/\s*\([^)]*\)\s*$/, "")
    .replace(/^”|”$/g, "")
    .trim();
  return text ? { kind: "text", text, mark: r.mark, delta: r.delta } : { kind: "read" };
}
