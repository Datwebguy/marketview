# Product Requirements Document — MarketView

## Problem
Funding rates and basis can look attractive across venues, but the edge often disappears once Solana exit costs, pool depth, and carry are applied. Traders currently have to check these separately.

## Solution
MarketView combines CoinGecko derivatives data with Solana liquidity context so a user can see, in one place:
- Current funding and basis
- Estimated Solana exit cost for a given size
- Net carry after costs
- Practical maximum size that keeps the edge positive

## Core User Flow
1. User selects an asset or pair.
2. System pulls funding rates, open interest, and spot/basis from CoinGecko.
3. System estimates Solana exit cost based on pool depth or Jupiter quotes for a chosen size.
4. System shows net carry and a recommended size range.
5. User can adjust size and see how costs change.

## Key Capabilities
- Compare funding rates across venues covered by CoinGecko
- Show basis between perpetual and spot
- Estimate exit cost on Solana for a given notional
- Calculate net carry after funding and exit costs
- Surface a size limit based on liquidity and cost tolerance
- Clear decision trail: every number linked to its source and assumption

## Out of Scope
- Placing trades
- Guaranteed profit claims
- Full order book reconstruction
- Multi-agent trading systems

## Success Criteria (Hackathon)
- Numbers are correct and sourced from CoinGecko
- Risk and assumptions are visible
- Demo shows a real funding/basis opportunity and the Solana size constraint
- Public repository with clear README and data attribution

## Constraints
- Use CoinGecko API (Analyst plan available to registered builders)
- Solana integration for execution cost context
- No private keys or fund custody
