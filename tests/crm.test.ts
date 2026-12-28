import assert from "node:assert/strict";
import test from "node:test";
import { blank, draftSchema, readDraft } from "../lib/draft.ts";
import { report } from "../lib/report.ts";
import { references } from "../lib/reference.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import { layoutKey } from "../lib/selection.ts";
import { initialPrices } from "../lib/initial-prices.server.ts";
import { projectFilter, projectIndex } from "../lib/project-search.ts";
const p = references.find((p) => p.code === "LDI P1.86")!;
const data = {
  ...blank,
  area: "indoor" as const,
  reference: true,
  width: "3000",
  height: "2000",
  choice: layoutKey(p, layouts(3000, 2000, p)[0]),
  project: "Deneme",
};
const saved = { data, id: "test", updated: Date.now() };
test("Eski projeler iki CRM numarası olmadan açılır, boş alanlar belgede gösterilmez", () => {
  const { crmQuoteNumber, crmOrderNumber, ...legacy } = data;
  const d = readDraft(JSON.stringify(legacy));
  assert.deepEqual(d, data);
  assert.ok(
    !report({ ...saved, data: d }, []).customer.rows.some(([key]) =>
      key.startsWith("CRM"),
    ),
  );
});
test("CRM numaraları baştaki sıfırları korur ve bağımsız aranır", () => {
  const d = draftSchema.parse({
    ...data,
    crmQuoteNumber: " 000731-A/25 ",
    crmOrderNumber: " SİP-0090 ",
  });
  const record = { ...saved, data: d };
  const rows = Object.fromEntries(report(record, []).customer.rows);
  assert.equal(rows["CRM Teklif Numarası"], "000731-A/25");
  assert.equal(rows["CRM Sipariş Numarası"], "SİP-0090");
  const index = projectIndex(record, []);
  for (const q of ["000731A25", "000731-A/25", "sip0090", "Deneme SİP-0090"])
    assert.ok(projectFilter(q)(index), q);
  assert.ok(!projectFilter("000731A99")(index));
});
test("Aynı model birden çok kalemde saklanır, her kalem KDV öncesinde bir kez eklenir", () => {
  const equipment = [
    { code: "TB40", quantity: 2 },
    { code: "NS060-5A", quantity: 3 },
    { code: "TB40", quantity: 1 },
  ];
  const record = { ...saved, data: draftSchema.parse({ ...data, equipment }) };
  const sales = report(record, []);
  assert.equal(sales.costs, undefined);
  assert.deepEqual(
    sales.setup.rows
      .filter(([label]) => label.startsWith("Ek ekipman"))
      .map(([, value]) => value),
    ["TB40 × 2 adet", "NS060-5A × 3 adet", "TB40 × 1 adet"],
  );
  const costs = report(record, [], initialPrices).costs!;
  assert.deepEqual(
    costs.lines.slice(2, 5).map((v) => v.cost),
    ["600,00 USD", "450,00 USD", "300,00 USD"],
  );
  assert.equal(costs.totals?.net, "7.801,20 USD");
  assert.equal(costs.totals?.gross, "9.361,44 USD");
  assert.equal(
    draftSchema.safeParse({
      ...data,
      equipment: [{ code: "TB40", quantity: 0 }],
    }).success,
    false,
  );
});
