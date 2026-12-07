import { useEffect, useRef, useState } from "react";
import type { AttentionItem } from "./attention.ts";

/**
 * Notiser (inför riktiga spelare): fliken visar hur mycket som väntar på svar, och den som har sagt ja får en notis
 * från webbläsaren när något nytt kommer medan fliken ligger i bakgrunden. Notisen säger bara vad det gäller, aldrig
 * mer än I natt redan visar. Valet sparas i den här webbläsaren.
 */
const KEY = "mk.notiser";

export function notificationsWanted(): boolean {
  try {
    return (
      localStorage.getItem(KEY) === "ja" && "Notification" in window && Notification.permission === "granted"
    );
  } catch {
    return false;
  }
}

export async function askForNotifications(on: boolean): Promise<boolean> {
  try {
    if (!on) {
      localStorage.setItem(KEY, "nej");
      return false;
    }
    if (!("Notification" in window)) return false;
    const p = await Notification.requestPermission();
    localStorage.setItem(KEY, p === "granted" ? "ja" : "nej");
    return p === "granted";
  } catch {
    return false;
  }
}

/** En takt som går när fliken ligger i bakgrunden, så att det som väntar hämtas igen. */
export function useBackgroundTick(ms = 60_000): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => {
      if (document.hidden) setTick((n) => n + 1);
    }, ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return tick;
}

export function useAttentionNotices(items: AttentionItem[]): void {
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    document.title = items.length ? `(${items.length}) Maskeraden · Vinterhamn` : "Maskeraden · Vinterhamn";
    const keys = new Set(items.map((i) => i.key));
    // Första gången räknas inget som nytt.
    if (seen.current && document.hidden && notificationsWanted()) {
      const fresh = items.filter((i) => !seen.current!.has(i.key));
      if (fresh.length)
        new Notification("Maskeraden", {
          body: fresh.length === 1 ? fresh[0]!.title : `${fresh.length} saker väntar på svar.`,
          tag: "maskeraden-vantar",
        });
    }
    seen.current = keys;
  }, [items]);
}
