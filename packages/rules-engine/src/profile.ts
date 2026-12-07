/**
 * Regelprofilen: alla tal som kan justeras utan ny motorversion.
 * Ett ärende, en konflikt eller en handling låser profilversionen när den öppnas.
 */

export type ScenePace = "live" | "short_async" | "async";

export interface RuleProfile {
  version: string;
  responseWindowSeconds: Record<ScenePace, number>;
  dominate: {
    /** Befallning: högsta antal ord. */
    commandMaxWords: number;
    /** Hypnos: ett detaljerat kommando med utlösare. */
    mesmerizeMaxWords: number;
  };
  /**
   * Webbregel: hur mycket lättare det är att påverka en ghoul som är blodsbunden till den som
   * använder förmågan. Dras från svårigheten. Ska stämmas av mot speldesignen.
   */
  bondedResistanceModifier: number;
  /** Disciplines och nivåer som är aktiverade för spelare, som "dominate:1". */
  enabledPowers: readonly string[];
}

export const DEFAULT_PROFILE: RuleProfile = {
  version: "vinterhamn-0.1.0",
  responseWindowSeconds: { live: 60, short_async: 600, async: 600 },
  dominate: { commandMaxWords: 3, mesmerizeMaxWords: 40 },
  bondedResistanceModifier: 2,
  enabledPowers: [
    "dominate:1",
    "dominate:2",
    "presence:1",
    "presence:2",
    "auspex:2",
    "animalism:3",
    "dementation:1",
    "dementation:2",
    "dementation:3",
    "thaumaturgy:1",
    "thaumaturgy:2",
  ],
};

export const ENGINE_VERSION = "0.1.0";
