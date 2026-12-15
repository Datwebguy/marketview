export function jupiterHeaders(apiKey = process.env.JUPITER_API_KEY): HeadersInit {
  const headers: Record<string, string> = { accept: "application/json" };
  if (apiKey) headers["x-api-key"] = apiKey;
  return headers;
}
