const BASE_URL = process.env.COINGECKO_API_BASE_URL || "https://pro-api.coingecko.com/api/v3";

export function coingeckoHeaders(): HeadersInit {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY is not configured on the server.");
  return { "x-cg-pro-api-key": key, accept: "application/json" };
}

export async function cgGet<T>(path: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params || {})) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: coingeckoHeaders(), next: { revalidate: 30 }, signal: AbortSignal.timeout(12_000) });
  if (!response.ok) {
    throw new Error(`CoinGecko request failed (${response.status}). Check API access, endpoint availability, and plan limits.`);
  }
  return response.json() as Promise<T>;
}
