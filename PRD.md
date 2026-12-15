# Product Requirements Document — MarketView

## Problem
Funding rates and basis can look attractive across venues, but the edge often disappears once Solana exit costs, pool depth, and carry are applied. Users currently have to check these separately.

## Solution
MarketView combines CoinGecko derivatives data with Solana liquidity context so a user can inspect current funding and basis, estimated Solana exit cost for a given size, net carry after stated assumptions, and size constraints supported by live quote data.

## Core User Flow
1. User selects an asset or pair.
2. System pulls funding rates, open interest, and perp/index prices from CoinGecko.
3. System estimates Solana exit cost through a read-only Jupiter quote for a chosen size.
4. System calculates net carry only after the user supplies missing funding conventions and model assumptions.
5. User adjusts size and compares updated quote costs.

## Key Capabilities
- Compare funding rates across venues covered by CoinGecko.
- Show basis between perpetual and index/spot reference.
- Estimate exit cost on Solana for a given notional.
- Calculate net carry after funding and exit costs using explicit assumptions.
- Surface size constraints only when supported by sampled live quotes.
- Keep a decision trail: every number linked to its source and assumption.

## Out of Scope
- Placing trades.
- Guaranteed profit claims.
- Full order book reconstruction.
- Multi-agent trading systems.

## Success Criteria
- Numbers are correct and sourced from CoinGecko or Jupiter.
- Risk and assumptions are visible.
- Demo shows a live funding/basis comparison and a Solana quote for a chosen size.
- Public repository with clear README and data attribution.

## Constraints
- Use CoinGecko API.
- Solana integration for execution-cost context only.
- No private keys or fund custody.
- No fabricated or hardcoded market data.
