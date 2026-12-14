/**
 * Var och när varje berättelse i Giovannikrönikan utspelar sig. Sidhuvudet, dagboken och krönikans logg visar
 * berättelsens år i stället för Vinterhamns natträkning och dagens datum (granskningen 13 december, feedback om
 * "Eran och klockan förblir 1929").
 */
export interface Tid {
  plats: string;
  ar: number;
  /** Visas när året inte räcker, till exempel "hösten 1959". */
  etikett?: string;
}

export const GIOVANNI_TIDER: Record<string, Tid> = {
  "vagen-till-borgen": { plats: "Karpaterna", ar: 1444 },
  middagen: { plats: "Karpaterna", ar: 1444 },
  borgen: { plats: "Karpaterna", ar: 1444 },
  lejonet: { plats: "Karpaterna", ar: 1444 },
  valet: { plats: "Karpaterna", ar: 1444 },
  "det-sista-dagsljuset": { plats: "Karpaterna", ar: 1444, etikett: "mars 1444" },
  "skuggan-av-en-gast": { plats: "Karpaterna", ar: 1444, etikett: "april 1444" },
  "forsta-hungern": { plats: "Deverick", ar: 1444 },
  "roderigo-i-stallet": { plats: "Deverick", ar: 1444 },
  hemma: { plats: "Karpaterna", ar: 1444 },
  "lothars-jakt": { plats: "Karpaterna", ar: 1444 },
  "mariannas-tystnad": { plats: "Karpaterna", ar: 1444 },
  "durgas-lager": { plats: "Karpaterna", ar: 1444 },
  "paul-i-roda-lammet": { plats: "Karpaterna", ar: 1444 },
  katakomberna: { plats: "Karpaterna", ar: 1444 },
  inkvisitionen: { plats: "Karpaterna", ar: 1444 },
  "lararna-i-karpaterna": { plats: "Karpaterna", ar: 1444 },
  "del-i-till-ii": { plats: "Europa", ar: 1666, etikett: "1444–1666" },
  "ny-i-del-ii": { plats: "Rom", ar: 1666 },
  kallelsen: { plats: "Rom", ar: 1666 },
  "spaaret-i-rom": { plats: "Rom", ar: 1666 },
  "vagen-till-klostret": { plats: "Schweiz", ar: 1666 },
  "svarta-klostret": { plats: "Schweiz", ar: 1666 },
  overfarten: { plats: "Engelska kanalen", ar: 1666 },
  "london-1666": { plats: "London", ar: 1666, etikett: "augusti 1666" },
  branden: { plats: "London", ar: 1666, etikett: "september 1666" },
  fangarna: { plats: "Rom", ar: 1666 },
  "den-gamle-kusken": { plats: "Rom", ar: 1666 },
  bokbindaren: { plats: "Rom", ar: 1666 },
  hospitset: { plats: "Alperna", ar: 1666 },
  pestgroparna: { plats: "London", ar: 1666, etikett: "augusti 1666" },
  "jocalos-erbjudande": { plats: "London", ar: 1666, etikett: "augusti 1666" },
  "lararna-i-rom": { plats: "Rom", ar: 1666 },
  grinden: { plats: "Rom", ar: 1666 },
  "del-ii-till-iii": { plats: "London", ar: 1848, etikett: "1666–1848" },
  "ny-i-del-iii": { plats: "London", ar: 1848 },
  sekten: { plats: "London", ar: 1848 },
  justitiarien: { plats: "London", ar: 1848 },
  kammarherren: { plats: "London", ar: 1848 },
  viskgalleriet: { plats: "London", ar: 1848 },
  rattslottet: { plats: "London", ar: 1848 },
  bryggeriet: { plats: "London", ar: 1848 },
  festen: { plats: "London", ar: 1848 },
  anfallet: { plats: "London", ar: 1848 },
  kryptan: { plats: "London", ar: 1848 },
  "tvahundra-ar": { plats: "Europa", ar: 1848, etikett: "1666–1848" },
  skuggriket: { plats: "London", ar: 1848 },
  "claudius-aterkomst": { plats: "London", ar: 1848 },
  pjasen: { plats: "London", ar: 1848 },
  "bikten-i-sacred-heart": { plats: "London", ar: 1848 },
  "en-fest-for-spoken": { plats: "London", ar: 1848 },
  impetigo: { plats: "Kairo", ar: 1882 },
  "lilims-natt": { plats: "Alexandria", ar: 1882 },
  "den-hangde-mannen": { plats: "Egypten", ar: 1882 },
  "lararna-i-london": { plats: "London", ar: 1848 },
  stjarnkartan: { plats: "London", ar: 1882 },
  kairo: { plats: "Kairo", ar: 1882 },
  alexandria: { plats: "Alexandria", ar: 1882 },
  "vagen-till-luxor": { plats: "Egypten", ar: 1882 },
  eldhovet: { plats: "Egypten", ar: 1882 },
  "lasarus-grav": { plats: "Egypten", ar: 1882 },
  "del-iii-till-iv": { plats: "Boston", ar: 1929, etikett: "1882–1929" },
  "ny-i-del-iv": { plats: "Boston", ar: 1929 },
  sjukhuset: { plats: "Boston", ar: 1929, etikett: "april 1929" },
  massan: { plats: "Boston", ar: 1929, etikett: "april 1929" },
  "roda-mattan": { plats: "Boston", ar: 1929, etikett: "april 1929" },
  banken: { plats: "Boston", ar: 1929, etikett: "april 1929" },
  "trettio-ar": { plats: "Boston", ar: 1959, etikett: "hösten 1959" },
  hamnen: { plats: "Boston", ar: 1959, etikett: "hösten 1959" },
  rattegangen: { plats: "Boston", ar: 1972 },
  kyrkan: { plats: "Boston", ar: 1972 },
  genevra: { plats: "Boston", ar: 1999 },
  kulten: { plats: "Boston", ar: 1999 },
  "till-var-och-en-som-segrar": { plats: "Boston", ar: 1999 },
  "de-tre-dryckerna": { plats: "Boston", ar: 1929, etikett: "maj 1929" },
  kretsen: { plats: "Boston", ar: 1929, etikett: "maj 1929" },
  agnes: { plats: "Boston", ar: 1959, etikett: "hösten 1959" },
  "forhoret-1972": { plats: "Boston", ar: 1972 },
  "reginalds-skugga": { plats: "Boston", ar: 1972 },
  "den-gamla-i-north-end": { plats: "Boston", ar: 1999 },
  "ladorna-i-hamnen": { plats: "Boston", ar: 1999 },
  "lararna-i-boston": { plats: "Boston", ar: 1929, etikett: "maj 1929" },
  "genevras-portfolj": { plats: "Boston", ar: 1999 },
};

/** Tiden för en berättelse, eller null för berättelser utanför krönikan. */
export function tidFor(storyId: string | null | undefined): Tid | null {
  return (storyId && GIOVANNI_TIDER[storyId]) || null;
}

/** "Boston, hösten 1959" eller "Karpaterna, 1444". */
export function tidText(t: Tid): string {
  return `${t.plats}, ${t.etikett ?? t.ar}`;
}
