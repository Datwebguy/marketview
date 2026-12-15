import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import type { CoinSearchResult } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  if (!query || query.length < 2) return NextResponse.json({ assets: [] });
  try {
    const data = await cgGet<{ coins?: CoinSearchResult[] }>("/search", { query });
    const assets = (data.coins || []).slice(0, 12).map((coin) => ({
      id: coin.id,
      name: coin.name,
      symbol: coin.symbol.toUpperCase(),
      rank: coin.market_cap_rank,
      image: coin.thumb || null,
    }));
    return NextResponse.json({ assets, source: "CoinGecko Search API", fetchedAt: new Date().toISOString() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Asset search failed" }, { status: 502 });
  }
}
