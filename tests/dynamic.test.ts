import assert from "node:assert/strict";
import test from "node:test";
import { blank } from "../lib/draft.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import {
  controllerOrder,
  recommendations,
  deviceSchema,
  automatic,
} from "../lib/controller-matching.ts";
import { references } from "../lib/reference.ts";
import { initialPrices } from "../lib/initial-prices.server.ts";
import {
  listedPanels,
  updateRate,
  sheet,
  panelRate,
} from "../lib/price-list.ts";

test("32 katalog referansı fiyat listesinde tekil kalır, kabinet ve m² doğru çarpılır", () => {
  const prices = { ...initialPrices };
  for (const p of references) {
    const l = layouts(3000, 2000, p)[0];
    updateRate(prices, { ref: p.id, basis: "kabinet", price: "5.25" });
    assert.equal(
      sheet(blank, p, l, prices).lines[0].cost,
      (l.count * 5.25).toLocaleString("tr-TR", { minimumFractionDigits: 2 }) +
        " USD",
    );
    updateRate(prices, { ref: p.id, basis: "m²", price: "100" });
    assert.equal(
      sheet(blank, p, l, prices).lines[0].cost,
      (l.area * 100).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }) + " USD",
    );
    assert.equal(
      panelRate({ ...p, referenceId: p.id, id: "card" }, prices)?.value,
      "100",
    );
  }
  assert.equal(listedPanels(prices).length, 32);
  assert.equal(new Set(listedPanels(prices).map((p) => p.key)).size, 32);
  assert.equal(prices["LDO P3.91"], "100");
  assert.equal(prices["LDO P3.906"], undefined);
});
test("Eksik teknik veri ve aksesuar önerilmez, kapasite ve giriş sınırları uygulanır", () => {
  const p = references.find((p) => p.code === "LDI P1.86")!;
  const l = layouts(3000, 2000, p)[0];
  const device = deviceSchema.parse({
    code: "D1",
    kind: "controller",
    width: 2048,
    height: 1080,
    ports: 4,
    pixels: 2000000,
    perPort: 600000,
    signals: ["hd"],
  });
  const accessory = deviceSchema.parse({ code: "A1", kind: "accessory" });
  const missing = deviceSchema.parse({ code: "D2", kind: "controller" });
  assert.equal(automatic(missing), false);
  const list = [device, accessory, missing];
  const order = controllerOrder(
    { ...initialPrices, D1: "1", A1: "0", D2: "0" },
    list,
  );
  assert.equal(order[0], "D1");
  assert.ok(!order.includes("D2") && !order.includes("A1"));
  const req = { signal: "hd", profile: "standard" } as const;
  assert.equal(recommendations(l, req, order, list).best?.model.code, "D1");
  assert.notEqual(
    recommendations(l, { ...req, signal: "dp" }, order, list).best?.model.code,
    "D1",
  );
  for (const limit of ["ports", "width", "height", "pixels", "perPort"]) {
    assert.notEqual(
      recommendations(l, req, order, [{ ...device, [limit]: 1 }]).best?.model
        .code,
      "D1",
    );
  }
});
