import type { CourtPath } from "./hovsteg.ts";
/** Läsningar för livet i staden: tillhåll, rutiner, brev, rykten, kalender och stories. */
import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";
import { callFn } from "./api.ts";
import { Q } from "./queries.ts";
import { rpc } from "./rpc.ts";

export interface Haven {
  id: string;
  name: string;
  security: number;
  discretion: number;
  daylight: number;
  storage: number;
  rooms: string[];
  area_id: string;
  /** Tillhållet rollen har uppgett för hovet, när det inte är det verkliga. */
  official_area_id?: string | null;
  official_name?: string | null;
  /** När någon såg att det officiella var en lögn. */
  lie_found_at?: string | null;
}

export interface Routine {
  id: string;
  kind: "hunt" | "train" | "business";
  params: { areaId?: string; method?: string; ability?: string; style?: string };
  active: boolean;
  paused_reason: string | null;
}

export interface Training {
  ability: string;
  target_level: number;
  progress: number;
  threshold: number;
  met_at: string | null;
}

export interface Lore {
  lore_id: string;
  title: string;
  body: string;
  learned_at: string;
}

export interface Letter {
  id: string;
  direction: "in" | "out";
  other_persona_id: string;
  other_label: string;
  body: string;
  sent_at: string;
  delivered_at: string | null;
}

export interface Rumor {
  version_id: string;
  rumor_id: string;
  claim: string;
  source_claim: string;
  teller: string;
  told_by_me: boolean;
  happened_at: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  place_id: string;
  place: string;
  host: string;
  visibility: "public" | "invite";
  going: number | null;
  maybe: number | null;
  my_status: "yes" | "maybe" | "no" | "proxy" | "propose" | null;
  is_host: boolean;
  kind: "event" | "meeting";
  answers: { who: string; status: string; note: string; proposed_at: string | null }[] | null;
}

export function useHaven(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [haven, setHaven] = useState<Haven | null | undefined>(undefined);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [training, setTraining] = useState<Training[]>([]);
  const [lore, setLore] = useState<Lore[]>([]);
  useEffect(() => {
    if (!client || !characterId) return;
    client
      .from("haven")
      .select(Q.haven)
      .eq("character_id", characterId)
      .maybeSingle()
      .then(({ data }) => setHaven((data as unknown as Haven | null) ?? null));
    client
      .from("routine")
      .select(Q.routines)
      .eq("character_id", characterId)
      .order("created_at")
      .then(({ data }) => setRoutines((data ?? []) as Routine[]));
    client
      .from("training_progress")
      .select(Q.training)
      .eq("character_id", characterId)
      .is("met_at", null)
      .then(({ data }) => setTraining((data ?? []) as Training[]));
    client
      .from("lore_fragment")
      .select(Q.lore)
      .eq("character_id", characterId)
      .order("learned_at", { ascending: false })
      .then(({ data }) => setLore((data ?? []) as Lore[]));
  }, [client, characterId, refresh]);
  return { haven, routines, training, lore };
}

export function useInbox(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [letters, setLetters] = useState<Letter[] | null>(null);
  const [rumors, setRumors] = useState<Rumor[] | null>(null);
  const [events, setEvents] = useState<CalendarEvent[] | null>(null);
  useEffect(() => {
    if (!client || !characterId) return;
    rpc(client, "my_letters", { p_character: characterId }).then(({ data }) =>
      setLetters((data ?? []) as Letter[]),
    );
    rpc(client, "my_rumors", { p_character: characterId }).then(({ data }) =>
      setRumors((data ?? []) as Rumor[]),
    );
    rpc(client, "calendar", { p_character: characterId }).then(({ data }) =>
      setEvents((data ?? []) as CalendarEvent[]),
    );
  }, [client, characterId, refresh]);
  return { letters, rumors, events };
}

export interface StoryListItem {
  id: string;
  title: string;
  teaser: string;
  area: string;
  hours: number;
  /** Steget i en tråd som bär spelaren genom flera nätter. */
  thread: { id: string; title: string; step: number; invitation: string; because?: string | null } | null;
  /** Uppdragsväven: ett spår ledde hit, och slutet leder vidare. */
  web?: { title: string } | null;
  /** Platsen där berättelsen utspelar sig, och om rollen står där nu. */
  place?: { slug: string; name: string; here: boolean } | null;
  /** Ett samtal med en bifigur, och om hen står där rollen står just nu. */
  conversation?: { npc: string; here: boolean } | null;
  status: "open" | "resting" | "active" | "paused";
  /** En låst berättelse i Giovannikrönikan: rollens nästa steg. */
  locked?: boolean;
  /** En natt i staden: en sidoscen som tar en av fönstrets nätter (14 december). */
  night?: { title: string; intro: string; used: number; total: number; rumor: string } | null;
  /** Mötesunderlaget, för ett möte vid hovet. */
  brief?: CourtBrief | null;
  /** En perspektivscen. */
  perspective?: { npc: string; name: string } | null;
  /** Ett möte med bandet, människan rollen inte vill förlora. */
  tie?: boolean;
  /** Kategorier: plot, humanity, conversation och berättelsens typ. Den första är den viktigaste. */
  categories?: string[];
}

