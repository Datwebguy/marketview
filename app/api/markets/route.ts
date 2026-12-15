import { NextRequest, NextResponse } from "next/server";
import { cgGet } from "@/lib/coingecko";
import type { DerivativeTicker } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 250;
const MAX_PAGES = 20;

export async function GET(request: NextRequest) {
  const coinId = request.nextUrl.searchParams.get("coinId")?.trim() || "";
  if (!/^[a-z0-9-]{2,100}$/.test(coinId)) {
    return NextResponse.json({ error: "Select a valid CoinGecko asset before requesting derivatives." }, { status: 400 });
  }

  try {
    const markets: DerivativeTicker[] = [];
    let pagesFetched = 0;
    let hasMore = false;

    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const batch = await cgGet<DerivativeTicker[]>("/derivatives", {
        coin_ids: coinId,
        contract_type: "perpetual",
        per_page: String(PAGE_SIZE),
        page: String(page),
        order: "open_interest_desc",
      });

      if (!Array.isArray(batch)) {
        throw new Error("CoinGecko returned an unexpected derivatives response.");
      }

      const validRows = batch.filter((item) =>
        item &&
        item.contract_type === "perpetual" &&
        item.exchange_id &&
        item.symbol &&
        Number.isFinite(Number(item.price)) &&
        Number.isFinite(Number(item.index)) &&
        Number.isFinite(Number(item.funding_rate)) &&
        Number.isFinite(Number(item.open_interest)) &&
        Number.isFinite(Number(item.volume_24h))
      );

      markets.push(...validRows);
      pagesFetched = page;

      if (batch.length < PAGE_SIZE) {
        hasMore = false;
        break;
      }

      hasMore = page === MAX_PAGES;
    }

    return NextResponse.json({
      coinId,
      markets,
      count: markets.length,
      source: "CoinGecko Pro API · /derivatives",
      fetchedAt: new Date().toISOString(),
      pagesFetched,
      hasMore,
      paginationNote: hasMore ? "The response reached the safety page limit. Additional pages were not fetched." : null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Market data request failed",
      source: "CoinGecko Pro API · /derivatives",
    }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
