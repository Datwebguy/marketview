# Architecture — MarketView

## High-Level Flow
1. User searches for a CoinGecko asset through `/api/assets`.
2. The selected asset ID is used by `/api/markets` to retrieve derivative exchange IDs and perpetual tickers.
3. The dashboard displays returned derivative fields, venue details and source timestamps; it does not present them as spot-market data.
4. The dashboard aggregates returned open interest, volume and venue count. Missing spot-price history and absolute market-cap data remain explicitly unavailable.
5. Existing quote, carry and size-scan API routes remain backend contracts but are not called or presented by the dashboard.

## Data Layer
- CoinGecko Pro API: asset search, derivatives exchange list, derivatives tickers, Solana token metadata.
- Jupiter Swap API V2: read-only quote endpoint.
- No private keys, wallet connections, transaction signing, or persistent market-data storage.

## Retained Backend Calculation Layer
These calculations belong to existing backend routes; the redesigned dashboard does not display their outputs.
- Basis percentage = `(perp price - index price) / index price * 100`.
- Exit cost = requested USD notional minus quoted USDC output.
- Exit cost bps = `exit cost / requested notional * 10,000`.
- Funding carry requires a user-entered rate unit, settlement interval, position side, and horizon. The app does not infer missing units or intervals.
- Basis-convergence scenarios apply the selected perpetual side: short perp benefits from positive basis converging; long perp benefits from negative basis converging.
- Net estimate = funding component + user-assumed basis realization − quoted exit cost.

## Presentation Layer
- Read-only dashboard with asset search, a sortable perpetual-market table, concise source-backed market overview and selected asset details.
- Show CoinGecko-reported derivative fields and source timestamps without relabeling them as spot data.
- Historical spot chart is unavailable until a historical spot-price response is part of the backend contract; do not generate placeholder points.
- Jupiter quote, carry and size-scan API routes remain backend contracts but are not part of the dashboard presentation.

## Non-Goals
- Trade execution.
- Custody.
- Hardcoded market data.
- Full historical backtesting engine.
- Guaranteed returns or trade recommendations.