/** En sida i dagboken: en story rollpersonen har upplevt, och det som hände. */
export interface JournalEntry {
  id: string;
  /** Berättelsen, för platsen och året i Giovannikrönikan i stället för datum. */
  storyId?: string;
  title: string;
  status: "done" | "paused" | "abandoned";
  endedAt: string | null;
  lines: string[];
}

/** Har rollen gjort färdigt sin första scen? Nej så länge listan inte har kommit. */
export function firstSceneDone(stories: readonly Pick<StoryListItem, "status">[] | null): boolean {
  return !!stories && stories.some((s) => s.status === "resting");
}

/** Nästa steg i en tråd som väntar på spelaren: det öppna steget med lägst nummer. */
export function nextThreadStep(stories: StoryListItem[] | null): StoryListItem | null {
  return threadSteps(stories)[0] ?? null;
}

/**
 * Trådens steg som väntar, närmast först. Ett påbörjat steg står ensamt. Annars visas också en andra väg i
 * samma tråd när den finns, så att spelaren kan välja (tredje omtestet).
 */
export function threadSteps(stories: StoryListItem[] | null): StoryListItem[] {
  const waiting = (stories ?? [])
    .filter((s) => s.thread && (s.status === "open" || s.status === "paused"))
    .sort((a, b) => a.thread!.step - b.thread!.step);
  const paused = waiting.find((s) => s.status === "paused");
  if (paused) return [paused];
  const first = waiting[0];
  // Giovannikrönikan har inga trådar: nästa låsta berättelse är nästa steg.
  if (!first) {
    const chapter = (stories ?? []).find((s) => s.locked && (s.status === "paused" || s.status === "open"));
    return chapter ? [chapter] : [];
  }
  const other = waiting.find((s) => s !== first && s.thread!.id === first.thread!.id);
  return other ? [first, other] : [first];
}

export interface StoryChoice {
  id: string;
  label: string;
  available: boolean;
  chance: "Små" | "Rimliga" | "Goda" | null;
  /** Kräver valet ett slag? */
  roll: boolean;
  /** Tärningarna och svårigheten, när valet kräver ett slag. Saknas i äldre svar. */
  dice?: { pool: number; difficulty: number } | null;
  /** Egenskaperna i slaget med sin kategori, för färgmärkningen. Saknas i äldre svar. */
  traits?: { ref: string; label: string; kind: string }[] | null;
  /** Vad valet kostar i det vanliga utfallet. */
  costs?: { blood?: number; willpower?: number; humanity?: number } | null;
  /** Avslutar valet berättelsen? */
  ends: boolean;
  intent: string | null;
  risk: string | null;
  /** Varför valet är låst, när kravet är känt. */
  locked: string | null;
  /** En förvarning när valet kan kosta rollen hennes mänsklighet. */
  sin?: string | null;
  /** Vad som slås och mot vad. Visas först när spelaren ber om det. */
  helps?: string | null;
  /** Bindande: bekräftas med egen knapp, och visar vem som hör det. */
  binding?: { confirm: string; witnesses: string } | null;
  /** Inför alla, eller enskilt. */
  audience?: "public" | "private" | null;
  /** Vad Odjuret skulle säga i stället, när rollen är hungrig. */
  beast?: string | null;
  /** Löftet valet bryter, när rollen har gett det. */
  breaks?: string | null;
  /** Vid hovet: vad valet brukar leda till. */
  tends?: string[] | null;
}

/** Mötesunderlaget inför ett möte vid hovet. */
export interface CourtBrief {
  question: string;
  decides: string;
  proposals: { text: string; status: string }[];
  positions: { who: string; stance: string }[];
  risks: string[];
}

/** En person i Giovannikrönikans register: det rollen vet, steg för steg. */
export interface Kannedom {
  namn: string;
  moten: number;
  niva: number;
  vet: string[];
  forst: string;
}

