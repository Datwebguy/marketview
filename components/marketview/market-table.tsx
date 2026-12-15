"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { compactMoney, money, percent, shortTime } from "@/lib/format";
import type { DerivativeTicker } from "@/lib/types";

type SortKey = "market" | "price" | "index" | "basis" | "change" | "funding" | "openInterest" | "volume";

const columns: { key: SortKey; label: string; title: string; align?: "left" | "right" }[] = [
  { key: "market", label: "VENUE / CONTRACT", title: "Sort by venue", align: "left" },
  { key: "price", label: "PERP PRICE", title: "Sort by perpetual price" },
  { key: "index", label: "INDEX", title: "Sort by index price" },
  { key: "basis", label: "BASIS", title: "CoinGecko reported basis" },
  { key: "change", label: "24H CHANGE", title: "Sort by 24-hour perpetual price change" },
  { key: "funding", label: "FUNDING · RAW", title: "Sort by reported raw funding rate" },
  { key: "openInterest", label: "OPEN INTEREST", title: "Sort by open interest" },
  { key: "volume", label: "24H VOLUME", title: "Sort by 24-hour perpetual volume" },
];

function sortValue(row: DerivativeTicker, key: SortKey): string | number {
  if (key === "market") return `${row.market} ${row.symbol}`.toLowerCase();
  if (key === "price") return Number(row.price);
  if (key === "index") return row.index;
  if (key === "basis") return row.basis;
  if (key === "change") return row.price_percentage_change_24h;
  if (key === "funding") return row.funding_rate;
  if (key === "openInterest") return row.open_interest;
  return row.volume_24h;
}

export function MarketTable({
  markets,
  selectedMarket,
  loading,
  error,
  selectedAsset,
  source,
  fetchedAt,
  onSelect,
}: {
  markets: DerivativeTicker[];
  selectedMarket: DerivativeTicker | null;
  loading: boolean;
  error: string | null;
  selectedAsset: { symbol: string } | null;
  source: string;
  fetchedAt: string | null;
  onSelect: (market: DerivativeTicker) => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("openInterest");
  const [ascending, setAscending] = useState(false);

  function changeSort(key: SortKey) {
    if (sortKey === key) setAscending((value) => !value);
    else {
      setSortKey(key);
      setAscending(key === "market");
    }
  }

  const sorted = [...markets].sort((a, b) => {
    const left = sortValue(a, sortKey);
    const right = sortValue(b, sortKey);
    const result = typeof left === "string" && typeof right === "string"
      ? left.localeCompare(right)
      : Number(left) - Number(right);
    return ascending ? result : -result;
  });

  return (
    <section className="mv-panel" id="markets" aria-labelledby="markets-title">
      <div className="mv-panel-heading">
        <div><span className="mv-eyebrow">MARKET COVERAGE</span><h2 id="markets-title">Perpetual markets</h2></div>
        <div className="mv-table-meta">
          <span>{markets.length ? `${markets.length} contracts` : "CoinGecko derivatives"}</span>
          {fetchedAt && <time dateTime={fetchedAt} title={new Date(fetchedAt).toLocaleString()}>{new Date(fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>}
        </div>
      </div>
      <div className="mv-table-scroll" role="region" aria-label="Perpetual market data" tabIndex={0}>
        <table className="mv-market-table">
          <thead><tr>
            {columns.map(({ key, label, title, align }) => (
              <th key={key} scope="col" className={align === "left" ? "align-left" : ""} aria-sort={sortKey === key ? ascending ? "ascending" : "descending" : "none"}>
                <button type="button" title={title} onClick={() => changeSort(key)}>
                  {label}{sortKey === key ? ascending ? <ArrowUp size={12} /> : <ArrowDown size={12} /> : <ArrowUpDown size={11} className="mv-sort-idle" />}
                </button>
              </th>
            ))}
          </tr></thead>
          <tbody>
            {loading && <tr><td className="mv-table-state" colSpan={8}><span className="mv-spinner" /> Loading CoinGecko markets…</td></tr>}
            {!loading && error && <tr><td className="mv-table-state is-error" colSpan={8}>{error}</td></tr>}
            {!loading && !error && !selectedAsset && <tr><td className="mv-table-state" colSpan={8}>Search for an asset to load its live perpetual markets.</td></tr>}
            {!loading && !error && selectedAsset && markets.length === 0 && <tr><td className="mv-table-state" colSpan={8}>No active perpetual markets were returned for {selectedAsset.symbol}.</td></tr>}
            {!loading && !error && sorted.map((row) => {
              const isSelected = selectedMarket?.exchange_id === row.exchange_id && selectedMarket?.symbol === row.symbol;
              return (
                <tr
                  key={`${row.exchange_id}-${row.symbol}`}
                  className={isSelected ? "is-selected" : ""}
                  tabIndex={0}
                  aria-selected={isSelected}
                  onClick={() => onSelect(row)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(row);
                    }
                  }}
                >
                  <td className="align-left"><strong>{row.market}</strong><small>{row.symbol} <span>· PERPETUAL</span></small></td>
                  <td>{money(Number(row.price), 4)}</td>
                  <td>{money(row.index, 4)}</td>
                  <td>{percent(row.basis, 4)}</td>
                  <td className={row.price_percentage_change_24h > 0 ? "mv-positive" : row.price_percentage_change_24h < 0 ? "mv-negative" : ""}>{percent(row.price_percentage_change_24h, 2)}</td>
                  <td>{Number(row.funding_rate).toPrecision(5)}</td>
                  <td>{compactMoney(row.open_interest)}</td>
                  <td>{compactMoney(row.volume_24h)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mv-table-footer"><span>{source}</span><span>Values shown as returned; funding interval is not supplied.</span></div>
    </section>
  );
}
