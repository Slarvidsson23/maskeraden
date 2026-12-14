/**
 * Giovannikrönikan, del II: Europa 1666 (G9). Berättelserna och platserna, med samma slug som i mallen
 * (supabase/templates/europa-1666.sql).
 */
import type { Story } from "../../../rules-engine/src/index.ts";
import { medErfarenhet } from "./erfarenhet.ts";
import { EUROPA_NATTER } from "./europa-natter.ts";
import { KALLELSEN } from "./rom.ts";
import { SPARET } from "./spaaret.ts";
import { VAGEN_TILL_KLOSTRET } from "./basel.ts";
import { KLOSTRET } from "./klostret.ts";
import { OVERFARTEN } from "./overfarten.ts";
import { LONDON } from "./london.ts";
import { BRANDEN } from "./branden.ts";

export const EUROPA_STORIES: readonly Story[] = medErfarenhet([
  KALLELSEN,
  SPARET,
  VAGEN_TILL_KLOSTRET,
  KLOSTRET,
  OVERFARTEN,
  LONDON,
  BRANDEN,
  ...EUROPA_NATTER,
]);

export const EUROPA_PLACES: Readonly<
  Record<string, { slug: string; name: string; area: string; where: string }>
> = {
  "casa-hardestadt": {
    slug: "casa-hardestadt",
    name: "Casa Hardestadt",
    area: "rom",
    where: "på Kapitolium",
  },
  "via-frattina": {
    slug: "via-frattina",
    name: "Bokhandeln på Via Frattina",
    area: "rom",
    where: "öster om Corso",
  },
  "tre-lejonen": {
    slug: "tre-lejonen",
    name: "Värdshuset De tre lejonen",
    area: "rom",
    where: "längre ner på gatan",
  },
  "judiska-kvarteret": {
    slug: "judiska-kvarteret",
    name: "Adonijahs hus",
    area: "rom",
    where: "i gränderna väster om Kapitolium",
  },
  "casa-giovanni": {
    slug: "casa-giovanni",
    name: "Huset Giovanni",
    area: "rom",
    where: "högre upp på Kapitolium",
  },
  lagret: { slug: "lagret", name: "Giovannis lager vid Tibern", area: "rom", where: "vid floden" },
  basel: { slug: "basel", name: "Basel", area: "jura", where: "vid Rhen" },
  "svarta-klostret": {
    slug: "svarta-klostret",
    name: "Svarta klostret",
    area: "jura",
    where: "på en klippa i Jura",
  },
  rosewood: { slug: "rosewood", name: "Värdshuset Rosewood", area: "london", where: "vid Piazza" },
  strand: { slug: "strand", name: "Strand", area: "london", where: "ned mot Themsen" },
  "lombard-street": {
    slug: "lombard-street",
    name: "Lombard Street",
    area: "london",
    where: "innanför muren",
  },
};
