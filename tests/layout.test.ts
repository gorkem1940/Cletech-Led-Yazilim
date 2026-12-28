import test from "node:test";
import assert from "node:assert/strict";
import { layouts } from "../lib/cabinet-layout.ts";
const c = { width: 640, height: 480, pxWidth: 512, pxHeight: 384 };
test("Tam bölünebilen hedef tek sonuç verir", () =>
  assert.deepEqual(layouts(3200, 1920, c), [
    {
      cols: 5,
      rows: 4,
      count: 20,
      width: 3200,
      height: 1920,
      area: 6.144,
      dx: 0,
      dy: 0,
      resolution: { width: 2560, height: 1536 },
    },
  ]));
test("Bölünemeyen hedefin dört alternatifi ve sırası", () => {
  const a = layouts(3000, 2000, c);
  assert.deepEqual(
    a.map((x) => [x.cols, x.rows]),
    [
      [5, 4],
      [4, 4],
      [5, 5],
      [4, 5],
    ],
  );
  assert.equal(a[0].dx, 200);
  assert.equal(a[0].dy, -80);
  assert.equal(layouts(3200, 2000, c).length, 2);
});
test("Bir kabinetten küçük hedefte sıfır adet çıkmaz", () =>
  assert.equal(layouts(10, 20, c)[0].count, 1));
test("Geçersiz hedef, kabinet ve piksel reddedilir", () => {
  for (const n of [0, -1, NaN, Infinity, 0.00001]) {
    assert.throws(() => layouts(n, 100, c));
    assert.throws(() => layouts(800, 100, { ...c, height: n }));
    assert.throws(() => layouts(800, 100, { ...c, pxHeight: n }));
  }
});
test("Eksik fiziksel veri ve çözünürlük ayrı değerlendirilir", () => {
  assert.deepEqual(layouts(100, 100, { ...c, width: null }), []);
  assert.equal(layouts(100, 100, { ...c, pxHeight: null })[0].resolution, null);
});
test("Kesirli milimetre tam katları doğru işler", () => {
  assert.equal(
    layouts(1200, 1012.5, { ...c, width: 600, height: 337.5 })[0].count,
    6,
  );
  assert.equal(layouts(0.3, 480, { ...c, width: 0.1 }).length, 1);
});
