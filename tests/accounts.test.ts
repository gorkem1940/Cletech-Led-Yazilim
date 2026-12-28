import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import {
  prepareAccounts,
  listAccounts,
  removeAccount,
  createAccount,
  authenticate,
} from "../lib/accounts.server.ts";

test("Eski projeler korunur, silinen başlangıç hesabı yeniden başlatmada geri gelmez", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(`CREATE TABLE sessions(role TEXT);
 CREATE TABLE drafts(owner TEXT);
 INSERT INTO drafts VALUES('cletech/admin'),('cletech/satis');
 INSERT INTO sessions VALUES('admin'),('satis')`);
    prepareAccounts(db);
    assert.deepEqual(
      listAccounts(db).map((a) => a.id),
      ["admin", "satis"],
    );
    assert.equal(removeAccount(db, "admin", "satis"), false);
    assert.equal(removeAccount(db, "satis", "admin"), true);
    prepareAccounts(db);
    assert.deepEqual(
      listAccounts(db).map((a) => a.id),
      ["admin"],
    );
    assert.deepEqual(
      db
        .prepare("SELECT role FROM sessions")
        .all()
        .map((s) => s.role),
      ["admin"],
    );
    const id = createAccount(db, {
      username: "satis",
      role: "satis",
      password: "long-test-password",
      action: "createUser",
    });
    assert.ok(id);
    assert.notEqual(id, "satis");
    prepareAccounts(db);
    assert.equal(authenticate(db, "satis", "long-test-password")?.id, id);
    assert.equal(listAccounts(db).length, 2);
    assert.deepEqual(
      db
        .prepare("SELECT owner FROM drafts")
        .all()
        .map((s) => s.owner),
      ["cletech/admin", "cletech/satis"],
    );
  } finally {
    db.close();
  }
});
