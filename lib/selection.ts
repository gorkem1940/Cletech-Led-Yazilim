import { layouts, type Layout } from "./cabinet-layout.ts";
import type { PublicProduct } from "./catalog.ts";
import { millimetres, type Draft } from "./draft.ts";
import { references } from "./reference.ts";
export const layoutKey = (p: PublicProduct, l: Layout) =>
  [p.id, l.cols, l.rows, p.width, p.height, p.pxWidth, p.pxHeight].join(":");
export function resolveChoice(d: Draft, products: PublicProduct[]) {
  const p = (d.reference ? references : products).find(
    (p) =>
      p.id === d.choice.split(":")[0] &&
      p.active &&
      p.area === d.area &&
      (!d.pitch || p.pitch === d.pitch),
  );
  if (!p) return;
  try {
    return layouts(
      millimetres(d.width, d.unit),
      millimetres(d.height, d.unit),
      p,
    ).find((l) => layoutKey(p, l) === d.choice);
  } catch {
    return;
  }
}
