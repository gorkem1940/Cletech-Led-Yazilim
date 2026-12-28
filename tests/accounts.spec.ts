import {
  test,
  expect,
  type Page,
  type APIRequestContext,
} from "@playwright/test";
import { blank } from "../lib/draft.ts";
const btn = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function login(page: Page, name: string, password: string) {
  await page.goto("/");
  await page.getByLabel("Kullanıcı adı").fill(name);
  await page.getByLabel("Parola").fill(password);
  await btn(page, "Giriş yap").click();
  await expect(btn(page, "Yeni proje oluştur")).toBeVisible();
}
const password = "kullanici-test-2026";
test("Yönetici hesap açar, satış kullanıcısı onayla kendi projesini siler, hesap silinince oturum kapanır", async ({
  page,
  browser,
}) => {
  test.setTimeout(70000);
  await login(page, "admin", "test-admin");
  await expect(
    page.locator("header,footer").filter({ hasText: /demo/i }),
  ).toHaveCount(0);
  await btn(page, "admin · Yönetici").click();
  await btn(page, "Kullanıcı yönetimi").click();
  await page.getByLabel("Kullanıcı adı").fill("selin.k");
  await page.getByLabel("Parola").fill(password);
  await btn(page, "Kullanıcı oluştur").click();
  const remove = btn(page, "selin.k kullanıcısını sil");
  await expect(remove).toBeVisible();
  await page.screenshot({ path: "test-results/users.png" });
  await page.setViewportSize({ width: 375, height: 900 });
  await btn(page, "Karanlık moda geç").click();
  await expect
    .poll(() => page.evaluate(() => document.body.scrollWidth))
    .toBe(375);
  await page.screenshot({
    path: "test-results/users-mobile.png",
    fullPage: true,
  });
  const sales = await browser.newPage({
    viewport: { width: 375, height: 850 },
  });
  try {
    await login(sales, "SELİN.K", password);
    await btn(sales, "selin.k · Satış").click();
    await expect(btn(sales, "Kullanıcı yönetimi")).toHaveCount(0);
    await btn(sales, "Menüyü kapat").click({ position: { x: 5, y: 300 } });
    await btn(sales, "Yeni proje oluştur").click();
    await sales
      .getByPlaceholder("Proje adını girin")
      .fill("Kuzey giriş ekranı");
    await btn(sales, "Projeyi kaydet").first().click();
    await btn(sales, "Önizle").click();
    await expect(btn(sales, "Projeyi sil")).toBeVisible();
    await sales.screenshot({ path: "test-results/preview-mobile.png" });
    await btn(sales, "Projeyi sil").click();
    await expect(sales.getByRole("dialog")).toContainText(
      "Silmek istediğinize emin misiniz?",
    );
    await sales.screenshot({ path: "test-results/delete.png" });
    await btn(sales, "Hayır").click();
    await sales.reload();
    await sales
      .locator(".projectRow")
      .filter({ hasText: "Kuzey giriş ekranı" })
      .click();
    await btn(sales, "Projeyi sil").click();
    await btn(sales, "Evet").click();
    await expect(sales.getByText("Proje silindi.")).toBeVisible();
    await sales.reload();
    await expect(btn(sales, "Yeni proje oluştur")).toBeVisible();
    await expect(sales.locator(".projectRow")).toHaveCount(0);
    await remove.click();
    await btn(page, "Hayır").click();
    await remove.click();
    await btn(page, "Evet").click();
    await expect(remove).toHaveCount(0);
    await sales.reload();
    await expect(btn(sales, "Giriş yap")).toBeVisible();
  } finally {
    await sales.close();
  }
});
test("Hesapların projeleri ve yetkileri ayrıdır, eski sürümden ve başka hesaptan silme engellenir", async ({
  request,
  playwright,
}) => {
  test.setTimeout(45000);
  const a = await playwright.request.newContext(),
    b = await playwright.request.newContext();
  const post = (ctx: APIRequestContext, data: object, id?: string) =>
    ctx.post("http://127.0.0.1:3121/api", {
      headers: { "X-Cletech": "1", ...(id ? { "X-Cletech-Account": id } : {}) },
      data,
    });
  const add = {
    action: "createUser",
    username: "ayşe",
    password,
    role: "satis",
  };
  const sign = { action: "login", username: add.username, password };
  try {
    await post(request, {
      action: "login",
      username: "admin",
      password: "test-admin",
    });
    expect((await post(request, { ...add, password: "short" })).status()).toBe(
      400,
    );
    const created = await (await post(request, add)).json();
    expect(JSON.stringify(created.users)).not.toContain("hash");
    const id = created.users.find(
      (u: { username: string }) => u.username === add.username,
    ).id;
    expect((await post(request, { ...add, username: "AYŞE" })).status()).toBe(
      409,
    );
    expect(
      (await post(request, { action: "deleteUser", id: "admin" })).status(),
    ).toBe(403);
    const state = await (await post(a, sign)).json();
    expect(state.book).toBeUndefined();
    expect(state.users).toBeUndefined();
    expect((await post(a, add)).status()).toBe(403);
    expect((await post(a, { action: "deleteUser", id })).status()).toBe(403);
    const data = { ...blank, project: "Yetki" };
    const project = (await (await post(a, { action: "draft", data })).json())
      .drafts[0];
    const del = {
      action: "deleteProject",
      id: project.id,
      updated: project.updated,
    };
    await post(b, {
      action: "login",
      username: "satis",
      password: "test-sales",
    });
    expect((await post(b, del)).status()).toBe(404);
    expect((await post(request, del)).status()).toBe(404);
    expect((await post(b, { action: "draft", data }, id)).status()).toBe(401);
    expect((await post(a, { ...del, updated: 0 })).status()).toBe(409);
    expect((await post(a, { action: "open" })).ok()).toBeTruthy();
    const remove = { action: "deleteUser", id };
    expect((await post(request, remove)).ok()).toBeTruthy();
    expect((await post(a, del)).status()).toBe(401);
    expect((await post(a, sign)).status()).toBe(401);
    await post(request, { ...add, role: "admin" });
    const again = await (await post(a, sign)).json();
    expect(again.admin).toBe(true);
    expect(again.account.id).not.toBe(id);
    expect(again.drafts).toHaveLength(0);
    expect((await post(a, del)).status()).toBe(404);
    expect((await post(a, { ...remove, id: again.account.id })).status()).toBe(
      403,
    );
    expect(
      (await post(request, { ...remove, id: again.account.id })).ok(),
    ).toBeTruthy();
  } finally {
    await a.dispose();
    await b.dispose();
  }
});