export interface StoryView {
  /** Personregistret: första mötet, eller det nya rollen förstår när de möts igen. */
  introductions?: {
    namn: string;
    slag: "forsta" | "mer";
    text: string;
    lasningar?: { namn: string; text: string }[];
  }[];
  /** Platsens ruta (Giovannikrönikan): hur den ser ut och känns, och det rollens förmågor visar. */
  place_note?: { namn: string; text: string; lasningar: { namn: string; text: string }[] } | null;
  /** En låst berättelse (G4): Gå därifrån finns inte förrän låset släpper. */
  locked?: boolean;
  /** En perspektivscen: spelaren är en bifigur i natt. */
  perspective?: { npc: string; name: string } | null;
  /** Mötesunderlaget, tills första repliken är sagd. */
  brief?: CourtBrief | null;
  /** Det senaste valet hade inget slag och ingen följd, och kan tas tillbaka. */
  canBack?: boolean;
  runId: string;
  storyId: string;
  title: string;
  /** Området, som slug. */
  area: string;
  /** Timmarna som betalades när storyn började. */
  hours: number;
  /** Den revision spelaren ser. Ett val skickas med den, så att ett val från en äldre bild inte verkställs. */
  revision: number;
  lastText: string | null;
  text: string;
  choices: StoryChoice[];
  /** En inre röst som tar ordet i scenen: Odjuret, Samvetet, Hungern och de andra. */
  voice?: { id: string; name: string; line: string } | null;
  /** De inre rösterna i underlagets ordning: oftast en, ibland två som står mot varandra. */
  voices?: { id: string; name: string; line: string; tier?: string }[];
  /** Hur scenen läses: hovet, den privata scenen eller gatan. */
  register?: "court" | "private" | "street";
  /** Vilka som är närvarande. */
  present?: string[];
  /** Det bara den här rollen lägger märke till. */
  notices?: string[];
}

/** Kapitlets kvitto: vad rollen ville, gjorde, vad det kostade och vem som minns. */
export interface ChapterReceipt {
  title: string;
  wanted: string;
  did: string[];
  cost: string[];
  remembers: { name: string; word: string }[];
  city: string | null;
}

/** En väg från platsen rollen står på (G3). */
export interface RouteItem {
  id: string;
  to: string;
  hours: number;
  nights: number;
  transport: string;
  danger: number;
  /** Spelas vägen som en resescen? */
  scene: boolean;
}

export function useStories(client: SupabaseClient | null, characterId: string | null, refresh: unknown) {
  const [stories, setStories] = useState<StoryListItem[] | null>(null);
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [receipt, setReceipt] = useState<ChapterReceipt | null>(null);
  const [court, setCourt] = useState<CourtPath | null>(null);
  const [current, setCurrent] = useState<StoryView | null>(null);
  // Bara det senaste svaret gäller. Ett äldre svar som kommer sent får inte skriva över ett val spelaren just gjort.
  const seq = useRef(0);
  const reload = useCallback(async () => {
    if (!client || !characterId) return;
    const mine = ++seq.current;
    // Listan bär den pågående storyn, så ett anrop räcker: servern läser rollens läge en gång i stället för två.
    const l = await callFn<{
      stories: StoryListItem[];
      receipt?: ChapterReceipt | null;
      court?: CourtPath;
      current?: StoryView | null;
      routes?: RouteItem[];
    }>(client, "stories/list", {}, { characterId });
    if (mine !== seq.current) return;
    if (l.ok) {
      setStories(l.data.stories);
      setReceipt(l.data.receipt ?? null);
      setCourt(l.data.court ?? null);
      setRoutes(l.data.routes ?? []);
    }
    if (l.ok && l.data.current !== undefined) {
      setCurrent(l.data.current);
      return;
    }
    // En server som ännu inte skickar med den pågående storyn (under en driftsättning) frågas för sig.
    const c = await callFn<{ current: StoryView | null }>(client, "stories/current", {}, { characterId });
    if (mine !== seq.current) return;
    if (c.ok) setCurrent(c.data.current);
  }, [client, characterId]);
  useEffect(() => {
    void reload();
  }, [reload, refresh]);
  // Ett val som spelaren gör sätter läget direkt; ett svar som redan var på väg gäller då inte längre.
  const set = useCallback((v: StoryView | null) => {
    seq.current += 1;
    setCurrent(v);
  }, []);
  return { stories, current, setCurrent: set, reload, receipt, court, routes };
}
