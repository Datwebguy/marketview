import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = {
    coingecko: Boolean(process.env.COINGECKO_API_KEY),
    jupiter: Boolean(process.env.JUPITER_API_KEY),
    solanaRpc: Boolean(process.env.SOLANA_RPC_URL),
  };

  const status = !configured.coingecko
    ? "configuration_required"
    : configured.jupiter
      ? "ready"
      : "market_data_only";

  return NextResponse.json({
    status,
    service: "MarketView",
    checkedAt: new Date().toISOString(),
    integrations: {
      coingecko: { configured: configured.coingecko, required: true },
      jupiter: {
        configured: configured.jupiter,
        requiredFor: ["exit-quote", "size-scan"],
        note: "Server-side API key required for quote-only requests.",
      },
      solanaRpc: {
        configured: configured.solanaRpc,
        required: false,
        note: "Reserved for read-only Solana metadata checks.",
      },
    },
    safety: {
      readOnly: true,
      transactionSigning: false,
      custody: false,
    },
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
