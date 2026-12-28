import type { Client } from "@libsql/client";
import { randomBytes } from "node:crypto";
import {
  frames,
  type FrameOption,
  type FrameCatalog,
  type FrameInput,
} from "./installation-cost.ts";
import type { Device } from "./controller-matching.ts";
import { schemaForPrices } from "./price-list.ts";

export async function frameCatalog(
  db: Client,
  scope: string,
): Promise<FrameCatalog> {
  const catalog: Record<keyof FrameCatalog, FrameOption[]> = {
    indoor: [...frames.indoor],
    outdoor: [...frames.outdoor],
  };
  const res = await db.execute({
    sql: "SELECT code,area,name,iconVersion FROM chassis WHERE scope=? ORDER BY rowid",
    args: [scope],
  });
  for (const row of res.rows) {
    const list = catalog[String(row.area) as keyof FrameCatalog];
    const code = String(row.code);
    const i = list.findIndex(([c]) => c === code);
    const icon = row.iconVersion
      ? "/api?frame=" + code + "&v=" + row.iconVersion
      : undefined;
    list[i < 0 ? list.length : i] = [code, String(row.name), icon];
  }
  return catalog;
}

async function iconBytes(icon: string) {
  const match =
    /^data:image\/(?:webp|png|jpeg);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(icon);
  if (!match) return;
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length > 2097152) return;
  const { default: sharp } = await import("sharp");
  const source = sharp(bytes, { limitInputPixels: 16000000, failOn: "error" });
  const meta = await source.metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1)
    return;
  return source
    .rotate()
    .resize(288, 216, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer();
}

export async function saveFrame(
  db: Client,
  scope: string,
  input: FrameInput,
  revision: number,
  custom: Device[],
) {
  const bytes = input.icon
    ? await iconBytes(input.icon).catch(() => undefined)
    : null;
  if (typeof input.icon === "string" && !bytes)
    return "İkon yüklenemedi. En fazla 2 MB ve 16 megapiksel boyutunda tek kare PNG, JPEG veya WebP seçin.";
  const code = input.id ?? input.area + "-" + randomBytes(8).toString("hex");
  const catalog = await frameCatalog(db, scope);
  const list = catalog[input.area];
  if (input.id && !list.some(([id]) => id === input.id))
    return "Şase bu mekânda bulunamadı.";
  const key = (name: string) =>
    name.normalize("NFC").toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");
  if (
    list.some(([id, name]) => id !== input.id && key(name) === key(input.name))
  )
    return "Bu mekânda aynı adlı bir şase var.";
  const currentRes = await db.execute({
    sql: "SELECT data,revision FROM unit_prices WHERE scope=?",
    args: [scope],
  });
  const current = currentRes.rows[0]!;
  if (Number(current.revision) !== revision)
    return "Fiyatlar değişti. Sayfayı yenileyin.";
  const stored = JSON.parse(String(current.data));
  const prices = schemaForPrices(catalog, custom, stored).parse(stored);
  prices["frame." + code] = input.frame;
  prices["labor." + code] = input.labor;
  // Commit the catalog, both unit prices, and the revision together.
  const tx = await db.transaction("write");
  try {
    const changed = await tx.execute({
      sql: "UPDATE unit_prices SET data=?,revision=revision+1 WHERE scope=? AND revision=?",
      args: [JSON.stringify(prices), scope, revision],
    });
    if (!changed.rowsAffected) {
      await tx.rollback();
      return "Fiyatlar değişti. Sayfayı yenileyin.";
    }
    await tx.execute({
      sql: `INSERT INTO chassis(scope,code,area,name,icon,iconVersion) VALUES(?,?,?,?,?,?)
     ON CONFLICT(scope,code) DO UPDATE SET name=excluded.name,
     icon=CASE WHEN ? THEN excluded.icon ELSE chassis.icon END,
     iconVersion=CASE WHEN ? THEN excluded.iconVersion ELSE chassis.iconVersion END`,
      args: [
        scope,
        code,
        input.area,
        input.name,
        bytes ? new Uint8Array(bytes) : null,
        bytes ? revision + 1 : null,
        Number(input.icon !== undefined),
        Number(input.icon !== undefined),
      ],
    });
    await tx.commit();
  } catch (e) {
    await tx.rollback();
    throw e;
  }
}
