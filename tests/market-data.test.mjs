import assert from "node:assert/strict";
import { test } from "node:test";
import { isValidDerivativeTicker } from "../lib/market-data.ts";
import { basisScenarioUsd } from "../lib/carry.ts";
import { jupiterHeaders } from "../lib/jupiter.ts";

const ticker = {
  market: "Example Exchange",
  symbol: "BTC/USD",
  contract_type: "perpetual",
  exchange_id: "example",
  price: "65000.25",
  index: 64990,
  funding_rate: -0.0001,
  open_interest: 1_000_000,
  volume_24h: 50_000,
};

test("accepts live perpetual rows with usable numeric fields", () => {
  assert.equal(isValidDerivativeTicker(ticker), true);
});

test("rejects null, empty, non-finite, and non-positive price fields", () => {
  for (const price of [null, "", "NaN", Infinity, 0, -1]) {
    assert.equal(isValidDerivativeTicker({ ...ticker, price }), false);
  }
});

test("rejects missing rates, invalid indexes, and negative liquidity values", () => {
  assert.equal(isValidDerivativeTicker({ ...ticker, funding_rate: null }), false);
  assert.equal(isValidDerivativeTicker({ ...ticker, index: 0 }), false);
  assert.equal(isValidDerivativeTicker({ ...ticker, open_interest: -1 }), false);
  assert.equal(isValidDerivativeTicker({ ...ticker, volume_24h: " " }), false);
});

test("rejects non-perpetual rows and rows without venue identity", () => {
  assert.equal(isValidDerivativeTicker({ ...ticker, contract_type: "future" }), false);
  assert.equal(isValidDerivativeTicker({ ...ticker, exchange_id: "" }), false);
});

test("basis convergence scenario signs follow the selected perpetual side", () => {
  assert.equal(basisScenarioUsd(2, 1000, 50, "short"), 10);
  assert.equal(basisScenarioUsd(2, 1000, 50, "long"), -10);
  assert.equal(basisScenarioUsd(-2, 1000, 50, "short"), -10);
  assert.equal(basisScenarioUsd(-2, 1000, 50, "long"), 10);
});

test("Jupiter quotes omit the optional API key unless one is configured", () => {
  assert.deepEqual(jupiterHeaders(undefined), { accept: "application/json" });
  assert.deepEqual(jupiterHeaders("test-key"), {
    accept: "application/json",
    "x-api-key": "test-key",
  });
});
