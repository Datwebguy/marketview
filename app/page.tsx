"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, ArrowDownRight, ArrowUpRight, ChevronDown, CircleHelp, Clock3, Database, ExternalLink, RefreshCw, Search, ShieldCheck, SlidersHorizontal, Waves } from "lucide-react";
import type { DerivativeTicker, ExitQuote } from "@/lib/types";
import { compactMoney, money, percent, shortTime } from "@/lib/format";
import { basisScenarioUsd } from "@/lib/carry";

type Asset = { id: string; name: string; symbol: string; rank: number | null; image: string | null };
type MarketResponse = { markets: DerivativeTicker[]; source: string; fetchedAt: string; error?: string };
type QuoteResponse = { quote: ExitQuote; token?: { name?: string; symbol?: string; liquidityUsd?: string | null }; error?: string };
type ScanPoint = { sizeUsd: number; outputUsd: number; costUsd: number; costBps: number; priceImpactPct: string | null; routeLabels: string[]; netUsd: number; passes: boolean };

function basisPct(row: DerivativeTicker) {
  const price = Number(row.price);
  return Number.isFinite(price) && row.index > 0 ? ((price - row.index) / row.index) * 100 : null;
}
function rateTone(value: number) { return value > 0 ? "positive" : value < 0 ? "negative" : "neutral"; }

