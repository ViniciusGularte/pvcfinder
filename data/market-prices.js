// Shared by the shop browser and the snapshot normalizer.
const marketPrices = (() => {
  function median(values) {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return (sorted[mid] + sorted[sorted.length - 1 - mid]) / 2;
  }

  function computePaymentMarketValue(parts, rates) {
    if (!parts?.length) return null;
    let total = 0;
    for (const part of parts) {
      const value = rates[part.currencyBase] * part.currencyUnits;
      if (!Number.isFinite(value) || value <= 0) return null;
      total += value;
    }
    return total;
  }

  function seller(row) {
    return (row.shopOwner || row.storeOwner || row.locationKey || "").toLowerCase();
  }

  // Derive rates only from actual currency trades, in either direction.
  // Freeze each resolved rate so a round trip cannot inflate its own input.
  function exchangeRates(active) {
    const rates = { emerald: 1 };
    const exchanges = active.filter(row => row.resultCurrencyBase && row.paymentParts.length);
    for (;;) {
      const quotes = new Map();
      for (const row of exchanges) {
        const from = row.paymentParts[0].currencyBase;
        const to = row.resultCurrencyBase;
        if (!from || !!rates[from] === !!rates[to] ||
            !row.paymentParts.every(part => part.currencyBase === from)) continue;
        const input = row.paymentParts.reduce((sum, part) => sum + part.currencyUnits, 0);
        const output = row.outputUnits * row.resultCurrencyFactor;
        const base = rates[from] ? to : from;
        const rate = rates[from] ? rates[from] * input / output : rates[to] * output / input;
        if (!Number.isFinite(rate) || rate <= 0) continue;
        if (!quotes.has(base)) quotes.set(base, new Map());
        const owners = quotes.get(base);
        const name = seller(row);
        if (!owners.has(name)) owners.set(name, new Set());
        owners.get(name).add(rate);
      }
      if (!quotes.size) return rates;
      for (const [base, owners] of quotes) {
        rates[base] = median([...owners.values()].map(median));
      }
    }
  }

  function buildMarketContext(listings) {
    const active = listings.filter(row => !row.isAdminShop && row.stock > 0 && row.outputUnits > 0);
    const currencyValues = exchangeRates(active);
    const groups = new Map();
    for (const row of active) {
      const total = computePaymentMarketValue(row.paymentParts, currencyValues);
      if (total === null) continue;
      const key = row.marketKey || row.itemId;
      if (!groups.has(key)) groups.set(key, new Map());
      const offers = groups.get(key);
      const name = seller(row);
      offers.set(name, Math.min(offers.get(name) ?? Infinity, total / row.outputUnits));
    }
    const productStats = Object.create(null);
    for (const [key, offers] of groups) {
      const prices = [...offers.values()];
      productStats[key] = {
        count: prices.length, median: median(prices),
        low: Math.min(...prices), high: Math.max(...prices),
        average: prices.reduce((sum, price) => sum + price, 0) / prices.length,
      };
    }
    return { currencyValues, productStats };
  }

  return { buildMarketContext, computePaymentMarketValue };
})();
if (typeof module !== "undefined") module.exports = marketPrices;
