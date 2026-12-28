import test from "node:test";
import assert from "node:assert/strict";
import { initialPrices as prices } from "../lib/initial-prices.server.ts";
import {
  panelItem,
  panels,
  priceSchema,
  sheet,
  devices,
  withVat,
} from "../lib/price-list.ts";
import { frames } from "../lib/installation-cost.ts";
import { references } from "../lib/reference.ts";
import { blank } from "../lib/draft.ts";
import { layouts } from "../lib/cabinet-layout.ts";
test("38 USD fiyatı ve bir boş değer", () => {
  assert.equal(Object.keys(prices).length, 39);
  assert.deepEqual(
    panels.map((p) => prices[p.label]),
    ["1050", "900", "1950", "1600", "1450", "1320", "", "1200"],
  );
  assert.deepEqual(
    devices.map((d) => Number(prices[d])),
    [
      300, 600, 840, 550, 150, 165, 195, 300, 430, 800, 115, 2965, 1380, 1420,
      1730, 2250, 4050,
    ],
  );
  assert.deepEqual(
    [...frames.indoor, ...frames.outdoor].map(([k]) => [
      Number(prices["frame." + k]),
      Number(prices["labor." + k]),
    ]),
    [
      [100, 500],
      [200, 100],
      [150, 750],
      [150, 750],
      [250, 125],
      [150, 75],
      [500, 250],
    ],
  );
});
test("Yalnızca listelenen seri ve piksel aralıklarına fiyat bağlanır", () => {
  assert.deepEqual(
    references.flatMap((p) => panelItem(p)?.label ?? []),
    panels.map((p) => p.label),
  );
  assert.equal(panelItem({ ...references[0], pitch: 1.86 }), undefined);
  assert.equal(
    panelItem({ ...references[0], series: "LDI", pitch: 1.85 }),
    undefined,
  );
});
test("İç mekân gerçek alanı, seçilen şase, işçilik, kontrolcü ve sensörler", () => {
  const p = references.find((p) => p.code === "LDI P1.86")!;
  const l = layouts(3000, 2000, p)[0];
  const s = sheet(
    {
      ...blank,
      chassis: "wall-in",
      controller: "VX400 Pro",
      equipment: [{ code: "NS060-5A", quantity: 2 }],
    },
    p,
    l,
    prices,
  );
  assert.equal(s.missing, 0);
  assert.deepEqual(
    s.lines.map((x) => x.cost),
    [
      "6.451,20 USD",
      "1.420,00 USD",
      "300,00 USD",
      "700,00 USD",
      "3.100,00 USD",
    ],
  );
  assert.deepEqual(s.totals, {
    net: "11.971,20 USD",
    vat: "2.394,24 USD",
    gross: "14.365,44 USD",
  });
});
test("P7.8 eksik, fiyat güncellenebilir ve hatalı kayıt reddedilir", () => {
  const p = references.find((p) => p.code === "LDO P7.8125")!;
  const l = layouts(2000, 2000, p)[0];
  assert.equal(sheet(blank, p, l, prices).lines[0].cost, null);
  assert.equal(
    sheet(blank, p, l, { ...prices, "LDO P7.8": "2,50" }).lines[0].cost,
    "10,00 USD",
  );
  for (const value of ["-3", "3.123", "abc", undefined])
    assert.ok(!priceSchema.safeParse({ ...prices, VC4: value }).success);
});

test("KDV kuruş bazında yuvarlanır ve fiyat yoksa toplam boş kalır", () => {
  assert.equal(withVat(2n).vat, "0,00 USD");
  assert.equal(withVat(3n).gross, "0,04 USD");
  assert.equal(
    sheet(blank, references[0], layouts(3000, 2000, references[0])[0], prices)
      .totals,
    null,
  );
});
