export type CoinSearchResult = {
  id: string;
  name: string;
  symbol: string;
  market_cap_rank: number | null;
  thumb?: string;
};

export type DerivativeTicker = {
  market: string;
  symbol: string;
  index_id: string;
  coin_id: string | null;
  exchange_id: string;
  price: string;
  price_percentage_change_24h: number;
  contract_type: string;
  index: number;
  basis: number;
  spread: number;
  funding_rate: number;
  open_interest: number;
  volume_24h: number;
  last_traded_at: number;
  expired_at: number | null;
};

export type ExitQuote = {
  mint: string;
  sizeUsd: number;
  tokenPriceUsd: number;
  tokenDecimals: number;
  inputAmountRaw: string;
  outputUsd: number;
  estimatedCostUsd: number;
  estimatedCostBps: number;
  priceImpactPct: string | null;
  routeLabels: string[];
  quoteTimestamp: string;
  source: string;
};
