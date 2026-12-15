# MarketView

Read-only derivatives market research with CoinGecko data.

MarketView presents CoinGecko asset search and perpetual-market data in a compact market information workspace.

## Product boundaries

- Read-only market information. The dashboard does not submit trades or transactions.
- No custody and no private keys.
- No hardcoded market rates, volumes, prices, or liquidity values.
- Asset search and derivative-market values come from CoinGecko API responses.
- Perpetual prices, index, reported basis, funding, open interest, volume, 24-hour change, venue and trade timestamp are derivative-market fields, not spot-market values.
- The current backend does not provide historical spot-price series, spot market cap values or general spot-market volume. The dashboard shows these as unavailable instead of substituting derivative values.
- Funding rates are shown raw because the derivatives ticker response does not provide a settlement interval.
- Existing read-only Jupiter quote and size-scan API routes remain in the backend, but the redesigned market dashboard does not expose quote, carry, profitability or sizing tools.

## Stack

- Next.js App Router
- TypeScript
- CoinGecko Pro API
- Existing backend-only Jupiter Swap API V2 quote route

## Environment

Copy `.env.example` to `.env.local` and set:

```bash
COINGECKO_API_KEY=your_analyst_or_pro_key
COINGECKO_API_BASE_URL=https://pro-api.coingecko.com/api/v3
# Optional: quote-only Jupiter requests work without this key.
JUPITER_API_KEY=
```

Never expose the CoinGecko key in a `NEXT_PUBLIC_` variable. The server sends it in the `x-cg-pro-api-key` header.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Checks

```bash
npm test
npm run lint
npm run build
```

The unit tests use isolated market-response fixtures; production routes use live upstream APIs and do not substitute fixture data.

## Data flow

1. Asset search calls CoinGecko `/search`.
2. Market comparison retrieves derivative exchange IDs from `/derivatives/exchanges/list`, then calls `/derivatives` for the selected CoinGecko coin ID and returned exchange IDs.
3. Funding and OI values are displayed as returned. No funding interval or rate-unit conversion is assumed.
4. CoinGecko's reported derivative fields are displayed without relabeling them as spot data or inferring missing funding intervals.
5. The dashboard does not request spot-price history or fabricate chart points. Its history panel explains that no historical spot series is connected.
6. Backend quote and size-scan routes are not invoked by the dashboard.

## Current data limitations

- Spot price, spot volume, absolute market capitalisation and historical spot prices are not available through the current dashboard's API contracts.
- CoinGecko derivatives data coverage varies by asset and venue; empty and unavailable states are shown without sample values.

## Attribution

Market data: [CoinGecko API](https://www.coingecko.com/en/api) and [CoinGecko API documentation](https://docs.coingecko.com/).

UI reference: [FundingView](https://fundingview.app/). MarketView uses its own name, visual identity, and product layout.
