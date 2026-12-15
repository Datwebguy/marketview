import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import type { ExitQuote } from "@/lib/types";
import { toRawUnits } from "@/lib/token-units";

export const dynamic = "force-dynamic";

const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const MINT_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export async function GET(request: NextRequest) {
  const mint = request.nextUrl.searchParams.get("mint")?.trim() || "";
  const sizeUsd = Number(request.nextUrl.searchParams.get("sizeUsd"));

  if (!MINT_PATTERN.test(mint) || !Number.isFinite(sizeUsd) || sizeUsd < 0.01 || sizeUsd > 10_000_000) {
    return NextResponse.json({ error: "Provide a valid Solana token mint and a size between $0.01 and $10,000,000." }, { status: 400 });
  }
  if (!process.env.JUPITER_API_KEY) {
    return NextResponse.json({ error: "JUPITER_API_KEY is not configured on the server." }, { status: 503 });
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

    const inputAmountRaw = toRawUnits(sizeUsd / tokenPriceUsd, tokenDecimals);
    if (inputAmountRaw === "0") throw new Error("Requested size is below the smallest token unit.");

    const quoteUrl = new URL("https://api.jup.ag/swap/v2/order");
    quoteUrl.searchParams.set("inputMint", mint);
    quoteUrl.searchParams.set("outputMint", USDC_MINT);
    quoteUrl.searchParams.set("amount", inputAmountRaw);

    const quoteResponse = await fetch(quoteUrl, {
      headers: { accept: "application/json", "x-api-key": process.env.JUPITER_API_KEY },
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    if (!quoteResponse.ok) throw new Error(`Jupiter quote request failed (${quoteResponse.status}).`);

    const quote = await quoteResponse.json() as {
      outAmount?: string;
      priceImpactPct?: string;
      router?: string;
      transaction?: string | null;
      errorMessage?: string;
    };
    if (quote.transaction) throw new Error("Unexpected transaction payload. MarketView accepts quote-only responses.");
    if (!quote.outAmount || !Number.isFinite(Number(quote.outAmount)) || Number(quote.outAmount) <= 0) {
      throw new Error(quote.errorMessage || "Jupiter returned no usable output amount for this quote.");
    }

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
      routeLabels: quote.router ? [quote.router] : [],
      quoteTimestamp: new Date().toISOString(),
      source: "CoinGecko Onchain API token price + Jupiter Swap API V2 quote-only order",
    };

    return NextResponse.json({
      quote: result,
      token: { name: attributes?.name, symbol: attributes?.symbol, liquidityUsd: attributes?.total_reserve_in_usd ?? null },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Exit quote failed" }, { status: 502 });
  }
}
