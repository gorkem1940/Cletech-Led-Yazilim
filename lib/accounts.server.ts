import type { Client } from "@libsql/client";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { passwordHash, verify } from "./access.ts";

export const role = z.enum(["admin", "satis"]);
export const username = z
  .string()
  .trim()
  .min(3)
  .max(48)
  .transform((value) =>
    value
      .normalize("NFC")
      .replaceAll("I", "i")
      .toLocaleLowerCase("tr-TR")
      .replaceAll("ı", "i"),
  )
  .pipe(z.string().regex(/^[a-zçğöşü0-9][a-zçğöşü0-9._-]*$/));
const accountId = z.union([role, z.uuid()]);
export const accountCommands = [
  z.strictObject({
    action: z.literal("createUser"),
    username,
    role,
    password: z
      .string()
      .min(12)
      .max(128)
      .refine((v) => v.trim().length >= 12),
  }),
  z.strictObject({ action: z.literal("deleteUser"), id: accountId }),
] as const;
type Account = { id: string; username: string; role: "admin" | "satis" };
export async function prepareAccounts(db: Client) {
  // The original role names are also the immutable IDs of existing owners.
  // Seed only once, so deleting the initial sales account survives restarts.
  await db.batch(
    [
      "CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,username TEXT UNIQUE NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','satis')),hash TEXT)",
      "INSERT OR IGNORE INTO accounts SELECT 'satis','satis','satis',NULL WHERE NOT EXISTS (SELECT 1 FROM accounts)",
      "INSERT OR IGNORE INTO accounts VALUES('admin','admin','admin',NULL)",
    ],
    "write",
  );
}
export async function currentAccount(
  db: Client,
  token: string,
  version: string,
): Promise<(Account & { scope: string }) | undefined> {
  // sessions.role historically held 'admin' or 'satis'. It now stores the owner ID.
  const res = await db.execute({
    sql: "SELECT s.scope,a.id,a.username,a.role FROM sessions s JOIN accounts a ON a.id=s.role WHERE s.token=? AND s.version=?",
    args: [token, version],
  });
  const row = res.rows[0];
  if (!row) return undefined;
  return {
    scope: String(row.scope),
    id: String(row.id),
    username: String(row.username),
    role: String(row.role) as Account["role"],
  };
}
export async function authenticate(
  db: Client,
  name: string,
  password: string,
) {
  const res = await db.execute({
    sql: "SELECT id,username,role,hash FROM accounts WHERE username=?",
    args: [name],
  });
  const row = res.rows[0];
  const id = row ? String(row.id) : undefined;
  const hash =
    id === "admin"
      ? process.env.ADMIN_HASH
      : id === "satis"
        ? process.env.SALES_HASH
        : row?.hash
          ? String(row.hash)
          : null;
  if (!row || !hash || !verify(password, hash)) return;
  return {
    scope: "cletech",
    id: String(row.id),
    username: String(row.username),
    role: String(row.role) as Account["role"],
  };
}
export async function listAccounts(db: Client): Promise<Account[]> {
  const res = await db.execute(
    "SELECT id,username,role FROM accounts ORDER BY id='admin' DESC,username",
  );
  return res.rows.map((row) => ({
    id: String(row.id),
    username: String(row.username),
    role: String(row.role) as Account["role"],
  }));
}
export async function createAccount(
  db: Client,
  input: z.infer<(typeof accountCommands)[0]>,
) {
  const id = randomUUID();
  const created = await db.execute({
    sql: "INSERT INTO accounts(id,username,role,hash) VALUES(?,?,?,?) ON CONFLICT(username) DO NOTHING",
    args: [id, input.username, input.role, passwordHash(input.password)],
  });
  return created.rowsAffected ? id : undefined;
}
export async function removeAccount(db: Client, id: string, actor: string) {
  if (id === "admin" || id === actor) return false;
  const tx = await db.transaction("write");
  try {
    const result = await tx.execute({
      sql: "DELETE FROM accounts WHERE id=?",
      args: [id],
    });
    await tx.execute({
      sql: "DELETE FROM sessions WHERE role=?",
      args: [id],
    });
    // Retain projects with their original owner. A reused name receives a new ID.
    await tx.commit();
    return !!result.rowsAffected;
  } catch (e) {
    await tx.rollback();
    throw e;
  }
}
