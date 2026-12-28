export type Cabinet = {
  width: number | null;
  height: number | null;
  pxWidth: number | null;
  pxHeight: number | null;
};
const scale = 10000;
function units(mm: number) {
  const n = Math.round(mm * scale);
  if (!Number.isSafeInteger(n) || n <= 0 || n / scale !== mm || mm > 1_000_000)
    throw new RangeError(
      "Ölçü 0 ile 1.000.000 mm arasında ve en fazla dört ondalıklı olmalı.",
    );
  return n;
}
function options(target: number, size: number) {
  return [
    ...new Set([
      Math.max(1, Math.floor(target / size)),
      Math.ceil(target / size),
    ]),
  ];
}
function integer(n: number) {
  if (n <= 0 || !Number.isSafeInteger(n))
    throw new RangeError(
      "Adet veya çözünürlük hesaplama sınırlarının dışında.",
    );
  return n;
}
export function layouts(width: number, height: number, c: Cabinet) {
  const w = units(width),
    h = units(height);
  if (c.width === null || c.height === null) return [];
  const cw = units(c.width),
    ch = units(c.height);
  return options(w, cw)
    .flatMap((cols) =>
      options(h, ch).map((rows) => {
        const x = cols * cw,
          y = rows * ch;
        const resolution =
          c.pxWidth === null || c.pxHeight === null
            ? null
            : {
                width: integer(cols * integer(c.pxWidth)),
                height: integer(rows * integer(c.pxHeight)),
              };
        return {
          cols,
          rows,
          count: integer(cols * rows),
          width: x / scale,
          height: y / scale,
          dx: (x - w) / scale,
          dy: (y - h) / scale,
          area: (x * y) / (scale ** 2 * 1_000_000),
          resolution,
        };
      }),
    )
    .sort(
      (a, b) =>
        Math.abs(a.dx) + Math.abs(a.dy) - Math.abs(b.dx) - Math.abs(b.dy) ||
        a.count - b.count,
    );
}
export type Layout = ReturnType<typeof layouts>[number];
