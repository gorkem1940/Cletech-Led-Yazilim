import test from "node:test";
import assert from "node:assert/strict";
import { productSchema, emptyProduct, expose } from "../lib/catalog.ts";
import { references } from "../lib/reference.ts";
const item = { ...emptyProduct, code: "TEST" };
test("Boş teknik alanlar ve maliyet null kalır", () =>
  assert.deepEqual(productSchema.parse(item), item));
test("Kapsam dışı kod, seri ve hatalı veri reddedilir", () => {
  for (const update of [
    { code: " " },
    { code: "L1-P2" },
    { series: "Cletech xrl" },
    { height: 0 },
    { width: -1 },
    { pxWidth: 1.5 },
    { avgPower: 25 },
    { cost: 2 },
    { source: "javascript:alert(1)" },
    { cost: -1 },
    { role: "admin" },
  ])
    assert.equal(
      productSchema.safeParse({ ...item, ...update }).success,
      false,
    );
});
test("Satış yanıtında ticari alanlar yok", () => {
  const p = productSchema.parse({
    ...item,
    cost: 12,
    currency: "USD",
    basis: "m²",
    maxPower: 1,
    maxUnit: "W/kabinet",
  });
  assert.equal(expose(p, "a", true).cost, 12);
  for (const k of ["cost", "basis", "currency"])
    assert.ok(!(k in expose(p, "a", false)));
});
test("Kaynak kartları geçerli, benzersiz ve fiyatsız", () => {
  assert.equal(new Set(references.map((p) => p.id)).size, 32);
  for (const { id, ...p } of references) {
    assert.match(p.source, /^https:\/\/cletech\.com\.tr\/product\//);
    assert.equal(productSchema.parse(p).cost, null);
  }
});

test("LDU 2,5 mm satırında 1000 × 250 mm kabinete ait çözünürlük korunur", () => {
  const p = references.find((r) => r.series === "LDU" && r.pitch === 2.5);
  assert.deepEqual(
    [p?.width, p?.height, p?.pxWidth, p?.pxHeight],
    [1000, 250, 400, 100],
  );
});
