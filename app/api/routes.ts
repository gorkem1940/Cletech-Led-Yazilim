import { report } from "../../lib/report.ts";

import { NextRequest, NextResponse } from "next/server";
import { createClient, type Client, type Transaction } from "@libsql/client";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { randomUUID, randomBytes } from "node:crypto";
import { z } from "zod";
import {
  accountCommands,
  prepareAccounts,
  currentAccount,
  createAccount,
  removeAccount,
  listAccounts,
  authenticate,
  username,
  role,
} from "../../lib/accounts.server.ts";
import { digest } from "../../lib/access.ts";
import { productSchema, productKey, expose } from "../../lib/catalog.ts";
import { initialPrices } from "../../lib/initial-prices.server.ts";
import { frameCatalog, saveFrame } from "../../lib/frame-store.server.ts";
import {
  frameSchema,
  frameLabel,
  amount,
} from "../../lib/installation-cost.ts";
import {
  schemaForPrices,
  sheet,
  devices,
  equipmentCodes,
  catalogPanels,
  updateRate,
  panelRate,
} from "../../lib/price-list.ts";
import { references } from "../../lib/reference.ts";
import {
  controllerOrder,
  deviceSchema,
  automatic,
  matchControllers,
} from "../../lib/controller-matching.ts";
import { resolveChoice } from "../../lib/selection.ts";
import { draftSchema, readDraft } from "../../lib/draft.ts";

export const runtime = "nodejs";
let connectionPromise: Promise<Client> | undefined;

function getDatabase(): Promise<Client> {
  if (!connectionPromise) {
    connectionPromise = (async () => {
      let db: Client;
      if (process.env.TURSO_DATABASE_URL) {
        db = createClient({
          url: process.env.TURSO_DATABASE_URL,
          authToken: process.env.TURSO_AUTH_TOKEN,
        });
      } else {
        const path = process.env.DB_PATH || "./data/cletech.sqlite";
        mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
        db = createClient({ url: `file:${path}` });
      }
      await db.batch(
        [
          "CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,scope TEXT,role TEXT,expiry INTEGER,version TEXT)",
          "CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY,scope TEXT,code TEXT,data TEXT,UNIQUE(scope,code))",
          "CREATE TABLE IF NOT EXISTS drafts(id TEXT PRIMARY KEY,owner TEXT,data TEXT,updated INTEGER)",
          "CREATE INDEX IF NOT EXISTS projects_by_owner ON drafts(owner, updated DESC)",
          "CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expiry)",
          "CREATE TABLE IF NOT EXISTS audit(time INTEGER,scope TEXT,actor TEXT,action TEXT,record TEXT)",
          "CREATE TABLE IF NOT EXISTS devices(scope TEXT,code TEXT,data TEXT,PRIMARY KEY(scope,code))",
          "CREATE TABLE IF NOT EXISTS chassis(scope TEXT,code TEXT,area TEXT,name TEXT,icon BLOB,iconVersion INTEGER,PRIMARY KEY(scope,code))",
          "CREATE TABLE IF NOT EXISTS unit_prices(scope TEXT PRIMARY KEY,data TEXT NOT NULL,revision INTEGER NOT NULL)",
          "CREATE TABLE IF NOT EXISTS attempts(role TEXT,time INTEGER)",
        ],
        "write",
      );
      await prepareAccounts(db);
      return db;
    })().catch((err) => {
      connectionPromise = undefined;
      throw err;
    });
  }
  return connectionPromise;
}

