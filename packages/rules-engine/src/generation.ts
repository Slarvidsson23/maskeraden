/** Generationstabellen (V20), enligt regelmotorspecifikationen, avsnitt Generation. */

export interface GenerationLimits {
  generation: number;
  maxTrait: number;
  maxBlood: number;
  bloodPerTurn: number;
}

const TABLE: Record<number, Omit<GenerationLimits, "generation">> = {
  13: { maxTrait: 5, maxBlood: 10, bloodPerTurn: 1 },
  12: { maxTrait: 5, maxBlood: 11, bloodPerTurn: 1 },
  11: { maxTrait: 5, maxBlood: 12, bloodPerTurn: 1 },
  10: { maxTrait: 5, maxBlood: 13, bloodPerTurn: 1 },
  9: { maxTrait: 5, maxBlood: 14, bloodPerTurn: 2 },
  8: { maxTrait: 6, maxBlood: 15, bloodPerTurn: 3 },
  7: { maxTrait: 7, maxBlood: 20, bloodPerTurn: 4 },
  6: { maxTrait: 7, maxBlood: 30, bloodPerTurn: 5 },
  5: { maxTrait: 8, maxBlood: 40, bloodPerTurn: 6 },
  4: { maxTrait: 9, maxBlood: 50, bloodPerTurn: 8 },
};

export const PLAYABLE_GENERATIONS = Object.keys(TABLE)
  .map(Number)
  .sort((a, b) => b - a);

export function isPlayableGeneration(generation: number): boolean {
  return generation in TABLE;
}

export function generationLimits(generation: number): GenerationLimits {
  const row = TABLE[generation];
  if (!row) throw new RangeError(`Generation ${generation} är inte spelbar i Vinterhamn`);
  return { generation, ...row };
}

/** Effektiv generation: tillfällig sänkning (till exempel Path of Blood 3) gäller medan den varar. */
export function effectiveGeneration(trueGeneration: number, temporary?: number | null): number {
  return temporary != null && temporary < trueGeneration ? temporary : trueGeneration;
}
