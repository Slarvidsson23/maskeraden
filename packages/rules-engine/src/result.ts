/** Avslag som går att visa för spelaren. Koderna följer API:ets felkoder. */
export type DenyCode =
  | "INVALID"
  | "INSUFFICIENT_BLOOD"
  | "INSUFFICIENT_WILLPOWER"
  | "INSUFFICIENT_XP"
  | "TURN_LIMIT"
  | "NOT_PRESENT"
  | "REQUIREMENT"
  | "TRAIT_CAP"
  | "SCENE_RULE"
  | "CONTENT"
  | "WINDOW_CLOSED";

export interface Denied {
  denied: true;
  code: DenyCode;
  /** Text för spelaren, på svenska, i gränssnittets ton. */
  reason: string;
}

export function deny(code: DenyCode, reason: string): Denied {
  return { denied: true, code, reason };
}

export function isDenied(x: unknown): x is Denied {
  return typeof x === "object" && x !== null && (x as Denied).denied === true;
}
