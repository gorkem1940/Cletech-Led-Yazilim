import type { FrameCatalog } from "./installation-cost.ts";
import type { PublicProduct } from "./catalog.ts";
import type { Saved } from "./draft.ts";
import type { ModelCode, Device } from "./controller-matching.ts";
import type { PriceBook } from "./price-list.ts";

export type Account = { id: string; username: string; role: "admin" | "satis" };
export type State = {
  frames: FrameCatalog;
  custom: Device[];
  order: ModelCode[];
  products: PublicProduct[];
  drafts: Saved[];
  admin: boolean;
  account: Account;
  users?: Account[];
  savedId?: string;
  book?: PriceBook;
};
type Reply = { login: true } | { pdf: Blob } | { state: State };
type Command = Record<string, unknown>;
class ApiError extends Error {}

async function decode(response: Response, command: Command): Promise<Reply> {
  const type = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (response.ok && command.action === "pdf" && type === "application/pdf") {
    const pdf = await response.blob();
    if ((await pdf.slice(0, 5).text()) === "%PDF-") return { pdf };
    throw new Error();
  }
  if (type !== "application/json") throw new Error();
  const data = await response.json();
  if (
    data?.login === true &&
    (response.status === 401 ||
      command.action === "open" ||
      command.action === "logout")
  )
    return { login: true };
  if (!response.ok && typeof data?.error === "string" && data.error.trim())
    throw new ApiError(data.error);
  if (
    !response.ok ||
    command.action === "pdf" ||
    command.action === "logout" ||
    typeof data?.admin !== "boolean" ||
    !Array.isArray(data.drafts) ||
    !Array.isArray(data.products) ||
    !Array.isArray(data.order) ||
    (command.action === "draft" &&
      (!data.savedId ||
        !data.drafts.some((row: Saved) => row.id === data.savedId)))
  )
    throw new Error();
  return { state: data };
}

export async function sendCommand(
  command: Command,
  account?: string,
): Promise<Reply> {
  // Only repeat reads and saves that have a stable identity and revision.
  const retry =
    command.action === "open" ||
    command.action === "pdf" ||
    (command.action === "draft" &&
      (command.createId || (command.id && command.expectedUpdated != null)));
  const body = JSON.stringify(command);
  for (let attempt = 0; ; attempt++) {
    let response: Response | undefined;
    try {
      response = await fetch("/api", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          "X-Cletech": "1",
          ...(account ? { "X-Cletech-Account": account } : {}),
          ...(window.self !== window.top ? { "X-Cletech-Frame": "1" } : {}),
        },
        body,
        signal: AbortSignal.timeout?.(30000),
      });
      return await decode(response, command);
    } catch (error) {
      if (error instanceof ApiError) throw error;
      const transient =
        !response ||
        response.ok ||
        [408, 502, 503, 504].includes(response.status);
      if (retry && attempt === 0 && transient) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        continue;
      }
      if (command.action === "draft")
        throw new ApiError(
          "Kayıt doğrulanamadı. Bilgileriniz bu sekmede duruyor. Sayfayı yenilemeden tekrar kaydedin.",
        );
      if (command.action === "pdf")
        throw new ApiError("PDF indirilemedi. Lütfen tekrar deneyin.");
      throw new ApiError(
        "Sunucudan geçerli yanıt alınamadı. Bağlantınızı kontrol edip tekrar deneyin.",
      );
    }
  }
}
