import { CircleHelp, Database, ExternalLink } from "lucide-react";
import { compactMoney, money, percent, shortTime } from "@/lib/format";
import type { DerivativeTicker } from "@/lib/types";
import type { AssetOption } from "./asset-search";

export function AssetDetails({
  asset,
  market,
  fetchedAt,
}: {
  asset: AssetOption | null;
  market: DerivativeTicker | null;
  fetchedAt: string | null;
}) {
  return (
    <section className="mv-panel mv-detail-panel" id="asset-detail" aria-labelledby="asset-detail-title">
      <div className="mv-panel-heading">
        <div><span className="mv-eyebrow">ASSET PROFILE</span><h2 id="asset-detail-title">Selected asset</h2></div>
        <Database size={16} className="mv-muted-icon" />
      </div>
      {!asset ? (
        <div className="mv-detail-empty">Search CoinGecko to load an asset profile and its available market data.</div>
      ) : (
        <>
          <div className="mv-asset-identity">
            {asset.image ? <img src={asset.image} alt="" /> : <span className="mv-coin-fallback">{asset.symbol.slice(0, 1)}</span>}
            <div><strong>{asset.name}</strong><span>{asset.symbol} <i>·</i> {asset.id}</span></div>
          </div>
          <div className="mv-asset-rank">{asset.rank ? `CoinGecko market-cap rank #${asset.rank}` : "Market-cap rank not supplied"}</div>
          <div className="mv-detail-subhead">SELECTED PERPETUAL CONTRACT</div>
          {market ? (
            <dl className="mv-detail-list">
              <div><dt>Venue</dt><dd>{market.market}</dd></div>
              <div><dt>Contract</dt><dd>{market.symbol}</dd></div>
              <div><dt>Perpetual price</dt><dd>{money(Number(market.price), 4)}</dd></div>
              <div><dt>Index price</dt><dd>{money(market.index, 4)}</dd></div>
              <div><dt>Basis · CoinGecko</dt><dd>{percent(market.basis, 4)}</dd></div>
              <div><dt>24h price change</dt><dd className={market.price_percentage_change_24h > 0 ? "mv-positive" : market.price_percentage_change_24h < 0 ? "mv-negative" : ""}>{percent(market.price_percentage_change_24h, 2)}</dd></div>
              <div><dt>Funding · raw</dt><dd>{market.funding_rate.toPrecision(6)}</dd></div>
              <div><dt>Open interest</dt><dd>{compactMoney(market.open_interest)}</dd></div>
              <div><dt>24h volume</dt><dd>{compactMoney(market.volume_24h)}</dd></div>
              <div><dt>Last traded</dt><dd>{shortTime(market.last_traded_at)}</dd></div>
            </dl>
          ) : <div className="mv-detail-empty">Select a row in Perpetual markets to see venue-level details.</div>}
          <div className="mv-spot-note"><CircleHelp size={15} /><span>Spot price and market capitalisation values are not provided by the current search and derivatives API responses.</span></div>
          {fetchedAt && <div className="mv-detail-source">Updated {new Date(fetchedAt).toLocaleString()} · <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko <ExternalLink size={11} /></a></div>}
        </>
      )}
    </section>
  );
}
