import { z } from "zod";
import {
  amount,
  frames,
  type FrameCatalog,
  areaCost,
  formatMoney,
  minor,
  installCost,
} from "./installation-cost.ts";
import { references } from "./reference.ts";
import { models, type Device } from "./controller-matching.ts";
import type { PublicProduct } from "./catalog.ts";
import type { Draft } from "./draft.ts";
import type { Layout } from "./cabinet-layout.ts";

// Sales labels and manufacturer pitch are intentionally distinct.
export const panels = [
  ["LDI GOB", 1.86, 1.86],
  ["LDI GOB", 2.5, 2.5],
  ["LDO", 2.97, 2.97],
  ["LDO", 3.91, 3.906],
  ["LDO", 4.81, 4.807],
  ["LDO", 6.25, 6.25],
  ["LDO", 7.8, 7.8125],
  ["LDO", 10.41, 10.417],
].map(([name, pitch, technical]) => ({
  label: name + " P" + pitch,
  series: String(name).split(" ")[0],
  pitch: Number(pitch),
  technical: Number(technical),
  area: name === "LDO" ? "outdoor" : "indoor",
}));
export const equipment = [
  "TB40",
  "TB50",
  "TB60",
  "MCTRL600",
  "NS060-5A",
  "TB10 Plus",
  "TB20 Plus",
  "MCTRL300",
  "MCTRL700",
  "TU15 Pro",
  "TU20 Pro",
  "TU4K Pro",
  "VC4",
] as const;
export const equipmentSchema = z.strictObject({
  code: z.string().min(1).max(60),
  quantity: z.number().int().min(1).max(9999),
});
export const devices: string[] = [...new Set([...equipment, ...models])];
export const equipmentCodes = (custom: readonly Device[]) =>
  [...equipment, ...custom.map((d) => d.code)] as string[];
export type Basis = "m²" | "kabinet";
export type PanelInput = { ref: string; basis: Basis; price: string };
// Match by reference identity, keeping the existing commercial pitch aliases.
export const catalogPanels = references.map((p) => ({
  ref: p.id,
  label: panelItem(p)?.label ?? p.code,
  technical: p.pitch!,
  area: p.area,
  code: p.code,
}));
export function panelRate(p: PublicProduct, values: Prices) {
  const row = catalogPanels.find((r) => r.ref === (p.referenceId || p.id));
  const label = row?.label ?? panelItem(p)?.label;
  if (!label) return;
  return rate(label, values);
}
function rate(label: string, values: Prices) {
  const cabinet = Object.hasOwn(values, "cabinet." + label);
  const basis: Basis = cabinet ? "kabinet" : "m²";
  const key = cabinet ? "cabinet." + label : label;
  return { key, basis, label, value: values[key] };
}
export function listedPanels(values: Prices) {
  return catalogPanels
    .map((row) => ({ ...row, ...rate(row.label, values) }))
    .filter(
      (r) => r.value !== undefined || panels.some((p) => p.label === r.label),
    );
}
export function updateRate(values: Prices, input: PanelInput) {
  const row = catalogPanels.find((r) => r.ref === input.ref);
  if (!row) throw new Error("Katalog referansı bulunamadı.");
  const current = rate(row.label, values);
  const key = input.basis === "kabinet" ? "cabinet." + row.label : row.label;
  if (current.key !== key) delete values[current.key];
  values[key] = amount.parse(input.price);
}

function keys(
  catalog: FrameCatalog,
  custom: readonly Device[] = [],
  values: Prices = {},
) {
  return [
    ...listedPanels(values).map((p) => p.key),
    ...custom.map((d) => d.code),
    ...devices,
    ...[...catalog.indoor, ...catalog.outdoor].flatMap(([key]) => [
      "frame." + key,
      "labor." + key,
    ]),
  ];
}
export const priceKeys = keys(frames);
export const schemaForPrices = (
  catalog: FrameCatalog,
  custom: readonly Device[] = [],
  values: Prices = {},
) => z.record(z.enum(keys(catalog, custom, values)), amount);
export const priceSchema = schemaForPrices(frames);
export type Prices = Record<string, string>;
export type PriceBook = { values: Prices; revision: number };
export const usd = (value: string) =>
  value ? formatMoney(minor(value)) : "Fiyat eksik";
