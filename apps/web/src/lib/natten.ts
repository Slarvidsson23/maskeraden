/**
 * Nattens klocka. En spelnatt går från kl. 06.00 till kl. 06.00 nästa dag, svensk tid, och varje
 * rollperson har sex timmar att handla för under den. Det är två olika saker: timmarna är rollens
 * handlingsbudget, klockan avgör när nya timmar kommer.
 */
export const HOURS_PER_NIGHT = 6;

/** Hur länge det är kvar tills nästa natt börjar (kl. 06.00 svensk tid). */
export function untilNextNight(now: Date = new Date()): { hours: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const minutesNow = h * 60 + m;
  const target = 6 * 60;
  const left = (target - minutesNow + 24 * 60) % (24 * 60) || 24 * 60;
  return { hours: Math.floor(left / 60), minutes: left % 60 };
}

/** "om 19 timmar och 51 minuter", "om 40 minuter". */
export function untilNextNightText(now: Date = new Date()): string {
  const { hours, minutes } = untilNextNight(now);
  const h = hours > 0 ? `${hours} ${hours === 1 ? "timme" : "timmar"}` : "";
  const m = minutes > 0 ? `${minutes} ${minutes === 1 ? "minut" : "minuter"}` : "";
  return `om ${[h, m].filter(Boolean).join(" och ") || "en stund"}`;
}
