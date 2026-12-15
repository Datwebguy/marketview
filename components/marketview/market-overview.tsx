import { Activity, CircleDollarSign, Landmark, RadioTower } from "lucide-react";
import { compactMoney, percent } from "@/lib/format";
import type { DerivativeTicker } from "@/lib/types";

export function MarketOverview({
  assetSelected,
  markets,
  loading,
  selectedMarket,
}: {
  assetSelected: boolean;
  markets: DerivativeTicker[];
  loading: boolean;
  selectedMarket: DerivativeTicker | null;
}) {
  const openInterest = markets.reduce((total, row) => total + row.open_interest, 0);
  const volume = markets.reduce((total, row) => total + row.volume_24h, 0);
  const venueCount = new Set(markets.map((row) => row.exchange_id)).size;
  const metrics = [
    { label: "PERPETUAL VENUES", value: loading ? "…" : assetSelected ? String(venueCount) : "—", note: "Exchanges returned by CoinGecko", icon: Landmark },
    { label: "PERP OPEN INTEREST", value: loading ? "…" : assetSelected ? compactMoney(openInterest) : "—", note: "Combined across returned markets", icon: RadioTower },
    { label: "PERP VOLUME · 24H", value: loading ? "…" : assetSelected ? compactMoney(volume) : "—", note: "CoinGecko derivatives volume", icon: CircleDollarSign },
    { label: "SELECTED PERP · 24H", value: selectedMarket ? percent(selectedMarket.price_percentage_change_24h, 2) : "—", note: selectedMarket ? `${selectedMarket.market} · contract move` : "Select a contract to inspect", icon: Activity, tone: selectedMarket?.price_percentage_change_24h },
  ];

  return (
    <section className="mv-overview" aria-label="Perpetual market overview">
      {metrics.map(({ label, value, note, icon: Icon, tone }) => (
        <article className="mv-metric" key={label}>
          <div className="mv-metric-label"><span>{label}</span><Icon size={15} strokeWidth={1.7} /></div>
          <strong className={tone === undefined ? "" : tone > 0 ? "mv-positive" : tone < 0 ? "mv-negative" : ""}>{value}</strong>
          <small>{note}</small>
        </article>
      ))}
    </section>
  );
}
