import test from "node:test";
import assert from "node:assert/strict";
import { matchControllers, controllers } from "../lib/controller-matching.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import {
  amount,
  installCost,
  frames,
  formatMoney,
} from "../lib/installation-cost.ts";
import { draftSchema, blank } from "../lib/draft.ts";
import { references } from "../lib/reference.ts";
import { resolveChoice, layoutKey } from "../lib/selection.ts";
const std = { profile: "standard", signal: "hd" } as const;
const p = references.find((r) => r.code === "LDI P1.25")!;
const l = layouts(3000, 2000, p)[0];
test("5 × 4 LDI için 7 port, 20 tam kabinet, 3.932.160 piksel", () => {
  const m = matchControllers(l, std);
  assert.deepEqual(
    m.filter((x) => x.ok).map((x) => x.model.code),
    ["VX1000 Pro", "VX2000 Pro", "TU4K Pro"],
  );
  assert.deepEqual(
    m[2].ports.map((x) => x.count),
    [3, 3, 3, 3, 3, 3, 2],
  );
  assert.equal(
    m[2].ports.reduce((sum, x) => sum + x.pixels, 0),
    3932160,
  );
});
test("Toplam piksel yeterli olsa bile port taşması ve eksen sınırları denetlenir", () => {
  const example = layouts(500, 100, {
    width: 100,
    height: 100,
    pxWidth: 800,
    pxHeight: 500,
  })[0];
  assert.deepEqual(matchControllers(example, std)[0].reasons, [
    "5 port gerekli.",
  ]);
  assert.ok(
    !matchControllers(
      { ...example, resolution: { width: 11000, height: 10 } },
      std,
    )[0].ok,
  );
  assert.ok(
    !matchControllers(
      { ...example, resolution: { width: 100, height: 8200 } },
      std,
    ).some((m) => m.ok),
  );
});
test("Sinyal, özel mod, bilinmeyen çözünürlük ve tek kabinet yükü", () => {
  assert.equal(
    matchControllers(l, { ...std, signal: "dp" }).find((m) => m.ok)?.model.code,
    "VX2000 Pro",
  );
  assert.ok(!matchControllers(l, { ...std, signal: "" }).some((m) => m.ok));
  assert.ok(
    !matchControllers(l, { ...std, profile: "special" }).some((m) => m.ok),
  );
  assert.ok(
    !matchControllers({ ...l, resolution: null }, std).some((m) => m.ok),
  );
  assert.ok(
    !matchControllers(
      layouts(1, 1, { width: 1, height: 1, pxWidth: 1000, pxHeight: 651 })[0],
      std,
    ).some((m) => m.ok),
  );
  assert.ok(controllers.every((c) => c.source.startsWith("https://")));
});
test("7 şase, yanlış ortam ve eski taslak", () => {
  assert.deepEqual([frames.indoor.length, frames.outdoor.length], [3, 4]);
  assert.ok(
    !draftSchema.safeParse({ ...blank, area: "indoor", chassis: "totem" })
      .success,
  );
  assert.equal(
    draftSchema.parse({ ...blank, extras: undefined }).extras.length,
    0,
  );
  const d = {
    ...blank,
    choice: layoutKey(p, l),
    reference: true,
    area: p.area,
    width: "3000",
    height: "2000",
  };
  assert.deepEqual(resolveChoice(d, []), l);
  assert.equal(resolveChoice({ ...d, area: "outdoor" }, []), undefined);
});
test("Montaj gerçek alanla hesaplanır, eksik fiyat sıfıra çevrilmez", () => {
  assert.equal(installCost(l, "10,10"), 10000n);
  assert.equal(installCost(l, ""), null);
  assert.ok(!amount.safeParse("-3").success);
  assert.equal(formatMoney(6205n), "62,05 USD");
});
test("Giderler sadece USD kabul eder", () => {
  const extra = { label: "Nakliye", value: "25,50" };
  assert.equal(
    draftSchema.parse({ ...blank, extras: [extra] }).extras[0].currency,
    "USD",
  );
  assert.ok(
    !draftSchema.safeParse({
      ...blank,
      extras: [{ ...extra, currency: "TRY" }],
    }).success,
  );
});

test("Şase ve montaj ayrı ayrı üst 100 USD’ye yuvarlanır", () => {
  const cost = (height: number) =>
    installCost({ ...l, width: 1000, height }, "100");
  assert.equal(cost(1843.2), 20000n);
  assert.equal(cost(921.6), 10000n);
  assert.equal(cost(1000), 10000n);
  assert.equal(cost(1000.0001), 20000n);
  assert.equal(installCost(l, "0"), 0n);
});
