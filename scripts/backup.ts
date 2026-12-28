import { DatabaseSync, backup } from "node:sqlite";
import { closeSync, openSync } from "node:fs";
import { resolve } from "node:path";

const [source, target] = process.argv.slice(2);
if (!source || !target) throw Error("Kaynak ve yeni yedek dosya yolunu girin.");
const db = new DatabaseSync(resolve(source), { readOnly: true });
try {
  if (
    !db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='drafts'",
      )
      .get()
  )
    throw Error("Cletech veritabanı bulunamadı.");
  closeSync(openSync(resolve(target), "wx", 0o600));
  await backup(db, resolve(target));
} finally {
  db.close();
}
const copy = new DatabaseSync(resolve(target));
try {
  copy.exec(
    "PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; DELETE FROM sessions; DELETE FROM attempts; VACUUM;",
  );
  if (copy.prepare("PRAGMA integrity_check").get()?.integrity_check !== "ok")
    throw Error("Yedek doğrulanamadı.");
  console.log(
    "Yedek doğrulandı. Proje sayısı",
    copy.prepare("SELECT count(*) AS n FROM drafts").get()?.n,
  );
} finally {
  copy.close();
}
