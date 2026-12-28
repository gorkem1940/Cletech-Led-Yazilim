import test from "node:test";
import assert from "node:assert/strict";
import {
  controllers,
  models,
  recommendations,
  controllerOrder,
  type Signal,
} from "../lib/controller-matching.ts";
import { initialPrices } from "../lib/initial-prices.server.ts";
import { devices, sheet } from "../lib/price-list.ts";
import { blank, draftSchema } from "../lib/draft.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import { references } from "../lib/reference.ts";
function screen(cols: number, rows: number, pxWidth = 100, pxHeight = 100) {
  return layouts(cols, rows, { width: 1, height: 1, pxWidth, pxHeight })[0];
}
const small = screen(4, 3);
function pick(signal: Signal, l = small, values = initialPrices) {
  return recommendations(
    l,
    { signal, profile: "standard" },
    controllerOrder(values),
  );
}
test("15 belgeli aday küçük ekranda tek tek kontrol edilir, sensör ve VC4 fiyatları öneriye girmez", () => {
  const all = pick("auto");
  assert.equal(all.matches.length, 15);
  assert.equal(all.possible.length, 15);
  assert.deepEqual(new Set(controllers.map((m) => m.code)), new Set(models));
  assert.deepEqual(
    devices.filter((d) => !models.some((m) => d === m)),
    ["NS060-5A", "VC4"],
  );
  assert.equal(all.best?.model.code, "TU20 Pro");
  for (const model of controllers) {
    const code = model.code;
    assert.ok(draftSchema.safeParse({ ...blank, controller: code }).success);
    assert.ok(model.source.endsWith(".pdf"));
  }
});
test("Girişe göre en düşük fiyat ve özel port gereksinimi", () => {
  assert.equal(pick("taurus").best?.model.code, "TB10 Plus");
  assert.equal(pick("dvi").best?.model.code, "MCTRL300");
  assert.equal(pick("native").best?.model.code, "MCTRL700");
  assert.equal(pick("hd").best?.model.code, "TU20 Pro");
  assert.equal(
    pick("hd720", small, { ...initialPrices, "TU20 Pro": "" }).best?.model.code,
    "TB20 Plus",
  );
  assert.equal(pick("sdi").best?.model.code, "VX400 Pro");
  assert.equal(pick("dp").best, undefined);
  assert.equal(pick("sdi12").best, undefined);
  assert.equal(pick("dp", screen(40, 20)).best?.model.code, "VX2000 Pro");
  assert.equal(pick("hd", screen(40, 18)).best?.model.code, "TU4K Pro");
});
test("Fiyat sırası yönetici değişikliklerini, eksik fiyatı ve eşitlikte kapasiteyi gözetir", () => {
  assert.equal(
    pick("auto", small, { ...initialPrices, "TU20 Pro": "1150" }).best?.model
      .code,
    "TB10 Plus",
  );
  assert.equal(
    pick("auto", small, { ...initialPrices, "TU20 Pro": "165" }).best?.model
      .code,
    "TB10 Plus",
  );
  assert.equal(
    pick("auto", small, { ...initialPrices, "VX2000 Pro": "1" }).best?.model
      .code,
    "TU20 Pro",
  );
  assert.equal(pick("auto", small, {}).best, undefined);
  assert.equal(
    pick("hd", small, { ...initialPrices, "TU20 Pro": "" }).best?.model.code,
    "TB40",
  );
});
test("Taurus kapasitesi, tam kabinet dağılımı ve çıkış boyutları", () => {
  assert.equal(pick("taurus", screen(13, 5)).best?.model.code, "TB10 Plus");
  assert.equal(pick("taurus", screen(13, 6)).best?.model.code, "TB40");
  assert.equal(pick("taurus", screen(13, 11)).best?.model.code, "TB60");
  assert.equal(pick("taurus", screen(24, 10)).best, undefined);
  assert.equal(pick("taurus", screen(21, 1)).best?.model.code, "TB40");
  assert.equal(pick("taurus", screen(3, 1, 800, 500)).best?.model.code, "TB60");
  assert.equal(pick("hd", screen(1, 1, 48, 48)).best?.model.code, "TB40");
  assert.equal(pick("hd", screen(30, 14)).best?.model.code, "VX1000 Pro");
});
test("İki satırda 184,32 ve 92,16 USD yuvarlanır, LED, cihaz ve ek gider değişmez", () => {
  const p = references.find((r) => r.code === "LDI P2.5")!;
  const l = layouts(1920, 480, p)[0];
  const result = sheet(
    {
      ...blank,
      controller: "TB10 Plus",
      chassis: "suspended",
      extras: [{ label: "Kargo", value: "12.36", currency: "USD" }],
    },
    p,
    l,
    initialPrices,
  );
  assert.deepEqual(
    result.lines.map((x) => x.cost),
    ["829,44 USD", "165,00 USD", "200,00 USD", "100,00 USD", "12,36 USD"],
  );
  assert.deepEqual(result.totals, {
    net: "1.306,80 USD",
    vat: "261,36 USD",
    gross: "1.568,16 USD",
  });
});
