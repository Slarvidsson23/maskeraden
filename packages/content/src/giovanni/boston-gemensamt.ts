/**
 * Giovannikrönikan, del IV: det som berättelserna i Boston delar. Villkoren för vem rollen är (ny äldste eller en av
 * Isaks barn), vilken sekt hon står i, om hon ser de döda, och var tavlan med Anexhexeton tog vägen i del III.
 *
 * Nora Ferraro är den nya berättelsens första människa: en sömmerska i North End, långt ifrån släkt med rollen och
 * ännu längre ifrån med familjen Giovanni, och hon bär rollens ansikte i en medaljong. Bok IV gör spelarna till
 * Giovannis tjänare; här är hon den tjänaren, och det rollen gör med henne 1929 bär hela vägen till 1999.
 */
import type { Condition } from "../../../rules-engine/src/index.ts";

/** Rollen är en ny äldste i del IV, utan del I–III bakom sig. */
export const NY_I_BOSTON: Condition = { type: "legacy", key: "giovanni-4:nya-aldste" };
export const CAMARILLA_IV: Condition = { type: "legacy", key: "giovanni-4:sekt-camarilla" };
export const SABBAT_IV: Condition = { type: "legacy", key: "giovanni-4:sekt-sabbat" };
export const OBEROENDE_IV: Condition = { type: "legacy", key: "giovanni-4:sekt-oberoende" };

/** Rollen ser de döda: svepningen från del III, Auspex eller egen nekromanti. */
export const SER_DODA_IV: Condition = {
  type: "any",
  of: [
    { type: "legacy", key: "giovanni-3:bar-svepningen" },
    { type: "trait", ref: "disciplines.auspex", min: 2 },
    { type: "trait", ref: "disciplines.necromancy", min: 1 },
  ],
};

/** Var tavlan från Lasarus grav är, efter mellanspelet. */
export const TAVLAN_HOS_DIG: Condition = { type: "legacy", key: "giovanni-4:tavlan-hos-dig" };
export const TAVLAN_KROSSAD: Condition = { type: "legacy", key: "giovanni-4:tavlan-krossad" };
export const TAVLAN_SETITERNA: Condition = { type: "legacy", key: "giovanni-4:tavlan-hos-setiterna" };

/** Marianna är rollens vän eller bundsförvant. */
export const MARIANNAS_VAN: Condition = {
  type: "any",
  of: [
    { type: "legacy", key: "giovanni-4:marianna-van" },
    { type: "legacy", key: "giovanni-4:marianna-skuld" },
  ],
};
export const MARIANNA_LAMNAD: Condition = { type: "legacy", key: "giovanni-4:marianna-lamnad" };

/** Nora drack ur kalken 1929 och är familjens tjänare. */
export const NORA_GHOUL: Condition = { type: "flag", key: "boston.nora-ghoul" };
/** Nora drack aldrig, och åldras som andra människor. */
export const NORA_FRI: Condition = { type: "flag", key: "boston.nora-fri" };
/** Rollen har sagt inför vittnen att Nora är hennes släkt. */
export const NORA_SLAKT: Condition = { type: "flag", key: "boston.nora-slakt" };
/** Nora blev Mariannas sista barn i S:t Leonards kyrka 1972. */
export const NORA_MARIANNAS: Condition = { type: "flag", key: "boston.nora-mariannas-barn" };
