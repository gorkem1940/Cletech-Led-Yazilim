import type { DatabaseSync } from "node:sqlite";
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
export function prepareAccounts(db: DatabaseSync) {
  // The original role names are also the immutable IDs of existing owners.
  // Seed only once, so deleting the initial sales account survives restarts.
  db.exec(`BEGIN IMMEDIATE;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,username TEXT UNIQUE NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','satis')),hash TEXT);
 INSERT OR IGNORE INTO accounts SELECT 'satis','satis','satis',NULL WHERE NOT EXISTS (SELECT 1 FROM accounts);
 INSERT OR IGNORE INTO accounts VALUES('admin','admin','admin',NULL);
 COMMIT;`);
}
export function currentAccount(
  db: DatabaseSync,
  token: string,
  version: string,
) {
  // sessions.role historically held 'admin' or 'satis'. It now stores the owner ID.
  return db
    .prepare(
      "SELECT s.scope,a.id,a.username,a.role FROM sessions s JOIN accounts a ON a.id=s.role WHERE s.token=? AND s.version=?",
    )
    .get(token, version) as (Account & { scope: string }) | undefined;
}
export function authenticate(db: DatabaseSync, name: string, password: string) {
  const row = db
    .prepare("SELECT id,username,role,hash FROM accounts WHERE username=?")
    .get(name) as (Account & { hash: string | null }) | undefined;
  const hash =
    row?.id === "admin"
      ? process.env.ADMIN_HASH
      : row?.id === "satis"
        ? process.env.SALES_HASH
        : row?.hash;
  if (!row || !hash || !verify(password, hash)) return;
  return {
    scope: "cletech",
    id: row.id,
    username: row.username,
    role: row.role,
  };
}
export function listAccounts(db: DatabaseSync) {
  return db
    .prepare(
      `SELECT id,username,role FROM accounts ORDER BY id='admin' DESC,username`,
    )
    .all() as Account[];
}
export function createAccount(
  db: DatabaseSync,
  input: z.infer<(typeof accountCommands)[0]>,
) {
  const id = randomUUID();
  const created = db
    .prepare(
      "INSERT INTO accounts(id,username,role,hash) VALUES(?,?,?,?) ON CONFLICT(username) DO NOTHING",
    )
    .run(id, input.username, input.role, passwordHash(input.password));
  return created.changes ? id : undefined;
}
export function removeAccount(db: DatabaseSync, id: string, actor: string) {
  if (id === "admin" || id === actor) return false;
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = db.prepare("DELETE FROM accounts WHERE id=?").run(id);
    db.prepare("DELETE FROM sessions WHERE role=?").run(id);
    // Retain projects with their original owner. A reused name receives a new ID.
    db.exec("COMMIT");
    return !!result.changes;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
