import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
export function passwordHash(pass: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + derive(pass, salt).toString("hex");
}
function derive(pass: string, salt: string) {
  return scryptSync(pass, salt, 64, {
    N: 65536,
    r: 8,
    p: 1,
    maxmem: 128 * 1024 * 1024,
  });
}
export function verify(pass: string, hash: string) {
  if (!/^[0-9a-f]{32}:[0-9a-f]{128}$/.test(hash)) return false;
  const [salt, key] = hash.split(":");
  return timingSafeEqual(derive(pass, salt), Buffer.from(key, "hex"));
}
export const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
