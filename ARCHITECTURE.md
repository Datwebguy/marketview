# Architecture — MarketView

## High-Level Flow
1. User searches and selects a CoinGecko asset.
2. Server fetches CoinGecko derivatives exchange IDs and derivative tickers for the selected coin ID.
3. UI displays funding rate, open interest, volume, perp price, and index price from the API response.
4. Basis is calculated from perp price and index price.
5. User enters a Solana mint and USD notional. Server fetches token price and decimals from CoinGecko Onchain API.
6. Server converts USD notional to raw token units and requests a Jupiter Swap API V2 quote to USDC without a taker or transaction execution.
7. Calculator combines quote cost with funding and basis assumptions entered by the user.
8. Size scan samples three live Jupiter quotes between a user-entered starting size and cap, then evaluates each against the user's cost tolerance and model assumptions.

## Data Layer
- CoinGecko Pro API: asset search, derivatives exchange list, derivatives tickers, Solana token metadata.
- Jupiter Swap API V2: read-only quote endpoint.
- No private keys, wallet connections, transaction signing, or persistent market-data storage.

## Calculation Layer
- Basis percentage = `(perp price - index price) / index price * 100`.
- Exit cost = requested USD notional minus quoted USDC output.
- Exit cost bps = `exit cost / requested notional * 10,000`.
- Funding carry requires a user-entered rate unit, settlement interval, position side, and horizon. The app does not infer missing units or intervals.
- Basis-convergence scenarios apply the selected perpetual side: short perp benefits from positive basis converging; long perp benefits from negative basis converging.
- Net estimate = funding component + user-assumed basis realization − quoted exit cost.

## Presentation Layer
- Dense venue comparison table.
- Selected contract detail with raw API fields and source timestamps.
- Solana exit quote with price impact and route labels.
- Explicit model assumptions and exclusions.

## Non-Goals
- Trade execution.
- Custody.
- Hardcoded market data.
- Full historical backtesting engine.
- Guaranteed returns or trade recommendations.
