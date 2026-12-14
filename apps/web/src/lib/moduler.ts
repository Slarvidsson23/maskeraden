/**
 * Krönikans epok och moduler (G2). Epoken bestämmer vad som finns i spelet: telefonen, rörelserna, hovet och så
 * vidare. En avstängd modul syns inte i appen, och servern svarar MODULE_OFF om någon frågar ändå.
 *
 * Tills svaret kommer gäller epoken rollens krönika har. Vinterhamn ser därför ut som förut, och Giovannikrönikan
 * visar aldrig Vinterhamns moduler medan sidan laddar.
 */
import {
  type EraId,
  eraOf,
  GAME_FEATURES,
  GAME_WORDS,
  type GameFeatures,
  type GameId,
  gameOfEra,
  modulesFor,
  type RuleModules,
} from "@maskeraden/rules-engine";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import type { ViewId } from "../shell/AppShell.tsx";
import { rpc } from "./rpc.ts";

export interface Profile {
  era: EraId;
  eraName: string;
  year: number;
  modules: RuleModules;
}

export const NUTID: Profile = {
  era: "nutid",
  eraName: eraOf("nutid").name,
  year: eraOf("nutid").year,
  modules: eraOf("nutid").modules,
};

export const ProfileContext = createContext<Profile>(NUTID);

/** Läser svaret från my_rule_profile. Ett trasigt eller tomt svar blir nutid. */
export function profileFrom(data: unknown): Profile {
  if (!data || typeof data !== "object") return NUTID;
  const d = data as { era?: unknown; eraName?: unknown; year?: unknown; modules?: unknown };
  const era = eraOf(typeof d.era === "string" ? d.era : null);
  return {
    era: era.id,
    eraName: typeof d.eraName === "string" ? d.eraName : era.name,
    year: typeof d.year === "number" ? d.year : era.year,
    modules: modulesFor(
      era.id,
      d.modules && typeof d.modules === "object" ? (d.modules as Record<string, unknown>) : null,
    ),
  };
}

/** Epokens profil utan krönikans egna ändringar: det som gäller tills svaret från servern har kommit. */
export function profileOfEra(era: string | null | undefined): Profile {
  const e = eraOf(era);
  return { era: e.id, eraName: e.name, year: e.year, modules: modulesFor(e.id, null) };
}

/**
 * Rollens profil. Tills servern har svarat gäller epoken rollens krönika har (eraHint), så att en rollperson i
 * Giovannikrönikan aldrig ser Vinterhamns hov, telefon eller jakt medan sidan laddar (provspelet 13 december).
 */
export function useProfileLoader(
  client: SupabaseClient | null,
  characterId: string | null,
  eraHint?: string | null,
): Profile {
  const [profile, setProfile] = useState<Profile>(() => profileOfEra(eraHint));
  useEffect(() => {
    setProfile(profileOfEra(eraHint));
    if (!client || !characterId) return;
    let live = true;
    void rpc(client, "my_rule_profile", { p_character: characterId }).then(({ data }) => {
      if (live) setProfile(profileFrom(data));
    });
    return () => {
      live = false;
    };
  }, [client, characterId, eraHint]);
  return profile;
}

export function useProfile(): Profile {
  return useContext(ProfileContext);
}

/** Sidor som hör till en modul. Övriga sidor finns i alla epoker. */
const VIEW_MODULE: Partial<Record<ViewId, keyof RuleModules>> = {
  phone: "phone",
  businesses: "businesses",
  court: "court",
  // Tillhållen i Giovannikrönikan hör till berättelserna, inte till en egen sida (feedbacken 13 december).
  haven: "hunting",
};

/** Finns sidan i krönikans epok? */
export function viewAllowed(view: ViewId, modules: RuleModules): boolean {
  const key = VIEW_MODULE[view];
  return !key || modules[key] !== false;
}

/**
 * Spelet rollen hör till och vad som finns i det (designgenomgången 14 december). Vyerna frågar efter en funktion,
 * inte efter epoken, så att det som är gemensamt finns i båda spelen och det som är unikt stannar i sitt.
 */
export function useGame(): {
  id: GameId;
  features: Readonly<GameFeatures>;
  words: (typeof GAME_WORDS)[GameId];
} {
  const id = gameOfEra(useProfile().era);
  return { id, features: GAME_FEATURES[id], words: GAME_WORDS[id] };
}
