import { useState } from "react";
import type { Clan } from "@maskeraden/ui";
import { AppShell, type ViewId } from "./shell/AppShell.tsx";
import { supabase } from "./lib/supabase.ts";
import { useMyCharacters, useSession } from "./lib/session.ts";
import { LoginView } from "./views/LoginView.tsx";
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
  const { characters, error } = useMyCharacters(supabase, signedIn);
  const [view, setView] = useState<ViewId>("tonight");

  if (session.status === "loading")
    return (
      <p className="muted" style={{ padding: 32 }}>
        Hämtar…
      </p>
    );
  if (!signedIn) return <LoginView client={supabase} />;

  const first = characters?.[0];
  const persona = first?.persona.find((p) => p.is_primary) ?? first?.persona[0];
  const clan = CLANS.find((c) => c === first?.true_clan);

  return (
    <AppShell
      character={persona ? { name: persona.display_name, clan } : null}
      view={view}
      onNavigate={setView}
      onSignOut={() => void supabase?.auth.signOut()}
      nightProgress={nightProgress(new Date())}
    >
      {view === "tonight" ? (
        <TonightView characters={characters} error={error} />
      ) : (
        <p className="muted">Den här vyn byggs i fas 1.</p>
      )}
    </AppShell>
  );
}
