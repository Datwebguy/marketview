"use client";

import { Activity, BarChart3, CircleDot, Info, X } from "lucide-react";

const links = [
  { href: "#overview", label: "Overview", icon: Activity },
  { href: "#markets", label: "Perpetual markets", icon: BarChart3 },
  { href: "#asset-detail", label: "Asset detail", icon: CircleDot },
  { href: "#coverage", label: "Data coverage", icon: Info },
];

export function MarketSidebar({
  activeSection,
  mobileOpen,
  onNavigate,
  onClose,
}: {
  activeSection: string;
  mobileOpen: boolean;
  onNavigate: (section: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      {mobileOpen && <button className="mv-scrim" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`mv-sidebar${mobileOpen ? " is-open" : ""}`} aria-label="Main navigation">
        <div className="mv-brand">
          <div className="mv-brand-mark"><Activity size={17} strokeWidth={2.2} /></div>
          <div><strong>MARKETVIEW</strong><span>MARKET INTELLIGENCE</span></div>
          <button className="mv-sidebar-close" aria-label="Close navigation" onClick={onClose}><X size={17} /></button>
        </div>

        <div className="mv-nav-label">WORKSPACE</div>
        <nav className="mv-nav">
          {links.map(({ href, label, icon: Icon }) => {
            const section = href.slice(1);
            return (
              <a
                key={href}
                href={href}
                className={activeSection === section ? "is-active" : ""}
                title={label}
                aria-label={label}
                aria-current={activeSection === section ? "page" : undefined}
                onClick={() => { onNavigate(section); onClose(); }}
              >
                <Icon size={16} strokeWidth={1.8} /><span>{label}</span>
              </a>
            );
          })}
        </nav>

        <div className="mv-sidebar-bottom">
          <span className="mv-readonly"><span /> READ-ONLY DATA</span>
          <span className="mv-sidebar-note">MarketView · CoinGecko data</span>
        </div>
      </aside>
    </>
  );
}
