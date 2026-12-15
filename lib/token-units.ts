export function toRawUnits(amount: number, decimals: number) {
  if (!Number.isFinite(amount) || amount <= 0 || amount >= 1e21) throw new Error("Token amount is outside the supported quote range.");
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) throw new Error("Token decimals are outside the supported range.");
  const fixed = amount.toFixed(decimals);
  const [whole, fraction = ""] = fixed.split(".");
  const scale = 10n ** BigInt(decimals);
  const fractional = BigInt((fraction + "0".repeat(decimals)).slice(0, decimals) || "0");
  return (BigInt(whole) * scale + fractional).toString();
}
