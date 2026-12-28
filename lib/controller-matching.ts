import { z } from "zod";
import type { Layout } from "./cabinet-layout.ts";
import { minor } from "./installation-cost.ts";

export const signals = {
  auto: "Esnek giriş · tüm modeller",
  taurus: "Taurus · asenkron yayın",
  dvi: "DVI · 1:1 / haricî ölçekleme",
  native: "HDMI · 1:1 / haricî ölçekleme",
  hd720: "HDMI · 1280 × 720 / 60 Hz",
  hd: "HDMI · 1920 × 1080 / 60 Hz",
  uhd: "HDMI 2.0 · 3840 × 2160 / 60 Hz",
  dp: "DisplayPort 1.2 · 3840 × 2160 / 60 Hz",
  sdi: "3G-SDI · 1920 × 1080 / 60 Hz",
  sdi12: "12G-SDI · 3840 × 2160 / 60 Hz",
} as const;
export type Signal = keyof typeof signals;
export const models = [
  "VX400 Pro",
  "VX600 Pro",
  "VX1000 Pro",
  "VX2000 Pro",
  "TB10 Plus",
  "TB20 Plus",
  "TB40",
  "TB50",
  "TB60",
  "MCTRL300",
  "MCTRL600",
  "MCTRL700",
  "TU15 Pro",
  "TU20 Pro",
  "TU4K Pro",
] as const;
export type ModelCode = string;
export const vendorPage =
  "https://www.novastar.tech/product/detail.html?catid=3&id=34";
const host = "https://en-website001.oss-us-east-1.aliyuncs.com/";
const docs = host + "Specification/";
export const manual =
  docs +
  "VX%20Pro%20Series%20All-in-One%20Controller%20User%20Manual-V1.5.0.pdf";
