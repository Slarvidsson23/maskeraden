import { useState } from "react";
import { generationLimits } from "@maskeraden/rules-engine";
import type { Clan } from "@maskeraden/ui";
import { AppShell, type ViewId } from "./shell/AppShell.tsx";
import { callFn } from "./lib/api.ts";
import {
  useAccount,
  useContacts,
  useCourt,
  useHuntingGrounds,
  usePlaces,
  useScene,
  useSheet,
  useStaffRoles,
} from "./lib/game.ts";
import { supabase } from "./lib/supabase.ts";
import { useHaven, useInbox, useStories } from "./lib/city.ts";
import { useMyCharacters, useSession } from "./lib/session.ts";
import { ContactsView } from "./views/ContactsView.tsx";
import { CourtView } from "./views/CourtView.tsx";
import { StaffView } from "./views/StaffView.tsx";
import { CreatorView } from "./views/CreatorView.tsx";
import { HuntPanel } from "./views/HuntPanel.tsx";
import { HavenView } from "./views/HavenView.tsx";
import { InboxView } from "./views/InboxView.tsx";
import { StoriesPanel } from "./views/StoriesPanel.tsx";
import { SheetView } from "./views/SheetView.tsx";
import { LoginView } from "./views/LoginView.tsx";
import { OnboardingView } from "./views/OnboardingView.tsx";
import { PlacesView, SceneView } from "./views/SceneView.tsx";
import { TonightView } from "./views/TonightView.tsx";

const CLANS: readonly Clan[] = [
  "brujah",
  "toreador",
  "ventrue",
  "nosferatu",
  "malkavian",
  "tremere",
  "gangrel",
];

/** Hur stor del av natten (18.00–06.00, lokal tid) som har gått. */
export function nightProgress(now: Date): number {
  const h = now.getHours() + now.getMinutes() / 60;
  const sinceDusk = h >= 18 ? h - 18 : h < 6 ? h + 6 : 0;
  return Math.min(1, sinceDusk / 12);
}

