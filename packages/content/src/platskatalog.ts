/**
 * Platskatalogen (M0 efter granskningen): en plats-ID ger ett namn, ett område och en mening om var den ligger. Kartan
 * (startdatan), berättelserna och navigationen ska säga samma sak. Ett test jämför katalogen med startdatan och med
 * texterna, så att samma plats aldrig får två adresser igen.
 */
export interface PlaceInfo {
  slug: string;
  name: string;
  area: string;
  /** Var den ligger, med samma ord överallt. */
  where: string;
}

export const PLACES: Readonly<Record<string, PlaceInfo>> = {
  stadsmuseet: { slug: "stadsmuseet", name: "Stadsmuseet", area: "gamla-stan", where: "i Gamla stan" },
  "sista-skiftet": {
    slug: "sista-skiftet",
    name: "Sista Skiftet",
    area: "soderport",
    where: "under järnvägsbron i Söderport",
  },
  "kaj-4": { slug: "kaj-4", name: "Kaj 4", area: "kajerna", where: "vid Kajerna" },
  nattkliniken: { slug: "nattkliniken", name: "Nattkliniken", area: "farjelaget", where: "vid Färjeläget" },
  farjeterminalen: {
    slug: "farjeterminalen",
    name: "Färjeterminalen",
    area: "farjelaget",
    where: "vid Färjeläget",
  },
  stadsarkivet: { slug: "stadsarkivet", name: "Stadsarkivet", area: "gamla-stan", where: "i Gamla stan" },
  vantsalen: { slug: "vantsalen", name: "Väntsalen", area: "centralstationen", where: "på Centralstationen" },
  varvet: { slug: "varvet", name: "Varvet", area: "kajerna", where: "vid Kajerna" },
  "sodra-torget": { slug: "sodra-torget", name: "Södra torget", area: "soderport", where: "i Söderport" },
};
