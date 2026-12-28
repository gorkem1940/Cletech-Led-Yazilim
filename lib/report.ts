import type { Layout } from "./cabinet-layout.ts";
import { areas, type PublicProduct } from "./catalog.ts";
import {
  catalogModels,
  deviceInputs,
  matchControllers,
  signals,
} from "./controller-matching.ts";
import type { Saved } from "./draft.ts";
import { frames } from "./installation-cost.ts";
import { sheet, usd, type Prices } from "./price-list.ts";
import { technicalReadings } from "./technical.ts";
import { references } from "./reference.ts";
import { resolveChoice } from "./selection.ts";

const reportDate = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});
const numberFormat = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 10,
});
export const num = (n: number) => numberFormat.format(n);
const gridCaption = (l: Layout) =>
  pair(l.cols, l.rows) + " kabinet · " + num(l.count) + " adet";
const pair = (a: number, b: number) => num(a) + " × " + num(b);
export const caution =
  "Şase ve montaj için saha incelemesi ve mühendislik onayı gerekir.";
export function drawing(l: Layout) {
  const portrait = l.height > l.width;
  const ratio = portrait ? 9 / 16 : 16 / 9;
  const format = portrait ? "9:16" : "16:9";
  // Fit both centered frames, including the part outside the physical panel.
  const k = Math.min(
    270 / Math.max(l.width, l.height * ratio),
    150 / Math.max(l.height, l.width / ratio),
  );
  const w = l.width * k,
    h = l.height * k;
  const centered = (w: number, h: number) => ({
    x: 194 - w / 2,
    y: 120 - h / 2,
    w,
    h,
  });
  const { x, y } = centered(w, h);
  const bounds = centered(Math.max(w, h * ratio), Math.max(h, w / ratio));
  const guides = [
    {
      ...centered(w, w / ratio),
      label: "Genişliğe göre",
      color: "#ff5058",
      dashed: true,
    },
    {
      ...centered(h * ratio, h),
      label: "Yüksekliğe göre",
      color: "#ffdc41",
      dashed: false,
    },
  ];
  // Bound vector complexity for grids denser than the drawing resolution.
  const cuts = (n: number, len: number) =>
    n > 500 ? [] : Array.from({ length: n - 1 }, (_, i) => (len * (i + 1)) / n);
  return {
    x,
    y,
    w,
    h,
    guides,
    format,
    bounds,
    vertical: cuts(l.cols, w),
    horizontal: cuts(l.rows, h),
    width: num(l.width) + " mm",
    height: num(l.height) + " mm",
    caption: gridCaption(l),
  };
}
export type Section = { title: string; rows: [string, string][] };
function crmRows(quote: string, order: string) {
  const rows: Section["rows"] = [];
  if (quote) rows.push(["CRM Teklif Numarası", quote]);
  if (order) rows.push(["CRM Sipariş Numarası", order]);
  return rows;
}
export function report(
  saved: Saved,
  products: PublicProduct[],
  prices?: Prices,
) {
  const d = saved.data;
  const l = resolveChoice(d, products);
  const p = l
    ? (d.reference ? references : products).find(
        (p) => p.id === d.choice.split(":")[0],
      )
    : undefined;
  const frame =
    saved.frameName ??
    (d.area ? frames[d.area].find(([id]) => id === d.chassis)?.[1] : undefined);
  const custom = saved.customController ? [saved.customController] : [];
  const controller =
    l &&
    matchControllers(l, d, custom).find(
      (c) => c.ok && c.model.code === d.controller,
    );
  const costs = prices && l && p ? sheet(d, p, l, prices) : undefined;
  const customer: Section = {
    title: "Müşteri ve proje",
    rows: [
      ["Müşteri", d.customer],
      ["Proje", d.project],
      ...crmRows(d.crmQuoteNumber, d.crmOrderNumber),
      ["Yetkili", d.contact],
      ["Telefon", d.phone],
      ["E-posta", d.email],
      ["Konum", d.location],
      ["Proje notları", d.notes],
    ],
  };
  const screen: Section = {
    title: "Ekran ve kabinetler",
    rows: [
      ["Kullanım alanı", d.area ? areas[d.area] : ""],
      [
        "Ürün kaynağı",
        d.reference ? "Katalog referansları" : "Kayıtlı ürünler",
      ],
      ["Piksel tercihi", d.pitch ? num(d.pitch) + " mm" : "Tümü"],
      [
        "Hedef ölçü",
        (d.width || "—") + " × " + (d.height || "—") + " " + d.unit,
      ],
    ],
  };
  if (l && p) {
    screen.rows.push(
      ["Ürün", p.code],
      ["Seri", p.series],
      ["Piksel aralığı", p.pitch ? num(p.pitch) + " mm" : ""],
      ["Kabinet ölçüsü", pair(p.width!, p.height!) + " mm"],
      [
        "Kabinet çözünürlüğü",
        p.pxWidth && p.pxHeight ? pair(p.pxWidth, p.pxHeight) + " px" : "",
      ],
      ["Dizilim", gridCaption(l)],
      ["Gerçek ölçü", pair(l.width, l.height) + " mm"],
      ["Hedeften fark", pair(l.dx, l.dy) + " mm"],
      ["Ekran alanı", num(l.area) + " m²"],
      [
        "Toplam çözünürlük",
        l.resolution
          ? pair(l.resolution.width, l.resolution.height) + " px"
          : "",
      ],
    );
    if (p.source) screen.rows.push(["Teknik kaynak", p.source]);
  } else
    screen.rows.push([
      "Dizilim",
      d.choice
        ? "Ürün değişti veya kullanım dışı. Yerleşimi yeniden seçin."
        : "Henüz seçilmedi.",
    ]);
  const setup: Section = {
    title: "Kontrolcü ve kurulum",
    rows: [
      ["Giriş sinyali", d.signal ? signals[d.signal] : ""],
      [
        "Çıkış profili",
        d.profile === "standard"
          ? "Standart · 8 bit / 60 Hz"
          : d.profile
            ? "10 bit, HDR, yedekli veya özel"
            : "",
      ],
      [
        "Kontrolcü",
        d.controller +
          (d.controller && !controller ? " · Tekrar kontrol edin" : ""),
      ],
    ],
  };
  const model = catalogModels(custom).find((m) => m.code === d.controller);
  if (model)
    setup.rows.push(
      ["Görüntü girişleri", model.inputs],
      ["Kontrolcü özellikleri", model.functions],
      [
        "Çıkış ve kapasite",
        num(model.ports) +
          (model.source ? " Ethernet çıkışı · " : " çıkış · ") +
          num(model.pixels) +
          " piksel",
      ],
    );
  if (!model && saved.customController) {
    const m = saved.customController;
    if (m.signals.length)
      setup.rows.push(["Görüntü girişleri", deviceInputs(m)]);
    if (m.functions) setup.rows.push(["Kontrolcü özellikleri", m.functions]);
    setup.rows.push([
      "Teknik uygunluk",
      "Elle seçildi · Kapasite veya giriş bilgileri eksik",
    ]);
  }
  if (controller)
    setup.rows.push([
      "Port dağılımı",
      controller.ports
        .map((v) => "P" + v.number + " · " + v.count + " kabinet")
        .join("   /   "),
    ]);
  if (!d.equipment.length) setup.rows.push(["Ek ekipman", "Yok"]);
  d.equipment.forEach((item, i) =>
    setup.rows.push([
      d.equipment.length === 1 ? "Ek ekipman" : "Ek ekipman " + (i + 1),
      item.code + " × " + item.quantity + " adet",
    ]),
  );
  setup.rows.push(
    ["Şase", frame || ""],
    ["Montaj işçiliği", frame ? areas[d.area!] + " · " + frame : ""],
    [
      "Diğer giderler",
      d.extras
        .map((v) => v.label + (prices && !costs ? " · " + usd(v.value) : ""))
        .join("\n") || "Yok",
    ],
  );
  return {
    saved,
    l,
    customer,
    screen,
    setup,
    costs,
    admin: !!prices,
    technical: p && l ? technicalReadings(p, l) : [],
    verified: !!p && (d.reference || !!(p.technicalVerified && p.source)),
    date: reportDate.format(saved.updated),
  };
}
export type Report = ReturnType<typeof report>;
