# MarketView

Funding and basis research with Solana exit-cost context.

MarketView combines CoinGecko derivatives data with a read-only Jupiter quote to help users inspect funding, perp-versus-index basis, and estimated Solana exit costs in one workspace.

## Product boundaries

- Read-only market research. No trade execution or transaction signing.
- No custody and no private keys.
- No hardcoded market rates, volumes, prices, or liquidity values.
- Every market value comes from a live CoinGecko API response.
- Solana exit cost comes from a live Jupiter Swap API V2 quote, using CoinGecko's onchain token price and token decimals to size the quote.
- Funding carry is not normalized unless the user explicitly supplies the rate unit and settlement interval. The CoinGecko derivatives ticker response documents `funding_rate` but does not include a settlement interval.
- Basis is calculated as `(perpetual price - index price) / index price * 100` from the returned CoinGecko fields. Basis realization is a user-supplied scenario assumption, not a forecast.

## Stack

- Next.js App Router
- TypeScript
- CoinGecko Pro API
- Jupiter Swap API V2, quote-only `/order` request without a `taker`
- Solana mainnet token mint as the quote input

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
4. Basis is derived from the returned perp `price` and underlying `index` fields.
5. Exit estimation requests the Solana token record from CoinGecko Onchain API, converts the requested USD size into raw token units using the returned token price and decimals, then requests a quote from Jupiter `/swap/v2/order` to USDC. No `taker` is supplied, so the app receives a quote only. Per Jupiter's current API documentation, this quote-only request does not require an API key; `JUPITER_API_KEY` is optional.
6. Net carry remains unavailable until the user supplies the raw rate unit, funding interval, position side, and horizon, and requests an exit quote.

## Known limitations in this first build

- The size scan samples three user-selected notionals between a starting size and a test cap. It reports the largest tested point meeting the user's cost tolerance and positive model estimate. It does not claim to find a mathematically exact maximum.
- The calculator applies basis convergence with a side-aware sign (short perp benefits from positive-basis convergence; long perp benefits from negative-basis convergence), and excludes borrow costs, hedge mismatch, venue fees outside the returned quote, taxes, and funding-rate changes.
- The current CoinGecko derivatives ticker endpoint does not return settlement intervals. MarketView requires the user to provide this assumption before calculating funding carry.
- A quote is not a guaranteed fill and does not model future liquidity changes.

## Attribution

Market data: [CoinGecko API](https://www.coingecko.com/en/api) and [CoinGecko API documentation](https://docs.coingecko.com/).

Solana exit quote: [Jupiter Swap API V2](https://dev.jup.ag/docs/swap).

UI reference: [FundingView](https://fundingview.app/). MarketView uses its own name, visual identity, and product layout.
