/**
 * Kategorierna i spelet: samma sorts information har samma färg och ikon överallt, så att spelaren lär sig läsa dem.
 *
 *   mässing   huvudplotten, hovet, din egen ägo
 *   blod      mänskligheten, fara, brott
 *   frost     andra spelare, svar, samtal
 *   bärnsten  gatan, rykten, det som kräver svar
 *   salvia    staden, arbete, ekonomi
 *   måne      det personliga, minnen, kunskap
 *   grafit    övrigt
 */
import type { IconName, TagTone } from "@maskeraden/ui";

export interface Category {
  label: string;
  tone: TagTone;
  icon: IconName;
}

const cat = (label: string, tone: TagTone, icon: IconName): Category => ({ label, tone, icon });

/** Berättelserna i staden. */
export const STORY: Record<string, Category> = {
  plot: cat("Huvudplotten", "brass", "seal"),
  humanity: cat("Mänskligheten", "blood", "humanity"),
  conversation: cat("Samtal", "frost", "rumor"),
  street: cat("Gatan", "amber", "place"),
  job: cat("Uppdrag", "sage", "business"),
  personal: cat("Personligt", "moon", "person"),
  lore: cat("Kunskap", "moon", "lore"),
};

/** Raderna i Sedan sist. */
export const SINCE: Record<string, Category> = {
  mine: cat("Din följd", "brass", "arrow"),
  answer: cat("Svar", "frost", "handshake"),
  wants: cat("Vill något", "amber", "bell"),
  court: cat("Hovet", "brass", "crown"),
  rumor: cat("Rykte", "amber", "rumor"),
  city: cat("Staden", "sage", "paper"),
  danger: cat("Fara", "blood", "heat"),
  money: cat("Ekonomi", "sage", "capital"),
  story: cat("Berättelse", "moon", "lore"),
  blood: cat("Blodet", "frost", "eye"),
  inner: cat("Det inre", "moon", "humanity"),
  night: cat("Natten", "moon", "moon"),
  scene: cat("Scenen", "sage", "people"),
  /** Visas utan etikett: en tagg som bara säger "övrigt" ger ingen information (designgenomgången 14 december). */
  other: cat("Övrigt", "muted", "info"),
};

/** Vilken kategori en notis hör till, efter mallens namn. */
export function sinceCategory(template: string): keyof typeof SINCE {
  if (template.startsWith("shadow.") || template === "npc.struck_back") return "danger";
  if (
    template.startsWith("offer.") ||
    template.startsWith("request.") ||
    template.startsWith("blackmail.") ||
    template === "evidence.received" ||
    template === "knowledge.shared"
  )
    return "answer";
  if (template === "letter.received" || template.endsWith("invited") || template === "boon.proposed")
    return "wants";
  if (
    template.startsWith("court.") ||
    template.startsWith("status.") ||
    template.startsWith("season.") ||
    template.startsWith("race.") ||
    template.startsWith("salon.")
  )
    return "court";
  if (template.startsWith("rumor.") || template === "business.rumor" || template === "social.epithet")
    return "rumor";
  if (template.startsWith("scenario.") || template === "opening.new") return "city";
  if (template.startsWith("trace.") || template.startsWith("conflict.") || template === "night.hungry")
    return "danger";
  if (template.startsWith("economy.") || template.startsWith("business.") || template.startsWith("empire."))
    return "money";
  if (template.startsWith("story.") || template === "receipt") return "mine";
  if (template.startsWith("hunt.")) return "city";
  if (template.startsWith("boon.")) return "answer";
  if (template === "sheriff.tip") return "danger";
  if (template.startsWith("inner.")) return "inner";
  if (
    /^(animalism|auspex|dementation|dominate|presence|thaumaturgy|obfuscate|perception|recognition)\./.test(
      template,
    )
  )
    return "blood";
  if (/^(scene|post|thread|meeting|event|response)\./.test(template)) return "scene";
  if (/^(night|haven|training|xp|merit|character|chapter|travel|npc|retainer|routine)\./.test(template))
    return "night";
  return "other";
}

/** Var en notis leder, om den leder någonstans. */
export function sinceTarget(template: string): { view: string; tab?: string; label: string } | null {
  if (
    template.startsWith("offer.") ||
    template.startsWith("request.") ||
    template.startsWith("blackmail.") ||
    template === "evidence.received" ||
    template === "knowledge.shared"
  )
    return { view: "contacts", label: "Öppna i Kontaktboken" };
  if (template === "letter.received") return { view: "inbox", tab: "letters", label: "Läs brevet" };
  if (template.startsWith("rumor.")) return { view: "inbox", tab: "rumors", label: "Läs ryktet" };
  if (
    template.startsWith("court.") ||
    template.startsWith("boon.") ||
    template.startsWith("status.") ||
    template.startsWith("race.") ||
    template.startsWith("salon.")
  )
    return { view: "court", label: "Till hovet" };
  if (template.startsWith("business.") || template.startsWith("empire."))
    return { view: "businesses", label: "Till Rörelser" };
  if (template.startsWith("economy.")) return { view: "haven", label: "Till Tillhåll" };
  if (template.startsWith("hunt.")) return { view: "map", label: "Till jakten" };
  if (template.startsWith("story.") || template === "opening.new")
    return { view: "map", label: "Till staden" };
  if (template.startsWith("scenario.")) return { view: "tonight", label: "" };
  return null;
}

/** Kontakterna. */
export const CONTACT: Record<string, Category> = {
  player: cat("Vampyr", "frost", "mask"),
  npc: cat("Bifigur", "moon", "person"),
  human: cat("Människa", "sage", "person"),
  named: cat("Vet namnet", "brass", "epithet"),
  face: cat("Bara ansiktet", "muted", "eye"),
};

/** Klanernas färger, ur designsystemet. */
export const clanTone = (clan: string | null | undefined): TagTone =>
  clan ? (`clan-${clan.toLowerCase()}` as TagTone) : "muted";

export const CLAN_NAME: Record<string, string> = {
  brujah: "Brujah",
  toreador: "Toreador",
  ventrue: "Ventrue",
  nosferatu: "Nosferatu",
  gangrel: "Gangrel",
  malkavian: "Malkavian",
  tremere: "Tremere",
};
