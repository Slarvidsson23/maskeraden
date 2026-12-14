import { cannotAfford, costLine } from "@maskeraden/rules-engine";
import { tidFor, tidText } from "@maskeraden/content";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Kronikan } from "./Kronikan.tsx";
import { useEffect, useRef, useState } from "react";
import { callFn } from "../lib/api.ts";
import { DELENS_IKON, Icon, Ikon, Tag } from "@maskeraden/ui";
import { STORY } from "../lib/taggar.ts";
import type { CourtBrief, JournalEntry, StoryListItem, StoryView } from "../lib/city.ts";
import { when } from "../lib/templates.ts";
import { PeopleText, usePeople } from "./Personakter.tsx";
import { Introductions, PlaceNote, RegisterText, useRegister } from "./Registret.tsx";
import { useGame, useProfile } from "../lib/moduler.ts";
import { giovanniPart } from "../lib/spel.ts";
import { HumanityCandles, voiceTone } from "./Manniskoljus.tsx";
import { ArchiveSection, useEnding } from "./Slutet.tsx";

/** Färgmärkningens namn, för skärmläsare och muspekaren. */
const TRAIT_KIND_LABEL: Record<string, string> = {
  fysisk: "Fysiskt attribut",
  social: "Socialt attribut",
  mental: "Mentalt attribut",
  talang: "Talang",
  fardighet: "Färdighet",
  kunskap: "Kunskap",
  disciplin: "Disciplin",
  dygd: "Dygd",
  ovrigt: "Egenskap",
};

const CHANCE_CLASS: Record<string, string> = {
  Goda: "chip-brass",
  Rimliga: "chip-amber",
  Små: "chip-blood",
};
const RESULT_TEXT: Record<string, string> = {
  success: "Det lyckas.",
  failure: "Det misslyckas.",
  botch: "Det går riktigt illa.",
};

