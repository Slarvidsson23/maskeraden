import { AmbitionCard, HumanityCard, PromisesCard, VowsCard } from "./views/Manniskan.tsx";
import { TimeCard } from "./views/DinTid.tsx";
import { PaverkadeCard } from "./views/Paverkade.tsx";
import { PhoneDock, PhoneView } from "./views/Telefonen.tsx";
import { RoutesPanel } from "./views/Vagar.tsx";
import { RestartCard, RestButton } from "./views/Vila.tsx";
import { ModeContext, useGameModeLoader } from "./lib/mode.ts";
import { ProfileContext, useProfileLoader, viewAllowed } from "./lib/moduler.ts";
import { FeatsCard } from "./views/Bedrifter.tsx";
import { useCallback, useEffect, useState } from "react";
import {
  CLANS as CLAN_INFO,
  type ClanId,
  GAME_FEATURES,
  GAME_WORDS,
  generationLimits,
} from "@maskeraden/rules-engine";
import { CLAN_IDS, type Clan } from "@maskeraden/ui";
import { AppShell, type ViewId } from "./shell/AppShell.tsx";
import { Toast, type ToastMessage } from "./shell/Toast.tsx";
import { Lotsen, lotsSeen, markLotsSeen, type TourId } from "./shell/Lotsen.tsx";
import { NextMoves, nextMoves } from "./views/NastaDrag.tsx";
import { MaktKort } from "./views/Makten.tsx";
import { Provstrid } from "./views/Provstrid.tsx";
import { callFn } from "./lib/api.ts";
import {
  useAccount,
  useContacts,
  useCourt,
  useHuntingGrounds,
  usePlaces,
  useScene,
  useSheet,
  useStaffRolesState,
} from "./lib/game.ts";
import { supabase } from "./lib/supabase.ts";
import { firstSceneDone, nextThreadStep, useHaven, useInbox, useStories } from "./lib/city.ts";
import { usePersonTraces } from "./lib/foljder.ts";
import {
  useKnowledge,
  useMessages,
  usePersonas,
  usePrivatePlaces,
  useSanctions,
  useScenarios,
  useStanding,
} from "./lib/pilot.ts";
import { PersonasPanel, ScenePanel } from "./views/PilotPanels.tsx";
import { useCityMap, useNews, useSettings, useSheriff, useUnread } from "./lib/del2.ts";
import { CityMap, CourtAccess, ObservePanel, SettingsPanel, SheriffTab } from "./views/Del2Panels.tsx";
import { BoonsTab, DomainsTab, StandingTab } from "./views/StandingView.tsx";
import { useMyCharacters, useSession, type SessionState } from "./lib/session.ts";
import { ClansPanel, FactionsPanel } from "./views/Maktspelet.tsx";
import { RaceSection } from "./views/Valet.tsx";
import { SalonSection } from "./views/Salonger.tsx";
import { HuntSection } from "./views/Skattjakten.tsx";
import { ContactsView } from "./views/ContactsView.tsx";
import { ChapterMargin, NightMargin, useCompass } from "./views/Kompassen.tsx";
import { AccountCard, BugDialog } from "./views/Konto.tsx";
import { VemDuArCard } from "./views/VemDuAr.tsx";
import { useAttentionNotices, useBackgroundTick } from "./lib/notiser.ts";
import { EndingCard, useEnding } from "./views/Slutet.tsx";
import { requestOpenPerson } from "./views/Personakter.tsx";
import { AttentionPanel, CityKnowledgePanel, OpeningsPanel, WaitingPanel } from "./views/StadenPanels.tsx";
import { attentionBadges, useAttention, type AttentionItem } from "./lib/attention.ts";
import { PageRail, SubNav, usePageSections } from "./shell/PageRail.tsx";
import {
  fromHash,
  type NavOrigin,
  parseTarget,
  prefersReducedMotion,
  rememberOrigin,
  restoreOrigin,
  toHash,
} from "./lib/route.ts";
import { useCityKnowledge, useOpenings, useSeason } from "./lib/staden.ts";
import { CourtView } from "./views/CourtView.tsx";
import { CreatorView, GuestStart } from "./views/CreatorView.tsx";
import { GiovanniStart } from "./views/GiovanniStart.tsx";
import { PersonRegister, useRegister } from "./views/Registret.tsx";
import { Mellanspel } from "./views/Mellanspel.tsx";
import { INTERLUDES, NEXT_PART, PART_OF_ERA } from "@maskeraden/content";
import { Startsida } from "./views/Startsida.tsx";
import {
  gameOf,
  type GameId,
  giovanniPart,
  giovanniTime,
  rememberCharacter,
  rememberedCharacter,
} from "./lib/spel.ts";
import { HuntPanel } from "./views/HuntPanel.tsx";
import { HavenView } from "./views/HavenView.tsx";
import { RorelserView } from "./views/RorelserView.tsx";
import { SedanSist } from "./views/SedanSist.tsx";
import { Kvittot } from "./views/Kvittot.tsx";
import { InboxView, type InboxTab } from "./views/InboxView.tsx";
import { StoriesPanel } from "./views/StoriesPanel.tsx";
import { InreLivetView } from "./views/InreLivet.tsx";
import { SheetView } from "./views/SheetView.tsx";
import { LoginView } from "./views/LoginView.tsx";
import { adminHref, isAdminAddress, Spelledning } from "./views/Spelledning.tsx";
import { OnboardingView } from "./views/OnboardingView.tsx";
import { PlacesView, SceneView } from "./views/SceneView.tsx";
import { TonightView } from "./views/TonightView.tsx";

/** Alla klaner med ett märke, också de tretton i Giovannikrönikan (provspelet: Giovanni visades som okänd). */
const CLANS: readonly Clan[] = CLAN_IDS;

/** Hur stor del av natten (18.00–06.00, lokal tid) som har gått. */
export function nightProgress(now: Date): number {
  const h = now.getHours() + now.getMinutes() / 60;
  const sinceDusk = h >= 18 ? h - 18 : h < 6 ? h + 6 : 0;
  return Math.min(1, sinceDusk / 12);
}

/**
 * Varje inloggning får ett eget spel: när användaren byter (utloggning, ny gäst) byggs allt om från början, så att
 * inget från förra sessionen syns medan den nya hämtas (granskningens F4).
 */
export function App() {
  const session = useSession(supabase);
  const who = session.status === "signed_in" ? session.session.user.id : session.status;
  return <Game key={who} session={session} />;
}

