import { emptyProduct, type PublicProduct } from "./catalog.ts";

// Each row follows the pitch column in Cletech's Specifications table.
// An array means alternatives, not a default value or a matched set of options.
type Rating = number | number[];
type Row = [
  pitch: number,
  pxWidth: number,
  pxHeight: number,
  weightKg: number,
  average: Rating,
  maximum: Rating,
  nits: Rating,
];
const alternatives = new Map<
  string,
  { average: number[]; maximum: number[]; nits: number[] }
>();
function series(
  name: string,
  slug: string,
  width: number,
  height: number,
  ip: string,
  rows: Row[],
): PublicProduct[] {
  const area = slug.includes("outdoor") ? "outdoor" : "indoor";
  return rows.map(
    ([pitch, pxWidth, pxHeight, weight, average, maximum, nits]) => {
      const id = "ref-" + name + "-" + pitch;
      alternatives.set(id, {
        average: Array.isArray(average) ? average : [],
        maximum: Array.isArray(maximum) ? maximum : [],
        nits: Array.isArray(nits) ? nits : [],
      });
      return {
        ...emptyProduct,
        id,
        code: name + " P" + pitch,
        series: name,
        area,
        width,
        height,
        pxWidth,
        pxHeight,
        pitch,
        weight,
        ip,
        refresh: 3840,
        avgPower: typeof average === "number" ? average : null,
        avgUnit: "W/m²",
        maxPower: typeof maximum === "number" ? maximum : null,
        maxUnit: "W/m²",
        brightness: typeof nits === "number" ? nits : null,
        source:
          "https://cletech.com.tr/product/" +
          name.toLowerCase() +
          "-series-" +
          slug +
          "-led-display",
      };
    },
  );
}
export const references = [
  ...series("LDC", "cob-fine-pixel-pitch-indoor", 600, 337.5, "", [
    [0.78, 768, 432, 4.3, 230, 430, 600],
    [0.93, 640, 360, 4.3, 230, 430, 600],
    [1.25, 480, 270, 4.3, 190, 380, 600],
    [1.56, 384, 216, 4.3, 170, 330, 600],
  ]),
  ...series("LDI", "modular-indoor", 640, 480, "", [
    [1.25, 512, 384, 7.5, 130, 400, 800],
    [1.53, 416, 312, 7.5, 130, 400, 800],
    [1.86, 344, 258, 7.5, 130, 400, 800],
    [2.5, 256, 192, 7.5, 130, 400, 800],
  ]),
  ...series("LDH", "large-format-indoor", 1000, 500, "IP43", [
    [1.5625, 640, 320, 11, 160, 500, [500, 3500]],
    [1.953, 512, 256, 11, 160, 500, [800, 3500]],
    [2.5, 400, 200, 11, 160, 500, [600, 1200, 3500]],
    [2.604, 384, 192, 11, 150, 450, [800, 3500]],
    [2.976, 336, 168, 10.6, 115, 350, [800, 3500]],
    [3.906, 256, 128, 10.4, 100, 300, [800, 3500]],
  ]),
  ...series("LDU", "modular-indoor", 1000, 250, "IP43 (modül)", [
    [1.5625, 640, 160, 5.5, 160, 500, 500],
    [1.953, 512, 128, 5.5, 160, 500, 800],
    [2.5, 400, 100, 5.5, 160, 500, [600, 1200]],
    [2.604, 384, 96, 5.5, 150, 450, 800],
    [2.976, 336, 84, 5.3, 115, 350, 800],
    [3.906, 256, 64, 5.2, 100, 300, 800],
  ]),
  ...series("LDP", "modular-outdoor", 960, 960, "IP66 (modül)", [
    [4, 240, 240, 24.5, 170, 600, [6000, 10000]],
    [5, 192, 192, 24.5, 170, 600, [6000, 10000]],
    [5.71, 168, 168, 24.5, 170, 600, [6000, 10000]],
    [6.67, 144, 144, 24.5, 170, 590, [6000, 10000]],
    [8, 120, 120, 24.5, 165, 580, [6000, 10000]],
    [10, 96, 96, 24.5, 170, 600, [6000, 10000]],
  ]),
  ...series("LDO", "modular-outdoor", 1000, 1000, "IP66 (modül)", [
    [2.97, 336, 336, 29.5, 170, 600, 5000],
    [3.906, 256, 256, 29.5, [160, 170], [560, 600], [4500, 6000, 9000]],
    [4.807, 208, 208, 29.5, [170, 180], [560, 600], [4500, 6000, 9000]],
    [6.25, 160, 160, 29.5, 165, 580, [6000, 9000]],
    [7.8125, 128, 128, 29.5, 170, 600, [6000, 9500]],
    [10.417, 96, 96, 29.5, 170, 600, [6000, 10000]],
  ]),
];
export function ratings(p: PublicProduct) {
  const options = alternatives.get(p.id);
  return {
    average: p.avgPower == null ? (options?.average ?? []) : [p.avgPower],
    maximum: p.maxPower == null ? (options?.maximum ?? []) : [p.maxPower],
    nits: p.brightness == null ? (options?.nits ?? []) : [p.brightness],
  };
}