export function panelItem(p: PublicProduct) {
  const series = p.series.toUpperCase().trim();
  return panels.find(
    (row) =>
      row.area === p.area &&
      (row.series === series ||
        (row.series === "LDI" && series === "LDI GOB")) &&
      (row.technical === p.pitch || row.pitch === p.pitch),
  );
}
export function equipmentTotal(value: string | undefined, quantity: number) {
  return value && quantity > 0 ? minor(value) * BigInt(quantity) : null;
}
export function sheet(d: Draft, p: PublicProduct, l: Layout, prices: Prices) {
  let net = 0n;
  const lines: { label: string; detail: string; cost: string | null }[] = [];
  const add = (label: string, detail: string, value: bigint | null) => {
    if (value !== null) net += value;
    lines.push({
      label,
      detail,
      cost: value === null ? null : formatMoney(value),
    });
  };
  const installation = (label: string, value: string | undefined) => {
    add(
      label,
      value ? usd(value) + " / m² · 100 USD katına yuvarlandı" : "",
      value ? installCost(l, value) : null,
    );
  };
  const panel = panelRate(p, prices);
  if (!p.referenceId && p.cost != null && p.currency && p.basis) {
    // A manually entered product cost takes precedence over a list price.
    const value = p.cost.toFixed(2);
    const integer = BigInt(value.replace(".", ""));
    const cents =
      p.basis === "kabinet" ? integer * BigInt(l.count) : areaCost(l, integer);
    add(
      p.code + " · Ürün kartı",
      formatMoney(integer) + " / " + p.basis,
      cents,
    );
  } else {
    const value = panel?.value;
    add(
      panel?.label ?? p.code,
      value ? usd(value) + " / " + panel.basis : "",
      value
        ? panel.basis === "kabinet"
          ? minor(value) * BigInt(l.count)
          : areaCost(l, minor(value))
        : null,
    );
  }
  const item = (name: string, qty: number) => {
    const value = prices[name];
    add(
      name || "Kontrolcü seçilmedi",
      value ? qty + " × " + usd(value) : "",
      equipmentTotal(value, qty),
    );
  };
  item(d.controller, 1);
  for (const x of d.equipment) item(x.code, x.quantity);
  installation("Şase", prices["frame." + d.chassis]);
  installation("Montaj işçiliği", prices["labor." + d.chassis]);
  for (const x of d.extras) {
    const valid =
      x.label.trim() &&
      x.value &&
      x.currency &&
      amount.safeParse(x.value).success;
    add(x.label || "Diğer gider", "", valid ? minor(x.value) : null);
  }
  return {
    lines,
    missing: lines.filter((x) => x.cost === null).length,
    totals: lines.some((x) => x.cost !== null) ? withVat(net) : null,
  };
}

export const vatRate = 20;
export function withVat(net: bigint) {
  // Round once on the total of the displayed lines, in cents.
  const vat = (net * BigInt(vatRate) + 50n) / 100n;
  return {
    net: formatMoney(net),
    vat: formatMoney(vat),
    gross: formatMoney(net + vat),
  };
}
export type Breakdown = ReturnType<typeof sheet>;
export function totalRows(s: Breakdown) {
  return [
    ["KDV’siz fiyat", s.totals?.net ?? "—"],
    ["KDV tutarı (%" + vatRate + ")", s.totals?.vat ?? "—"],
    ["KDV’li toplam fiyat", s.totals?.gross ?? "—"],
  ];
}
export function priceNote(s: Breakdown) {
  return s.missing
    ? s.missing + " kalemin fiyatı eksik. Yalnızca bilinen tutarlar hesaplandı."
    : "Güncel birim fiyatlarla hesaplanan proje maliyeti.";
}
