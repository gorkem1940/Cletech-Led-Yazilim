import { equipmentSchema } from "./price-list.ts";
import { z } from "zod";
import { environment } from "./catalog.ts";
import { frames, extraSchema } from "./installation-cost.ts";
import { type Device, signals } from "./controller-matching.ts";
const text = z.string().max(160);
export const equipmentLimit = 100;
const crmNumber = z.string().trim().max(100).default("");
export const draftSchema = z
  .strictObject({
    customer: text,
    project: text,
    crmQuoteNumber: crmNumber,
    crmOrderNumber: crmNumber,
    contact: text,
    email: text,
    phone: text,
    location: text,
    notes: z.string().max(2000),
    area: environment.nullable(),
    pitch: z.number().positive().nullable(),
    reference: z.boolean(),
    width: z.string().max(24),
    height: z.string().max(24),
    unit: z.enum(["mm", "cm", "m"]),
    choice: z.string().max(250),
    chassis: z.string().max(24).default(""),
    signal: z
      .enum(["", ...(Object.keys(signals) as (keyof typeof signals)[])])
      .default(""),
    profile: z.enum(["", "standard", "special"]).default(""),
    controller: z.string().max(60).default(""),
    equipment: z.array(equipmentSchema).max(equipmentLimit).default([]),
    extras: z.array(extraSchema).max(50).default([]),
  })
  .superRefine((d, ctx) => {
    if (
      d.chassis &&
      (!d.area ||
        (!frames[d.area].some(([code]) => code === d.chassis) &&
          !(
            d.chassis.startsWith(d.area + "-") &&
            /^(indoor|outdoor)-[a-f0-9]{16}$/.test(d.chassis)
          )))
    )
      ctx.addIssue({
        code: "custom",
        message: "Şase kullanım alanıyla uyumsuz.",
      });
    if (d.extras.some((x) => !x.label.trim()))
      ctx.addIssue({
        code: "custom",
        message: "Gider açıklamasını tamamlayın.",
      });
  });
export type Draft = z.infer<typeof draftSchema>;
export const blank: Draft = {
  customer: "",
  project: "",
  crmQuoteNumber: "",
  crmOrderNumber: "",
  contact: "",
  email: "",
  phone: "",
  location: "",
  notes: "",
  area: null,
  pitch: null,
  reference: false,
  width: "",
  height: "",
  unit: "mm",
  choice: "",
  chassis: "",
  signal: "",
  profile: "",
  controller: "",
  equipment: [],
  extras: [],
};
export type Saved = {
  id: string;
  updated: number;
  data: Draft;
  frameName?: string;
  customController?: Device;
  total?: string;
  missing?: number;
};
export function millimetres(value: string, unit: Draft["unit"]) {
  const normal = value.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normal)) return NaN;
  const mult = { mm: 1, cm: 10, m: 1000 }[unit];
  const n = Number(normal) * mult;
  if (
    n > 1e6 ||
    n <= 0 ||
    Math.abs(n * 10000 - Math.round(n * 10000)) > 0.00001
  )
    return NaN;
  return Math.round(n * 10000) / 10000;
}

// Legacy records stay untouched on disk. Never reinterpret a foreign amount as USD.
export function readDraft(raw: string) {
  const record = JSON.parse(raw);
  for (const item of record.extras ?? []) {
    if (item.currency !== "USD") {
      item.value = "";
      item.currency = "USD";
    }
  }
  return draftSchema.parse(record);
}