/** Rösterna som drar mot blodet får en egen, mörkare ton (designsystemets blod). */
const HUNGER_VOICES = new Set(["Hungern", "Odjuret"]);
const ROMAN = { 1: "I", 2: "II", 3: "III", 4: "IV" } as const;
/** Stories i staden och den som pågår. Följderna blir verkliga: blod, spår, Exponering och rykten. */
export function StoriesPanel(props: {
  client: SupabaseClient;
  characterId: string;
  stories: StoryListItem[] | null;
  current: StoryView | null;
  /** Nattens kvarvarande timmar. En story som kostar mer går inte att börja. */
  hoursLeft?: number | null;
  /** Nattens längd i timmar. */
  hoursMax?: number | null;
  setCurrent: (v: StoryView | null) => void;
  onDone: () => void;
  /**
   * "city": berättelserna i staden (utan samtal). "here": samtalen med dem som står där rollen står.
   * Ett samtal som pågår visas där det började.
   */
  scope?: "city" | "here";
  /** Gå till en vy: "view:map" när nästa steg finns på en annan plats. */
  onGo?: (to: string) => void;
  /** Rollen har inte valt sina löften än. Mänskliga scener säger då när löftena börjar gälla. */
  vowsPending?: boolean;
  /** En berättelse har just tagit slut och dess sista sida visas: kartan och listorna får vänta (genomspelningen 12 dec). */
  onFinale?: (open: boolean) => void;
  /** Adressens ställe när det är en scens sista sida (`slut-<id>`). */
  finaleItem?: string;
  /** Scenens sista sida får en egen adress, och tas bort när spelaren går tillbaka till staden. */
  onFinaleRoute?: (storyId: string | null) => void;
  /** Delen är spelad till slut och nästa del finns: knappen till mellanspelet, direkt i slutvyn. */
  nextPart?: { label: string; onClick: () => void } | null;
  /** Mänskligheten, för ljusen i scenens marginal. */
  humanity?: number | null;
}) {
  const scope = props.scope ?? "city";
  const [busy, setBusy] = useState(false);
  // Berättelsen som håller på att öppnas: knappen säger det direkt, innan servern har svarat (NG1).
  const [starting, setStarting] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  // Valet som skickats men inte besvarats: knappen och en rad under valen säger det (tredje omtestet).
  const [picking, setPicking] = useState<{ id: string; roll: boolean; slow: boolean } | null>(null);
  // Filtret står kvar när spelaren läser en scen eller går in på en plats och sedan går tillbaka (genomspelningen 12 dec).
  const [filter, setFilterRaw] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem("berattelsefilter") ?? "all";
    } catch {
      return "all";
    }
  });
  const setFilter = (f: string) => {
    setFilterRaw(f);
    try {
      window.sessionStorage.setItem("berattelsefilter", f);
    } catch {
      /* privat läge: filtret gäller bara i den här vyn */
    }
  };
  const [error, setError] = useState<string | null>(null);
  const [echo, setEcho] = useState<string | null>(null);
  // Tärningarna från senaste slaget, ritade som tärningar och inte som en rad siffror (designgenomgången).
  const [echoDice, setEchoDice] = useState<{ dice: number[]; result: string } | null>(null);
  const [notes, setNotes] = useState<string[]>([]);
  const [afterLine, setAfterLine] = useState<{ name: string; line: string } | null>(null);
  // Berättelserna som var öppna när den förra slutade: det som har tillkommit sedan är vägen vidare.
  const [before, setBefore] = useState<Set<string> | null>(null);
  // Vägarna vidare som servern sa att valet öppnade. Saknas de (ett äldre svar) jämförs listan före och efter.
  const [opened, setOpened] = useState<StoryListItem[] | null>(null);
  const result = useRef<HTMLDivElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  // Berättelsens sista sida: utfallet och vägarna vidare står överst, och kartan väntar tills spelaren går tillbaka.
  const [finale, setFinale] = useState(false);
  const [finaleId, setFinaleId] = useState<string | null>(null);
  const onFinale = props.onFinale;
  // Sista sidan har en egen adress (slut-<id>): efter omladdning står utfallet kvar, och Tillbaka går till staden.
  const finaleItem = props.finaleItem;
  // Det senaste läget, för effekter som bara ska köras när en berättelse börjar.
  const latest = useRef({ finaleId, onFinaleRoute: props.onFinaleRoute });
  latest.current = { finaleId, onFinaleRoute: props.onFinaleRoute };
  useEffect(() => {
    if (scope !== "city") return;
    const want = finaleItem?.startsWith("slut-") ? finaleItem.slice(5) : null;
    if (want && want !== finaleId) {
      const saved = loadFinale();
      if (saved && saved.id === want) {
        setEcho(saved.echo);
        setNotes(saved.notes);
        setFinaleId(want);
        setFinale(true);
      }
    } else if (!want && finaleId) {
      // Spelaren gick tillbaka: sidan stängs utan en ny adress.
      clearFinale();
      setFinaleId(null);
      setFinale(false);
      setEcho(null);
      setNotes([]);
      setAfterLine(null);
      setAfterLine(null);
      setBefore(null);
      setOpened(null);
    }
  }, [finaleItem, finaleId, scope]);
  useEffect(() => {
    onFinale?.(finale);
  }, [finale, onFinale]);
  useEffect(() => () => onFinale?.(false), [onFinale]);
  const [journal, setJournal] = useState<JournalEntry[] | null>(null);
  const [journalError, setJournalError] = useState(false);
  const [journalTry, setJournalTry] = useState(0);
  const [changes, setChanges] = useState<{ at: string; line: string }[]>([]);
  const here = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const running = props.current?.runId ?? null;
  // Människorna rollen har mött: deras namn i texten blir länkar till akten.
  const people = usePeople(props.client, props.characterId, running);
  // Giovannikrönikan: personregistret i stället för Vinterhamns personakter (feedbacken 13 december).
  // Spelets funktioner (designgenomgången 14 december): gemensamma i båda spelen eller unika för ett.
  const { features, words } = useGame();
  const year = useProfile().year;
  const giovanni = features.register;
  const register = useRegister(
    props.client,
    props.characterId,
    `${props.current?.storyId ?? ""}:${props.current?.revision ?? 0}`,
    giovanni,
  );
  const archive = useEnding(scope === "city" ? props.client : null, props.characterId, running);
  // När en story börjar, till exempel från I natt, ska den synas och få fokus på sin rubrik.
  useEffect(() => {
    if (!running) return;
    setFinale(false);
    // En ny berättelse börjar: den förra sista sidan och dess adress släpps.
    if (latest.current.finaleId) {
      clearFinale();
      setFinaleId(null);
      latest.current.onFinaleRoute?.(null);
    }
    here.current?.scrollIntoView({ block: "start" });
    heading.current?.focus({ preventScroll: true });
  }, [running]);
  // Dagboken hämtas när ingen berättelse pågår. Ett svar som kommer efter ett nyare anrop kastas, så att en
  // långsam hämtning från före berättelsen inte skriver över dagboken efter den. Går hämtningen inte igenom
  // står det så, i stället för att dagboken försvinner.
  useEffect(() => {
    if (running) return;
    let current = true;
    setJournalError(false);
    void callFn<{ entries: JournalEntry[]; transformations?: { at: string; line: string }[] }>(
      props.client,
      "stories/journal",
      {},
      { characterId: props.characterId, retry: true },
    ).then((r) => {
      if (!current) return;
      if (!r.ok) {
        setJournalError(true);
        return;
      }
      setJournal(r.data.entries);
      setChanges(r.data.transformations ?? []);
    });
    return () => {
      current = false;
    };
  }, [running, props.client, props.characterId, journalTry]);

  async function start(id: string) {
    setBusy(true);
    setStarting(id);
    setError(null);
    setEcho(null);
    setNotes([]);
    setAfterLine(null);
    setBefore(null);
    setOpened(null);
    const r = await callFn<{ current: StoryView }>(
      props.client,
      "stories/start",
      { storyId: id },
      { characterId: props.characterId },
    );
    setBusy(false);
    setStarting(null);
    if (r.ok) {
      props.setCurrent(r.data.current);
      props.onDone();
      // En berättelse på platsen spelas på stadens sida, som andra berättelser. Samtal stannar här.
      const item = props.stories?.find((x) => x.id === id);
      if (scope === "here" && item && !item.conversation) props.onGo?.("view:map");
    } else setError(r.error.detail);
  }

  async function pick(choiceId: string) {
    setConfirming(null);
    if (!props.current) return;
    setBusy(true);
    setError(null);
    const chosen = props.current.choices.find((x) => x.id === choiceId);
    setPicking({ id: choiceId, roll: !!chosen?.roll, slow: false });
    const slow = window.setTimeout(() => setPicking((p) => (p ? { ...p, slow: true } : p)), 3000);
    // En nyckel per avsikt: skickas valet igen, till exempel efter ett tappat svar, verkställs det en gång.
    const key = crypto.randomUUID();
    const body = { runId: props.current.runId, choiceId, revision: props.current.revision, key };
    type Res = {
      roll: { dice: number[]; result: string } | null;
      text: string | null;
      done: boolean;
      notes?: string[];
      /** Efteråt: en rad om den rollen skadade, också när samvetet inte prövades. */
      after?: { name: string; line: string } | null;
      current: StoryView | null;
      /** Det som valet öppnade, enligt servern. */
      opened?: StoryListItem[];
    };
    // Nyckeln gör att valet verkställs en gång även om svaret tappas och anropet görs om.
    const r = await callFn<Res>(props.client, "stories/choose", body, {
      characterId: props.characterId,
      retry: true,
    });
    window.clearTimeout(slow);
    setPicking(null);
    setBusy(false);
    if (!r.ok) {
      setError(r.error.detail);
      // Ett val från en äldre bild: visa läget som det är nu, så att spelaren kan välja igen.
      const now = (r.error as { current?: StoryView | null }).current;
      if (now !== undefined) props.setCurrent(now);
      return;
    }
    const roll = r.data.roll
      ? `${r.data.roll.dice.join(" ")} · ${RESULT_TEXT[r.data.roll.result] ?? ""}`
      : null;
    setEchoDice(r.data.roll ?? null);
    setEcho(
      [r.data.roll ? RESULT_TEXT[r.data.roll.result] : null, r.data.text].filter(Boolean).join(" ") || null,
    );
    setNotes(r.data.notes ?? []);
    setAfterLine(r.data.after ?? null);
    if (r.data.done) {
      setBefore(new Set((props.stories ?? []).filter((s) => s.status === "open").map((s) => s.id)));
      setOpened(r.data.opened ?? null);
    }
    const ended = !r.data.current;
    if (ended && scope === "city") {
      setFinale(true);
      const sid = props.current?.storyId;
      if (sid) {
        saveFinale({
          id: sid,
          echo: [roll, r.data.text].filter(Boolean).join(" ") || null,
          notes: r.data.notes ?? [],
        });
        setFinaleId(sid);
        props.onFinaleRoute?.(sid);
      }
    }
    props.setCurrent(r.data.current);
    props.onDone();
    // Utfallet läses först, sedan scenens nästa sida och valen: sidan börjar om överst, och fokus står på det som
    // hände när berättelsen är slut, annars på scenens rubrik (genomspelningen 12 dec).
    window.setTimeout(() => {
      if (scope === "city") window.scrollTo({ top: 0, behavior: "auto" });
      else here.current?.scrollIntoView({ block: "start" });
      if (ended) resultHeading.current?.focus({ preventScroll: true });
      else heading.current?.focus({ preventScroll: true });
    }, 60);
  }

  async function back() {
    if (!props.current) return;
    setBusy(true);
    setError(null);
    const r = await callFn<{ current: StoryView | null }>(
      props.client,
      "stories/back",
      { runId: props.current.runId },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) return setError(r.error.detail);
    setEcho(null);
    setNotes([]);
    setAfterLine(null);
    props.setCurrent(r.data.current);
  }

  async function leave() {
    if (!props.current) return;
    setBusy(true);
    setError(null);
    const r = await callFn(
      props.client,
      "stories/leave",
      { runId: props.current.runId },
      { characterId: props.characterId },
    );
    setBusy(false);
    if (!r.ok) {
      setError(r.error.detail);
      return;
    }
    setEcho(
      "Du går därifrån. Det som redan har hänt står kvar. Du kan fortsätta där du slutade utan att betala timmarna igen.",
    );
    setNotes([]);
    setAfterLine(null);
    props.setCurrent(null);
    props.onDone();
  }

  const isConversation = (id: string) => !!props.stories?.find((x) => x.id === id)?.conversation;
  const c =
    props.current && isConversation(props.current.storyId) === (scope === "here") ? props.current : null;
  const voicesNow = c ? (c.voices ?? (c.voice ? [c.voice] : [])) : [];
  const partNow = c && features.parts ? giovanniPart(c.storyId, year) : null;
  // Trådens nästa steg först, sedan resten i den ordning de kom.
  const list = [...(props.stories ?? [])]
    // Här: samtal med den som står här, och berättelser som utspelar sig på platsen (fjärde omtestet).
    .filter((s) =>
      scope === "here" ? !!s.conversation?.here || (!s.conversation && !!s.place?.here) : !s.conversation,
    )
    .sort(
      (a, b) =>
        Number(!!b.thread && b.status === "open") - Number(!!a.thread && a.status === "open") ||
        (a.thread?.step ?? 0) - (b.thread?.step ?? 0),
    );
  // Kategorierna som finns i listan just nu, i den ordning de är definierade.
  const kinds = Object.keys(STORY).filter((k) => list.some((s) => s.categories?.includes(k)));
  // Ett sparat filter som inte finns i den här staden visar allt.
  // Det som öppnades står under Vägar vidare i kvittot; listan under visar det inte en gång till
  // (designgenomgången 14 december: dubbla Starta-knappar).
  const nextIds = new Set(
    !c && before && (echo || notes.length > 0 || afterLine)
      ? (opened ?? (props.stories ?? []).filter((s) => s.status === "open" && !before.has(s.id)))
          .slice(0, 4)
          .map((s) => s.id)
      : [],
  );
  const shown = (
    filter === "all" || !kinds.includes(filter) ? list : list.filter((s) => s.categories?.includes(filter))
  ).filter((s) => !nextIds.has(s.id));
  if (scope === "here" && !c && list.length === 0 && !echo) return null;
  // En annan berättelse pågår: samtalen får vänta.
  if (scope === "here" && !c && props.current) return null;
  function closeResult() {
    setEcho(null);
    setNotes([]);
    setAfterLine(null);
    setBefore(null);
    setOpened(null);
    if (finale) {
      clearFinale();
      setFinaleId(null);
      props.onFinaleRoute?.(null);
    }
    setFinale(false);
  }
  // Sista sidan har alltid ett kort, också när det sista valet saknar text: adressen (slut-<id>) pekar på det.
  const resultCard = (echo || notes.length > 0 || afterLine || (finale && finaleId)) && (
    <div
      ref={result}
      id={finale && finaleId ? `slut-${finaleId}` : undefined}
      className={`mk-card outcome result-card${c ? "" : " result-final"}`}
      role="status"
    >
      <div className="mk-row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
        <h3 ref={resultHeading} tabIndex={-1} className="overline" style={{ margin: 0 }}>
          {c ? "Det som hände" : "Så gick det"}
        </h3>
        <button className="btn btn-quiet" aria-label="Stäng" onClick={closeResult}>
          ×
        </button>
      </div>
      {echoDice && (
        <div className="tarningar" aria-label={`Tärningarna: ${echoDice.dice.join(", ")}`}>
          <Ikon namn="tarning" storlek={18} />
          {echoDice.dice.map((d, i) => (
            <span
              key={i}
              className={`tarning ${d === 10 ? "tarning-tio" : d === 1 ? "tarning-etta" : ""}`}
              title={d === 10 ? "10" : d === 1 ? "1: tar bort en lyckad" : String(d)}
            >
              {d}
            </span>
          ))}
        </div>
      )}
      {echo && (
        <p className="t-prose" style={{ margin: "6px 0" }}>
          <PeopleText text={echo} people={people} onOpen={(slug) => props.onGo?.(`person:${slug}`)} />
        </p>
      )}
      {afterLine && (
        <p className="inner-voice voice-efterat t-prose-small" style={{ maxWidth: "65ch" }}>
          <span className="t-ui-label">{afterLine.name}:</span> <i>{afterLine.line}</i>
        </p>
      )}
      {notes.length > 0 && (
        <ul className="result-notes" aria-label="Det här ändrades">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {!c && before && (
        <NextSteps
          opened={opened ?? (props.stories ?? []).filter((s) => s.status === "open" && !before.has(s.id))}
          hoursLeft={props.hoursLeft}
          hoursMax={props.hoursMax}
          busy={busy}
          onStart={(id) => void start(id)}
          onGo={props.onGo}
        />
      )}
      {!c && finale && props.nextPart && (
        <div className="mk-row" style={{ gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button className="btn btn-primary" onClick={props.nextPart.onClick}>
            {props.nextPart.label}
          </button>
        </div>
      )}
      {!c && finale && (
        <div className="mk-row" style={{ gap: 8, marginTop: 12, flexWrap: "wrap" }}>
          <button className="btn" onClick={closeResult}>
            Tillbaka till staden
          </button>
        </div>
      )}
    </div>
  );
  return (
    <section
      ref={here}
      id={scope === "here" ? "samtalet" : "berattelsen"}
      style={{ marginTop: scope === "here" ? 16 : 40, scrollMarginTop: 16 }}
    >
      <h2
        className={c && scope === "city" ? "visually-hidden" : "t-display-l"}
        style={c && scope === "city" ? undefined : { fontSize: scope === "here" ? 22 : 28, margin: 0 }}
      >
        {scope === "here" ? (list.some((s) => !s.conversation) ? "Här i natt" : "Samtal här") : words.tonight}
      </h2>
      {error && (
        <p role="alert" className="t-blood">
          {error}
        </p>
      )}
      {!(c && scope === "city") && resultCard}
      {c ? (
        <div className={scope === "city" ? "scen-uppslag" : undefined}>
          <article
            className={`${scope === "city" ? "scen-sidan" : "mk-card"} story-card register-${c.register ?? "street"}`}
            style={{ marginTop: 12 }}
            aria-labelledby="story-title"
          >
            {/* Det som hände står först på nästa sida: följden läses före den nya scenen och valen (14 december). */}
            {scope === "city" && resultCard}
            {c.perspective && (
              <div className="register-court-head perspective-head">
                <Icon name="mask" />I natt är du {c.perspective.name}
              </div>
            )}
            {c.register === "court" && (
              <div className="register-court-head" aria-hidden="true">
                <Icon name="crown" />
                Inför hovet
              </div>
            )}
            <div className="t-ui-caption muted scen-kicker">
              {features.parts && partNow && (
                <span className="scen-del">
                  <Ikon namn={DELENS_IKON[partNow]} storlek={14} />
                  Del {ROMAN[partNow]}
                  <span className="scen-del-sep"> · </span>
                </span>
              )}
              {props.stories?.find((x) => x.id === c.storyId)?.area ?? c.area} ·{" "}
              {c.hours === 0
                ? "ett ögonblick"
                : `${c.hours} ${c.hours === 1 ? "timme" : "timmar"} betald när du började`}
            </div>
            <h3
              id="story-title"
              ref={heading}
              tabIndex={-1}
              className={scope === "city" ? "t-display-l scen-titel" : "t-title"}
              style={scope === "city" ? undefined : { fontSize: 22, margin: "4px 0" }}
            >
              {c.title}
            </h3>
            {c.present && c.present.length > 0 && (
              <div className="tags story-present" aria-label="Närvarande">
                <span className="t-ui-caption muted">Här är:</span>
                {c.present.map((p) => (
                  <Tag key={p} tone="muted" icon="person">
                    {p}
                  </Tag>
                ))}
              </div>
            )}
            {c.brief && <BriefCard brief={c.brief} />}
            {features.placeNotes && <PlaceNote note={c.place_note} />}
            <p className="t-prose" style={{ maxWidth: "65ch" }}>
              {giovanni ? (
                <RegisterText text={c.text} people={register} />
              ) : (
                <PeopleText text={c.text} people={people} onOpen={(slug) => props.onGo?.(`person:${slug}`)} />
              )}
            </p>
            {giovanni && <Introductions items={c.introductions} />}
            {c.notices && c.notices.length > 0 && (
              <aside className="story-notices" aria-label="Det bara du lägger märke till">
                {c.notices.map((n) => (
                  <p key={n} className="t-prose-small">
                    <Tag tone="moon" icon="eye">
                      Bara du
                    </Tag>{" "}
                    {n}
                  </p>
                ))}
              </aside>
            )}
            {voicesNow.length > 0 && (
              // Smal skärm: det inre livet hopfällt under texten (ritytan Scenen, mobil). Hungern och Odjuret står
              // öppna, för de väntar inte på att bli tillfrågade. På bred skärm står rösterna i marginalen.
              <details
                className="inre-hopfallt rost-inline"
                open={voicesNow.some((v) => HUNGER_VOICES.has(v.name)) || undefined}
              >
                <summary>
                  <Ikon namn="rost" storlek={16} /> Det inre livet ·{" "}
                  {voicesNow.length === 1 ? "en röst" : `${voicesNow.length} röster`}
                </summary>
                {voicesNow.map((v) => (
                  <p
                    key={`${v.id}:${v.line}`}
                    className={`inner-voice ${voiceTone(v.name)} voice-${v.id.replace(/[^a-z-]/g, "-")}${HUNGER_VOICES.has(v.name) ? " inner-hunger" : ""} t-prose-small`}
                    style={{ maxWidth: "65ch" }}
                  >
                    <span className="t-ui-label">{v.name}:</span> <i>{v.line}</i>
                  </p>
                ))}
              </details>
            )}
            <ol
              className="mk-col scen-val"
              style={{ gap: 10, padding: 0, listStyle: "none" }}
              aria-label="Dina val"
            >
              {c.choices.map((ch) => (
                <li
                  key={ch.id}
                  className={`story-choice${ch.available ? "" : " locked"}${picking?.id === ch.id ? " picked" : ""}`}
                >
                  <button
                    className="btn btn-quiet story-choice-button"
                    disabled={busy || !ch.available}
                    aria-busy={picking?.id === ch.id || undefined}
                    aria-describedby={`choice-${ch.id}-meta`}
                    aria-expanded={ch.binding ? confirming === ch.id : undefined}
                    onClick={() =>
                      ch.binding ? setConfirming(confirming === ch.id ? null : ch.id) : pick(ch.id)
                    }
                  >
                    {ch.label}
                  </button>
                  <div id={`choice-${ch.id}-meta`} className="t-ui-caption story-choice-meta">
                    {ch.intent && <span>{ch.intent} </span>}
                    {features.choiceCosts && (ch.costs || ch.binding || ch.sin) && (
                      <span className="val-folj" aria-label="Följder">
                        {ch.costs?.blood ? (
                          <span className="folj folj-blod" title="Kostar blod">
                            <Ikon namn="blod" storlek={14} /> {ch.costs.blood} blod
                          </span>
                        ) : null}
                        {ch.costs?.willpower ? (
                          <span className="folj folj-vilja" title="Kostar Vilja">
                            <Ikon namn="vilja" storlek={14} /> {ch.costs.willpower} Vilja
                          </span>
                        ) : null}
                        {ch.sin || ch.costs?.humanity ? (
                          <span className="folj folj-manniskan" title="Kan kosta Mänsklighet">
                            <Ikon namn="manniskan" storlek={14} />{" "}
                            {ch.costs?.humanity ? `${ch.costs.humanity} Mänsklighet` : "Mänskligheten"}
                          </span>
                        ) : null}
                        {ch.binding ? (
                          <span className="folj folj-sigill" title="Bindande: går inte att ta tillbaka">
                            <Ikon namn="sigill" storlek={14} /> Bindande
                          </span>
                        ) : null}
                      </span>
                    )}
                    {ch.traits && ch.traits.length > 0 && (
                      <span className="trait-chips" aria-label="Det som slås">
                        <Ikon namn="tarning" storlek={14} />
                        {ch.traits.map((t) => (
                          <span
                            key={t.ref}
                            className={`trait-chip trait-${t.kind}`}
                            title={TRAIT_KIND_LABEL[t.kind]}
                          >
                            {t.label}
                          </span>
                        ))}
                      </span>
                    )}
                    {ch.available ? (
                      ch.roll ? (
                        <span className={`chip ${CHANCE_CLASS[ch.chance ?? "Rimliga"]}`}>
                          {ch.dice
                            ? `${ch.dice.pool} ${ch.dice.pool === 1 ? "tärning" : "tärningar"} mot ${ch.dice.difficulty} · ${ch.chance} chanser`
                            : `Slag · ${ch.chance} chanser`}
                        </span>
                      ) : (
                        <span className="chip">Inget slag</span>
                      )
                    ) : (
                      <span className="muted">{ch.locked ?? "Inte möjligt just nu."}</span>
                    )}
                    {ch.audience === "public" && (
                      <Tag tone="brass" icon="people">
                        Inför alla
                      </Tag>
                    )}
                    {ch.audience === "private" && (
                      <Tag tone="moon" icon="person">
                        Enskilt
                      </Tag>
                    )}
                    {ch.ends && <span className="muted"> · Avslutar berättelsen</span>}
                    {ch.risk && <span className="t-amber"> · Risk: {ch.risk}</span>}
                    {ch.sin && <span className="sin-warning t-blood"> · {ch.sin}</span>}
                    {ch.breaks && <span className="sin-warning t-blood"> · {ch.breaks}</span>}
                    {ch.tends && ch.tends.length > 0 && (
                      <span className="story-tends muted">
                        {" "}
                        · Brukar leda till: {ch.tends.join(", ").toLowerCase()}
                      </span>
                    )}
                  </div>
                  {ch.beast && (
                    <p className="t-ui-caption t-blood story-beast" style={{ margin: "2px 0 0" }}>
                      <Icon name="blood" /> {ch.beast}
                    </p>
                  )}
                  {ch.binding && confirming === ch.id && (
                    <div className="story-binding mk-col" role="group" aria-label="Bekräfta">
                      <p className="t-ui-caption" style={{ margin: 0 }}>
                        Det här är bindande. {ch.binding.witnesses}
                      </p>
                      <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
                        <button className="btn btn-primary" disabled={busy} onClick={() => pick(ch.id)}>
                          {ch.binding.confirm}
                        </button>
                        <button className="btn btn-quiet" disabled={busy} onClick={() => setConfirming(null)}>
                          Tillbaka till valen
                        </button>
                      </div>
                    </div>
                  )}
                  {ch.helps && ch.available && (
                    <details className="t-ui-caption story-choice-helps">
                      <summary>Visa förutsättningar</summary>
                      {ch.helps}
                    </details>
                  )}
                </li>
              ))}
            </ol>
            <p className="t-ui-caption scen-vantar" aria-live="polite">
              {picking
                ? picking.slow
                  ? "Spelservern arbetar fortfarande. Valet är mottaget och räknas bara en gång, så stanna kvar."
                  : picking.roll
                    ? "Tärningarna rullas och valet sparas …"
                    : "Valet sparas …"
                : ""}
            </p>
            <div className="mk-row" style={{ gap: 8, flexWrap: "wrap" }}>
              {c.canBack && (
                <button className="btn btn-quiet" disabled={busy} onClick={() => void back()}>
                  ← Backa
                </button>
              )}
              {c.locked ? (
                // En låst berättelse (G4): rollen kan inte gå, och det är berättelsen som håller henne, inte ett fel.
                <span className="t-ui-caption">Du kan inte gå härifrån. Inte än.</span>
              ) : (
                <button className="btn btn-quiet" disabled={busy} onClick={leave}>
                  Gå därifrån och fortsätt senare
                </button>
              )}
            </div>
          </article>
          {scope === "city" && (
            <aside className="scen-marginal" aria-label="Marginalen">
              {/* Marginalen (ritytan Scenen, dator): det inre livet, Mänsklighetens ljus och det som hände efter
                  förra valet. Samma i båda spelen. */}
              {features.innerLife && voicesNow.length > 0 && (
                <section className="inre-livet" aria-label="Det inre livet">
                  <div className="lager-rubrik inre-rubrik">
                    <Ikon namn="rost" storlek={16} /> Det inre livet
                  </div>
                  {voicesNow.map((v) => (
                    <p
                      key={`m:${v.id}:${v.line}`}
                      className={`inre-rost ${voiceTone(v.name)}${HUNGER_VOICES.has(v.name) ? " inner-hunger" : ""}`}
                    >
                      <span className="inre-namn">{v.name}</span>
                      <i>{v.line}</i>
                    </p>
                  ))}
                </section>
              )}
              {features.humanityCandles && typeof props.humanity === "number" && (
                <section className="marginal-ljus" aria-label="Mänskligheten">
                  <HumanityCandles value={props.humanity} />
                </section>
              )}
              <p className="t-ui-caption muted" style={{ margin: 0 }}>
                Scenen sparas efter varje val. Det som hände står överst på nästa sida.
              </p>
            </aside>
          )}
        </div>
      ) : (
        <>
          {scope === "city" && kinds.length > 2 && (
            <div
              className="tags story-filter"
              role="group"
              aria-label="Visa berättelser"
              style={{ marginTop: 12 }}
            >
              {["all", ...kinds].map((k) => (
                <button
                  key={k}
                  className={`btn btn-quiet filter-chip${filter === k ? " on" : ""}`}
                  aria-pressed={filter === k}
                  onClick={() => setFilter(k)}
                >
                  {k === "all" ? (
                    "Alla"
                  ) : (
                    <Tag tone={STORY[k]!.tone} icon={STORY[k]!.icon}>
                      {STORY[k]!.label}
                    </Tag>
                  )}
                </button>
              ))}
            </div>
          )}
          {props.hoursLeft === 0 && (
            <p className="mk-card t-prose-small" role="note" style={{ marginTop: 12 }}>
              {cannotAfford(1, 0)}
            </p>
          )}
          {(() => {
            // Nätterna i staden (14 december): fönstret mellan två huvudscener, med klockan och ryktet.
            const n = shown.find((s) => s.night && s.status === "open")?.night;
            return n ? (
              <section
                className="mk-card natter-kort"
                aria-labelledby="natter-rubrik"
                style={{ marginTop: 12 }}
              >
                <div className="overline">Nätterna emellan</div>
                <h3 id="natter-rubrik" className="t-title" style={{ fontSize: 20, margin: "2px 0 4px" }}>
                  {n.title}
                </h3>
                <p className="t-prose-small" style={{ margin: 0 }}>
                  {n.intro}
                </p>
                <p className="t-ui-caption" style={{ margin: "6px 0 0" }}>
                  <span
                    className="natter-klocka"
                    aria-label={`${n.total - n.used} av ${n.total} nätter kvar`}
                  >
                    {Array.from({ length: n.total }, (_, i) => (
                      <span key={i} className={i < n.used ? "natt brunnen" : "natt"} aria-hidden="true" />
                    ))}
                  </span>{" "}
                  {n.total - n.used === 1 ? "En natt kvar." : `${n.total - n.used} nätter kvar.`} Varje scen
                  här tar en natt. Krönikan väntar så länge du vill, men nätterna räcker inte till allt.{" "}
                  {n.rumor}
                </p>
              </section>
            ) : null;
          })()}
          <div className="card-grid" style={{ marginTop: 12 }}>
            {props.stories === null && <p className="muted">Hämtar…</p>}
            {/* Löftena förklaras en gång över listan, inte under varje mänsklig berättelse (genomspelningen 12 dec). */}
            {props.vowsPending &&
              shown.some((s) => s.status === "open" && s.categories?.includes("humanity")) && (
                <p className="t-ui-caption muted" style={{ margin: "8px 0 0" }}>
                  Du har inte valt dina löften än. De gäller från natten du sparar dem i I natt; det du gör
                  före dess bryter inget löfte, men samvetet minns det ändå.
                </p>
              )}
            {shown.map((s) => (
              <div
                key={s.id}
                id={`story-${s.id}`}
                className={`mk-card mk-col lift edge accent-${STORY[s.categories?.[0] ?? ""]?.tone ?? "muted"}`}
              >
                <div className="tags">
                  {(s.categories ?? [])
                    .filter((k) => STORY[k])
                    .map((k) => (
                      <Tag key={k} tone={STORY[k]!.tone} icon={STORY[k]!.icon}>
                        {STORY[k]!.label}
                      </Tag>
                    ))}
                </div>
                <div className="t-ui-caption muted">
                  {s.thread ? `${s.thread.title}, del ${s.thread.step} · ` : ""}
                  {s.web ? `Spår: ${s.web.title} · ` : ""}
                  {s.area} ·{" "}
                  {s.night
                    ? "en natt"
                    : s.locked && s.status === "open"
                      ? "krönikan går vidare"
                      : s.hours === 0
                        ? "ett ögonblick, kostar ingen tid"
                        : s.status === "paused"
                          ? "redan betald, att fortsätta kostar inget"
                          : costLine(s.hours, props.hoursLeft, props.hoursMax)}
                </div>
                <div className="t-title" style={{ fontSize: 20 }}>
                  {s.title}
                </div>
                <p className="t-prose-small">{s.teaser}</p>
                {s.perspective && (
                  <Tag tone="moon" icon="mask">
                    Perspektiv: {s.perspective.name}
                  </Tag>
                )}
                {s.brief && s.status === "open" && <BriefCard brief={s.brief} open={false} />}

                {s.status === "open" && props.hoursLeft != null && props.hoursLeft < s.hours ? (
                  <span className="t-ui-caption muted">
                    {props.hoursLeft === 0
                      ? "Väntar till nästa natt."
                      : cannotAfford(s.hours, props.hoursLeft, "Den här berättelsen")}
                  </span>
                ) : s.status === "paused" ? (
                  <StartButton
                    busy={busy}
                    starting={starting === s.id}
                    label="Fortsätt där du slutade"
                    name={`Fortsätt ${s.title}`}
                    onClick={() => void start(s.id)}
                  />
                ) : s.status === "open" ? (
                  <StartButton
                    busy={busy}
                    starting={starting === s.id}
                    label={s.conversation ? `Tala med ${s.conversation.npc}` : "Starta"}
                    name={s.conversation ? `Tala med ${s.conversation.npc}` : `Starta ${s.title}`}
                    onClick={() => void start(s.id)}
                  />
                ) : (
                  <span className="t-ui-caption muted">
                    {s.status === "resting"
                      ? "Du har redan varit där."
                      : s.status === "active"
                        ? "Pågår."
                        : "Klar."}
                  </span>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      {scope === "city" && !c && journalError && (
        <p className="t-ui-caption muted" role="status" style={{ marginTop: 32 }}>
          Dagboken kunde inte hämtas.{" "}
          <button className="btn btn-quiet" onClick={() => setJournalTry((n) => n + 1)}>
            Försök igen
          </button>
        </p>
      )}
      {scope === "city" && !c && journal && journal.length > 0 && (
        <section aria-labelledby="dagbok-heading" style={{ marginTop: 32, maxWidth: 640 }}>
          <h3 id="dagbok-heading" className="t-ui-heading">
            Dagbok
          </h3>
          {changes.length > 0 && (
            <div className="mk-card transformation" style={{ marginBottom: 8 }}>
              <div className="t-ui-label">Förvandlingen</div>
              <p className="t-ui-caption muted" style={{ margin: "2px 0 6px" }}>
                Första gången du bröt vart och ett av dina löften. Bryter du ett igen står det i kvittot.
              </p>
              {changes.map((t) => (
                <p key={t.at} className="t-prose-small" style={{ margin: "4px 0" }}>
                  {t.line}
                </p>
              ))}
            </div>
          )}
          <div className="mk-col" style={{ gap: 8 }}>
            {journal.map((j) => (
              <details key={j.id} className="mk-card">
                <summary className="t-ui-label">
                  {j.title}
                  {j.status === "paused" ? (
                    <span className="t-ui-caption muted"> · pausad</span>
                  ) : (
                    j.endedAt && (
                      <span className="t-ui-caption muted">
                        {" "}
                        ·{" "}
                        {features.chapters
                          ? (() => {
                              const t = tidFor(j.storyId ?? null);
                              return t ? tidText(t) : "i krönikan";
                            })()
                          : when(j.endedAt)}
                      </span>
                    )
                  )}
                </summary>
                {j.lines.map((l, i) => (
                  <p key={i} className="t-prose-small">
                    {l}
                  </p>
                ))}
              </details>
            ))}
          </div>
        </section>
      )}
      {scope === "city" && !c && <Kronikan client={props.client} characterId={props.characterId} />}
      {scope === "city" && !c && archive && <ArchiveSection archive={archive.archive} />}
    </section>
  );
}

/**
 * Vägen vidare när en berättelse är slut: det som öppnades av den. Ett samtal med någon som står på en annan
 * plats går inte att börja härifrån, så då leder knappen till kartan.
 */
function NextSteps(props: {
  opened: StoryListItem[];
  hoursLeft?: number | null;
  hoursMax?: number | null;
  busy: boolean;
  onStart: (id: string) => void;
  onGo?: (to: string) => void;
}) {
  return (
    <div className="next-steps">
      <div className="t-ui-label">Vägar vidare</div>
      {props.opened.length === 0 ? (
        <p className="t-ui-caption muted" style={{ margin: 0 }}>
          Det här öppnade inget nytt. Det som väntar står i I natt, och kartan visar vart du kan gå.
          {props.onGo && (
            <>
              {" "}
              <button className="btn btn-quiet" onClick={() => props.onGo!("view:map")}>
                Till kartan
              </button>
            </>
          )}
        </p>
      ) : (
        <ul className="next-list">
          {props.opened.slice(0, 4).map((s) => (
            <li key={s.id}>
              <span className="t-ui-label">{s.title}</span>
              <span className="t-ui-caption muted">
                {" "}
                · {s.area} · {costLine(s.hours, props.hoursLeft, props.hoursMax)}
              </span>
              <div className="t-prose-small">{s.teaser}</div>
              {s.brief && s.status === "open" && <BriefCard brief={s.brief} open={false} />}
              {s.conversation && !s.conversation.here ? (
                <button className="btn" onClick={() => props.onGo?.("view:map")}>
                  {s.conversation.npc} finns i {s.area}. Gå dit på kartan
                </button>
              ) : (
                <StartButton
                  busy={props.busy}
                  starting={false}
                  label={s.conversation ? `Tala med ${s.conversation.npc}` : "Starta"}
                  name={s.conversation ? `Tala med ${s.conversation.npc}` : `Starta ${s.title}`}
                  onClick={() => props.onStart(s.id)}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Mötesunderlaget, som seneschalen skickar inför ett möte vid hovet. */
export function BriefCard(props: { brief: CourtBrief; open?: boolean }) {
  const b = props.brief;
  return (
    <details className="mk-card brief-card" open={props.open ?? true}>
      <summary className="t-ui-label">Mötesunderlag från seneschalen</summary>
      <dl className="t-prose-small brief-list">
        <dt className="t-ui-caption muted">Mötets fråga</dt>
        <dd>{b.question}</dd>
        <dt className="t-ui-caption muted">Vem beslutar</dt>
        <dd>{b.decides}</dd>
        <dt className="t-ui-caption muted">Förslagen</dt>
        <dd>
          <ul>
            {b.proposals.map((p) => (
              <li key={p.text}>
                {p.text} <span className="muted">{p.status}</span>
              </li>
            ))}
          </ul>
        </dd>
        <dt className="t-ui-caption muted">Kända positioner</dt>
        <dd>
          <ul>
            {b.positions.map((p) => (
              <li key={p.who}>
                <b>{p.who}:</b> {p.stance}
              </li>
            ))}
          </ul>
        </dd>
        <dt className="t-ui-caption muted">Risker</dt>
        <dd>
          <ul>
            {b.risks.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </dd>
      </dl>
    </details>
  );
}

/**
 * Knappen som startar en berättelse. Det tillgängliga namnet säger vilken ("Starta Lucia i skolan"), och medan
 * servern öppnar scenen säger knappen det direkt (omtestet 7 december, NG1).
 */
function StartButton(props: {
  busy: boolean;
  starting: boolean;
  label: string;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      className="btn"
      disabled={props.busy}
      aria-busy={props.starting}
      aria-label={props.starting ? "Öppnar scenen" : props.name}
      onClick={props.onClick}
    >
      {props.starting ? "Öppnar scenen …" : props.label}
    </button>
  );
}

/** Scenens sista sida, sparad för omladdning i samma flik. Bara det spelaren redan har sett. */
interface SavedFinale {
  id: string;
  echo: string | null;
  notes: string[];
}
const FINALE_KEY = "scenslut";
function saveFinale(f: SavedFinale) {
  try {
    sessionStorage.setItem(FINALE_KEY, JSON.stringify(f));
  } catch {
    /* utan lagring fungerar sidan ändå, bara inte efter omladdning */
  }
}
export function loadFinale(): SavedFinale | null {
  try {
    const raw = sessionStorage.getItem(FINALE_KEY);
    const f = raw ? (JSON.parse(raw) as SavedFinale) : null;
    return f && typeof f.id === "string" && Array.isArray(f.notes) ? f : null;
  } catch {
    return null;
  }
}
function clearFinale() {
  try {
    sessionStorage.removeItem(FINALE_KEY);
  } catch {
    /* inget att städa */
  }
}
