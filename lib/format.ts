export function money(value: number, digits = 2) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value);
}
export function compactMoney(value: number) {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 }).format(value);
}
export function percent(value: number, digits = 4) {
  if (!Number.isFinite(value)) return "—";
  return `${value.toFixed(digits)}%`;
}
export function shortTime(unix: number) {
  if (!Number.isFinite(unix) || unix <= 0) return "—";
  return new Date(unix * 1000).toLocaleString();
}