export function App() {
  const session = useSession(supabase);
  const signedIn = session.status === "signed_in";
  const { account, reload: reloadAccount } = useAccount(supabase, signedIn);
  const { characters, error, reload: reloadCharacters } = useMyCharacters(supabase, signedIn);
  const [view, setView] = useState<ViewId>("tonight");
  const [creating, setCreating] = useState(false);
  const [entering, setEntering] = useState(false);
  const places = usePlaces(signedIn ? supabase : null);

  const active = characters?.find((c) => c.status === "active") ?? null;
  const {
    scene,
    feed,
    windows,
    news,
    night,
    reload: reloadScene,
    reloadNews,
  } = useScene(supabase, active?.id ?? null);
  const [tick, setTick] = useState(0);
  const grounds = useHuntingGrounds(
    supabase,
    view === "map" || view === "haven" ? (active?.id ?? null) : null,
    tick,
  );
  const { sheet: fullSheet, ledger } = useSheet(
    supabase,
    view === "sheet" ? (active?.id ?? null) : null,
    tick,
  );
  const { contacts, reload: reloadContacts } = useContacts(
    supabase,
    view === "contacts" || view === "inbox" ? (active?.id ?? null) : null,
  );
  const havenData = useHaven(supabase, view === "haven" ? (active?.id ?? null) : null, tick);
  const inbox = useInbox(
    supabase,
    view === "inbox" || view === "tonight" ? (active?.id ?? null) : null,
    tick,
  );
  const stories = useStories(supabase, view === "map" ? (active?.id ?? null) : null, tick);
  const court = useCourt(supabase, view === "court" ? (active?.id ?? null) : null, tick);
  const staffRoles = useStaffRoles(supabase, signedIn);
  const refresh = () => {
    setTick((t) => t + 1);
    reloadCharacters();
    void reloadNews();
  };

  if (session.status === "loading")
    return (
      <p className="muted" style={{ padding: 32 }}>
        Hämtar…
      </p>
    );
  if (!signedIn || !supabase) return <LoginView client={supabase} />;
  if (account === undefined || characters === null)
    return (
      <p className="muted" style={{ padding: 32 }}>
        Hämtar…
      </p>
    );
  if (!account?.signum || !account.adult_confirmed_at)
    return <OnboardingView client={supabase} onDone={reloadAccount} />;
  if (creating || (characters.length === 0 && !error))
    return (
      <CreatorView
        client={supabase}
        onCreated={() => {
          setCreating(false);
          reloadCharacters();
          setView("map");
        }}
      />
    );

  const client = supabase;
  const persona = active?.persona.find((p) => p.is_primary) ?? active?.persona[0];
  const clan = CLANS.find((c) => c === active?.true_clan);
  const sheet = active?.character_sheet ?? null;
  const bloodMax = active?.true_generation ? generationLimits(active.true_generation).maxBlood : undefined;

  async function enter(placeId: string, hidden = false) {
    if (!active) return;
    setEntering(true);
    const r = await callFn(client, "scenes/join", { placeId, hidden }, { characterId: active.id });
    setEntering(false);
    if (r.ok) {
      await reloadScene();
      setView("scenes");
    }
  }

  let content;
  if (view === "tonight")
    content = (
      <TonightView
        characters={characters}
        error={error}
        inScene={scene ? scene.place.name : null}
        news={news}
        hoursLeft={night?.hours_left ?? null}
        events={inbox.events ?? []}
        onCalendar={() => setView("inbox")}
        onCreate={() => setCreating(true)}
        onGo={() => setView(scene ? "scenes" : "map")}
      />
    );
  else if (view === "map")
    content = (
      <>
        <PlacesView
          places={places}
          onEnter={enter}
          busy={entering}
          canHide={(sheet?.disciplines?.obfuscate ?? 0) >= 2}
        />
        {active && (
          <HuntPanel
            client={client}
            characterId={active.id}
            grounds={grounds}
            blood={sheet && bloodMax ? { current: sheet.blood_cur, max: bloodMax } : null}
            hoursLeft={night?.hours_left ?? null}
            onDone={refresh}
          />
        )}
        {active && (
          <StoriesPanel
            client={client}
            characterId={active.id}
            stories={stories.stories}
            current={stories.current}
            setCurrent={stories.setCurrent}
            onDone={refresh}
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
        onChanged={refresh}
      />
    );
  else if (view === "sheet" && active && persona)
    content = (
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
      />
    );
  else if (view === "court" && active)
    content = <CourtView client={client} characterId={active.id} {...court} onChanged={refresh} />;
  else if (view === "staff" && staffRoles.length > 0) content = <StaffView client={client} places={places} />;
  else if (view === "contacts" && active)
    content = (
      <ContactsView client={client} characterId={active.id} contacts={contacts} onChanged={reloadContacts} />
    );
  else if (view === "scenes")
    content =
      scene && active ? (
        <SceneView
          client={client}
          characterId={active.id}
          scene={scene}
          feed={feed}
          windows={windows}
          disciplines={sheet?.disciplines ?? {}}
          onChanged={() => {
            void reloadScene();
            reloadCharacters();
          }}
        />
      ) : (
        <section>
          <p className="t-prose">Du är inte på någon plats just nu.</p>
          <button className="btn" onClick={() => setView("map")}>
            Välj en plats
          </button>
        </section>
      );
  else content = <p className="muted">Den här vyn byggs i fas 1.</p>;

  return (
    <AppShell
      character={
        persona
          ? {
              name: persona.display_name,
              clan,
              blood: sheet && bloodMax ? { current: sheet.blood_cur, max: bloodMax } : undefined,
            }
          : null
      }
      view={view}
      onNavigate={setView}
      onSignOut={() => void client.auth.signOut()}
      nightProgress={nightProgress(new Date())}
      badges={{ scenes: windows.length }}
      staff={staffRoles.length > 0}
    >
      {content}
    </AppShell>
  );
}
