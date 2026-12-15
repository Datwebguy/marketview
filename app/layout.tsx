import type { Metadata } from "next";
import "./globals.css";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "MarketView | Perpetual Market Intelligence",
  description: "Read-only CoinGecko derivatives market data, venue comparisons and asset-level context.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
