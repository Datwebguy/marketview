# Architecture — MarketView

## High-Level Flow
1. User selects asset / pair and optional size.
2. Backend or client fetches live data from CoinGecko:
   - Derivatives tickers (funding rate, open interest, volume)
   - Spot price for basis calculation
   - Onchain pool data if used for Solana liquidity context
3. Solana exit cost is estimated via Jupiter quote or pool reserves for the requested size.
4. Net carry is calculated from funding + basis minus estimated exit cost.
5. A size recommendation is derived from liquidity depth and a cost tolerance threshold.
6. Results and assumptions are displayed with source references.

## Data Layer
- CoinGecko API (primary source of truth for market data)
- Solana RPC or Jupiter API (exit cost estimation only)
- No persistent storage of private keys
- Optional short-term cache of public market data with clear TTL and timestamp

## Calculation Layer
- Funding normalization across different settlement intervals
- Basis = perpetual price vs spot (or index)
- Exit cost = estimated slippage + fees for the chosen size on Solana
- Net carry = expected funding/basis benefit − exit cost
- Size limit = largest notional where net carry remains above a user-defined threshold

## Presentation Layer
- Learn density and layout patterns from FundingView (https://fundingview.app)
- Every displayed number links to its source or assumption
- Decision trail visible (what data was used, when, and which assumptions applied)

## Non-Goals
- Trade execution
- Custody
- Hardcoded market data
- Full historical backtesting engine
