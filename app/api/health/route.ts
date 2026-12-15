import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = {
    coingecko: Boolean(process.env.COINGECKO_API_KEY),
    jupiter: Boolean(process.env.JUPITER_API_KEY),
    solanaRpc: Boolean(process.env.SOLANA_RPC_URL),
  };

  const status = configured.coingecko ? "configured" : "configuration_required";

  return NextResponse.json({
    status,
    service: "MarketView",
    checkedAt: new Date().toISOString(),
    integrations: {
      coingecko: { configured: configured.coingecko, required: true },
      jupiter: {
        apiKeyConfigured: configured.jupiter,
        apiKeyRequired: false,
        requiredFor: ["exit-quote", "size-scan"],
        note: "Read-only Swap API V2 order quotes work without a taker or API key. A server-side API key is optional.",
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
    note: "Configuration status only; upstream API connectivity is checked when data is requested.",
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
