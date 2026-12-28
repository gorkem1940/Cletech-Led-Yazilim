import { z } from "zod";
export const areas = { indoor: "İç mekân", outdoor: "Dış mekân" } as const;
export const environment = z.enum(["indoor", "outdoor"]);
export const productKey = (s: string) =>
  s.normalize("NFKC").trim().toUpperCase().replace(/İ/g, "I");
const allowed = (s: string) =>
  !/(^|[^A-Z0-9])(L1(?!\d)|XRL)/.test(productKey(s));
const label = z
  .string()
  .trim()
  .max(80)
  .refine(allowed, "L1 ve XRL kapsam dışıdır.");
const positive = z.number().positive().max(1_000_000).nullable();
const pixels = z.number().int().positive().max(1_000_000).nullable();
const mm = positive.refine(
  (v) => v === null || Math.round(v * 10000) / 10000 === v,
  "En fazla dört ondalık basamak kullanın.",
);
const unit = z.enum(["W/m²", "W/kabinet"]).nullable();
export const productSchema = z
  .strictObject({
    code: label.refine((s) => s.length > 0, "Ürün kodu girin."),
    series: label,
    referenceId: z.string().max(60).optional(),
    area: environment,
    active: z.boolean(),
    pitch: mm,
    width: mm,
    height: mm,
    pxWidth: pixels,
    pxHeight: pixels,
    weight: positive,
    avgPower: positive,
    avgUnit: unit,
    maxPower: positive,
    maxUnit: unit,
    brightness: positive,
    refresh: positive,
    ip: z.string().trim().max(35),
    technicalVerified: z.boolean().optional(),
    source: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(1200)]),
    cost: z.number().nonnegative().max(1e12).nullable(),
    currency: z.literal("USD").nullable(),
    basis: z.enum(["m²", "kabinet"]).nullable(),
  })
  .superRefine((p, ctx) => {
    function fail(message: string) {
      ctx.addIssue({ code: "custom", message });
    }
    if (
      (p.avgPower !== null && !p.avgUnit) ||
      (p.maxPower !== null && !p.maxUnit)
    )
      fail("Güç değerinin birimini seçin.");
    if (
      p.avgUnit === p.maxUnit &&
      p.avgPower !== null &&
      p.maxPower !== null &&
      p.avgPower > p.maxPower
    )
      fail("Ortalama güç azami gücü aşamaz.");
    if (p.technicalVerified && !p.source)
      fail("Teknik doğrulama için kaynak bağlantısı girin.");
    if (p.cost !== null && (!p.currency || !p.basis))
      fail("USD maliyeti için fiyat tipi seçin.");
  });
export type Product = z.infer<typeof productSchema>;
export type PublicProduct = Omit<Product, "cost" | "currency" | "basis"> &
  Partial<Pick<Product, "cost" | "currency" | "basis">> & { id: string };
export const emptyProduct: Product = {
  code: "",
  series: "",
  area: "indoor",
  active: true,
  pitch: null,
  width: null,
  height: null,
  pxWidth: null,
  pxHeight: null,
  weight: null,
  avgPower: null,
  avgUnit: null,
  maxPower: null,
  maxUnit: null,
  brightness: null,
  refresh: null,
  ip: "",
  source: "",
  cost: null,
  currency: null,
  basis: null,
};
export function expose(
  product: Product,
  id: string,
  admin: boolean,
): PublicProduct {
  const { cost, currency, basis, ...technical } = product;
  if (!admin) return { ...technical, id };
  if (currency && currency !== "USD")
    return { ...technical, id, cost: null, currency: null, basis: null };
  return { ...product, id };
}
