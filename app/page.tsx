"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Menu, RefreshCw } from "lucide-react";
import { AssetSearch, type AssetOption } from "@/components/marketview/asset-search";
import { AssetDetails } from "@/components/marketview/asset-details";
import { MarketOverview } from "@/components/marketview/market-overview";
import { MarketSidebar } from "@/components/marketview/market-sidebar";
import { MarketTable } from "@/components/marketview/market-table";
import { SpotHistory } from "@/components/marketview/spot-history";
import { shortTime } from "@/lib/format";
import type { DerivativeTicker } from "@/lib/types";

type SearchAsset = { id: string; name: string; symbol: string; rank: number | null; image: string | null };
type SearchResponse = {
  assets?: SearchAsset[];
  error?: string;
};

type MarketsResponse = {
  markets?: DerivativeTicker[];
  source?: string;
  fetchedAt?: string;
  error?: string;
};

export default function Home() {
  const [asset, setAsset] = useState<AssetOption | null>(null);
  const [markets, setMarkets] = useState<DerivativeTicker[]>([]);
  const [marketSource, setMarketSource] = useState("CoinGecko Pro API · derivatives");
  const [marketFetchedAt, setMarketFetchedAt] = useState<string | null>(null);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [loadingMarkets, setLoadingMarkets] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<AssetOption[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("overview");
  const searchRequest = useRef(0);
  const [selectedMarket, setSelectedMarket] = useState<DerivativeTicker | null>(null);

  const fetchMarkets = useCallback(async (coinId: string) => {
    setLoadingMarkets(true);
    setMarketError(null);
    setMarkets([]);
    setSelectedMarket(null);
    setMarketFetchedAt(null);
    try {
      const response = await fetch(`/api/markets?coinId=${encodeURIComponent(coinId)}`, { cache: "no-store" });
      const data = await response.json() as MarketsResponse;
      if (!response.ok) throw new Error(data.error || "Unable to load CoinGecko derivatives.");
      setMarkets(Array.isArray(data.markets) ? data.markets : []);
      setMarketSource(data.source || "CoinGecko Pro API · derivatives");
      setMarketFetchedAt(data.fetchedAt || null);
    } catch (error) {
      setMarketError(error instanceof Error ? error.message : "Market data request failed.");
    } finally {
      setLoadingMarkets(false);
    }
  }, []);

  useEffect(() => {
    if (asset) void fetchMarkets(asset.id);
  }, [asset, fetchMarkets]);

  useEffect(() => {
    const query = searchText.trim();
    const requestId = ++searchRequest.current;
    if (query.length < 2 || (asset && query.toLowerCase() === asset.symbol.toLowerCase())) {
      setSearchResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/assets?q=${encodeURIComponent(query)}`, { signal: controller.signal, cache: "no-store" });
        const data = await response.json() as SearchResponse;
        if (!response.ok) throw new Error(data.error || "Asset search failed.");
        if (requestId === searchRequest.current) {
          setSearchResults((data.assets || []).map((item) => ({
            ...item,
            symbol: item.symbol.toUpperCase(),
          })));
          setSearchError(null);
        }
      } catch (error) {
        if (!controller.signal.aborted && requestId === searchRequest.current) {
          setSearchResults([]);
          setSearchError(error instanceof Error ? error.message : "Asset search failed.");
        }
      } finally {
        if (!controller.signal.aborted && requestId === searchRequest.current) setSearching(false);
      }
    }, 280);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [asset, searchText]);

  const sortedByInterest = useMemo(
    () => [...markets].sort((a, b) => b.open_interest - a.open_interest),
    [markets],
  );
  const currentMarket = selectedMarket || sortedByInterest[0] || null;

  function chooseAsset(next: AssetOption) {
    setAsset(next);
    setSelectedMarket(null);
    setSearchText(next.symbol);
    setShowSearch(false);
    setSearchResults([]);
    setSearchError(null);
  }

  function handleSection(section: string) {
    setActiveSection(section);
    setMobileNavOpen(false);
  }

  return (
    <div className="mv-app">
      <MarketSidebar
        activeSection={activeSection}
        mobileOpen={mobileNavOpen}
        onNavigate={handleSection}
        onClose={() => setMobileNavOpen(false)}
      />
      <main className="mv-main">
        <header className="mv-topbar">
          <div className="mv-topbar-left">
            <button className="mv-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation"><Menu size={19} /></button>
            <span className="mv-breadcrumb">MARKETS <i>/</i> OVERVIEW</span>
          </div>
          <div className="mv-topbar-right">
            <AssetSearch
              query={searchText}
              assets={searchResults}
              loading={searching}
              error={searchError}
              selectedAssetId={asset?.id ?? null}
              open={showSearch}
              onQueryChange={(query) => { setSearchText(query); setShowSearch(true); }}
              onFocus={() => setShowSearch(true)}
              onBlur={() => setShowSearch(false)}
              onSelect={chooseAsset}
            />
            <span className="mv-readonly-pill"><span /> READ ONLY</span>
          </div>
        </header>

        <div className="mv-workspace">
          <section id="overview" className="mv-page-heading">
            <div>
              <span className="mv-eyebrow">MARKETVIEW / COINGECKO DERIVATIVES</span>
              <h1>Market overview</h1>
              <p>Perpetual market data, venue coverage and asset-level context.</p>
            </div>
            <div className="mv-freshness">
              <span className={`mv-freshness-dot${marketFetchedAt ? " is-live" : ""}`} />
              <div><small>DATA FRESHNESS</small><strong>{loadingMarkets ? "Updating…" : marketFetchedAt ? shortTime(Date.parse(marketFetchedAt) / 1000) : "Awaiting asset"}</strong></div>
              <button type="button" className="mv-refresh" aria-label="Refresh market data" title={asset ? "Refresh market data" : "Choose an asset first"} disabled={!asset || loadingMarkets} onClick={() => asset && void fetchMarkets(asset.id)}>
                <RefreshCw size={15} className={loadingMarkets ? "is-spinning" : ""} />
              </button>
            </div>
          </section>

          <MarketOverview
            assetSelected={Boolean(asset && marketFetchedAt)}
            markets={markets}
            loading={loadingMarkets}
            selectedMarket={currentMarket}
          />

          <div className="mv-work-grid">
            <div className="mv-work-primary">
              <MarketTable
                markets={markets}
                selectedMarket={currentMarket}
                loading={loadingMarkets}
                error={marketError}
                selectedAsset={asset}
                source={marketSource}
                fetchedAt={marketFetchedAt}
                onSelect={setSelectedMarket}
              />
              <SpotHistory />
            </div>
            <AssetDetails asset={asset} market={currentMarket} fetchedAt={marketFetchedAt} />
          </div>

          <section className="mv-coverage" id="coverage">
            <div><span className="mv-eyebrow">SOURCE & COVERAGE</span><strong>CoinGecko API</strong><span>Derivative tickers · perpetual contracts · open interest · reported volume</span></div>
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Source documentation <span aria-hidden="true">↗</span></a>
          </section>
          <footer className="mv-footer"><span>MarketView</span><span>Read-only market information · No execution</span></footer>
        </div>
      </main>
    </div>
  );
}
