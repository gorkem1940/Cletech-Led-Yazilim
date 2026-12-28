import test from "node:test";
import assert from "node:assert/strict";
import { blank, type Saved } from "../lib/draft.ts";
import { projectFilter, projectIndex } from "../lib/project-search.ts";
import { references } from "../lib/reference.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import { layoutKey } from "../lib/selection.ts";
import { initialPrices } from "../lib/initial-prices.server.ts";
const product = references.find((p) => p.code === "LDI P1.86")!;
const project: Saved = {
  id: "abcde-ff",
  updated: Date.UTC(2026, 4, 10),
  total: "12.345,67 USD",
  data: {
    ...blank,
    project: "Çarşı Meydanı",
    customer: "IŞIK A.Ş.",
    contact: "Çağrı Ünlü",
    phone: "+90 (532) 555 30 70",
    email: "ornek@isik.example",
    notes: "Nakliye kepenkten yapılacak",
    location: "Şişli",
    area: "indoor",
    reference: true,
    choice: layoutKey(product, layouts(3000, 2000, product)[0]),
    signal: "hd",
    profile: "standard",
    controller: "TU20 Pro",
    width: "3000",
    height: "2000",
    chassis: "suspended",
    equipment: [{ code: "NS060-5A", quantity: 1 }],
    extras: [{ label: "Vinç", value: "276.56", currency: "USD" }],
  },
};
test("Proje arama Türkçe isim, firma, iletişim ve birden fazla alanı eşler", () => {
  const index = projectIndex(project, [], initialPrices);
  for (const query of [
    "CARSI",
    "İşık",
    "ışık çağrı",
    "sisli unlu",
    "kepenkten",
    "ornek@isik.example",
    "10.05.2026",
    "abcdeff",
    "  ",
    "+905325553070",
    "0532 555 30 70",
    "(532) 555-3070",
    "0090 532 555 3070",
    "5553070",
  ])
    assert.ok(projectFilter(query)(index), query);
  for (const query of ["şişli Ankara", "09998887766", "Yaprak"])
    assert.ok(!projectFilter(query)(index), query);
});
test("Cihaz, teknik alanlar ve yalnızca yetkili hesap için maliyetler aranır", () => {
  const index = projectIndex(project, [], initialPrices);
  for (const query of [
    "LDI P1,86",
    "tavan",
    "HDMI",
    "İç Mekan",
    "TU20 Pro",
    "NovaStar",
    "ns0605a",
    "vinc",
    "3000x2000",
    "1720x1032",
    "3200x1920",
    "5x4",
    "3.840 Hz",
    "12.345,67 usd",
    "276.56",
  ])
    assert.ok(projectFilter(query)(index), query);
  const sales = projectIndex(project, []);
  for (const query of ["12345,67", "USD", "276,56"])
    assert.ok(!projectFilter(query)(sales), query);
});
