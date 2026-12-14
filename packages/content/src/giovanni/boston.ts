/**
 * Giovannikrönikan, del IV: Boston 1929–1999. Berättelserna i den ordning de öppnas, och platserna med samma slug som
 * i mallen (supabase/templates/boston-1929.sql). Fyra akter: 1929, 1959, 1972 och 1999.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { medErfarenhet } from "./erfarenhet.ts";
import { BOSTON_NATTER } from "./boston-natter.ts";
import { BANKEN, MASSAN, RODA_MATTAN, SJUKHUSET } from "./boston-1929.ts";
import { HAMNEN, TRETTIO_AR } from "./boston-1959.ts";
import { KYRKAN, RATTEGANGEN } from "./boston-1972.ts";
import { GENEVRA, KULTEN, SLUTET } from "./boston-1999.ts";

export const BOSTON_STORIES: readonly Story[] = medErfarenhet([
  SJUKHUSET,
  MASSAN,
  RODA_MATTAN,
  BANKEN,
  TRETTIO_AR,
  HAMNEN,
  RATTEGANGEN,
  KYRKAN,
  GENEVRA,
  KULTEN,
  SLUTET,
  ...BOSTON_NATTER,
]);

/** Platserna i del IV, med samma slug som i mallen (supabase/templates/boston-1929.sql). */
export const BOSTON_PLACES: Readonly<Record<string, { slug: string; name: string; area: string }>> = {
  sjukhuset: { slug: "sjukhuset", name: "Massachusetts General", area: "boston" },
  "st-leonard": { slug: "st-leonard", name: "S:t Leonards kyrka", area: "boston" },
  "roda-mattan": { slug: "roda-mattan", name: "Röda mattan", area: "boston" },
  "columbia-trust": { slug: "columbia-trust", name: "Columbia Trust", area: "boston" },
  "north-end": { slug: "north-end", name: "North End", area: "boston" },
  hamnen: { slug: "hamnen", name: "Hamnen i East Boston", area: "boston" },
  "beacon-hill": { slug: "beacon-hill", name: "Prinsens hus på Beacon Hill", area: "boston" },
  chinatown: { slug: "chinatown", name: "Chinatown", area: "boston" },
  domstolen: { slug: "domstolen", name: "Den federala domstolen", area: "boston" },
  tunnelbanan: { slug: "tunnelbanan", name: "Park Street", area: "boston" },
  lagerhuset: { slug: "lagerhuset", name: "Lagerhuset vid Fort Point", area: "boston" },
  ladan: { slug: "ladan", name: "Ladan", area: "landet" },
};
