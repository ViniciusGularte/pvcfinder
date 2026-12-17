const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeMarketData } = require("../lib/normalizeMarketData");

function shop(shopOwner, cost, amount = 1, stock = 1) {
  return {
    shopOwner,
    recipes: [{
      item1: { type: "EMERALD", amount: cost },
      resultItem: { type: "STONE", amount },
      stock,
    }],
  };
}

test("unit median gives each stocked player one vote at their lowest price", () => {
  const data = [
    shop("A", 6, 3), shop("a", 100), shop("A", 10), shop("B", 9, 3),
    shop("C", 40), shop("sold", 1, 100, 0), { ...shop("admin", 1), isAdminShop: true },
  ];
  const { rows, marketContext } = normalizeMarketData({ data });
  const stats = marketContext.productStats[rows[0].itemId];
  assert.deepEqual([stats.count, stats.low, stats.median, stats.high], [3, 2, 3, 40]);
});

test("reverse block rates, chained exchange and item barter", () => {
  const data = [shop("A", 1), shop("B", 2), shop("C", 3), shop("D", 1)];
  const [a,b,c,d] = data.map(s => s.recipes[0]);
  a.item1.type = "DIAMOND";
  a.resultItem = { type: "EMERALD_BLOCK", amount: 10 };
  b.item1.type = "DIAMOND_BLOCK";
  b.resultItem.type = "NETHERITE_INGOT";
  c.item1.type = "NETHERITE_INGOT";
  d.item2 = { type: "BOOK", amount: 1 };
  const { rows, marketContext } = normalizeMarketData({ data });
  assert.equal(marketContext.currencyValues.diamond, 90);
  assert.equal(rows[2].unitPrice, 4860);
  assert.equal(rows[3].unitPrice, null);
});

test("unavailable exchange quotes never turn an unpriced item into a deal", () => {
  const data = [shop("A", 5, 1, 0), shop("B", 3)];
  data[0].recipes[0].resultItem.type = "DIAMOND";
  data[1].recipes[0].item1.type = "DIAMOND";
  const { rows, marketContext } = normalizeMarketData({ data });
  assert.equal(rows[1].unitPrice, null);
  assert.equal(marketContext.productStats[rows[1].itemId], undefined);
});
