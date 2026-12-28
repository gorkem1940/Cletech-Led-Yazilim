import test from "node:test";
import assert from "node:assert/strict";
import { verify, passwordHash } from "../lib/access.ts";
import { draftSchema, blank, millimetres } from "../lib/draft.ts";
test("Parola ve boş yapılandırma kontrolü", () => {
  const hash = passwordHash("test");
  assert.equal(verify("test", hash), true);
  assert.equal(verify("yanlış", hash), false);
  assert.equal(verify("", ""), false);
});
test("Taslakta fiyat veya yetki enjekte edilemez", () => {
  assert.equal(draftSchema.safeParse({ ...blank, cost: 12 }).success, false);
  assert.equal(draftSchema.safeParse({ ...blank, admin: true }).success, false);
});
test("Türkçe ölçü, birim dönüşümü, geçersiz metin", () => {
  assert.equal(millimetres("0,3375", "m"), 337.5);
  assert.equal(millimetres("64", "cm"), 640);
  for (const v of ["0", "-1", "abc", "1e6", ""])
    assert.ok(Number.isNaN(millimetres(v, "mm")));
});
