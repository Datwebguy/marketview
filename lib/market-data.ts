import type { DerivativeTicker } from "@/lib/types";

function isFiniteNumber(value: unknown): boolean {
  return (
    (typeof value === "number" || (typeof value === "string" && value.trim() !== "")) &&
    Number.isFinite(Number(value))
  );
}

export function isValidDerivativeTicker(value: unknown): value is DerivativeTicker {
  if (!value || typeof value !== "object") return false;

  const ticker = value as Record<string, unknown>;
  return (
    ticker.contract_type === "perpetual" &&
    typeof ticker.market === "string" &&
    ticker.market.trim() !== "" &&
    typeof ticker.symbol === "string" &&
    ticker.symbol.trim() !== "" &&
    typeof ticker.exchange_id === "string" &&
    ticker.exchange_id.trim() !== "" &&
    isFiniteNumber(ticker.price) &&
    Number(ticker.price) > 0 &&
    isFiniteNumber(ticker.index) &&
    Number(ticker.index) > 0 &&
    isFiniteNumber(ticker.funding_rate) &&
    isFiniteNumber(ticker.open_interest) &&
    Number(ticker.open_interest) >= 0 &&
    isFiniteNumber(ticker.volume_24h) &&
    Number(ticker.volume_24h) >= 0
  );
}
