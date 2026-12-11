/** Byggets ID (commit), så att ett provresultat eller en felrapport går att knyta till rätt version (omtestets R5). */
export const BUILD_ID: string = (import.meta.env.VITE_BUILD_ID as string | undefined) || "lokal";
