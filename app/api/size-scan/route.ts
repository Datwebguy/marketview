import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import { toRawUnits } from "@/lib/token-units";

export const dynamic = "force-dynamic";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const MINT_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(request: NextRequest) {
  const mint = request.nextUrl.searchParams.get("mint")?.trim() || "";
  const baseSizeUsd = Number(request.nextUrl.searchParams.get("baseSizeUsd"));
  const capSizeUsd = Number(request.nextUrl.searchParams.get("capSizeUsd"));

  if (!MINT_PATTERN.test(mint) || !Number.isFinite(baseSizeUsd) || !Number.isFinite(capSizeUsd) || baseSizeUsd < 0.01 || capSizeUsd < baseSizeUsd || capSizeUsd > 10_000_000) {
    return NextResponse.json({ error: "Provide a valid Solana mint, a positive starting size, and a test cap no lower than the starting size." }, { status: 400 });
  }
  if (!process.env.JUPITER_API_KEY) {
    return NextResponse.json({ error: "JUPITER_API_KEY is not configured on the server." }, { status: 503 });
  }

  try {
    const token = await cgGet<{ data?: { attributes?: { decimals?: number; price_usd?: string } } }>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}`
    );
    const attributes = token.data?.attributes;
    const tokenPriceUsd = Number(attributes?.price_usd);
    const decimals = Number(attributes?.decimals);
    if (!(tokenPriceUsd > 0) || !Number.isInteger(decimals) || decimals < 0 || decimals > 18) {
      throw new Error("CoinGecko did not return a valid token price and decimal count for this mint.");
    }

    const sizes = Array.from(new Set([baseSizeUsd, (baseSizeUsd + capSizeUsd) / 2, capSizeUsd])).sort((a, b) => a - b);
    const quotes = [];

    for (const sizeUsd of sizes) {
      const amount = toRawUnits(sizeUsd / tokenPriceUsd, decimals);
      const url = new URL("https://api.jup.ag/swap/v2/order");
      url.searchParams.set("inputMint", mint);
      url.searchParams.set("outputMint", USDC_MINT);
      url.searchParams.set("amount", amount);

      const response = await fetch(url, {
        headers: { accept: "application/json", "x-api-key": process.env.JUPITER_API_KEY },
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(`Jupiter quote failed for ${sizeUsd} USD (HTTP ${response.status}).`);

      const quote = await response.json() as {
        outAmount?: string;
        priceImpactPct?: string;
        router?: string;
        transaction?: string | null;
        errorMessage?: string;
      };
      if (quote.transaction) throw new Error("Unexpected transaction payload. MarketView accepts quote-only responses.");
      if (!quote.outAmount || !Number.isFinite(Number(quote.outAmount)) || Number(quote.outAmount) <= 0) {
        throw new Error(quote.errorMessage || `Jupiter returned no usable output amount for the ${sizeUsd} USD quote.`);
      }

      const outputUsd = Number(quote.outAmount) / 1_000_000;
      const costUsd = sizeUsd - outputUsd;
      quotes.push({
        sizeUsd,
        outputUsd,
        costUsd,
        costBps: (costUsd / sizeUsd) * 10_000,
        priceImpactPct: quote.priceImpactPct ?? null,
        routeLabels: quote.router ? [quote.router] : [],
      });
    }

    return NextResponse.json({
      quotes,
      mint,
      tokenPriceUsd,
      tokenDecimals: decimals,
      source: "CoinGecko Onchain API + Jupiter Swap API V2 quote-only orders",
      fetchedAt: new Date().toISOString(),
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Size scan failed" }, { status: 502 });
  }
}
