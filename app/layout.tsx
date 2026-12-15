import type { Metadata } from "next";
import "./globals.css";
import "./terminal.css";

export const metadata: Metadata = {
  title: "MarketView | Funding & Solana Exit Analysis",
  description: "Research funding and basis across derivatives venues with live Solana exit quotes and visible assumptions.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
