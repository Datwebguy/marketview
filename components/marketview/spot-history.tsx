import { Clock3, LineChart } from "lucide-react";

export function SpotHistory() {
  return (
    <section className="mv-panel mv-history-panel" aria-labelledby="history-title">
      <div className="mv-panel-heading">
        <div><span className="mv-eyebrow">PRICE HISTORY</span><h2 id="history-title">Spot price</h2></div>
        <span className="mv-history-unavailable"><Clock3 size={13} /> HISTORY NOT CONNECTED</span>
      </div>
      <div className="mv-history-empty">
        <LineChart size={21} strokeWidth={1.5} />
        <div><strong>No historical spot series available</strong><span>The current backend returns derivatives snapshots only. No chart is drawn until a historical spot-price source is connected.</span></div>
      </div>
    </section>
  );
}
