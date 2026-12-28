import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { passwordHash } from "../lib/access.ts";
const admin = randomBytes(18).toString("base64url"),
  sales = randomBytes(18).toString("base64url");
writeFileSync(
  ".env.local",
  [
    "EMBED_PREVIEW=false",
    "DB_PATH=./data/cletech.sqlite",
    "ADMIN_HASH=" + passwordHash(admin),
    "SALES_HASH=" + passwordHash(sales),
    "",
  ].join("\n"),
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Parolaları güvenli bir yere kaydedin.\nadmin  " +
    admin +
    "\nsatis  " +
    sales,
);
