import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import type { ExitQuote } from "@/lib/types";
import { toRawUnits } from "@/lib/token-units";

export const dynamic = "force-dynamic";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

export async function GET(request: NextRequest) {
  const mint = request.nextUrl.searchParams.get("mint")?.trim();
  const sizeUsd = Number(request.nextUrl.searchParams.get("sizeUsd"));
  if (!mint || !Number.isFinite(sizeUsd) || sizeUsd <= 0 || sizeUsd > 10_000_000) {
    return NextResponse.json({ error: "Provide a valid Solana mint and a size between $0.01 and $10,000,000." }, { status: 400 });
  }
  try {
    const token = await cgGet<{ data?: { attributes?: { name?: string; symbol?: string; address?: string; decimals?: number; price_usd?: string; total_reserve_in_usd?: string } } }>(
      `/onchain/networks/solana/tokens/${encodeURIComponent(mint)}`
    );
    const attributes = token.data?.attributes;
    const tokenPriceUsd = Number(attributes?.price_usd);
    const tokenDecimals = Number(attributes?.decimals);
    if (!Number.isFinite(tokenPriceUsd) || tokenPriceUsd <= 0 || !Number.isInteger(tokenDecimals) || tokenDecimals < 0 || tokenDecimals > 18) {
      throw new Error("CoinGecko did not return a usable Solana token price and decimal count for this mint.");
    }
    const tokenAmount = sizeUsd / tokenPriceUsd;
    const inputAmountRaw = toRawUnits(tokenAmount, tokenDecimals);
    if (inputAmountRaw === "0") throw new Error("Requested size is below the smallest token unit.");

    const quoteUrl = new URL("https://api.jup.ag/swap/v2/order");
    quoteUrl.searchParams.set("inputMint", mint);
    quoteUrl.searchParams.set("outputMint", USDC_MINT);
    quoteUrl.searchParams.set("amount", inputAmountRaw);
    const headers: Record<string, string> = { accept: "application/json" };
    if (process.env.JUPITER_API_KEY) headers["x-api-key"] = process.env.JUPITER_API_KEY;
    const quoteResponse = await fetch(quoteUrl, { headers, cache: "no-store" });
    if (!quoteResponse.ok) throw new Error(`Jupiter quote request failed (${quoteResponse.status}).`);
    const quote = await quoteResponse.json() as {
      outAmount?: string;
      priceImpactPct?: string;
      feeBps?: number;
      routePlan?: Array<{ swapInfo?: { label?: string } }>;
      transaction?: string | null;
    };
    if (!quote.outAmount) throw new Error("Jupiter returned no output amount for this route.");
    const outputUsd = Number(quote.outAmount) / 1_000_000;
    const estimatedCostUsd = sizeUsd - outputUsd;
    const result: ExitQuote = {
      mint,
      sizeUsd,
      tokenPriceUsd,
      tokenDecimals,
      inputAmountRaw,
      outputUsd,
      estimatedCostUsd,
      estimatedCostBps: (estimatedCostUsd / sizeUsd) * 10_000,
      priceImpactPct: quote.priceImpactPct ?? null,
      routeLabels: Array.from(new Set((quote.routePlan || []).map((step) => step.swapInfo?.label).filter((label): label is string => Boolean(label)))),
      quoteTimestamp: new Date().toISOString(),
      source: "CoinGecko Onchain API token price + Jupiter Swap API V2 quote",
    };
    return NextResponse.json({ quote: result, token: { name: attributes?.name, symbol: attributes?.symbol, liquidityUsd: attributes?.total_reserve_in_usd ?? null } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Exit quote failed" }, { status: 502 });
  }
}
