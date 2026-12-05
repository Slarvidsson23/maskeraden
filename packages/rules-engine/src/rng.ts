/**
 * Slumpkällor. Regelmotorn läser aldrig global slump: en Rng injiceras alltid.
 * I produktion används cryptoRng (Web Crypto, finns i både Deno och Node 22).
 * I tester används sequenceRng med en fast tärningssekvens.
 */

export interface Rng {
  /** Ett heltal 1–10. */
  d10(): number;
}

/** Fast tärningssekvens för tester. Kastar om sekvensen tar slut, så att ett test aldrig tyst slår för få tärningar. */
export function sequenceRng(values: readonly number[]): Rng & { remaining(): number } {
  let i = 0;
  for (const v of values) {
    if (!Number.isInteger(v) || v < 1 || v > 10) throw new RangeError(`Ogiltig tärning i sekvensen: ${v}`);
  }
  return {
    d10() {
      const v = values[i];
      if (v === undefined) throw new Error("Tärningssekvensen tog slut");
      i += 1;
      return v;
    },
    remaining: () => values.length - i,
  };
}

type RandomBytes = (buffer: Uint8Array) => Uint8Array;

/**
 * Kryptografiskt säker d10 utan modulo-skevhet: bytes ≥ 250 kastas.
 * `randomBytes` kan injiceras; standard är globalThis.crypto.getRandomValues.
 */
export function cryptoRng(randomBytes?: RandomBytes): Rng {
  const fill: RandomBytes =
    randomBytes ??
    ((buf) => {
      const c = (globalThis as { crypto?: { getRandomValues(b: Uint8Array): Uint8Array } }).crypto;
      if (!c) throw new Error("Web Crypto saknas i den här miljön");
      return c.getRandomValues(buf);
    });
  const buf = new Uint8Array(16);
  let pos = buf.length;
  return {
    d10() {
      for (;;) {
        if (pos >= buf.length) {
          fill(buf);
          pos = 0;
        }
        const b = buf[pos++] as number;
        if (b < 250) return (b % 10) + 1;
      }
    },
  };
}
