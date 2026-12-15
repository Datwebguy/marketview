# Agent Instructions — MarketView

## Goal
Build MarketView for the CoinGecko Long Tail Trading & Financial Markets track.

## What to Build
A tool that answers: is this funding or basis edge still worth taking after Solana exit costs and carry, and what size can be used?

## Primary Data
CoinGecko API endpoints for:
- Derivatives tickers and funding rates
- Open interest
- Spot prices
- Onchain pool data and OHLCV where needed for Solana exit estimation

## Solana Context
Use Jupiter quotes or pool reserve data to estimate exit cost / slippage for a given size. Do not hardcode costs.

## UI Reference
Study FundingView for information density, table layout, and overall terminal style.  
https://fundingview.app  
Do not copy branding or invent metrics. Adapt the pattern to the funding + basis + Solana size use case.

## Requirements
- Every number must be traceable to a CoinGecko response or a clearly stated assumption
- Show assumptions (funding interval normalization, slippage model, size used)
- No fake or hardcoded market data in the final product
- Public repo, live demo, and short video ready for submission
- Attribute data to CoinGecko

## Hackathon Submission
Track: Long Tail — Trading & Financial Markets with CoinGecko Data  
https://superteam.fun/earn/listing/long-tail-trading-and-financial-markets-with-coingecko-data

## What Not to Do
- Do not invent funding rates, volumes, or sizes
- Do not add UI design suggestions beyond learning from the FundingView reference
- Do not build a general backtester or generic slippage auditor
