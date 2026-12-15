import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import type { DerivativeTicker } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const coinId = request.nextUrl.searchParams.get("coinId")?.trim();
  if (!coinId) return NextResponse.json({ error: "coinId is required." }, { status: 400 });
  try {
    const exchanges = await cgGet<Array<{ id: string }>>("/derivatives/exchanges/list");
    const exchangeIds = exchanges.map((exchange) => exchange.id).filter(Boolean).slice(0, 250).join(",");
    if (!exchangeIds) throw new Error("CoinGecko returned no derivatives exchange IDs.");
    const tickers = await cgGet<DerivativeTicker[]>("/derivatives", {
      coin_ids: coinId,
      exchange_ids: exchangeIds,
      contract_type: "perpetual",
      per_page: "250",
      order: "open_interest_desc",
    });
    const rows = (tickers || []).filter((item) => item.coin_id === coinId && item.contract_type === "perpetual");
    return NextResponse.json({
      coinId,
      markets: rows,
      source: "CoinGecko Pro API · /derivatives",
      fetchedAt: new Date().toISOString(),
      exchangeCountQueried: exchanges.length,
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Market data request failed" }, { status: 502 });
  }
}
