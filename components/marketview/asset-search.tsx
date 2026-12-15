"use client";

import { useEffect, useState, type KeyboardEvent } from "react";
import { Search } from "lucide-react";

export type AssetOption = {
  id: string;
  name: string;
  symbol: string;
  rank: number | null;
  image: string | null;
};

export function AssetSearch({
  query,
  assets,
  loading,
  error,
  selectedAssetId,
  open,
  onQueryChange,
  onFocus,
  onBlur,
  onSelect,
}: {
  query: string;
  assets: AssetOption[];
  loading: boolean;
  error: string | null;
  selectedAssetId: string | null;
  open: boolean;
  onQueryChange: (value: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  onSelect: (asset: AssetOption) => void;
}) {
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setActiveIndex(-1);
  }, [assets]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      onBlur();
      setActiveIndex(-1);
      return;
    }
    if (assets.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % assets.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? assets.length - 1 : index - 1));
    } else if (event.key === "Enter" && activeIndex >= 0) {
      event.preventDefault();
      onSelect(assets[activeIndex]);
      setActiveIndex(-1);
    }
  }

  return (
    <div className="mv-search" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onBlur();
    }}>
      <Search className="mv-search-icon" size={16} aria-hidden="true" />
      <input
        aria-label="Search CoinGecko assets"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && (assets.length > 0 || Boolean(error))}
        aria-controls="asset-search-results"
        aria-activedescendant={activeIndex >= 0 ? `asset-result-${activeIndex}` : undefined}
        autoComplete="off"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        onFocus={onFocus}
        onKeyDown={handleKeyDown}
        placeholder="Search assets"
      />
      {loading && <span className="mv-spinner" aria-label="Searching" />}
      {open && (assets.length > 0 || error || (query.trim().length >= 2 && !loading)) && (
        <div className="mv-search-results" id="asset-search-results" role="listbox" aria-label="Asset results">
          {assets.map((asset) => (
            <button
              type="button"
              role="option"
              id={`asset-result-${assets.indexOf(asset)}`}
              aria-selected={selectedAssetId === asset.id}
              key={asset.id}
              className={assets.indexOf(asset) === activeIndex ? "is-key-active" : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => { onSelect(asset); setActiveIndex(-1); }}
            >
              {asset.image ? <img src={asset.image} alt="" /> : <span className="mv-coin-fallback">{asset.symbol.slice(0, 1)}</span>}
              <span className="mv-search-name"><strong>{asset.name}</strong><small>{asset.symbol} · {asset.id}</small></span>
              {asset.rank !== null && <span className="mv-rank">#{asset.rank}</span>}
            </button>
          ))}
          {error ? <div className="mv-search-state is-error" role="status">{error}</div>
            : assets.length === 0 && !loading ? <div className="mv-search-state" role="status">No assets found.</div> : null}
        </div>
      )}
    </div>
  );
}
