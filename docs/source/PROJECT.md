# MarketView

## Product
MarketView is a tool for the CoinGecko Long Tail Trading & Financial Markets track.

It shows traders, market makers, and treasury managers whether a funding or basis edge is still worth taking after real Solana exit costs and carry, and what size they can safely use.

## Core Job
Validate a funding or basis opportunity against actual Solana liquidity and exit cost before sizing a position.

## Who It Is For
- Traders comparing perpetual funding with Solana spot
- Market makers managing inventory across venues
- Treasury managers moving size between perps and Solana pools

## Data Sources
- CoinGecko API: derivatives tickers, funding rates, open interest, spot prices, onchain pool data, OHLCV
- Solana execution context: pool depth and exit cost estimation (via Jupiter quotes or equivalent pool reserves)

## Reference UI
Learn interface patterns, density, and information hierarchy from FundingView:
https://fundingview.app

## Hackathon
CoinGecko × Superteam Long Tail — Trading & Financial Markets track  
https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data
