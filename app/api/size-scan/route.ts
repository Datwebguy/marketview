import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import { toRawUnits } from "@/lib/token-units";

export const dynamic = "force-dynamic";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET(request: NextRequest) {
  const mint = request.nextUrl.searchParams.get("mint")?.trim();
  const baseSizeUsd = Number(request.nextUrl.searchParams.get("baseSizeUsd"));
  const capSizeUsd = Number(request.nextUrl.searchParams.get("capSizeUsd"));
  if (!mint || !Number.isFinite(baseSizeUsd) || !Number.isFinite(capSizeUsd) || baseSizeUsd <= 0 || capSizeUsd < baseSizeUsd || capSizeUsd > 10_000_000) {
    return NextResponse.json({ error: "Provide a mint, a positive starting size, and a test cap greater than or equal to the starting size." }, { status: 400 });
  }
  try {
    const token = await cgGet<{ data?: { attributes?: { decimals?: number; price_usd?: string } } }>(`/onchain/networks/solana/tokens/${encodeURIComponent(mint)}`);
    const attributes = token.data?.attributes;
    const tokenPriceUsd = Number(attributes?.price_usd);
    const decimals = Number(attributes?.decimals);
    if (!(tokenPriceUsd > 0) || !Number.isInteger(decimals) || decimals < 0 || decimals > 18) throw new Error("CoinGecko did not return a valid token price and decimal count for this mint.");

    const sizes = Array.from(new Set([baseSizeUsd, (baseSizeUsd + capSizeUsd) / 2, capSizeUsd])).sort((a, b) => a - b);
    const headers: Record<string, string> = { accept: "application/json" };
    if (process.env.JUPITER_API_KEY) headers["x-api-key"] = process.env.JUPITER_API_KEY;
    const quotes = [];
    for (let index = 0; index < sizes.length; index++) {
      if (index > 0 && !process.env.JUPITER_API_KEY) await wait(2100);
      const sizeUsd = sizes[index];
      const tokenAmount = sizeUsd / tokenPriceUsd;
      const amount = toRawUnits(tokenAmount, decimals);
      const url = new URL("https://api.jup.ag/swap/v2/order");
      url.searchParams.set("inputMint", mint);
      url.searchParams.set("outputMint", USDC_MINT);
      url.searchParams.set("amount", amount);
      const response = await fetch(url, { headers, cache: "no-store" });
      if (!response.ok) throw new Error(`Jupiter quote failed for ${sizeUsd} USD (HTTP ${response.status}).`);
      const quote = await response.json() as { outAmount?: string; priceImpactPct?: string; routePlan?: Array<{ swapInfo?: { label?: string } }> };
      if (!quote.outAmount) throw new Error(`Jupiter returned no output amount for the ${sizeUsd} USD quote.`);
      const outputUsd = Number(quote.outAmount) / 1_000_000;
      const costUsd = sizeUsd - outputUsd;
      quotes.push({
        sizeUsd,
        outputUsd,
        costUsd,
        costBps: (costUsd / sizeUsd) * 10_000,
        priceImpactPct: quote.priceImpactPct ?? null,
        routeLabels: Array.from(new Set((quote.routePlan || []).map((step) => step.swapInfo?.label).filter((label): label is string => Boolean(label)))),
      });
    }
    return NextResponse.json({ quotes, mint, tokenPriceUsd, tokenDecimals: decimals, source: "CoinGecko Onchain API + Jupiter Swap API V2", fetchedAt: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Size scan failed" }, { status: 502 });
  }
}
