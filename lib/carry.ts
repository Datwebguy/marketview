export type PerpPositionSide = "long" | "short";

export function basisScenarioUsd(
  basisPct: number,
  notionalUsd: number,
  realizationPct: number,
  side: PerpPositionSide,
): number {
  const sideSign = side === "short" ? 1 : -1;
  return notionalUsd * (basisPct / 100) * (realizationPct / 100) * sideSign;
}