function Game(props: { session: SessionState }) {
  const session = props.session;
  const signedIn = session.status === "signed_in";
  const { account, reload: reloadAccount } = useAccount(supabase, signedIn);
  const { characters, error, reload: reloadCharacters } = useMyCharacters(supabase, signedIn);
  // Vyn och fliken står i adressen (#/inkorg/kalender), så att bakåtknappen och omladdning fungerar.
  const [view, setViewRaw] = useState<ViewId>(() => fromHash(window.location.hash).view ?? "tonight");
  // Stället i vyn som en genväg leder till (M1): står i adressen, så att omladdning och Tillbaka hamnar rätt.
  const [item, setItem] = useState<string | undefined>(() => fromHash(window.location.hash).item);
  // Att byta vy på vanligt sätt lämnar stället bakom sig.
  const setView = useCallback((v: ViewId) => {
    rememberOrigin();
    setItem(undefined);
    setViewRaw(v);
  }, []);
  const [creating, setCreating] = useState(false);
  const [entering, setEntering] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [tour, setTour] = useState<TourId | null>(null);
  const [bug, setBug] = useState(false);
  const [syncing, setSyncing] = useState<null | "action" | "night">(null);
  // En berättelse har just tagit slut: dess sista sida står ensam i Staden tills spelaren går tillbaka.
  const [finale, setFinale] = useState(false);
  const openBug = useCallback(() => setBug(true), []);
  const closeBug = useCallback(() => setBug(false), []);
  const [lotsTick, setLotsTick] = useState(0);
  const closeTour = useCallback(() => setTour(null), []);
  const [contactsTab, setContactsTab] = useState<"people" | "factions" | "clans">("people");
  const [courtTab, setCourtTab] = useState<"court" | "standing" | "boons" | "domains" | "sheriff">("court");

  // Startsidan (13 december): spelaren väljer spel och spelomgång. Valet sparas, så att omladdning hamnar rätt.
  const [chosen, setChosenRaw] = useState<string | null>(() => rememberedCharacter());
  const choose = useCallback((id: string | null) => {
    rememberCharacter(id);
    setChosenRaw(id);
  }, []);
  // En ny spelomgång i ett spel: skaparen visas, och den nya rollpersonen väljs när den finns.
  const [newGame, setNewGame] = useState<GameId | "giovanni-2" | "giovanni-3" | "giovanni-4" | null>(null);
  // Mellanspelet (G8): rollpersonen som går vidare till nästa del.
  const [carrying, setCarrying] = useState<string | null>(null);
  // Hur långt varje Giovanni-rollperson har spelat (my_part_done), för startsidan.
  const [partDone, setPartDone] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!characters || !supabase) return;
    const client = supabase;
    const olds = characters.filter(
      (c) => c.status === "active" && !!c.chronicle?.era && c.chronicle.era in PART_OF_ERA,
    );
    if (!olds.length) return;
    let gone = false;
    void Promise.all(
      olds.map(async (c) => {
        const { data } = await client.rpc("my_part_done", { p_character: c.id });
        return [c.id, Number(data ?? 0)] as const;
      }),
    ).then((pairs) => {
      if (!gone) setPartDone(Object.fromEntries(pairs));
    });
    return () => {
      gone = true;
    };
  }, [characters]);
  // En ny spelomgång väntar på att listan ska visa den. Rollpersonerna som fanns innan sparas, så att listan
  // innan omladdningen inte väljer den förra rollpersonen (provspelet 13 december: nystart öppnade fel roll).
  const [pending, setPending] = useState<{ game: GameId; known: Set<string> } | null>(null);
  const pendingGame = pending?.game ?? null;
  const setPendingGame = useCallback(
    (game: GameId | null) =>
      setPending(game ? { game, known: new Set((characters ?? []).map((c) => c.id)) } : null),
    [characters],
  );
  useEffect(() => {
    if (!characters || !pending) return;
    const fresh = characters.filter(
      (c) => c.status === "active" && gameOf(c) === pending.game && !pending.known.has(c.id),
    );
    const newest = fresh.at(-1);
    if (newest) {
      choose(newest.id);
      setPending(null);
    }
  }, [characters, pending, choose]);
  const active = characters?.find((c) => c.id === chosen && c.status === "active") ?? null;
  const publicPlaces = usePlaces(signedIn ? supabase : null, active?.chronicle_id ?? null);
  const [pilotTick, setPilotTick] = useState(0);
  const privatePlaces = usePrivatePlaces(signedIn ? supabase : null, active?.id ?? null, pilotTick);
  const places = [...publicPlaces, ...privatePlaces];
  const {
    scene,
    feed,
    hasOlder,
    loadOlder,
    windows,
    news,
    night,
    reload: reloadScene,
    reloadNews,
  } = useScene(supabase, active?.id ?? null);
  const [tick, setTick] = useState(0);
  // Kapitalet visas under rollpersonen i sidomenyn. Läses om vid varje vybyte och när något har hänt.
  const [capital, setCapital] = useState<number | undefined>(undefined);
  // Läsningar som delas av flera vyer läses om när spelaren byter vy, så att det hon lärt sig i en vy
  // (ett namn i en scen, ett beslut vid hovet) syns i nästa.
  const [viewSeq, setViewSeq] = useState(0);
  const [inboxTab, setInboxTab] = useState<InboxTab | undefined>(() => fromHash(window.location.hash).tab);
  useEffect(() => {
    const h = toHash(view, view === "inbox" ? inboxTab : undefined, item);
    if (window.location.hash !== h) window.history.pushState(null, "", h);
  }, [view, inboxTab, item]);
  // Medan ett ställe letas upp efter ett klick säger appen att det öppnas (NG1).
  const [landing, setLanding] = useState(false);
  // Leta upp stället när vyn har ritats. Finns det inte förklarar appen varför, i stället för att lämna spelaren
  // i en blind gränd.
  useEffect(() => {
    if (!item) return;
    if (item.startsWith("person-")) {
      requestOpenPerson(item.slice(7));
      return;
    }
    let tries = 0;
    const t = window.setInterval(() => {
      const el = document.getElementById(item);
      tries += 1;
      if (tries === 3 && !el) setLanding(true);
      if (el) {
        window.clearInterval(t);
        setLanding(false);
        // Överst i blickfånget, så att titel, datum och svar syns; direkt för den som har minskat rörelse.
        el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
        el.focus({ preventScroll: true });
      } else if (tries >= 15) {
        window.clearInterval(t);
        setLanding(false);
        setItem(undefined);
        setToast({
          key: Date.now(),
          text: "Det du letade efter finns inte här just nu. Det kan vara avslutat, låst eller vänta på något annat. Här är det som går att göra.",
        });
      }
    }, 100);
    return () => {
      window.clearInterval(t);
      setLanding(false);
    };
  }, [item, view]);
  // En ny sida börjar överst. Ett ställe i adressen (item) och Tillbaka (restoreOrigin) bestämmer annars själva var
  // spelaren hamnar (genomspelningen 12 dec: Människorna öppnades längst ned efter Du).
  useEffect(() => {
    if (!item) window.scrollTo({ top: 0, behavior: "auto" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, courtTab, contactsTab]);
  useEffect(() => {
    const back = (e: PopStateEvent) => {
      const r = fromHash(window.location.hash);
      if (r.view) setViewRaw(r.view);
      setInboxTab(r.tab);
      setItem(r.item);
      // Tillbaka: fokus på genvägen som skickade spelaren vidare, eller på vyns rubrik om den inte finns kvar (NG1).
      if (!r.item) restoreOrigin(e.state as NavOrigin | null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);
  useEffect(() => {
    if (!active || !supabase) return setCapital(undefined);
    void supabase
      .from("purse")
      .select("capital")
      .eq("character_id", active.id)
      .maybeSingle()
      .then(({ data }) => setCapital(data ? Number(data.capital) / 100 : undefined));
  }, [active, view, tick, pilotTick]);
  // Fliken från en länk gäller bara den gången. Nästa besök i Inkorg börjar på Meddelanden.
  useEffect(() => {
    if (view !== "inbox") setInboxTab(undefined);
  }, [view]);
  useEffect(() => setViewSeq((n) => n + 1), [view]);
  const grounds = useHuntingGrounds(
    supabase,
    view === "map" || view === "haven" ? (active?.id ?? null) : null,
    tick + viewSeq,
  );
  const { sheet: fullSheet, ledger } = useSheet(
    supabase,
    view === "sheet" || view === "haven" ? (active?.id ?? null) : null,
    tick,
  );
  const { contacts, reload: reloadContacts } = useContacts(
    supabase,
    view === "contacts" || view === "inbox" || view === "court" || view === "scenes"
      ? (active?.id ?? null)
      : null,
    `${tick}-${viewSeq}`,
  );
  const social = useStanding(
    supabase,
    view === "court" || view === "businesses" ? (active?.id ?? null) : null,
    pilotTick,
  );
  const scenarios = useScenarios(supabase, view === "tonight" ? (active?.id ?? null) : null, pilotTick);
  const messages = useMessages(supabase, view === "inbox" ? (active?.id ?? null) : null, pilotTick);
  const knowledge = useKnowledge(supabase, view === "contacts" ? (active?.id ?? null) : null, pilotTick);
  const personas = usePersonas(supabase, view === "sheet" ? (active?.id ?? null) : null, pilotTick);
  const sanctions = useSanctions(supabase, signedIn);
  const cityMap = useCityMap(
    supabase,
    view === "map" || view === "court" ? (active?.id ?? null) : null,
    pilotTick + viewSeq,
  );
  const sheriff = useSheriff(supabase, view === "court" ? (active?.id ?? null) : null, pilotTick);
  const openings = useOpenings(
    supabase,
    view === "tonight" ? (active?.id ?? null) : null,
    pilotTick + viewSeq,
  );
  const ending = useEnding(supabase, view === "tonight" ? (active?.id ?? null) : null, pilotTick + viewSeq);
  // Kompassen läses på varje sida: sidhuvudet visar kapitlets natt (Nattboken).
  const { compass, fresh: compassFresh } = useCompass(supabase, active?.id ?? null, pilotTick + viewSeq);
  const season = useSeason(supabase, view === "tonight" ? (active?.id ?? null) : null, pilotTick + viewSeq);
  const city = useCityKnowledge(supabase, view === "contacts" ? (active?.id ?? null) : null, pilotTick);
  // Tidningen läses i alla vyer: den står i I natt och i telefonen, som finns bredvid allt på en dator.
  const paper = useNews(supabase, active?.id ?? null, pilotTick);
  const settings = useSettings(supabase, view === "sheet" ? (active?.id ?? null) : null, pilotTick);
  const unread = useUnread(supabase, active?.id ?? null, `${pilotTick}-${view}-${paper.length}`);
  // Det som kräver svar. Samma urval ger navigationens siffror och listan i I natt.
  const bgTick = useBackgroundTick();
  const attention = useAttention(supabase, active?.id ?? null, `${pilotTick}-${view}-${viewSeq}-${bgTick}`);
  useAttentionNotices(attention);
  // Avsnitten på sidan, för undernavigeringen och högerspalten. Läses om när vyn byts.
  const mode = useGameModeLoader(supabase, active?.id ?? null);
  // Krönikans epok och moduler. En sida vars modul är avstängd (telefonen i 1444) leder till I natt.
  const profile = useProfileLoader(supabase, active?.id ?? null, active?.chronicle?.era ?? null);
  useEffect(() => {
    if (!viewAllowed(view, profile.modules)) setView("tonight");
  }, [view, profile.modules, setView]);
  const page = usePageSections(`${view}-${active?.id ?? ""}`);
  // Statistik för spelledningen: vilken vy som öppnades, utan konto eller roll.
  const activeId = active?.id ?? null;
  useEffect(() => {
    const db = supabase;
    if (!activeId || !db) return;
    const t = setTimeout(() => void callFn(db, "account/usage", { view, solo: mode !== "multi" }), 1500);
    return () => clearTimeout(t);
  }, [view, activeId, mode]);
  // Gå till en vy, och sedan till ett ställe i den: "view:map#story-x" eller "inbox:offers".
  // En gemensam väg för alla genvägar (M1): målet läses, vyn byts, och stället letas upp eller förklaras. Att gå
  // dit kostar aldrig något; det gör bara en uttrycklig start.
  const goTo = (to: string) => {
    rememberOrigin();
    const t = parseTarget(to);
    if (t.kind === "person") {
      setContactsTab("people");
      setViewRaw("contacts");
      setItem(`person-${t.slug}`);
      return;
    }
    if (t.kind === "inbox") {
      setInboxTab(t.tab);
      setViewRaw("inbox");
      setItem(t.item);
      return;
    }
    setViewRaw(t.view);
    setItem(t.item);
  };
  const openAttention = (i: AttentionItem) => {
    if (i.view === "inbox" && i.tab) setInboxTab(i.tab as InboxTab);
    // Domänerna står bland tillgångarna nu.
    if (i.view === "court" && i.tab === "domains") return goTo("view:businesses#mal-domaner");
    if (i.view === "court" && i.tab) setCourtTab(i.tab as typeof courtTab);
    setView(i.view);
  };
  const havenData = useHaven(
    supabase,
    view === "haven" || view === "tonight" ? (active?.id ?? null) : null,
    tick,
  );
  const inbox = useInbox(
    supabase,
    view === "inbox" || view === "tonight" || view === "phone" ? (active?.id ?? null) : null,
    tick + viewSeq,
  );
  // Berättelserna läses i alla vyer: högerspalten visar vägar vidare var spelaren än är.
  const stories = useStories(supabase, active?.id ?? null, tick + viewSeq);
  // Personregistret i Giovannikrönikan, för Människorna (feedbacken 13 december).
  const register = useRegister(
    supabase,
    active?.id ?? null,
    `${tick}:${view}`,
    !!active && GAME_FEATURES[gameOf(active)].register && view === "contacts",
  );
  const traces = usePersonTraces(supabase, active?.id ?? null, stories.stories);
  // Ambitionen och människan frågas efter rollens första avslutade scen, vilken öppning hon än tog. Förut var
  // frågan bunden till Nadja: den syntes bara medan listan laddades och aldrig för den som tog klanens egen
  // början (genomspelningarna 12 dec). Innan listan har kommit visas ingenting.
  const firstMeetingDone = firstSceneDone(stories.stories);
  const court = useCourt(
    supabase,
    view === "court" ? (active?.id ?? null) : null,
    tick,
    active?.chronicle_id ?? null,
  );
  const staffRolesState = useStaffRolesState(supabase, signedIn);
  const staffRoles = staffRolesState ?? [];
  // Efter en handling: allt som visar rollens läge hämtas om, och tills servern har svarat står det att staden
  // uppdateras i stället för gamla siffror bredvid ett nytt kvitto (R2 i omtestet).
  const refresh = (kind: "action" | "night" = "action"): Promise<void> => {
    setSyncing(kind);
    setTick((t) => t + 1);
    setPilotTick((t) => t + 1);
    return Promise.all([reloadCharacters(), reloadNews()])
      .then(() => undefined)
      .finally(() => setSyncing(null));
  };

  if (session.status === "loading")
    return (
      <p className="muted" style={{ padding: 32 }}>
        Hämtar…
      </p>
    );
  // Spelledningens egen ingång (?spelledning): ingen rollperson, ingen nattbok, bara verktygen.
  if (isAdminAddress()) {
    if (!signedIn || !supabase) return <LoginView client={supabase} admin />;
    const db = supabase;
    return (
      <Spelledning
        client={db}
        roles={staffRolesState}
        places={places}
        onSignOut={() => void db.auth.signOut()}
      />
    );
  }
  if (!signedIn || !supabase) return <LoginView client={supabase} />;
  if (account === undefined || characters === null)
    return (
      <p className="muted" style={{ padding: 32 }}>
        Hämtar…
      </p>
    );
  if (!account?.signum || !account.adult_confirmed_at)
    return <OnboardingView client={supabase} onDone={reloadAccount} />;
  // En gäst väljer bland de fyra färdiga rollpersonerna, utan rollskaparen.
  if (account?.is_guest && characters.length === 0 && !error)
    return (
      <GuestStart
        client={supabase}
        onCreated={(name) => {
          setPendingGame("vinterhamn");
          reloadCharacters();
          setView("tonight");
          setToast({ key: Date.now(), text: `${name} är redo. Första natten börjar i en ny stad.` });
        }}
      />
    );
  if (carrying) {
    const from = characters.find((c) => c.id === carrying);
    const fromName = (from?.persona.find((p) => p.is_primary) ?? from?.persona[0])?.display_name ?? "Rollen";
    const nextInterlude = INTERLUDES[NEXT_PART[from?.chronicle?.era ?? ""] ?? 0];
    if (from && nextInterlude && from.true_clan && from.true_clan in CLAN_INFO)
      return (
        <main className="page">
          <Mellanspel
            client={supabase}
            mode={{
              kind: "carry",
              from: from.id,
              name: fromName,
              clan: from.true_clan as ClanId,
              interlude: nextInterlude,
            }}
            onDone={() => {
              setCarrying(null);
              setPendingGame("giovanni");
              reloadCharacters();
              setView("tonight");
              setToast({
                key: Date.now(),
                text:
                  nextInterlude.to === 2
                    ? `${fromName} är i Rom. Det är februari 1666.`
                    : nextInterlude.to === 4
                      ? `${fromName} är i Boston. Det är april 1929.`
                      : `${fromName} är en äldste nu. Det är hösten 1848.`,
              });
            }}
            onCancel={() => setCarrying(null)}
          />
        </main>
      );
  }
  if (newGame === "giovanni-2" || newGame === "giovanni-3" || newGame === "giovanni-4")
    return (
      <main className="page">
        <Mellanspel
          client={supabase}
          mode={{ kind: "new", guest: !!account?.is_guest, part: Number(newGame.slice(-1)) }}
          onDone={() => {
            setNewGame(null);
            setPendingGame("giovanni");
            reloadCharacters();
            setView("tonight");
          }}
          onCancel={() => setNewGame(null)}
        />
      </main>
    );
  if (newGame === "giovanni")
    return (
      <main className="page">
        <GiovanniStart
          client={supabase}
          limits={{}}
          guest={!!account?.is_guest}
          onPart={(part) => setNewGame(`giovanni-${part}`)}
          onCreated={() => {
            setNewGame(null);
            setPendingGame("giovanni");
            reloadCharacters();
            setView("tonight");
          }}
          onCancel={() => setNewGame(null)}
        />
      </main>
    );
  if (creating || newGame === "vinterhamn")
    return (
      <CreatorView
        client={supabase}
        onCreated={() => {
          setCreating(false);
          setNewGame(null);
          setPendingGame("vinterhamn");
          reloadCharacters();
          // Första vyn efter rollskapandet är I natt, där nästa drag står överst.
          setView("tonight");
        }}
      />
    );

  // Ingen vald rollperson: startsidan, där spelaren väljer spel och spelomgång.
  if (!active && !error && !pendingGame)
    return (
      <Startsida
        characters={characters}
        onPlay={(id) => {
          choose(id);
          setView("tonight");
        }}
        onNew={(g) => setNewGame(g)}
        partDone={partDone}
        onCarry={(id) => setCarrying(id)}
      />
    );

  const client = supabase;
  const persona = active?.persona.find((p) => p.is_primary) ?? active?.persona[0];
  const clan = CLANS.find((c) => c === active?.true_clan);
  // Giovannikrönikan har ingen natträkning och inget hov; före förvandlingen är rollen en människa (feedback 13 december).
  const giovanni = !!active && gameOf(active) === "giovanni";
  // Det som hör till spelet: gemensamt eller unikt (designgenomgången 14 december, lib/spel i regelmotorn).
  const game = active ? gameOf(active) : "vinterhamn";
  const features = GAME_FEATURES[game];
  const mortal = features.mortalPrelude && active?.kind === "mortal_pc";
  const giovanniWhen = giovanni
    ? giovanniTime(stories.current?.storyId ?? null, stories.stories ?? [], profile.year)
    : null;
  const sheet = active?.character_sheet ?? null;
  const bloodMax = active?.true_generation ? generationLimits(active.true_generation).maxBlood : undefined;

  async function enter(placeId: string, hidden = false) {
    if (!active) return;
    setEntering(true);
    const r = await callFn(client, "scenes/join", { placeId, hidden }, { characterId: active.id });
    setEntering(false);
    if (r.ok) {
      await reloadScene();
      goTo("view:scenes#mal-platsen");
    } else setToast({ key: Date.now(), text: r.error.detail, tone: "denied" });
  }

  let content;
  const cityScene =
    !!stories.current &&
    !(stories.stories ?? []).find((x) => x.id === stories.current!.storyId)?.conversation;
  if (view === "tonight")
    content = (
      <TonightView
        // Den valda rollpersonen, inte den första aktiva på kontot (startsidan, 13 december).
        characters={active ? [active] : characters}
        error={error}
        inScene={scene ? scene.place.name : null}
        news={news}
        hoursLeft={night?.hours_left ?? null}
        hoursMax={night?.hours_max ?? null}
        events={inbox.events ?? []}
        onCalendar={(id) => goTo(`inbox:calendar#event-${id}`)}
        scenarios={scenarios.scenarios}
        clues={scenarios.clues}
        sanctions={sanctions}
        paper={paper}
        season={season}
        chapterNight={compass ? { night: compass.chapter.night, nights: compass.chapter.nights } : null}
        chapter={
          // Hovets kalender och kapitlets nätter hör till Vinterhamn.
          features.court ? (
            <ChapterMargin compass={compass} syncing={syncing !== null || !compassFresh} />
          ) : undefined
        }
        margin={
          <NightMargin
            compass={compass}
            tieNext={(stories.stories ?? []).find(
              (s) => s.tie && (s.status === "open" || s.status === "paused"),
            )}
            hoursLeft={night?.hours_left ?? null}
            hoursMax={night?.hours_max ?? null}
            onGo={goTo}
            syncing={syncing !== null || !compassFresh}
            giovanni={!features.exposure}
          />
        }
        eraLine={giovanniWhen}
        power={
          active &&
          profile.modules.businesses && (
            <MaktKort
              client={client}
              characterId={active.id}
              capital={capital}
              nightsLeft={compass ? compass.chapter.nights - compass.chapter.night : null}
              refresh={tick}
              onGo={goTo}
            />
          )
        }
        preparing={syncing === "night"}
        rest={
          active && mode === "solo" && features.nightClock ? (
            <RestButton
              client={client}
              characterId={active.id}
              hoursLeft={night?.hours_left ?? null}
              onGo={goTo}
              onRested={async (r) => {
                await Promise.all([refresh("night"), reloadScene()]);
                setToast({
                  key: Date.now(),
                  text:
                    (r.chapter_done
                      ? "Du vaknar. Ett kapitel har tagit slut medan du sov."
                      : "Du vaknar. En ny natt har börjat.") +
                    (r.season
                      ? ` Säsong ${["", "I", "II", "III"][r.season] ?? r.season} är slut, och en ny har börjat.`
                      : "") +
                    (r.traits?.length ? ` ${r.traits.join(" ")}` : ""),
                });
              }}
            />
          ) : undefined
        }
        sinceLast={
          active && (
            <>
              <Kvittot receipt={stories.receipt} characterId={active.id} />
              <EndingCard ending={ending?.ending ?? null} />
              <SedanSist
                key={active.id}
                client={client}
                characterId={active.id}
                paper={paper}
                tick={tick}
                era={giovanniWhen}
                onOpen={(v, t) => {
                  if (v === "inbox" && t) setInboxTab(t as InboxTab);
                  setView(v as ViewId);
                }}
              />
            </>
          )
        }
        attention={<AttentionPanel items={attention} onOpen={openAttention} />}
        waiting={
          active && (
            <WaitingPanel
              client={client}
              characterId={active.id}
              stories={stories.stories}
              current={stories.current}
              hoursLeft={night?.hours_left ?? null}
              onStarted={(v) => {
                stories.setCurrent(v);
                // Timmarna dras när scenen börjar: nattens läge hämtas om samtidigt (tredje omtestet).
                void refresh();
                setView("map");
              }}
              onContinue={() => setView("map")}
            />
          )
        }
        openings={
          active && (
            <OpeningsPanel client={client} characterId={active.id} openings={openings} onChanged={refresh} />
          )
        }
        onNavigate={setView}
        ambitionCard={
          // De permanenta valen kommer när de går att förstå: efter första mötet med Nadja (granskningens F5).
          // Fram till dess, och tills de är sparade, står de kvar här i I natt.
          !firstMeetingDone ? null : active &&
            active.kind === "vampire" &&
            gameOf(active) === "vinterhamn" &&
            !active.ambition ? (
            <AmbitionCard client={client} character={active} onDone={reloadCharacters} />
          ) : active &&
            active.kind === "vampire" &&
            gameOf(active) === "vinterhamn" &&
            !active.vows_chosen_at ? (
            <VowsCard client={client} character={active} onDone={reloadCharacters} />
          ) : null
        }
        lotsInvite={
          active &&
          gameOf(active) === "vinterhamn" &&
          !lotsSeen(active.id) &&
          lotsTick >= 0 && (
            <div className="lots-invite" role="note">
              <span className="t-prose">Ny i Vinterhamn? Lotsen visar dig runt på två minuter.</span>
              <span className="mk-row" style={{ gap: 8 }}>
                <button
                  className="btn btn-brass"
                  onClick={() => {
                    markLotsSeen(active.id);
                    setTour("valkommen");
                  }}
                >
                  Visa mig runt
                </button>
                <button
                  className="btn btn-quiet"
                  onClick={() => {
                    markLotsSeen(active.id);
                    setLotsTick((n) => n + 1);
                  }}
                >
                  Inte nu
                </button>
              </span>
            </div>
          )
        }
        nextMoves={
          active && (
            <NextMoves
              moves={nextMoves({
                // Utan jakt (Giovannikrönikan) kommer blodet ur berättelserna, och tillhållen hör till dem också.
                blood:
                  profile.modules.hunting && sheet && bloodMax
                    ? { current: sheet.blood_cur, max: bloodMax }
                    : null,
                hasHaven: !profile.modules.hunting
                  ? undefined
                  : havenData.haven === undefined
                    ? undefined
                    : havenData.haven !== null,
                courtStanding: gameOf(active) === "vinterhamn" ? active.court_standing : undefined,
                courtPath: stories.court,
                xp: sheet?.xp_unspent ?? 0,
                hoursLeft: night?.hours_left ?? null,
                conversations: stories.stories ?? [],
              })}
              onGo={(v, it) => (it ? goTo(`view:${v}#${it}`) : setView(v))}
              onShow={setTour}
            />
          )
        }
        blood={sheet && bloodMax ? { current: sheet.blood_cur, max: bloodMax } : null}
        hasNextMove={!!stories.current || !!nextThreadStep(stories.stories)}
        onCreate={() => setCreating(true)}
        onGo={() => setView(scene ? "scenes" : "map")}
      />
    );
  else if (view === "map")
    content = (
      <>
        {/* Nattboken: en pågående scen tar hela sidan; kartan, platserna och jakten väntar tills den är slut. */}
        <h1 className="visually-hidden">{GAME_WORDS[game].places}</h1>
        {!cityScene && !finale && (
          <>
            {/* Nattens ärenden före kartan: platserna, berättelserna och jakten utan att passera listorna
                (genomspelningarna 12 dec). */}
            <nav className="snabbrad" aria-label="Nattens ärenden">
              {[
                ["mal-platser", "Platserna"],
                ["berattelsen", "Berättelser i natt"],
                ...(profile.modules.hunting ? [["mal-jakt", "Jakt"]] : []),
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => {
                    const el = document.getElementById(id!);
                    el?.scrollIntoView({
                      behavior: prefersReducedMotion() ? "auto" : "smooth",
                      block: "start",
                    });
                    if (el && !el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
                    el?.focus({ preventScroll: true });
                  }}
                >
                  {label}
                </button>
              ))}
            </nav>
            <div className="map-layout">
              {/* Vinterhamns karta finns bara i Vinterhamn. I Giovannikrönikan räcker platserna. */}
              <div data-lots="karta" hidden={!features.city}>
                <CityMap
                  map={cityMap}
                  places={places}
                  grounds={grounds}
                  stories={stories.stories}
                  onStory={(id) =>
                    document
                      .getElementById(`story-${id}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" })
                  }
                  onEnter={(id) => void enter(id)}
                  busy={entering}
                />
              </div>
              <div data-lots="platser">
                <PlacesView
                  places={places}
                  onEnter={enter}
                  busy={entering}
                  canHide={(sheet?.disciplines?.obfuscate ?? 0) >= 2}
                  stories={stories.stories}
                  traces={traces}
                />
              </div>
            </div>
            {active && profile.modules.hunting && (
              <HuntPanel
                client={client}
                characterId={active.id}
                grounds={grounds}
                blood={sheet && bloodMax ? { current: sheet.blood_cur, max: bloodMax } : null}
                hoursLeft={night?.hours_left ?? null}
                onDone={refresh}
              />
            )}
            {active && profile.modules.hunting && (
              <HuntSection client={client} characterId={active.id} onChanged={refresh} />
            )}
          </>
        )}
        {active && !stories.current && (
          <RoutesPanel
            client={client}
            characterId={active.id}
            routes={stories.routes}
            hoursLeft={night?.hours_left ?? null}
            onStarted={(v) => {
              stories.setCurrent(v);
              void refresh();
            }}
            onArrived={() => void refresh()}
          />
        )}
        {active && (
          <StoriesPanel
            client={client}
            characterId={active.id}
            stories={stories.stories}
            current={stories.current}
            hoursLeft={night?.hours_left ?? null}
            hoursMax={night?.hours_max ?? null}
            setCurrent={stories.setCurrent}
            onDone={refresh}
            onGo={goTo}
            humanity={sheet?.humanity ?? null}
            vowsPending={
              active.kind === "vampire" && gameOf(active) === "vinterhamn" && !active.vows_chosen_at
            }
            onFinale={setFinale}
            finaleItem={item}
            onFinaleRoute={(id) => setItem(id ? `slut-${id}` : undefined)}
            nextPart={(() => {
              // Delen är spelad till slut och nästa del finns: gå vidare direkt från slutvyn (provspelet 13 december).
              const era = active?.chronicle?.era ?? "";
              const next = NEXT_PART[era];
              if (!active || !next || (partDone[active.id] ?? 0) < (PART_OF_ERA[era] ?? 99)) return null;
              const roman = ["", "I", "II", "III", "IV"][next];
              return { label: `Gå vidare till del ${roman}`, onClick: () => setCarrying(active.id) };
            })()}
          />
        )}
      </>
    );
  else if (view === "haven" && active)
    content = (
      <HavenView
        client={client}
        characterId={active.id}
        {...havenData}
        grounds={grounds}
        hoursLeft={night?.hours_left ?? null}
        onChanged={() => {
          refresh();
          void reloadScene();
        }}
        sparring={
          <Provstrid
            sheet={fullSheet}
            kind={active.kind}
            generation={active.true_generation ?? 13}
            name={persona?.display_name ?? "Du"}
          />
        }
      />
    );
  else if (view === "inbox" && active)
    content = (
      <InboxView
        client={client}
        characterId={active.id}
        {...inbox}
        contacts={contacts}
        places={places}
        threads={messages.threads}
        recent={messages.recent}
        initialTab={inboxTab}
        onTab={setInboxTab}
        onRead={refresh}
        onChanged={refresh}
      />
    );
  else if (view === "inner" && active) content = <InreLivetView client={client} characterId={active.id} />;
  else if (view === "sheet" && active && persona)
    content = (
      <>
        <SheetView
          client={client}
          characterId={active.id}
          name={persona.display_name}
          clan={active.true_clan}
          generation={active.true_generation ?? 13}
          maxTrait={generationLimits(active.true_generation ?? 13).maxTrait}
          bloodMax={bloodMax ?? 10}
          sheet={fullSheet}
          ledger={ledger}
          onChanged={refresh}
          mortal={mortal}
          disciplinesLocked={!!active.disciplines_locked}
        />
        <FeatsCard client={client} characterId={active.id} />
        {active.kind === "vampire" && features.court && (
          <TimeCard
            clan={active.true_clan}
            concept={active.concept}
            name={persona.display_name}
            ageTier={active.age_tier}
            standing={active.court_standing}
          />
        )}
        {mode === "solo" && features.restart && (
          <RestartCard
            client={client}
            characterId={active.id}
            name={persona.display_name}
            guest={account?.is_guest ?? false}
            onDone={refresh}
          />
        )}
        {!mortal && <HumanityCard client={client} character={active} humanity={fullSheet?.humanity ?? 7} />}
        <VemDuArCard client={client} characterId={active.id} refresh={pilotTick} />
        <AccountCard
          client={client}
          signum={account?.signum ?? null}
          onDeleted={() => void client.auth.signOut()}
        />
        <PromisesCard client={client} characterId={active.id} refresh={pilotTick} onGo={goTo} />
        <PaverkadeCard client={client} characterId={active.id} refresh={pilotTick} />
        {features.court && (
          <PersonasPanel
            client={client}
            characterId={active.id}
            personas={personas}
            canMask={(sheet?.disciplines?.obfuscate ?? 0) >= 3}
            onChanged={refresh}
          />
        )}
        <SettingsPanel client={client} characterId={active.id} settings={settings} onChanged={refresh} />
      </>
    );
  else if (view === "court" && active)
    content = (
      <>
        <nav className="mk-row staff-tabs" role="tablist">
          {(
            [
              ["court", "Hovet"],
              ["standing", "Ställning"],
              ["boons", "Tjänster"],
              ...(sheriff.desk ? ([["sheriff", "Sheriff"]] as const) : []),
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={courtTab === id}
              className={`mode${courtTab === id ? " on" : ""}`}
              onClick={() => setCourtTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        {courtTab === "court" && (
          <>
            <CourtView
              client={client}
              characterId={active.id}
              {...court}
              path={stories.court}
              onChanged={refresh}
              onGo={(to) => {
                if (to === "tab:domains") goTo("view:businesses#mal-domaner");
                else if (to.startsWith("tab:")) setCourtTab(to.slice(4) as typeof courtTab);
                else if (to.startsWith("view:")) {
                  // view:map#story-x: gå till vyn och sedan till ett ställe i den.
                  const [v, anchor] = to.slice(5).split("#");
                  setView(v as ViewId);
                  if (anchor)
                    window.setTimeout(
                      () =>
                        document
                          .getElementById(anchor)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
                      300,
                    );
                } else if (to.startsWith("inbox:")) {
                  setInboxTab(to.slice(6) as InboxTab);
                  setView("inbox");
                } else {
                  // Ett ställe längre ner i Hovet: tipset, audiensen eller påbuden.
                  const el = document.getElementById(`${to}-text`) ?? document.getElementById(to);
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  el?.focus({ preventScroll: true });
                }
              }}
            />
            <RaceSection client={client} characterId={active.id} onChanged={refresh} />
            {mode === "multi" && (
              <SalonSection
                client={client}
                characterId={active.id}
                places={places}
                contacts={contacts}
                onChanged={refresh}
              />
            )}
            <CourtAccess
              client={client}
              characterId={active.id}
              summons={sheriff.summons}
              wanted={sheriff.wanted}
              onChanged={refresh}
            />
          </>
        )}
        {courtTab === "sheriff" && sheriff.desk && (
          <SheriffTab
            client={client}
            characterId={active.id}
            desk={sheriff.desk}
            evidence={sheriff.evidence}
            map={cityMap}
            places={places}
            contacts={contacts ?? []}
            onChanged={refresh}
          />
        )}
        {courtTab === "standing" && (
          <StandingTab
            client={client}
            characterId={active.id}
            standing={social.standing}
            ledger={social.ledger}
            clan={social.clan}
            contacts={contacts ?? []}
            places={publicPlaces}
            onChanged={refresh}
          />
        )}
        {courtTab === "boons" && (
          <BoonsTab
            client={client}
            characterId={active.id}
            boons={social.boons}
            contacts={contacts ?? []}
            onChanged={refresh}
          />
        )}
      </>
    );
  else if (view === "staff" && staffRoles.length > 0)
    content = (
      <p className="t-prose-small">
        Spelledningen har flyttat ut ur spelet. <a href={adminHref()}>Öppna spelledningen</a>.
      </p>
    );
  else if (view === "businesses" && active)
    content = (
      <RorelserView
        key={active.id}
        client={client}
        characterId={active.id}
        domains={
          // Rörelser och domäner är samma sak för spelaren: det hon äger och vad det ger (genomspelningarna 12 dec).
          <DomainsTab
            client={client}
            characterId={active.id}
            domains={social.domains}
            purse={social.purse}
            economy={social.economy}
            contacts={contacts ?? []}
            onChanged={refresh}
            hidePurse
          />
        }
      />
    );
  else if (view === "phone" && active)
    content = (
      <PhoneView
        key={active.id}
        client={client}
        characterId={active.id}
        paper={paper}
        events={inbox.events ?? []}
        onMap={() => setView("map")}
        onGo={goTo}
      />
    );
  else if (view === "contacts" && active)
    content = (
      <>
        <nav className="mk-row staff-tabs" role="tablist" aria-label="Kontaktbok">
          {(
            [
              ["people", "Personer"],
              ["factions", "Grupperingar"],
              ["clans", "Klanerna"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={contactsTab === id}
              className={`mode${contactsTab === id ? " on" : ""}`}
              onClick={() => setContactsTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        {contactsTab === "people" && features.register && (
          <section>
            <div className="overline">Människorna</div>
            <h1 className="t-display-l" style={{ margin: "6px 0 8px" }}>
              De du har mött
            </h1>
            <p className="t-prose-small muted" style={{ maxWidth: 680, marginTop: 0 }}>
              Första gången ser du hur någon ser ut. Varje gång ni möts igen förstår du mer: vad de vill, vad
              de döljer, vad de har blivit. Vila muspekaren på ett namn i en scen för att se det du vet.
            </p>
            <PersonRegister people={register} />
          </section>
        )}
        {contactsTab === "people" && features.dossiers && (
          <>
            <ContactsView
              client={client}
              characterId={active.id}
              contacts={contacts}
              entries={knowledge.entries}
              links={knowledge.links}
              onChanged={() => {
                reloadContacts();
                setPilotTick((t) => t + 1);
              }}
            />
            <CityKnowledgePanel
              client={client}
              characterId={active.id}
              facts={city.facts}
              evidence={city.evidence}
              npcs={city.npcs}
              contacts={contacts ?? []}
              onChanged={refresh}
            />
          </>
        )}
        {contactsTab === "factions" && (
          <section>
            <div className="overline">Maktspelet</div>
            <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
              Grupperingar
            </h1>
            <FactionsPanel client={client} characterId={active.id} />
          </section>
        )}
        {contactsTab === "clans" && (
          <section>
            <div className="overline">Blodet</div>
            <h1 className="t-display-l" style={{ margin: "6px 0 16px" }}>
              Klanerna
            </h1>
            <ClansPanel client={client} characterId={active.id} />
          </section>
        )}
      </>
    );
  else if (view === "scenes")
    content =
      scene && active ? (
        <>
          <SceneView
            client={client}
            characterId={active.id}
            scene={scene}
            feed={feed}
            hasOlder={hasOlder}
            onLoadOlder={loadOlder}
            windows={windows}
            disciplines={sheet?.disciplines ?? {}}
            onChanged={() => {
              void reloadScene();
              reloadCharacters();
            }}
            onLeft={() => setView("map")}
          />
          <StoriesPanel
            client={client}
            characterId={active.id}
            stories={stories.stories}
            current={stories.current}
            hoursLeft={night?.hours_left ?? null}
            hoursMax={night?.hours_max ?? null}
            setCurrent={stories.setCurrent}
            onDone={refresh}
            onGo={goTo}
            scope="here"
            humanity={sheet?.humanity ?? null}
            vowsPending={
              active.kind === "vampire" && gameOf(active) === "vinterhamn" && !active.vows_chosen_at
            }
          />
          <div className="scene-tools">
            <ObservePanel
              client={client}
              characterId={active.id}
              sceneId={scene.scene_id}
              others={scene.participants.filter((p) => !p.is_me)}
              onMoved={() => void reloadScene()}
            />
            <ScenePanel
              client={client}
              characterId={active.id}
              sceneId={scene.scene_id}
              placeId={scene.place.id}
              contacts={contacts ?? []}
              onChanged={refresh}
            />
          </div>
        </>
      ) : (
        // Fliken Platser är en lista över platserna när rollen inte är på någon (genomspelningen 12 dec).
        <section>
          <h1 className="visually-hidden">Platser</h1>
          <p className="t-prose">Du är inte på någon plats just nu. Välj en, eller se dem på kartan.</p>
          <button className="btn btn-quiet" onClick={() => setView("map")}>
            Till kartan
          </button>
          <PlacesView
            places={places}
            onEnter={enter}
            busy={entering}
            canHide={(sheet?.disciplines?.obfuscate ?? 0) >= 2}
            stories={stories.stories}
            traces={traces}
          />
        </section>
      );
  else
    content = (
      <NoCharacter
        loading={signedIn && characters === null && !error}
        error={error}
        hasCharacter={(characters ?? []).length > 0}
        onCreate={() => {
          setView("tonight");
          setCreating(true);
        }}
      />
    );

  return (
    <ModeContext.Provider value={mode}>
      <ProfileContext.Provider value={profile}>
        <AppShell
          aside={
            active && view !== "tonight" && !(view === "map" && (cityScene || finale)) ? (
              <PageRail
                view={view}
                sections={page.sections}
                active={page.active}
                stories={stories.stories}
                current={stories.current}
                attention={attention}
                onGo={goTo}
              />
            ) : undefined
          }
          character={
            persona
              ? {
                  name: persona.display_name,
                  clan,
                  mortal,
                  when: giovanniWhen,
                  part: features.parts ? giovanniPart(stories.current?.storyId ?? null, profile.year) : null,
                  humanity: features.humanityCandles ? (sheet?.humanity ?? null) : null,
                  game,
                  blood:
                    !mortal && sheet && bloodMax ? { current: sheet.blood_cur, max: bloodMax } : undefined,
                  capital,
                  here: scene ? scene.place.name : null,
                }
              : null
          }
          view={view}
          onNavigate={setView}
          onSignOut={() => void client.auth.signOut()}
          onHome={() => choose(null)}
          nightProgress={nightProgress(new Date())}
          hoursLeft={active && features.nightClock ? (night?.hours_left ?? null) : null}
          hoursMax={active && features.nightClock ? (night?.hours_max ?? null) : null}
          chapterNight={
            active && compass && features.nightClock
              ? { night: compass.chapter.night, nights: compass.chapter.nights }
              : null
          }
          syncing={syncing !== null}
          onLots={active ? () => setTour("valkommen") : undefined}
          onBug={openBug}
          badges={{ ...attentionBadges(attention), scenes: windows.length }}
          fresh={{ inbox: (unread.inbox ?? 0) > 0 }}
          staff={staffRoles.length > 0}
          adminHref={adminHref()}
        >
          <SubNav sections={page.sections} active={page.active} />
          {content}
          {active && view !== "phone" && profile.modules.phone && (
            <PhoneDock>
              <PhoneView
                client={client}
                characterId={active.id}
                paper={paper}
                events={inbox.events ?? []}
                onMap={() => setView("map")}
                onGo={goTo}
              />
            </PhoneDock>
          )}
          <Toast message={toast} onClose={closeToast} />
          {landing && (
            <p className="landing-note mk-float t-ui-caption" role="status">
              Öppnar …
            </p>
          )}
          {bug && <BugDialog client={client} view={toHash(view).replace(/^#\//, "")} onClose={closeBug} />}
          {tour && <Lotsen tour={tour} view={view} onNavigate={setView} onClose={closeTour} />}
        </AppShell>
      </ProfileContext.Provider>
    </ModeContext.Provider>
  );
}

/** Det som visas i en vy som kräver en aktiv rollperson när det inte finns någon. */
function NoCharacter(props: {
  loading: boolean;
  error: string | null;
  hasCharacter: boolean;
  onCreate: () => void;
}) {
  if (props.loading) return <p className="muted">Hämtar …</p>;
  if (props.error)
    return (
      <p className="t-blood" role="alert">
        {props.error}
      </p>
    );
  return (
    <section>
      <p className="t-prose">
        {props.hasCharacter
          ? "Du har ingen rollperson i staden just nu. Den här vyn visar hennes natt när hon är det."
          : "Du har ingen rollperson än. Den här vyn öppnas när du har skapat en."}
      </p>
      {!props.hasCharacter && (
        <button className="btn btn-primary" onClick={props.onCreate}>
          Skapa rollperson
        </button>
      )}
    </section>
  );
}
