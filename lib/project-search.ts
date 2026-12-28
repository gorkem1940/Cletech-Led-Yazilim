import { areas, type PublicProduct } from "./catalog.ts";
import type { Saved } from "./draft.ts";
import { references } from "./reference.ts";
import { report } from "./report.ts";
import type { Prices } from "./price-list.ts";

const date = new Intl.DateTimeFormat("tr-TR", { timeZone: "Europe/Istanbul" });

// İ/i/I/ı and letters typed without a Turkish keyboard should match alike.
function fold(text: string) {
  return text
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i");
}
function compact(text: string) {
  return fold(text).replace(/[^\p{L}\p{N}]/gu, "");
}

export function projectIndex(
  saved: Saved,
  products: PublicProduct[],
  prices?: Prices,
) {
  const d = saved.data;
  const view = report(saved, products, prices);
  const p = (d.reference ? references : products).find(
    (x) => x.id === d.choice.split(":")[0],
  );
  const digits = d.phone.replace(/\D/g, "");
  const local = digits.replace(/^(?:0090|90|0)(?=\d{10}$)/, "");
  const fields = [
    saved.id,
    view.date,
    date.format(saved.updated),
    local,
    ...(local.length === 10 ? ["0" + local, "90" + local, "0090" + local] : []),
    d.area ? areas[d.area] : "",
    d.area || "",
    d.width && d.height ? d.width + "x" + d.height : "",
    d.width,
    d.height,
    d.unit,
    d.controller,
    d.controller || d.equipment.length ? "NovaStar" : "",
    d.pitch ? "P" + d.pitch : "",
    p?.code,
    p?.series,
    p?.pitch ? "P" + p.pitch : "",
    ...d.equipment.map((x) => x.code),
    ...d.extras.map((x) => x.label),
    ...[view.customer, view.screen, view.setup].flatMap((s) =>
      s.rows.map(([, value]) => value),
    ),
    ...view.technical.flatMap((x) => [x.value, x.detail]),
    ...(view.l
      ? [
          view.l.width + "x" + view.l.height,
          view.l.cols + "x" + view.l.rows,
          view.l.area + " m²",
          view.l.resolution &&
            view.l.resolution.width + "x" + view.l.resolution.height,
        ]
      : []),
    ...(prices
      ? [
          saved.total,
          ...(view.costs?.lines ?? []).flatMap((x) => [
            x.label,
            x.detail,
            x.cost,
          ]),
          ...Object.values(view.costs?.totals ?? {}),
          ...d.extras.map((x) => x.value),
        ]
      : []),
  ];
  // Separate fields to avoid accidental matches across unrelated numbers.
  return fields
    .filter(Boolean)
    .map((v) => compact(v!))
    .join(" ");
}
export function projectFilter(query: string) {
  const q = query.trim();
  const numeric = /^[\d\s+().\-/]+$/.test(q);
  const words = (numeric ? [q] : q.split(/\s+/)).map(compact).filter(Boolean);
  return (index: string) =>
    !q || (words.length > 0 && words.every((word) => index.includes(word)));
}
