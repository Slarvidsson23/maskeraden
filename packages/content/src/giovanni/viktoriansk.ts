/**
 * Giovannikrönikan, del III: London 1848 och Egypten 1882 (G10). Berättelserna i den ordning de öppnas, och
 * platserna med samma slug som i mallen (supabase/templates/viktoriansk-1848.sql). Camarillans och Sabbats väg
 * skiljer sig i början av bok ett och möts i bryggeriet.
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { medErfarenhet } from "./erfarenhet.ts";
import { JUSTITIARIEN, KAMMARHERREN } from "./viktoria-camarilla.ts";
import { RATTSLOTTET, VISKGALLERIET } from "./viktoria-sabbat.ts";
import { BRYGGERIET } from "./viktoria-bryggeriet.ts";
import { FESTEN } from "./viktoria-festen.ts";
import { ANFALLET } from "./viktoria-anfallet.ts";
import { KRYPTAN } from "./viktoria-kryptan.ts";
import { ALEXANDRIA, KAIRO, STJARNKARTAN, VAGEN_TILL_LUXOR } from "./egypten-vagen.ts";
import { ELDHOVET, LASARUS_GRAV } from "./egypten-graven.ts";
import { VIKTORIA_NATTER } from "./viktoria-natter.ts";

export const VIKTORIANSK_STORIES: readonly Story[] = medErfarenhet([
  JUSTITIARIEN,
  KAMMARHERREN,
  VISKGALLERIET,
  RATTSLOTTET,
  BRYGGERIET,
  FESTEN,
  ANFALLET,
  KRYPTAN,
  STJARNKARTAN,
  KAIRO,
  ALEXANDRIA,
  VAGEN_TILL_LUXOR,
  ELDHOVET,
  LASARUS_GRAV,
  ...VIKTORIA_NATTER,
]);

/** Platserna i del III, med samma slug som i mallen (supabase/templates/viktoriansk-1848.sql). */
export const VIKTORIANSK_PLACES: Readonly<Record<string, { slug: string; name: string; area: string }>> = {
  "elysiet-vid-seine": { slug: "elysiet-vid-seine", name: "Justitiariens Elysium", area: "paris" },
  "st-katharine": { slug: "st-katharine", name: "Lady Astors hus", area: "london" },
  woolwich: { slug: "woolwich", name: "Valerius herresäte i Woolwich", area: "london" },
  rattslottet: { slug: "rattslottet", name: "Råttslottet", area: "london" },
  "sacred-heart": { slug: "sacred-heart", name: "Vår fru av det heliga hjärtat", area: "london" },
  southwark: { slug: "southwark", name: "Dunsirns bryggeri", area: "london" },
  "valerius-herrgard": { slug: "valerius-herrgard", name: "Valerius herrgård vid Themsen", area: "london" },
  "isle-of-dogs": { slug: "isle-of-dogs", name: "Huset på Isle of Dogs", area: "london" },
  "agar-town": { slug: "agar-town", name: "Blodhuset i Agar Town", area: "london" },
  kairo: { slug: "kairo", name: "Kairo", area: "egypten" },
  alexandria: { slug: "alexandria", name: "Alexandria", area: "egypten" },
  luxor: { slug: "luxor", name: "Luxor", area: "egypten" },
  eldhovet: { slug: "eldhovet", name: "Eldhovet", area: "egypten" },
  "lasarus-kyrka": { slug: "lasarus-kyrka", name: "Den koptiska kyrkan", area: "egypten" },
};