type Controller = {
  code: ModelCode;
  ports: number;
  pixels: number;
  width: number;
  height: number;
  perPort: number;
  planningLimit: boolean;
  inputs: string;
  signals: Signal[];
  functions: string;
  source: string;
  verified: string;
  version: string;
};
function spec(
  code: ModelCode,
  ports: number,
  pixels: number,
  width: number,
  height: number,
  version: string,
): Controller {
  const vx = code.startsWith("VX"),
    tb = code.startsWith("TB"),
    tu = code.startsWith("TU");
  const family = vx
    ? "All-in-One Controller"
    : tb
      ? "Multimedia Player"
      : tu
        ? "LED Playback Control Processor"
        : "LED Display Controller";
  const root = code === "MCTRL300" ? host + "uploads/2025/12/" : docs;
  const source =
    root +
    encodeURIComponent(
      code + " " + family + " Specifications-V" + version + ".pdf",
    );
  const data = {
    code,
    ports,
    pixels,
    width,
    height,
    version,
    source,
    verified: vx ? "2026-12-23" : "2026-12-24",
    // For TB/TU spec sheets lacking an individual port rating, bound the plan
    // by the average share of documented device capacity. This is a planning
    // constraint only, not a manufacturer rating.
    planningLimit: (tb && ports > 1) || (tu && code !== "TU4K Pro"),
    perPort: tb || tu ? Math.floor(pixels / ports) : 650000,
  };
  if (vx) {
    const large = code === "VX2000 Pro";
    return {
      ...data,
      signals: large
        ? ["hd720", "hd", "uhd", "dp", "sdi12"]
        : ["hd720", "hd", "uhd", "sdi"],
      inputs: large
        ? "2 × HDMI 2.0, 4 × HDMI 1.3, DP 1.2, 12G-SDI"
        : "HDMI 2.0, 2 × HDMI 1.3, 3G-SDI",
      functions: "Ölçekleme, " + (large ? 12 : 6) + " katman, USB oynatma",
    };
  }
  if (tb) {
    const player = code === "TB10 Plus",
      plus = code === "TB20 Plus";
    return {
      ...data,
      signals: player
        ? ["taurus"]
        : plus
          ? ["taurus", "hd720"]
          : ["taurus", "hd720", "hd"],
      inputs: player
        ? "HDMI girişi yok"
        : "1 × HDMI 1.3 · " +
          (plus ? "2048 × 1024" : "1920 × 1200") +
          " / 60 Hz",
      functions:
        "Dahili medya oynatıcı · Asenkron yayın ve USB’den oynatma" +
        (player ? "" : " · HDMI ölçekleme"),
    };
  }
  if (tu) {
    const four = code === "TU4K Pro";
    return {
      ...data,
      signals: four ? ["hd720", "hd", "uhd"] : ["hd720", "hd"],
      inputs: four ? "HDMI 1.3, 2 × HDMI 2.0" : "2 × HDMI 1.3",
      functions:
        "Dahili Android medya oynatıcı · USB’den oynatma, kablosuz ekran yansıtma ve HDMI ölçekleme",
    };
  }
  const dvi = code === "MCTRL300";
  return {
    ...data,
    signals: dvi ? ["dvi"] : ["dvi", "native", "hd", "hd720"],
    inputs: dvi ? "1 × SL-DVI · HDMI girişi yok" : "1 × SL-DVI ve 1 × HDMI 1.3",
    functions:
      "Ölçeklemesiz aktarım · 1920 × 1200 / 60 Hz. Kaynakta 1:1 görüntü alanı gerekir.",
  };
}
export const controllers = [
  spec("VX400 Pro", 4, 2600000, 10240, 8192, "1.5.0"),
  spec("VX600 Pro", 6, 3900000, 10240, 8192, "1.5.0"),
  spec("VX1000 Pro", 10, 6500000, 10240, 8192, "1.5.0"),
  spec("VX2000 Pro", 20, 13000000, 16384, 8192, "1.5.0"),
  spec("TB10 Plus", 1, 650000, 2048, 2048, "1.0.3"),
  spec("TB20 Plus", 1, 650000, 2048, 2048, "1.0.4"),
  spec("TB40", 2, 1300000, 4096, 4096, "1.2.5"),
  spec("TB50", 2, 1300000, 4096, 4096, "1.2.5"),
  spec("TB60", 4, 2300000, 4096, 4096, "1.2.5"),
  // Standard source canvas only. Do not multiply MCTRL output ports
  // to exceed the 1920 x 1200 input limit.
  spec("MCTRL300", 2, 1300000, 1920, 1200, "2.4.3"),
  spec("MCTRL600", 4, 2304000, 1920, 1200, "2.3.5"),
  spec("MCTRL700", 6, 2304000, 1920, 1200, "1.2.3"),
  spec("TU15 Pro", 4, 2600000, 4096, 1920, "1.6.5"),
  spec("TU20 Pro", 6, 3900000, 4096, 1920, "1.6.5"),
  spec("TU4K Pro", 20, 13000000, 16384, 8192, "1.2.3"),
];
const positiveLimit = z.number().int().positive().max(1000000000).optional();
export const deviceSchema = z
  .strictObject({
    code: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(
        /^[\p{L}\p{N}][\p{L}\p{N} ._+()&/-]*$/u,
        "Geçerli bir model adı girin.",
      ),
    kind: z.enum(["controller", "accessory"]),
    functions: z.string().trim().max(250).default(""),
    ports: z.number().int().min(1).max(256).optional(),
    pixels: positiveLimit,
    width: positiveLimit,
    height: positiveLimit,
    perPort: positiveLimit,
    signals: z
      .array(z.enum(Object.keys(signals) as Signal[]))
      .max(Object.keys(signals).length)
      .default([]),
  })
  .superRefine((d, ctx) => {
    if (
      d.signals.includes("auto") ||
      new Set(d.signals).size !== d.signals.length
    )
      ctx.addIssue({
        code: "custom",
        message: "Desteklenen girişleri tek tek seçin.",
      });
    if (
      d.kind === "accessory" &&
      (d.ports ||
        d.perPort ||
        d.pixels ||
        d.width ||
        d.height ||
        d.signals.length)
    )
      ctx.addIssue({
        code: "custom",
        message: "Aksesuar için kontrolcü bilgisi girilemez.",
      });
  });
export type Device = z.infer<typeof deviceSchema>;
export function automatic(d: Device) {
  return (
    d.kind === "controller" &&
    !!(
      d.pixels &&
      d.ports &&
      d.width &&
      d.height &&
      d.perPort &&
      d.signals.length
    )
  );
}
export function deviceInputs(d: Device) {
  return d.signals.map((s) => signals[s]).join(" · ");
}
export function catalogModels(custom: readonly Device[] = []): Controller[] {
  const added = custom.filter(automatic).map((d) => ({
    code: d.code,
    pixels: d.pixels!,
    ports: d.ports!,
    perPort: d.perPort!,
    width: d.width!,
    height: d.height!,
    inputs: deviceInputs(d),
    signals: d.signals,
    functions: d.functions,
    source: "",
    verified: "",
    version: "",
    planningLimit: false,
  }));
  return [...controllers, ...added];
}
type Requirements = {
  signal: Signal | "";
  profile: "" | "standard" | "special";
};

