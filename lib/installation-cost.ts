import { z } from "zod";
import type { Layout } from "./cabinet-layout.ts";
export const frames = {
  indoor: [
    ["wall-in", "Duvar montajı için şase"],
    ["suspended", "Zeminden tavana askılı şase"],
    ["floor-in", "Sadece zemin montajı için şase"],
  ],
  outdoor: [
    ["wall-out", "Duvar montajı için şase"],
    ["walkway", "Kedi yollu duvar montaj şasesi"],
    ["floor-out", "Zemine montaj şasesi"],
    ["totem", "Totem kabini ile birlikte"],
  ],
} as const;
export const amount = z
  .string()
  .regex(
    /^(?:\d{1,9}(?:[.,]\d{1,2})?)?$/,
    "Tutarı en fazla iki ondalık basamakla girin.",
  );
export const extraSchema = z.strictObject({
  label: z.string().max(120),
  value: amount,
  currency: z.literal("USD").default("USD"),
});
export type Extra = z.infer<typeof extraSchema>;

export function minor(value: string) {
  const [whole, part = ""] = amount.parse(value).split(/[,.]/);
  return BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
}
// Coordinates have four decimals in mm. Round only after multiplying by the price.
export function installCost(layout: Layout, value: string) {
  if (!value) return null;
  // Round the exact extended amount, never the unit price or the area.
  const step = 10000n; // 100 USD in cents
  const divisor = areaScale * step;
  return ((scaledCost(layout, minor(value)) + divisor - 1n) / divisor) * step;
}
const areaScale = 100000000000000n;
function scaledCost(layout: Layout, unitCents: bigint) {
  const area =
    BigInt(Math.round(layout.width * 10000)) *
    BigInt(Math.round(layout.height * 10000));
  return area * unitCents;
}
export function areaCost(layout: Layout, unitCents: bigint) {
  return (scaledCost(layout, unitCents) + areaScale / 2n) / areaScale;
}
export const formatMoney = (cents: bigint) =>
  (cents / 100n).toLocaleString("tr-TR") +
  "," +
  (cents % 100n).toString().padStart(2, "0") +
  " USD";

export type FrameOption = readonly [id: string, name: string, icon?: string];
export type FrameCatalog = Record<keyof typeof frames, readonly FrameOption[]>;
export const frameSchema = z.strictObject({
  id: z.string().min(1).max(24).optional(),
  area: z.enum(["indoor", "outdoor"]),
  name: z.string().trim().min(1).max(80),
  frame: amount,
  labor: amount,
  // Omitted keeps the old icon. Null restores the built-in illustration.
  icon: z.string().max(2800000).nullable().optional(),
});
export type FrameInput = z.infer<typeof frameSchema>;
export function frameLabel(
  catalog: FrameCatalog,
  d: { area: keyof FrameCatalog | null; chassis: string },
) {
  return d.area
    ? catalog[d.area].find(([id]) => id === d.chassis)?.[1]
    : undefined;
}
