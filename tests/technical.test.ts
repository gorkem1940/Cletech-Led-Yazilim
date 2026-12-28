import { controllers } from "../lib/controller-matching.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { drawing, report } from "../lib/report.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import { emptyProduct, productSchema } from "../lib/catalog.ts";
import { references, ratings } from "../lib/reference.ts";
import { technicalReadings } from "../lib/technical.ts";
import { blank } from "../lib/draft.ts";
import { layoutKey } from "../lib/selection.ts";

const p = references.find((x) => x.code === "LDI P1.86")!;
const l = layouts(3000, 2000, p)[0];
test("Gerçek 6,144 m² ve 20 kabinetten güç ile toplam ağırlık hesaplanır", () => {
  const rows = technicalReadings(p, l);
  assert.deepEqual(
    rows.map((x) => x.value),
    ["799 W", "2.458 W", "150 kg", "800 nit", "3.840 Hz"],
  );
  assert.equal(rows[0].detail, "130 W/m² × 6,144 m²");
  assert.ok(!rows.some((x) => x.label.startsWith("IP")));
  assert.equal(
    technicalReadings({ ...emptyProduct, id: "missing" }, l).length,
    0,
  );
  assert.equal(
    technicalReadings({ ...p, avgPower: 20, avgUnit: "W/kabinet" }, l)[0].value,
    "400 W",
  );
});
test("Birden çok seçenek tek bir değere indirgenmez ve modül IP sınıfı korunur", () => {
  const outdoor = references.find((x) => x.code === "LDO P3.906")!;
  const rows = technicalReadings(outdoor, layouts(3000, 2000, outdoor)[0]);
  assert.deepEqual(
    rows.map((x) => x.value),
    [
      "960 / 1.020 W",
      "3.360 / 3.600 W",
      "177 kg",
      "4.500 / 6.000 / 9.000 nit",
      "3.840 Hz",
      "IP66 (modül)",
    ],
  );
  for (const ref of references) {
    const values = ratings(ref);
    assert.ok(
      ref.weight &&
        ref.refresh === 3840 &&
        values.nits.length &&
        values.average.length &&
        values.maximum.length,
    );
    assert.equal(ref.avgUnit, "W/m²");
    assert.equal(ref.maxUnit, "W/m²");
    assert.equal(!!ref.ip, !["LDC", "LDI"].includes(ref.series));
  }
});
test("Özel üründe doğrulama ve kaynak birlikte gereklidir", () => {
  const custom = { ...p, id: "product1" };
  const data = {
    ...blank,
    width: "3000",
    height: "2000",
    area: custom.area,
    choice: layoutKey(custom, l),
  };
  const saved = { id: "test", data, updated: 1 };
  assert.equal(report(saved, [custom]).verified, false);
  assert.equal(
    report(saved, [{ ...custom, technicalVerified: true }]).verified,
    true,
  );
  assert.equal(
    report(saved, [{ ...custom, technicalVerified: true, source: "" }])
      .verified,
    false,
  );
  assert.ok(
    !productSchema.safeParse({
      ...emptyProduct,
      code: "TEST",
      technicalVerified: true,
    }).success,
  );
});
test("Kılavuzlar kabinetle aynı merkezde kalır ve genişlik veya yüksekliğe tam oturur", () => {
  for (const [w, h] of [
    [1600, 900],
    [900, 1600],
    [2030, 500],
    [300, 2300],
    [1500, 1500],
    [2000, 1500],
    [1900, 3000],
  ]) {
    const g = drawing({ ...l, width: w, height: h });
    const [red, yellow] = g.guides;
    assert.equal(g.format, w < h ? "9:16" : "16:9");
    assert.equal(red.dashed, true);
    assert.equal(yellow.dashed, false);
    assert.equal(red.w, g.w);
    assert.equal(red.x, g.x);
    assert.equal(yellow.h, g.h);
    assert.equal(yellow.y, g.y);
    for (const guide of g.guides) {
      assert.ok(
        Math.abs(guide.w / guide.h - (w < h ? 9 / 16 : 16 / 9)) < 1e-10,
      );
      assert.equal(guide.x + guide.w / 2, 194);
      assert.equal(guide.y + guide.h / 2, 120);
      assert.ok(
        guide.x >= 58 &&
          guide.y >= 44 &&
          guide.x + guide.w < 360 &&
          guide.y + guide.h < 200,
      );
    }
  }
});

test("Güç, alan ve birim fiyat hassasiyeti korunarak son adımda tam watt'a yuvarlanır", () => {
  const rows = technicalReadings(
    {
      ...p,
      avgPower: 12.525,
      avgUnit: "W/kabinet",
      maxPower: 30.024,
      maxUnit: "W/kabinet",
    },
    l,
  );
  assert.equal(rows[0].value, "251 W");
  assert.equal(rows[0].detail, "12,525 W/kabinet × 20 kabinet");
  assert.equal(rows[1].value, "600 W");
});
test("Seçili 15 modelin teknik bilgileri proje raporuna aktarılır, seçimsiz raporda eklenmez", () => {
  const data = {
    ...blank,
    reference: true,
    area: "indoor" as const,
    width: "3000",
    height: "2000",
    choice: layoutKey(p, l),
    signal: "auto" as const,
    profile: "standard" as const,
  };
  const record = { id: "test", updated: 0, data };
  assert.ok(
    !report(record, []).setup.rows.some(([k]) => k === "Görüntü girişleri"),
  );
  for (const model of controllers) {
    const rows = Object.fromEntries(
      report({ ...record, data: { ...data, controller: model.code } }, []).setup
        .rows,
    );
    assert.equal(rows["Görüntü girişleri"], model.inputs);
    assert.equal(rows["Kontrolcü özellikleri"], model.functions);
    assert.ok(rows["Çıkış ve kapasite"].startsWith(model.ports + " Ethernet"));
    if (model.code.startsWith("TB"))
      assert.match(model.functions, /Dahili medya oynatıcı/);
    if (model.code.startsWith("TU")) assert.match(model.functions, /Android/);
    if (model.code === "MCTRL300" || model.code === "TB10 Plus")
      assert.match(model.inputs, /HDMI girişi yok/);
    else assert.match(model.inputs, /HDMI [12]\./);
  }
});