// Return codes only. The sales client must never receive unit amounts.
export function controllerOrder(
  prices: Record<string, string>,
  custom: readonly Device[] = [],
) {
  return catalogModels(custom)
    .filter((m) => !!prices[m.code])
    .sort((a, b) => {
      const delta = minor(prices[a.code]) - minor(prices[b.code]);
      return Number(delta) || a.pixels - b.pixels || a.ports - b.ports;
    })
    .map((m) => m.code);
}

export function matchControllers(
  l: Layout,
  req: Requirements,
  custom: readonly Device[] = [],
) {
  return catalogModels(custom).map((model) => {
    const reasons: string[] = [];
    const ports: { number: number; count: number; pixels: number }[] = [];
    const res = l.resolution;
    if (!res) reasons.push("Kabinet çözünürlüğü eksik.");
    if (req.profile === "special")
      reasons.push("Özel çalışma modu için teknik veri bekleniyor.");
    if (!req.profile) reasons.push("Çıkış profili seçilmedi.");
    if (res) {
      if (res.width > model.width)
        reasons.push("Yatay çözünürlük sınırı aşıldı.");
      if (res.height > model.height)
        reasons.push("Dikey çözünürlük sınırı aşıldı.");
      if (
        model.source &&
        model.code.startsWith("TU") &&
        (res.width < 64 || res.height < 64)
      )
        reasons.push("Ölçekleme için en az 64 × 64 px gerekir.");
      if (model.code === "MCTRL700" && res.width < 128)
        reasons.push("En az 128 px genişlik gerekir.");
      if (req.profile === "standard") {
        if (res.width * res.height > model.pixels)
          reasons.push("Toplam piksel sınırı aşıldı.");
        const cabinet = (res.width / l.cols) * (res.height / l.rows);
        const per = Math.floor(model.perPort / cabinet);
        if (per < 1)
          reasons.push("Tek kabinet bir portun kapasitesini aşıyor.");
        else {
          const need = Math.ceil(l.count / per);
          if (need > model.ports)
            reasons.push(need.toLocaleString("tr-TR") + " port gerekli.");
          else
            for (let i = 0; i < need; i++) {
              const count = Math.min(per, l.count - i * per);
              ports.push({ number: i + 1, count, pixels: count * cabinet });
            }
        }
      }
    }
    const fitsScreen = !reasons.length;
    if (!req.signal) reasons.push("Giriş sinyali seçilmedi.");
    else if (req.signal !== "auto" && !model.signals.includes(req.signal))
      reasons.push("Seçilen giriş bu model için doğrulanmadı.");
    else if (
      res &&
      model.source &&
      model.code.startsWith("MCTRL") &&
      (req.signal === "hd" || req.signal === "hd720")
    ) {
      const [w, h] = req.signal === "hd" ? [1920, 1080] : [1280, 720];
      if (res.width !== w || res.height !== h)
        reasons.push(
          "Tam görüntü için haricî ölçekleme veya 1:1 kaynak gerekir.",
        );
    }
    return { model, reasons, ports, fitsScreen, ok: !reasons.length };
  });
}
export function recommendations(
  l: Layout,
  req: Requirements,
  order: readonly ModelCode[],
  custom: readonly Device[] = [],
) {
  const matches = matchControllers(l, req, custom);
  const rank = (code: ModelCode) => {
    const i = order.indexOf(code);
    return i < 0 ? Infinity : i;
  };
  const possible = matches
    .filter((m) => m.ok)
    .sort(
      (a, b) =>
        rank(a.model.code) - rank(b.model.code) ||
        a.model.pixels - b.model.pixels ||
        a.model.ports - b.model.ports,
    );
  // Keep a high-end VX selectable for an explicit connector requirement, but
  // never recommend it if a smaller VX can carry this screen.
  const smaller = matches.some(
    (m) =>
      m.fitsScreen &&
      m.model.source &&
      m.model.code.startsWith("VX") &&
      m.model.code !== "VX2000 Pro",
  );
  const best = possible.find(
    (m) =>
      order.includes(m.model.code) &&
      !(smaller && m.model.code === "VX2000 Pro"),
  );
  return { matches, possible, best };
}