const id = z.uuid().optional();
const command = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("pdf"),
    id: z.uuid(),
    updated: z.number().int(),
    revision: z.number().int().optional(),
  }),
  z.strictObject({ action: z.literal("open") }),
  z.strictObject({ action: z.literal("logout") }),
  z.strictObject({
    action: z.literal("login"),
    username: username.optional(),
    role: role.optional(),
    password: z.string().max(128),
  }),
  ...accountCommands,
  z.strictObject({
    action: z.literal("deleteProject"),
    id: z.uuid(),
    updated: z.number().int(),
  }),
  z.strictObject({ action: z.literal("switch"), role }),
  z.strictObject({
    action: z.literal("product"),
    id,
    data: productSchema,
    revision: z.number().int().nonnegative().optional(),
  }),
  z.strictObject({
    action: z.literal("panel"),
    data: z.strictObject({
      ref: z.string(),
      basis: z.enum(["m²", "kabinet"]),
      price: amount,
    }),
    revision: z.number().int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("device"),
    data: deviceSchema,
    price: amount,
    edit: z.boolean(),
    revision: z.number().int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("frame"),
    data: frameSchema,
    revision: z.number().int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("prices"),
    data: z.record(z.string(), amount),
    revision: z.number().int().nonnegative(),
  }),
  z.strictObject({
    action: z.literal("draft"),
    id,
    createId: id,
    expectedUpdated: z.number().int().optional(),
    data: draftSchema,
  }),
]);
function fail(error: string, status = 400) {
  return NextResponse.json({ error }, { status });
}
function sessionVersion() {
  return digest(
    (process.env.ADMIN_HASH || "") + "|" + (process.env.SALES_HASH || ""),
  );
}
export async function GET(req: NextRequest) {
  const db = await getDatabase();
  const frame = req.nextUrl.searchParams.get("frame");
  if (!frame) return fail("İkon bulunamadı.", 404);
  const res = await db.execute({
    sql: `SELECT c.icon FROM chassis c JOIN sessions s ON s.scope=c.scope
    WHERE s.token=? AND s.version=? AND s.expiry>? AND c.code=? AND c.iconVersion=?`,
    args: [
      digest(req.cookies.get("cl_session")?.value || ""),
      sessionVersion(),
      Date.now(),
      frame,
      req.nextUrl.searchParams.get("v"),
    ],
  });
  const icon: unknown = res.rows[0]?.icon;
  if (!(icon instanceof ArrayBuffer || icon instanceof Uint8Array))
    return fail("İkon bulunamadı.", 404);
  return new NextResponse(new Uint8Array(icon), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function POST(req: NextRequest) {
  try {
    return await handleCommand(req);
  } catch (error) {
    // Never log request bodies, session tokens, passwords or customer details.
    console.error(
      "Cletech API",
      error instanceof Error ? error.name : "unknown",
    );
    return fail("Sunucu işlemi tamamlayamadı. Lütfen tekrar deneyin.", 500);
  }
}
async function handleCommand(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("x-cletech") !== "1" ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("İstek reddedildi.", 403);
  const raw = await req.text();
  if (raw.length > 2810000) return fail("Kayıt çok uzun.", 413);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return fail("Geçersiz istek.");
  }
  if (
    raw.length > (input?.action === "draft" ? 50000 : 20000) &&
    input?.action !== "frame" &&
    input?.action !== "prices"
  )
    return fail("Kayıt çok uzun.", 413);
  const parsed = command.safeParse(input);
  if (!parsed.success) {
    if (input?.action === "login")
      return fail("Kullanıcı veya parola hatalı.", 401);
    if (input?.action === "createUser")
      return fail(
        "Kullanıcı adı 3–48 karakter olmalı ve boşluk içermemeli. Parola en az 12 karakter olmalı.",
      );
    const issue = parsed.error.issues[0];
    return fail(
      issue.code === "custom"
        ? issue.message
        : "Alanları kontrol edin. " +
            (issue.path.at(-1) === "source"
              ? "Geçerli bir http veya https bağlantısı girin."
              : "Sayılar pozitif, piksel değerleri tam sayı olmalı."),
    );
  }
  const c = parsed.data;
  const db = await getDatabase();
  const embedEnabled = process.env.EMBED_PREVIEW === "true";
  const version = sessionVersion();
  const now = Date.now(),
    token = digest(req.cookies.get("cl_session")?.value || "");
  await db.execute({ sql: "DELETE FROM sessions WHERE expiry<=?", args: [now] });
  let user = await currentAccount(db, token, version);
  let cookie = "";
  async function session(account: NonNullable<typeof user>) {
    cookie = randomBytes(32).toString("base64url");
    await db.execute({ sql: "DELETE FROM sessions WHERE token=?", args: [token] });
    await db.execute({
      sql: "INSERT INTO sessions VALUES(?,?,?,?,?)",
      args: [
        digest(cookie),
        account.scope,
        account.id,
        now + 28800000,
        version,
      ],
    });
    return account;
  }
  async function log(action: string, record = "") {
    await db.execute({
      sql: "INSERT INTO audit VALUES(?,?,?,?,?)",
      args: [now, user?.scope || "", user?.id || "", action, record],
    });
  }
  if (c.action === "logout") {
    await log("logout");
    await db.execute({ sql: "DELETE FROM sessions WHERE token=?", args: [token] });
    const r = NextResponse.json({ login: true });
    const embedded = embedEnabled && req.headers.get("x-cletech-frame") === "1";
    r.cookies.set("cl_session", "", {
      path: "/",
      maxAge: 0,
      secure: embedded || req.nextUrl.protocol === "https:",
      sameSite: embedded ? "none" : "lax",
      partitioned: embedded,
      httpOnly: true,
    });
    return r;
  }
  if (c.action === "login") {
    const name = c.username ?? c.role;
    if (!name || (c.username && c.role))
      return fail("Kullanıcı veya parola hatalı.", 401);
    await db.execute({
      sql: "DELETE FROM attempts WHERE time<?",
      args: [now - 300000],
    });
    const attemptRes = await db.execute({
      sql: "SELECT COUNT(*) AS n FROM attempts WHERE role=?",
      args: [name],
    });
    if (Number(attemptRes.rows[0]?.n) >= 10)
      return fail("Beş dakika sonra tekrar deneyin.", 429);
    const account = await authenticate(db, name, c.password);
    if (!account) {
      await db.execute({
        sql: "INSERT INTO attempts VALUES(?,?)",
        args: [name, now],
      });
      return fail("Kullanıcı veya parola hatalı.", 401);
    }
    await db.execute({
      sql: "DELETE FROM attempts WHERE role=?",
      args: [name],
    });
    user = await session(account);
    await log("login");
  }
  if (!user)
    return NextResponse.json(
      { login: true },
      { status: c.action === "open" ? 200 : 401 },
    );
  const expectedRole = req.headers.get("x-cletech-role");
  const expectedAccount = req.headers.get("x-cletech-account");
  if (
    (expectedAccount && expectedAccount !== user.id) ||
    (expectedRole && expectedRole !== user.id)
  )
    return NextResponse.json({ login: true }, { status: 401 });
  if (c.action === "switch")
    return fail("Rol değiştirmek için yeniden giriş yapın.", 403);
  const { scope, id: actor } = user,
    admin = user.role === "admin",
    owner = scope + "/" + actor;
  let savedId;
  if (
    [
      "prices",
      "frame",
      "panel",
      "device",
      "product",
      "createUser",
      "deleteUser",
    ].includes(c.action) &&
    !admin
  )
    return fail("Bu işlem için yönetici yetkisi gerekir.", 403);
  if (c.action === "createUser") {
    const created = await createAccount(db, c);
    if (!created) return fail("Bu kullanıcı adı zaten kullanılıyor.", 409);
    await log("user.create", created);
  }
  if (c.action === "deleteUser") {
    if (c.id === "admin" || c.id === actor)
      return fail("Ana yönetici ve kendi hesabınız silinemez.", 403);
    if (!(await removeAccount(db, c.id, actor)))
      return fail("Kullanıcı bulunamadı.", 404);
    await log("user.delete", c.id);
  }
  if (c.action === "deleteProject") {
    const removed = await db.execute({
      sql: "DELETE FROM drafts WHERE id=? AND owner=? AND updated=?",
      args: [c.id, owner, c.updated],
    });
    if (!removed.rowsAffected) {
      const exists = await db.execute({
        sql: "SELECT 1 FROM drafts WHERE id=? AND owner=?",
        args: [c.id, owner],
      });
      if (!exists.rows[0]) return fail("Proje bulunamadı.", 404);
      return fail("Proje değişti. Sayfayı yenileyip tekrar kontrol edin.", 409);
    }
    await log("draft.delete", c.id);
  }
  await db.execute({
    sql: "INSERT OR IGNORE INTO unit_prices VALUES(?,?,0)",
    args: [scope, JSON.stringify(initialPrices)],
  });
  async function loadDevices() {
    const res = await db.execute({
      sql: "SELECT data FROM devices WHERE scope=? ORDER BY rowid",
      args: [scope],
    });
    return res.rows.map((row) =>
      deviceSchema.parse(JSON.parse(String(row.data))),
    );
  }
  if (c.action === "frame") {
    const error = await saveFrame(
      db,
      scope,
      c.data,
      c.revision,
      await loadDevices(),
    );
    if (error) return fail(error, 409);
    await log(
      c.data.id ? "frame.update" : "frame.create",
      String(c.revision + 1),
    );
  }
  const frames = await frameCatalog(db, scope);
  let custom = await loadDevices();
  const storedRes = await db.execute({
    sql: "SELECT data,revision FROM unit_prices WHERE scope=?",
    args: [scope],
  });
  const stored = storedRes.rows[0]!;
  const original = JSON.parse(String(stored.data));
  const priceSchema = schemaForPrices(frames, custom, original);
  let values = priceSchema.parse(original);
  let revision = Number(stored.revision);
  async function commitPrices(
    expected: number | undefined,
    write?: (tx: Transaction) => Promise<void>,
  ) {
    const tx = await db.transaction("write");
    try {
      const updated =
        expected === revision
          ? await tx.execute({
              sql: "UPDATE unit_prices SET data=?, revision=revision+1 WHERE scope=? AND revision=?",
              args: [JSON.stringify(values), scope, revision],
            })
          : undefined;
      if (!updated?.rowsAffected) {
        await tx.rollback();
        return fail(
          "Fiyat listesi başka bir oturumda değişti. Sayfayı yenileyin.",
          409,
        );
      }
      if (write) await write(tx);
      await tx.commit();
      revision++;
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }
  if (c.action === "prices") {
    const checked = priceSchema.safeParse(c.data);
    if (!checked.success)
      return fail("Fiyat listesi değişti. Sayfayı yenileyin.", 409);
    values = checked.data;
    const conflict = await commitPrices(c.revision);
    if (conflict) return conflict;
    await log("prices.update", String(revision));
  }
  if (c.action === "panel") {
    if (!references.some((p) => p.id === c.data.ref))
      return fail("Katalog referansı bulunamadı.", 404);
    updateRate(values, c.data);
    const conflict = await commitPrices(c.revision);
    if (conflict) return conflict;
    await log("panel.price", c.data.ref);
  }
  if (c.action === "device") {
    const { code, kind } = c.data;
    const norm = (v: string) => productKey(v).replace(/\s+/g, " ");
    const existing = custom.find((d) => norm(d.code) === norm(code));
    if (c.edit) {
      if (!existing || existing.code !== code || existing.kind !== kind)
        return fail("Cihaz bulunamadı.", 404);
    } else if (
      existing ||
      code in Object.prototype ||
      /^(frame|labor|cabinet)\./i.test(code) ||
      [...devices, ...catalogPanels.flatMap((p) => [p.code, p.label])].some(
        (v) => norm(v) === norm(code),
      )
    )
      return fail("Bu model adı kullanımda. Başka bir ad girin.", 409);
    values[code] = c.price;
    const conflict = await commitPrices(c.revision, async (tx) => {
      await tx.execute({
        sql: "INSERT INTO devices VALUES(?,?,?) ON CONFLICT(scope,code) DO UPDATE SET data=excluded.data",
        args: [scope, code, JSON.stringify(c.data)],
      });
    });
    if (conflict) return conflict;
    custom = await loadDevices();
    await log(c.edit ? "device.update" : "device.create", code);
  }
  if (c.action === "product") {
    const key = productKey(c.data.code);
    const dupRes = await db.execute({
      sql: "SELECT id FROM products WHERE scope=? AND code=? AND id<>?",
      args: [scope, key, c.id || ""],
    });
    if (dupRes.rows[0]) return fail("Bu ürün kodu kullanımda.", 409);
    if (c.id) {
      const existsRes = await db.execute({
        sql: "SELECT 1 FROM products WHERE scope=? AND id=?",
        args: [scope, c.id],
      });
      if (!existsRes.rows[0]) return fail("Ürün bulunamadı.", 404);
    }
    const product = c.data;
    const linked = product.referenceId;
    if (linked) {
      const ref = references.find((p) => p.id === linked);
      if (
        !ref ||
        ref.area !== product.area ||
        ref.pitch !== product.pitch ||
        ref.series !== product.series
      )
        return fail("Katalog serisi veya piksel aralığı eşleşmiyor.");
    }
    const productId = c.id ?? randomUUID();
    savedId = productId;
    const write = async (executor: Pick<Client, "execute">) => {
      // A linked card always reads its current cost from the single catalog price.
      const data = JSON.stringify(
        linked
          ? { ...product, cost: null, currency: null, basis: null }
          : product,
      );
      if (c.id)
        await executor.execute({
          sql: "UPDATE products SET code=?,data=? WHERE id=? AND scope=?",
          args: [key, data, productId, scope],
        });
      else
        await executor.execute({
          sql: "INSERT INTO products VALUES(?,?,?,?)",
          args: [productId, scope, key, data],
        });
    };
    if (
      linked &&
      (product.cost !== null ||
        panelRate({ ...product, id: productId }, values)?.value !== undefined)
    ) {
      const price = product.cost === null ? "" : String(product.cost);
      if (!amount.safeParse(price).success)
        return fail("Katalog fiyatını en fazla iki ondalık basamakla girin.");
      updateRate(values, { ref: linked, basis: product.basis ?? "m²", price });
      const conflict = await commitPrices(c.revision, write);
      if (conflict) return conflict;
    } else await write(db);
    await log(c.id ? "product.update" : "product.create", productId);
  }
  const productsRes = await db.execute({
    sql: "SELECT id,data FROM products WHERE scope=? ORDER BY rowid DESC",
    args: [scope],
  });
  const products = productsRes.rows
    .map((row) => expose(JSON.parse(String(row.data)), String(row.id), admin))
    .filter((p) => admin || p.active);
  const book = admin ? { values, revision } : undefined;
  const controllerFor = (code: string) =>
    custom.find((d) => d.kind === "controller" && d.code === code);
  if (c.action === "pdf") {
    const rowRes = await db.execute({
      sql: "SELECT data,updated FROM drafts WHERE id=? AND owner=?",
      args: [c.id, owner],
    });
    const row = rowRes.rows[0];
    if (!row) return fail("Proje bulunamadı.", 404);
    if (c.updated !== Number(row.updated) || c.revision !== book?.revision)
      return fail(
        "Proje veya fiyatlar değişti. Sayfayı yenileyip projeyi tekrar açın.",
        409,
      );
    const data = readDraft(String(row.data));
    const saved = {
      id: c.id,
      data,
      frameName: frameLabel(frames, data),
      customController: controllerFor(data.controller),
      updated: c.updated,
    };
    const { proposalPdf } = await import("../../lib/proposal-pdf.ts");
    const iconRes = data.chassis
      ? await db.execute({
          sql: "SELECT icon FROM chassis WHERE scope=? AND code=?",
          args: [scope, data.chassis],
        })
      : null;
    const icon: unknown = iconRes?.rows[0]?.icon;
    let framePng: Buffer | undefined;
    if (icon instanceof ArrayBuffer || icon instanceof Uint8Array) {
      const { default: sharp } = await import("sharp");
      framePng = await sharp(new Uint8Array(icon)).png().toBuffer();
    }
    const pdf = await proposalPdf(
      report(saved, products, book?.values),
      framePng,
    );
    await log("draft.pdf", c.id);
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          'attachment; filename="Cletech-' + c.id.slice(0, 8) + '.pdf"',
        "Cache-Control": "private, no-store",
      },
    });
  }
  if (c.action === "draft") {
    if (!admin && c.data.extras.some((x) => x.value))
      return fail("Gider tutarı için yönetici yetkisi gerekir.", 403);
    if (c.data.chassis && !frameLabel(frames, c.data))
      return fail("Şase bu mekânda bulunamadı.");
    const allowedEquipment = equipmentCodes(custom);
    if (c.data.equipment.some((item) => !allowedEquipment.includes(item.code)))
      return fail("Kayıtlı bir ekipman seçin.");
    const selected = controllerFor(c.data.controller);
    const manual = selected && !automatic(selected);
    const layout = resolveChoice(c.data, products);
    if (
      c.data.controller &&
      (!layout ||
        (!manual &&
          !matchControllers(layout, c.data, custom).some(
            (m) => m.ok && m.model.code === c.data.controller,
          )))
    )
      return fail(
        "Kontrolcü seçimi geçersiz. Yerleşimi ve sinyali kontrol edin.",
      );

    const data = JSON.stringify(c.data);
    if ((c.id && c.createId) || (!c.id && c.expectedUpdated !== undefined))
      return fail("Geçersiz proje isteği.");
    savedId = c.id ?? c.createId ?? randomUUID();
    // A lost response may mean the first write succeeded. Never overwrite
    // another owner's project or a newer edit on a replay.
    let changed: number;
    if (c.id) {
      changed = (
        await db.execute({
          sql: "UPDATE drafts SET data=?,updated=max(updated+1,?) WHERE id=? AND owner=? AND (? IS NULL OR updated=?)",
          args: [
            data,
            now,
            c.id,
            owner,
            c.expectedUpdated ?? null,
            c.expectedUpdated ?? null,
          ],
        })
      ).rowsAffected;
    } else {
      changed = (
        await db.execute({
          sql: "INSERT INTO drafts VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING",
          args: [savedId, owner, data, now],
        })
      ).rowsAffected;
    }
    if (!changed) {
      const storedRes = await db.execute({
        sql: "SELECT data FROM drafts WHERE id=? AND owner=?",
        args: [savedId, owner],
      });
      const stored = storedRes.rows[0];
      if (!stored) return fail("Proje bulunamadı.", 404);
      if (String(stored.data) !== data)
        return fail(
          "Projenin farklı bir sürümü kaydedilmiş. Projeler bölümünden kontrol edin.",
          409,
        );
    } else await log(c.id ? "draft.update" : "draft.create", savedId);
  }
  const draftsRes = await db.execute({
    sql: "SELECT id,data,updated FROM drafts WHERE owner=? ORDER BY updated DESC,rowid DESC",
    args: [owner],
  });
  const drafts = draftsRes.rows.map((r) => {
    const data = readDraft(String(r.data));
    const layout = resolveChoice(data, products);
    const product = (data.reference ? references : products).find(
      (p) => p.id === data.choice.split(":")[0],
    );
    const summary =
      layout && book && product
        ? sheet(data, product, layout, book.values)
        : undefined;
    return {
      id: String(r.id),
      data,
      updated: Number(r.updated),
      frameName: frameLabel(frames, data),
      customController: controllerFor(data.controller),
      total: summary?.totals?.gross,
      missing: summary?.missing,
    };
  });
  const r = NextResponse.json(
    {
      account: { id: actor, username: user.username, role: user.role },
      users: admin ? await listAccounts(db) : undefined,
      admin,
      products,
      frames,
      drafts,
      savedId,
      book,
      custom,
      order: controllerOrder(values, custom),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
  const embeddedSession =
    embedEnabled && req.headers.get("x-cletech-frame") === "1";
  if (cookie)
    r.cookies.set("cl_session", cookie, {
      httpOnly: true,
      path: "/",
      sameSite: embeddedSession ? "none" : "lax",
      partitioned: embeddedSession,
      secure:
        embeddedSession ||
        req.nextUrl.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https" ||
        process.env.SECURE_COOKIE === "true",
      maxAge: 28800,
    });
  return r;
}
