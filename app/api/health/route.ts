import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = {
    coingecko: Boolean(process.env.COINGECKO_API_KEY),
    jupiter: Boolean(process.env.JUPITER_API_KEY),
    solanaRpc: Boolean(process.env.SOLANA_RPC_URL),
  };

  return NextResponse.json({
    status: configured.coingecko ? "ready_for_live_data" : "configuration_required",
    service: "MarketView",
    checkedAt: new Date().toISOString(),
    integrations: {
      coingecko: { configured: configured.coingecko, required: true },
      jupiter: { configured: configured.jupiter, required: false, note: "A key improves access limits where supported." },
      solanaRpc: { configured: configured.solanaRpc, required: false, note: "Reserved for read-only Solana metadata checks." },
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