export default function Home() {
  const [asset, setAsset] = useState<Asset | null>(null);
  const [markets, setMarkets] = useState<DerivativeTicker[]>([]);
  const [marketSource, setMarketSource] = useState("CoinGecko Pro API");
  const [marketFetchedAt, setMarketFetchedAt] = useState<string | null>(null);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [loadingMarkets, setLoadingMarkets] = useState(false);
  const [searchText, setSearchText] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchResults, setSearchResults] = useState<Asset[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [selectedMarket, setSelectedMarket] = useState<DerivativeTicker | null>(null);
  const [mint, setMint] = useState("");
  const [sizeUsd, setSizeUsd] = useState("");
  const [exitQuote, setExitQuote] = useState<ExitQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [scanCapUsd, setScanCapUsd] = useState("");
  const [scanResults, setScanResults] = useState<ScanPoint[]>([]);
  const [scanError, setScanError] = useState<string | null>(null);
  const [loadingScan, setLoadingScan] = useState(false);
  const [horizonHours, setHorizonHours] = useState("");
  const [intervalHours, setIntervalHours] = useState("");
  const [rateUnit, setRateUnit] = useState("unset");
  const [positionSide, setPositionSide] = useState<"unset" | "short" | "long">("unset");
  const [basisCapturePct, setBasisCapturePct] = useState("");
  const [costToleranceBps, setCostToleranceBps] = useState("");
  const [showAssumptions, setShowAssumptions] = useState(false);

  const fetchMarkets = useCallback(async (coinId: string) => {
    setLoadingMarkets(true); setMarketError(null); setSelectedMarket(null); setMarkets([]); setMarketFetchedAt(null);
    try {
      const response = await fetch(`/api/markets?coinId=${encodeURIComponent(coinId)}`, { cache: "no-store" });
      const data = await response.json() as MarketResponse;
      if (!response.ok) throw new Error(data.error || "Unable to load market data.");
      setMarkets(data.markets || []); setMarketSource(data.source); setMarketFetchedAt(data.fetchedAt);
    } catch (error) { setMarkets([]); setMarketError(error instanceof Error ? error.message : "Market data request failed."); }
    finally { setLoadingMarkets(false); }
  }, []);

  useEffect(() => { if (asset) void fetchMarkets(asset.id); else { setMarkets([]); setMarketFetchedAt(null); } }, [asset, fetchMarkets]);

  useEffect(() => {
    const query = searchText.trim();
    if (query.length < 2) { setSearchResults([]); setSearchError(null); setSearching(false); return; }
    const controller = new AbortController();
    const timeout = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/assets?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const data = await response.json() as { assets?: Asset[]; error?: string };
        if (!response.ok) throw new Error(data.error || "Unable to search CoinGecko assets.");
        setSearchResults(Array.isArray(data.assets) ? data.assets : []);
        setSearchError(null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchResults([]);
          setSearchError(error instanceof Error ? error.message : "Asset search failed.");
        }
      }
      finally { if (!controller.signal.aborted) setSearching(false); }
    }, 350);
    return () => { controller.abort(); clearTimeout(timeout); };
  }, [searchText]);

  const sortedMarkets = useMemo(() => [...markets].sort((a, b) => b.open_interest - a.open_interest), [markets]);
  const totals = useMemo(() => ({
    openInterest: markets.reduce((sum, row) => sum + (Number(row.open_interest) || 0), 0),
    volume: markets.reduce((sum, row) => sum + (Number(row.volume_24h) || 0), 0),
    venueCount: new Set(markets.map((row) => row.exchange_id)).size,
  }), [markets]);
  const currentMarket = selectedMarket || sortedMarkets[0] || null;
  const carry = useMemo(() => {
    const interval = Number(intervalHours);
    const horizon = Number(horizonHours);
    const size = Number(sizeUsd);
    if (!currentMarket || rateUnit === "unset" || positionSide === "unset" || !Number.isFinite(interval) || interval <= 0 || !Number.isFinite(horizon) || horizon <= 0 || !Number.isFinite(size) || size < 0.01) return null;
    const rawRate = Number(currentMarket.funding_rate);
    const perPayment = rateUnit === "percent" ? rawRate / 100 : rawRate;
    const signedRate = positionSide === "short" ? perPayment : -perPayment;
    const periods = horizon / interval;
    const fundingUsd = size * signedRate * periods;
    const basisPctValue = basisPct(currentMarket);
    const capture = Number(basisCapturePct);
    const basisUsd = basisPctValue === null || basisCapturePct.trim() === "" || !Number.isFinite(capture) || capture < 0 || capture > 100
      ? null
      : basisScenarioUsd(basisPctValue, size, capture, positionSide);
    const quoteMatchesInputs = exitQuote?.mint === mint.trim() && exitQuote.sizeUsd === size;
    const exitCost = quoteMatchesInputs ? exitQuote.estimatedCostUsd : null;
    return { fundingUsd, basisUsd, exitCost, netUsd: exitCost === null || basisUsd === null ? null : fundingUsd + basisUsd - exitCost };
  }, [currentMarket, rateUnit, intervalHours, positionSide, horizonHours, sizeUsd, basisCapturePct, exitQuote, mint]);

  async function runExitQuote() {
    setLoadingQuote(true); setQuoteError(null); setExitQuote(null);
    try {
      const response = await fetch(`/api/exit-quote?mint=${encodeURIComponent(mint.trim())}&sizeUsd=${encodeURIComponent(sizeUsd)}`, { cache: "no-store" });
      const data = await response.json() as QuoteResponse;
      if (!response.ok || !data.quote) throw new Error(data.error || "Could not retrieve an exit quote.");
      setExitQuote(data.quote);
    } catch (error) { setQuoteError(error instanceof Error ? error.message : "Exit quote failed."); }
    finally { setLoadingQuote(false); }
  }

  async function runSizeScan() {
    setLoadingScan(true); setScanError(null); setScanResults([]);
    if (!currentMarket || rateUnit === "unset" || positionSide === "unset" || !(Number(intervalHours) > 0) || !(Number(horizonHours) > 0) || !(Number(sizeUsd) >= 0.01) || !(Number(scanCapUsd) >= Number(sizeUsd)) || !(Number(scanCapUsd) <= 10_000_000) || !(Number(costToleranceBps) >= 0) || !(Number(basisCapturePct) >= 0 && Number(basisCapturePct) <= 100)) {
      setScanError("Select a contract and set the rate unit, settlement interval, position side, horizon, basis-realization assumption, and cost tolerance before scanning.");
      setLoadingScan(false);
      return;
    }
    try {
      const response = await fetch(`/api/size-scan?mint=${encodeURIComponent(mint.trim())}&baseSizeUsd=${encodeURIComponent(sizeUsd)}&capSizeUsd=${encodeURIComponent(scanCapUsd)}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Size scan failed.");
      const raw = Number(currentMarket.funding_rate);
      const perPayment = rateUnit === "percent" ? raw / 100 : raw;
      const signedRate = positionSide === "short" ? perPayment : -perPayment;
      const periods = Number(horizonHours) / Number(intervalHours);
      const basis = basisPct(currentMarket);
      if (basis === null) throw new Error("CoinGecko did not return a valid index price. Basis-dependent size analysis is unavailable.");
      const results: ScanPoint[] = (data.quotes || []).map((point: { sizeUsd: number; outputUsd: number; costUsd: number; costBps: number; priceImpactPct: string | null; routeLabels: string[] }) => {
        const fundingUsd = point.sizeUsd * signedRate * periods;
        const basisUsd = basisScenarioUsd(basis, point.sizeUsd, Number(basisCapturePct), positionSide);
        const netUsd = fundingUsd + basisUsd - point.costUsd;
        return { ...point, netUsd, passes: point.costBps <= Number(costToleranceBps) && netUsd > 0 };
      });
      setScanResults(results);
    } catch (error) { setScanError(error instanceof Error ? error.message : "Size scan failed."); }
    finally { setLoadingScan(false); }
  }

  function chooseAsset(next: Asset) {
    setAsset(next); setSearchText(next.symbol); setShowSearch(false); setSearchResults([]); setExitQuote(null); setScanResults([]);
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><div className="brand-mark"><Activity size={18} /></div><div><div className="brand-name">MARKETVIEW</div><div className="brand-sub">FUNDING & EXECUTION INTELLIGENCE</div></div></div>
        <div className="topbar-right"><span className="live-dot" /> READ-ONLY MARKET DATA <span className="top-divider" /><span className="network-tag"><Waves size={13} /> SOLANA</span></div>
      </header>

      <section className="hero-row">
        <div><div className="eyebrow">MARKET RESEARCH TERMINAL <span> / </span> LONG-TAIL MARKETS</div><h1>Find the edge. Price the exit.</h1><p className="hero-copy">Compare perpetual funding and basis, then test the cost of exiting through Solana liquidity.</p></div>
        <div className="hero-meta"><div className="meta-label">DATA SOURCES</div><div className="meta-value"><Database size={14} /> COINGECKO <span className="source-separator">+</span> JUPITER</div><div className="meta-caption">Derivatives data · Quote-only exit costs</div></div>
      </section>

      <section className="control-strip">
        <div className="asset-control" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setShowSearch(false); }}>
          <label htmlFor="asset-search">ASSET</label>
          <div className="search-wrap"><Search size={15} /><input ref={searchInputRef} id="asset-search" value={searchText} onFocus={() => setShowSearch(true)} onChange={(event) => { setSearchText(event.target.value); setShowSearch(true); }} placeholder="Search an asset, e.g. Bitcoin" />{searching && <span className="tiny-spinner" />}</div>
          {showSearch && (searchResults.length > 0 || searchError || (searchText.trim().length >= 2 && !searching)) && <div className="search-results" aria-label="Asset search results">{searchResults.map((result) => <button key={result.id} aria-pressed={asset?.id === result.id} onMouseDown={(event) => event.preventDefault()} onClick={() => chooseAsset(result)} className="search-result">{result.image ? <img src={result.image} alt="" /> : <span className="coin-placeholder">{result.symbol.slice(0, 1)}</span>}<span><strong>{result.name}</strong><small>{result.symbol} · {result.id}</small></span>{result.rank && <em>#{result.rank}</em>}</button>)}{searchError ? <div className="search-message error-state" role="status">{searchError}</div> : searchResults.length === 0 && !searching ? <div className="search-message" role="status">No matching assets found.</div> : null}</div>}
        </div>
        <div className="control-divider" />
        <div className="selected-asset"><div className="asset-symbol">{asset ? asset.symbol.slice(0, 4) : "—"}</div><div><strong>{asset?.name || "No asset selected"}</strong><small>{asset?.id || "Search CoinGecko assets"}</small></div></div>
        <button className="refresh-button" onClick={() => asset && fetchMarkets(asset.id)} disabled={loadingMarkets || !asset}><RefreshCw size={14} className={loadingMarkets ? "spin" : ""} /> Refresh data</button>
        <div className="updated-at"><span className="status-pulse" />{marketFetchedAt ? `Updated ${new Date(marketFetchedAt).toLocaleTimeString()}` : "Waiting for data"}</div>
      </section>

      <section className="metric-grid">
        <Metric label="PERP VENUES" value={loadingMarkets ? "…" : asset && marketFetchedAt ? String(totals.venueCount) : "—"} detail="CoinGecko-listed venues" icon={<Activity size={15} />} />
        <Metric label="OPEN INTEREST" value={loadingMarkets ? "…" : asset && marketFetchedAt ? compactMoney(totals.openInterest) : "—"} detail="Combined across returned venues" icon={<Waves size={15} />} />
        <Metric label="24H VOLUME" value={loadingMarkets ? "…" : asset && marketFetchedAt ? compactMoney(totals.volume) : "—"} detail="Combined across returned venues" icon={<ArrowUpRight size={15} />} />
        <Metric label="SOLANA EXIT" value={exitQuote ? `${exitQuote.estimatedCostBps.toFixed(1)} bps` : "Not quoted"} detail={exitQuote ? money(exitQuote.estimatedCostUsd) + " estimated cost" : "Run a Jupiter quote below"} icon={<ArrowDownRight size={15} />} />
      </section>

      <section className="main-grid">
        <div className="panel markets-panel">
          <div className="panel-head"><div><div className="section-kicker">01 / DERIVATIVES</div><h2>Venue comparison</h2><p className="panel-description">Funding, basis and liquidity across perpetual markets.</p></div><div className={`panel-badge ${marketFetchedAt && !marketError ? "source-active" : ""}`}>{marketFetchedAt && !marketError ? <><span className="live-dot" /> LIVE SOURCE</> : loadingMarkets ? "UPDATING" : "COINGECKO"}</div></div>
          <div className="table-scroll"><table><thead><tr><th>VENUE / CONTRACT</th><th>PERP PRICE</th><th>INDEX</th><th>BASIS</th><th>FUNDING RAW</th><th>OPEN INTEREST</th><th>24H VOLUME</th><th>LAST TRADE</th></tr></thead><tbody>
            {loadingMarkets && <tr><td colSpan={8} className="table-state">Loading CoinGecko derivatives data…</td></tr>}
            {!loadingMarkets && marketError && <tr><td colSpan={8} className="table-state error-state"><CircleHelp size={17} />{marketError}</td></tr>}
            {!loadingMarkets && !marketError && !asset && <tr><td colSpan={8} className="table-state"><div className="market-onboarding"><span className="onboarding-icon"><Search size={19} /></span><strong>Start with a market</strong><span>Search CoinGecko to compare live perpetual funding, basis and open interest.</span><button type="button" onClick={() => { searchInputRef.current?.focus(); setShowSearch(true); }}>Choose an asset <ArrowUpRight size={14} /></button></div></td></tr>}
            {!loadingMarkets && !marketError && asset && sortedMarkets.length === 0 && <tr><td colSpan={8} className="table-state">No active perpetual markets returned for {asset.symbol}. Try another asset.</td></tr>}
            {!loadingMarkets && sortedMarkets.map((row) => { const b = basisPct(row); const active = currentMarket?.exchange_id === row.exchange_id && currentMarket?.symbol === row.symbol; return <tr key={`${row.exchange_id}-${row.symbol}`} tabIndex={0} role="button" aria-pressed={active} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelectedMarket(row); } }} onClick={() => setSelectedMarket(row)} className={active ? "active-row" : "market-row"}><td><div className="venue-name">{row.market}</div><div className="venue-symbol">{row.symbol} <span>· {row.contract_type}</span></div></td><td>{money(Number(row.price), 4)}</td><td>{money(row.index, 4)}</td><td><span className={`number-pill ${b !== null && b >= 0 ? "positive" : "negative"}`}>{b === null ? "—" : `${b >= 0 ? "+" : ""}${b.toFixed(4)}%`}</span></td><td><span className={`raw-rate ${rateTone(row.funding_rate)}`}>{Number(row.funding_rate).toPrecision(5)}</span></td><td>{compactMoney(row.open_interest)}</td><td>{compactMoney(row.volume_24h)}</td><td>{shortTime(row.last_traded_at)}</td></tr>; })}
          </tbody></table></div>
          <div className="panel-foot"><span>{marketSource}</span><span>Click a row to inspect its assumptions</span></div>
        </div>

        <aside className="panel detail-panel">
          <div className="panel-head"><div><div className="section-kicker">02 / MARKET DETAIL</div><h2>Selected contract</h2></div><SlidersHorizontal size={16} className="muted-icon" /></div>
          {currentMarket ? <>
            <div className="contract-title"><strong>{currentMarket.market}</strong><span>{currentMarket.symbol}</span></div>
            <div className="detail-stat"><span>Funding rate</span><strong className={rateTone(currentMarket.funding_rate)}>{currentMarket.funding_rate.toPrecision(7)}</strong><small>Raw CoinGecko field. Unit and interval require confirmation.</small></div>
            <div className="detail-stat"><span>Calculated basis</span><strong className={basisPct(currentMarket)! >= 0 ? "positive" : "negative"}>{basisPct(currentMarket) === null ? "—" : percent(basisPct(currentMarket)!, 5)}</strong><small>(Perp price − index) ÷ index × 100</small></div>
            <div className="detail-pair"><div><span>Spread</span><strong>{currentMarket.spread}</strong></div><div><span>OI</span><strong>{compactMoney(currentMarket.open_interest)}</strong></div></div>
            <div className="detail-pair"><div><span>Exchange ID</span><strong>{currentMarket.exchange_id}</strong></div><div><span>Index ID</span><strong>{currentMarket.index_id}</strong></div></div>
            <div className="assumption-note"><ShieldCheck size={15} /><span>Funding is not annualized. CoinGecko's response does not include a settlement interval in this endpoint.</span></div>
          </> : <div className="empty-detail">{asset ? "Select a venue to inspect its funding, basis and contract fields." : "Choose an asset to see its most active perpetual contract and assumptions."}</div>}
        </aside>
      </section>

      <section className="panel calculator-panel">
        <div className="panel-head"><div><div className="section-kicker">03 / SOLANA LIQUIDITY CONTEXT</div><h2>Exit cost estimator</h2><p className="panel-description">Read-only Jupiter quote. No wallet, signing, or transaction submission.</p></div><div className="quote-source"><span className="live-dot" /> JUPITER SWAP API V2</div></div>
        <div className="calculator-grid">
          <div className="calc-inputs">
            <div className="field"><label htmlFor="mint">SOLANA TOKEN MINT</label><input id="mint" value={mint} onChange={(event) => { setMint(event.target.value); setExitQuote(null); setScanResults([]); setQuoteError(null); }} spellCheck={false} placeholder="Paste Solana token mint" disabled={loadingQuote} /></div>
            <div className="field"><label htmlFor="size">NOTIONAL SIZE (USD)</label><input id="size" type="number" min="0.01" max="10000000" step="100" value={sizeUsd} onChange={(event) => { setSizeUsd(event.target.value); setExitQuote(null); setScanResults([]); setQuoteError(null); }} disabled={loadingQuote} /></div>
            <button className="primary-button" onClick={runExitQuote} disabled={loadingQuote || !mint.trim() || !(Number(sizeUsd) >= 0.01 && Number(sizeUsd) <= 10_000_000)}>{loadingQuote ? <><span className="button-spinner" /> Requesting quote…</> : <><Search size={15} /> Get read-only exit quote</>}</button>
            {quoteError && <div className="inline-error">{quoteError}</div>}
          </div>
          <div className="quote-results">
            {exitQuote ? <>
              <div className="quote-result-head"><div><span className="result-label">ESTIMATED EXIT COST</span><strong>{money(exitQuote.estimatedCostUsd)}</strong></div><div className="cost-bps">{exitQuote.estimatedCostBps.toFixed(2)} bps</div></div>
              <div className="quote-breakdown"><div><span>Requested notional</span><strong>{money(exitQuote.sizeUsd)}</strong></div><div><span>Quoted USDC output</span><strong>{money(exitQuote.outputUsd)}</strong></div><div><span>Price impact</span><strong>{exitQuote.priceImpactPct ?? "Not returned"}</strong></div><div><span>Token reference price</span><strong>{money(exitQuote.tokenPriceUsd, 6)}</strong></div></div>
              <div className="route-line"><span>ROUTE</span><strong>{exitQuote.routeLabels.length ? exitQuote.routeLabels.join(" → ") : "Jupiter route returned"}</strong></div>
              <div className="quote-time"><Clock3 size={12} /> Quote received {new Date(exitQuote.quoteTimestamp).toLocaleTimeString()} · {exitQuote.source}</div>
            </> : <div className="quote-empty"><div className="quote-empty-icon"><ArrowDownRight size={18} /></div><strong>No exit quote yet</strong><span>Enter a Solana token mint and notional size. MarketView requests a quote only.</span></div>}
          </div>
        </div>
        <div className="scan-strip">
          <div className="scan-intro"><strong>Test the size boundary</strong><span>Three live quote samples between your starting size and test cap. No execution.</span></div>
          <div className="scan-cap"><label htmlFor="scan-cap">MAX TEST SIZE (USD)</label><input id="scan-cap" type="number" min={sizeUsd || "0.01"} max="10000000" step="500" value={scanCapUsd} onChange={(event) => { setScanCapUsd(event.target.value); setScanResults([]); }} placeholder="Set test cap" /></div>
          <button className="secondary-button" onClick={runSizeScan} disabled={loadingScan || !mint.trim() || !(Number(sizeUsd) >= 0.01) || !(Number(scanCapUsd) >= Number(sizeUsd) && Number(scanCapUsd) <= 10_000_000) || rateUnit === "unset" || positionSide === "unset" || !(Number(intervalHours) > 0) || !(Number(horizonHours) > 0) || !(Number(basisCapturePct) >= 0 && Number(basisCapturePct) <= 100) || !(Number(costToleranceBps) >= 0)}>{loadingScan ? <><span className="button-spinner" /> Sampling quotes…</> : <><SlidersHorizontal size={14} /> Run size scan</>}</button>
        </div>
        {scanError && <div className="inline-error scan-error">{scanError}</div>}
        {scanResults.length > 0 && <div className="scan-results"><div className="scan-summary"><span>LARGEST TESTED SIZE MEETING YOUR INPUTS</span><strong>{scanResults.filter((point) => point.passes).length ? money(Math.max(...scanResults.filter((point) => point.passes).map((point) => point.sizeUsd))) : "No tested size passed"}</strong><small>Pass = positive model estimate and exit cost within your tolerance. This is a sampled result, not a guarantee.</small></div><div className="table-scroll"><table className="scan-table"><thead><tr><th>TEST SIZE</th><th>EXIT COST</th><th>COST BPS</th><th>NET ESTIMATE</th><th>MODEL CHECK</th></tr></thead><tbody>{scanResults.map((point) => <tr key={point.sizeUsd}><td>{money(point.sizeUsd)}</td><td>{money(point.costUsd)}</td><td>{point.costBps.toFixed(2)}</td><td className={point.netUsd >= 0 ? "positive" : "negative"}>{money(point.netUsd)}</td><td><span className={`scan-status ${point.passes ? "pass" : "fail"}`}>{point.passes ? "WITHIN INPUTS" : "OUTSIDE INPUTS"}</span></td></tr>)}</tbody></table></div></div>}
      </section>

      <section className="panel carry-panel">
        <div className="panel-head"><div><div className="section-kicker">04 / ASSUMPTION-BASED MODEL</div><h2>Net carry worksheet</h2><p className="panel-description">Set the missing funding conventions yourself. MarketView does not infer them.</p></div><button className="text-button" onClick={() => setShowAssumptions(!showAssumptions)}><SlidersHorizontal size={14} /> {showAssumptions ? "Hide" : "Edit"} assumptions <ChevronDown size={14} className={showAssumptions ? "rotate" : ""} /></button></div>
        {showAssumptions && <div className="assumption-controls">
          <div className="field"><label htmlFor="interval">FUNDING INTERVAL (HOURS)</label><input id="interval" type="number" min="0.01" step="0.5" value={intervalHours} onChange={(event) => setIntervalHours(event.target.value)} placeholder="Required" /></div>
          <div className="field"><label htmlFor="rate-unit">RAW RATE UNIT</label><select id="rate-unit" value={rateUnit} onChange={(event) => setRateUnit(event.target.value)}><option value="unset">Not set</option><option value="decimal">Decimal fraction</option><option value="percent">Percent value</option></select></div>
          <div className="field"><label htmlFor="side">POSITION SIDE</label><select id="side" value={positionSide} onChange={(event) => { const side = event.target.value; if (side === "unset" || side === "short" || side === "long") setPositionSide(side); }}><option value="unset">Not set</option><option value="short">Short perp</option><option value="long">Long perp</option></select></div>
          <div className="field"><label htmlFor="horizon">HORIZON (HOURS)</label><input id="horizon" type="number" min="0.01" value={horizonHours} onChange={(event) => setHorizonHours(event.target.value)} placeholder="Required" /></div>
          <div className="field"><label htmlFor="basis-capture">BASIS REALIZATION ASSUMPTION (%)</label><input id="basis-capture" type="number" min="0" max="100" value={basisCapturePct} onChange={(event) => setBasisCapturePct(event.target.value)} placeholder="Required" /></div>
          <div className="field"><label htmlFor="tolerance">EXIT COST TOLERANCE (BPS)</label><input id="tolerance" type="number" min="0" value={costToleranceBps} onChange={(event) => setCostToleranceBps(event.target.value)} placeholder="Required" /></div>
        </div>}
        <div className="carry-output">
          <div className="carry-cell"><span>ESTIMATED FUNDING COMPONENT</span><strong>{carry ? money(carry.fundingUsd) : "—"}</strong><small>{carry ? `${positionSide} perp · ${horizonHours}h horizon` : "Set rate unit and interval"}</small></div>
          <div className="carry-cell"><span>BASIS SCENARIO</span><strong>{carry?.basisUsd !== null && carry?.basisUsd !== undefined ? money(carry.basisUsd) : "—"}</strong><small>{basisCapturePct === "" ? "Enter an assumption" : `${basisCapturePct}% of calculated basis assumed realized`}</small></div>
          <div className="carry-cell"><span>ESTIMATED EXIT COST</span><strong>{exitQuote ? money(exitQuote.estimatedCostUsd) : "—"}</strong><small>{exitQuote ? `${exitQuote.estimatedCostBps.toFixed(2)} bps from Jupiter quote` : "Request a quote first"}</small></div>
          <div className="carry-cell net-cell"><span>NET ESTIMATE</span><strong>{carry?.netUsd !== null && carry?.netUsd !== undefined ? money(carry.netUsd) : "—"}</strong><small>{carry?.netUsd !== null && carry?.netUsd !== undefined ? "Model output, not a trade signal" : "Requires funding assumptions and exit quote"}</small></div>
        </div>
        <div className="model-footnote"><CircleHelp size={14} /> The model uses your rate-unit, settlement-interval, position-side, horizon, and basis-realization assumptions. It excludes borrow costs, hedge mismatch, venue fees, taxes, and funding-rate changes. The exit quote is a snapshot, not a guaranteed fill.</div>
      </section>

      <footer className="footer"><div className="footer-left"><span className="brand-mini">MV</span><span>MARKETVIEW</span><span className="footer-muted">· Research terminal</span></div><div className="footer-right"><a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Data by CoinGecko <ExternalLink size={11} /></a><a href="https://dev.jup.ag/docs/swap" target="_blank" rel="noreferrer">Quotes by Jupiter <ExternalLink size={11} /></a><span>NO EXECUTION · NO CUSTODY</span></div></footer>
    </main>
  );
}

function Metric({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: React.ReactNode }) {
  return <div className="metric-card"><div className="metric-top"><span>{label}</span><i>{icon}</i></div><strong>{value}</strong><small>{detail}</small></div>;
}
