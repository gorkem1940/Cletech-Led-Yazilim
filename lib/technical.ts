import type { Layout } from "./cabinet-layout.ts";
import type { PublicProduct } from "./catalog.ts";
import { ratings } from "./reference.ts";

export type Reading = { label: string; value: string; detail?: string };
const format = (value: number) =>
  value.toLocaleString("tr-TR", { maximumFractionDigits: 6 });
const list = (values: number[]) => values.map(format).join(" / ");
export function technicalReadings(p: PublicProduct, l: Layout) {
  const { average, maximum, nits } = ratings(p);
  const rows: Reading[] = [];
  function power(
    label: string,
    values: number[],
    unit: PublicProduct["avgUnit"],
  ) {
    if (!values.length || !unit) return;
    const area = unit === "W/m²";
    const quantity = area ? l.area : l.count;
    rows.push({
      label,
      value: list(values.map((v) => Math.round(v * quantity))) + " W",
      detail:
        list(values) +
        " " +
        unit +
        " × " +
        format(quantity) +
        (area ? " m²" : " kabinet"),
    });
  }
  power("Ortalama güç", average, p.avgUnit);
  power("Azami güç", maximum, p.maxUnit);
  if (p.weight != null)
    rows.push({
      label: "Toplam kabinet ağırlığı",
      value: format(p.weight * l.count) + " kg",
      detail: format(p.weight) + " kg × " + format(l.count) + " kabinet",
    });
  if (nits.length)
    rows.push({
      label: nits.length > 1 ? "Parlaklık seçenekleri" : "Parlaklık",
      value: list(nits) + " nit",
    });
  if (p.refresh != null)
    rows.push({ label: "Yenileme hızı", value: format(p.refresh) + " Hz" });
  if (p.ip) rows.push({ label: "IP koruma sınıfı", value: p.ip });
  return rows;
}
