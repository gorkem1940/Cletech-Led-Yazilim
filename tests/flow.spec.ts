import { test, expect, type Page } from "@playwright/test";
import { initialPrices } from "../lib/initial-prices.server.ts";
import { references } from "../lib/reference.ts";
import { layouts } from "../lib/cabinet-layout.ts";
import { layoutKey } from "../lib/selection.ts";
import { blank } from "../lib/draft.ts";
import { emptyProduct } from "../lib/catalog.ts";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function enter(p: Page) {
  await p.goto("/");
  await p.getByLabel("Kullanıcı adı").fill("admin");
  await p.getByLabel("Parola").fill("test-admin");
  await button(p, "Giriş yap").click();
  await button(p, "Yeni proje oluştur").click();
  await expect(p.getByText("Müşteri bilgileri")).toBeVisible();
}
async function customer(p: Page) {
  await p.getByPlaceholder("Firma veya müşteri adı").fill("DEMO müşteri");
  await p.getByPlaceholder("Proje adını girin").fill("DEMO proje");
  await button(p, "Devam et").click();
  await p.getByText("İç mekân", { exact: true }).first().click();
  await button(p, "Devam et").click();
}
async function measure(p: Page) {
  await button(p, "Devam et").click();
  await p.getByLabel("Genişlik (mm)").fill("3000");
  await p.getByLabel("Yükseklik (mm)").fill("2000");
  await button(p, "Yerleşimleri hesapla").click();
  await expect(p.getByText("Yerleşim alternatifleri")).toBeVisible();
}
test("Masaüstü ve mobil görünüm", async ({ page: p }) => {
  await enter(p);
  await expect(p.getByText("Müşteri bilgileri")).toBeVisible();
  for (const width of [1440, 1024, 810, 390, 350]) {
    await p.setViewportSize({ width, height: 950 });
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if ([1440, 390].includes(width))
      await p.screenshot({
        path: "test-results/" + width + ".png",
        fullPage: true,
      });
  }
});
test("Ürün ekle, düzenle ve maliyeti satıştan gizle", async ({ page: p }) => {
  await enter(p);
  await button(p, "Ürünler").click();
  await button(p, "Ürün ekle").click();
  await p.getByLabel("Ürün kodu").fill("DEMO-A");
  await p.getByLabel("Genişlik (mm)").fill("640");
  await p.getByLabel("Yükseklik (mm)").fill("480");
  await p.getByLabel("Birim maliyet").fill("123");
  await expect(p.getByLabel("Para birimi")).toHaveCount(0);
  await p.getByLabel("Fiyat tipi").selectOption("kabinet");
  await button(p, "Ürünü kaydet").click();
  await button(p, "Düzenle").click();
  await p.getByLabel("Seri", { exact: true }).fill("DEMO seri");
  await button(p, "Ürünü kaydet").click();
  await expect(p.getByText("DEMO seri")).toBeVisible();
  await expect(p.getByText("123 USD / kabinet")).toBeVisible();
  await p.getByRole("button", { name: /admin · Yönetici/ }).click();
  await button(p, "Çıkış yap").click();
  await p.getByLabel("Kullanıcı adı").fill("satis");
  await p.getByLabel("Parola").fill("test-sales");
  await button(p, "Giriş yap").click();
  await expect(button(p, "Fiyatlar")).toHaveCount(0);
  await button(p, "Ürünler").click();
  await expect(p.getByText("DEMO seri")).toBeVisible();
  await expect(p.getByText(/123 USD/)).toHaveCount(0);
  await expect(button(p, "Ürün ekle")).toHaveCount(0);
  await button(p, "Sihirbaz").click();
  await customer(p);
  await measure(p);
  await expect(p.locator(".option")).toHaveCount(4);
  await expect(p.locator(".option").first()).toContainText("Veri eksik");
});
test("Mobilde kaynak seçimi, dört alternatif ve proje kaydı", async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 });
  await enter(p);
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,25 mm").click();
  await measure(p);
  await p.getByLabel("Ürün filtresi").selectOption({ label: "LDI P1.25" });
  await expect(p.locator(".option")).toHaveCount(4);
  await p.locator(".option").first().click();
  await expect(p.locator(".summary")).toContainText("6,144 m²");
  await expect(p.locator(".summary")).toContainText("2.560 × 1.536 px");
  expect(await p.evaluate(() => document.body.scrollWidth)).toEqual(390);
  await p.screenshot({
    path: "test-results/mobile-result.png",
    fullPage: true,
  });
  await button(p, "Projeyi kaydet").first().click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await p.reload();
  await button(p, "Projeler").click();
  await p.getByText("DEMO proje").first().click();
  await expect(p.locator(".preview")).toContainText("2.560 × 1.536 px");
  await expect(p.locator(".steps")).toHaveCount(0);
  await expect(p.locator(".measured")).toContainText("3.200 mm");
  await expect(p.locator(".measured")).toContainText("1.920 mm");
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(390);
  await button(p, "Düzenle").click();
  await p.getByRole("button", { name: /Müşteri ve proje/ }).click();
  await expect(p.getByPlaceholder("Firma veya müşteri adı")).toHaveValue(
    "DEMO müşteri",
  );
});
test("Sunucuda oturum, maliyet, rol ve kayıt denetimi", async ({
  request: r,
}) => {
  const post = (data: object) =>
    r.post("http://127.0.0.1:3121/api", {
      headers: { "X-Cletech": "1" },
      data,
    });
  const product = {
    action: "product",
    data: {
      ...emptyProduct,
      code: "DEMO",
      cost: 123,
      basis: "m²",
      currency: "USD",
    },
  };
  expect((await post(product)).status()).toBe(401);
  expect(
    (
      await post({ action: "login", role: "admin", password: "test-sales" })
    ).status(),
  ).toBe(401);
  expect(
    (
      await post({ action: "login", role: "admin", password: "test-admin" })
    ).ok(),
  ).toBe(true);
  const account = await (await post({ action: "open" })).json();
  const revision = account.book.revision;
  const update = { action: "prices", data: initialPrices, revision };
  expect(
    (await post({ ...update, data: { ...initialPrices, VC4: "-5" } })).status(),
  ).toBe(400);
  expect((await post(update)).status()).toBe(200);
  expect((await post(update)).status()).toBe(409);
  expect(
    (
      await post({ ...product, data: { ...product.data, currency: "EUR" } })
    ).status(),
  ).toBe(400);
  expect((await post(product)).status()).toBe(200);
  const adminDraft = (
    await (
      await post({ action: "draft", data: { ...blank, project: "Özel" } })
    ).json()
  ).drafts[0];
  const pdf = {
    action: "pdf",
    id: adminDraft.id,
    updated: adminDraft.updated,
    revision: revision + 1,
  };
  expect((await post({ ...pdf, updated: 0 })).status()).toBe(409);
  expect((await post(pdf)).headers()["content-type"]).toBe("application/pdf");
  expect((await post(product)).status()).toBe(409);
  await post({ action: "logout" });
  expect((await post(product)).status()).toBe(401);
  const sales = await (
    await post({ action: "login", role: "satis", password: "test-sales" })
  ).json();
  expect(sales).not.toHaveProperty("book");
  expect((await post(pdf)).status()).toBe(404);
  expect(
    (
      await post({
        action: "prices",
        revision: 0,
        data: initialPrices,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await post({
        action: "draft",
        data: {
          ...blank,
          extras: [{ label: "deneme", value: "1", currency: "USD" }],
        },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await post({
        action: "draft",
        data: { ...blank, controller: "VX400 Pro" },
      })
    ).status(),
  ).toBe(400);
  expect(sales.products[0].code).toBe("DEMO");
  expect(sales.products[0]).not.toHaveProperty("cost");
  expect((await post(product)).status()).toBe(403);
  expect((await post({ action: "switch", role: "admin" })).status()).toBe(403);
});
test("Dış mekân, cm dönüşümü, geçersiz ölçü ve tam yerleşim", async ({
  page: p,
}) => {
  await enter(p);
  await p.getByPlaceholder("Firma veya müşteri adı").fill("DEMO müşteri");
  await p.getByPlaceholder("Proje adını girin").fill("DEMO dış mekân");
  await button(p, "Devam et").click();
  await p.getByText("Dış mekân", { exact: true }).first().click();
  await button(p, "Devam et").click();
  await button(p, "4 mm").click();
  await button(p, "Devam et").click();
  await button(p, "cm").click();
  await p.getByLabel("Genişlik (cm)").fill("0");
  await p.getByLabel("Yükseklik (cm)").fill("192");
  await button(p, "Yerleşimleri hesapla").click();
  await expect(p.locator("form").getByRole("alert")).toContainText(
    "Geçerli bir genişlik",
  );
  await p.getByLabel("Genişlik (cm)").fill("384");
  await button(p, "Yerleşimleri hesapla").click();
  await expect(p.locator(".option")).toHaveCount(1);
  await expect(p.locator(".option")).toContainText("Tam ölçü");
  await expect(p.locator(".option")).toContainText("8 adet");
  await expect(p.locator(".option")).toContainText("960 × 480 px");
});
test("Yönetici girişi ve çıkışı", async ({ page: p }) => {
  await p.goto("http://127.0.0.1:3121");
  await p.getByLabel("Kullanıcı adı").fill("admin");
  await p.getByLabel("Parola").fill("test-admin");
  await button(p, "Giriş yap").click();
  await p.getByRole("button", { name: /admin · Yönetici/ }).click();
  await button(p, "Çıkış yap").click();
  await expect(button(p, "Giriş yap")).toBeVisible();
});

test("Gömülü demo açılır, kayıt korunur ve parolalı ekran korumalı kalır", async ({
  page,
  request,
}) => {
  const login = await request.get("http://127.0.0.1:3121/");
  expect(login.headers()["x-frame-options"]).toBe("SAMEORIGIN");
  expect(login.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'self'",
  );
  await page.goto("http://127.0.0.1:3121/");
  const embed = () =>
    page.setContent(
      '<iframe src="http://localhost:3120/" width="1024" height="700"></iframe>',
    );
  await embed();
  const app = page.frameLocator("iframe");
  await app.getByLabel("Kullanıcı adı").fill("admin");
  await app.getByLabel("Parola").fill("test-admin");
  await app.getByRole("button", { name: "Giriş yap" }).click();
  await app.getByRole("button", { name: "Yeni proje oluştur" }).click();
  await expect(app.getByText("Müşteri bilgileri")).toBeVisible();
  await app
    .getByPlaceholder("Proje adını girin")
    .fill("DEMO önizleme kontrolü");
  await app.getByRole("button", { name: "Projeyi kaydet" }).click();
  await expect(app.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await embed();
  await app.getByRole("button", { name: "Projeler", exact: true }).click();
  await expect(app.getByText("DEMO önizleme kontrolü")).toBeVisible();
});

test("NovaStar, şase, ayrı m² fiyatları, giderler ve sunucu toplamı", async ({
  page: p,
}) => {
  test.setTimeout(45000);
  await enter(p);
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,25 mm").click();
  await measure(p);
  await p.getByLabel("Ürün filtresi").selectOption({ label: "LDI P1.25" });
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await expect(p.locator(".moduleChoice").first()).toContainText("VX1000 Pro");
  await p.getByLabel("Giriş sinyali").selectOption("hd");
  await p.getByLabel("Çıkış profili").selectOption("standard");
  await expect(p.locator(".moduleChoice")).toHaveCount(3);
  await p.getByRole("button", { name: /VX1000 Pro/ }).click();
  await expect(p.locator(".portGrid > div")).toHaveCount(7);
  await expect(p.locator(".wiring span")).toHaveCount(20);
  expect(
    (await p.locator(".wiring span").allTextContents()).slice(5, 10),
  ).toEqual(["P4", "P3", "P3", "P3", "P2"]);
  await p.screenshot({ path: "test-results/nova.png", fullPage: true });
  await button(p, "Devam et").click();
  await expect(p.locator(".moduleChoice")).toHaveCount(3);
  await p.getByRole("button", { name: /Zeminden tavana askılı şase/ }).click();
  await button(p, "Devam et").click();
  await expect(p.locator(".costLine").first()).toContainText("1.300,00 USD");
  await expect(p.locator(".costLine").last()).toContainText("700,00 USD");
  await p.screenshot({ path: "test-results/installation.png", fullPage: true });
  await button(p, "Devam et").click();
  await button(p, "Gider ekle").click();
  await p.getByLabel("Gider açıklaması").fill("DEMO harcama");
  await p.getByLabel("Gider 1 tutarı").fill("7,50");
  await expect(p.getByLabel("Gider 1 para birimi")).toHaveCount(0);
  await expect(p.locator(".calcBox")).toContainText("4.257,50 USD");
  await expect(p.locator(".calcBox")).toContainText("5.109,00 USD");
  await button(p, "Gider ekle").click();
  await button(p, "Gider 2 sil").click();
  await button(p, "Projeyi kaydet").first().click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await p.reload();
  await button(p, "Projeler").click();
  await expect(p.locator(".projectRow").first()).toContainText("5.109,00 USD");
  await p.locator(".projectRow").filter({ hasText: "5.109,00 USD" }).click();
  await expect(p.locator(".preview")).toContainText("VX1000 Pro");
  await expect(p.locator(".preview")).toContainText("DEMO harcama");
  await expect(p.locator(".preview")).toContainText("Kısmi toplam");
  await button(p, "Düzenle").click();
  await expect(p.locator(".summary")).toContainText(
    "Zeminden tavana askılı şase",
  );
  await p.getByRole("button", { name: /Kullanım alanı/ }).click();
  await p.getByText("Dış mekân", { exact: true }).first().click();
  await button(p, "Devam et").click();
  await button(p, "4 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await expect(p.locator(".summary")).not.toContainText("VX1000 Pro");
  await button(p, "Devam et").click();
  await expect(p.locator(".moduleChoice")).toHaveCount(4);
  await expect(p.locator(".moduleChoice[aria-pressed=true]")).toHaveCount(0);
  await p.getByRole("button", { name: /Totem kabini ile birlikte/ }).click();
  await p.screenshot({
    path: "test-results/frame-selection.png",
    fullPage: true,
  });
  await button(p, "Devam et").click();
  await expect(p.locator(".costLine").last()).toContainText("1.400,00 USD");
  await button(p, "Devam et").click();
  await expect(p.locator(".calcBox")).toContainText("5.049,00 USD");
});

test("Mobilde yeni adımlar ve teknik veri eksikliği", async ({ page: p }) => {
  await p.setViewportSize({ width: 375, height: 812 });
  await enter(p);
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,25 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await p.getByLabel("Giriş sinyali").selectOption("hd");
  await p.getByLabel("Çıkış profili").selectOption("special");
  await expect(p.locator(".moduleChoice")).toHaveCount(0);
  await p.getByLabel("Çıkış profili").selectOption("standard");
  for (const name of ["nova", "frame", "install", "extras"]) {
    if (name === "extras") await button(p, "Gider ekle").click();
    await p.screenshot({
      path: "test-results/mobile-" + name + ".png",
      fullPage: true,
    });
    expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
    if (name !== "extras") await button(p, "Devam et").click();
  }
});
test("Fiyatlar, kalıcı değişiklik, örnek maliyet ve ekipman", async ({
  page: p,
}) => {
  test.setTimeout(50000);
  await enter(p);
  await button(p, "Fiyatlar").click();
  const field = p.getByLabel("LDO P7.8 USD / m²");
  await expect(field).toHaveValue("");
  await p.screenshot({ path: "test-results/prices.png", fullPage: true });
  await field.fill("1555");
  await button(p, "Fiyatları kaydet").click();
  await expect(p.getByText("Birim fiyatlar kaydedildi.")).toBeVisible();
  await p.reload();
  await button(p, "Fiyatlar").click();
  await expect(field).toHaveValue("1555");
  await field.fill("");
  await button(p, "Fiyatları kaydet").click();
  await expect(p.getByText("Birim fiyatlar kaydedildi.")).toBeVisible();
  await button(p, "Kontrolcüler").click();
  await expect(p.getByLabel("TU20 Pro USD / adet")).toHaveValue("115");
  await button(p, "Şase ve işçilik").click();
  await expect(p.getByLabel("Totem kabini ile birlikte işçilik")).toHaveValue(
    "250",
  );
  await p.setViewportSize({ width: 375, height: 820 });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.screenshot({
    path: "test-results/mobile-prices.png",
    fullPage: true,
  });
  await button(p, "Sihirbaz").click();
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,86 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await p.getByLabel("Giriş sinyali").selectOption("hd");
  await p.getByLabel("Çıkış profili").selectOption("standard");
  await expect(p.locator(".moduleChoice").first()).toContainText("TU20 Pro");
  await p.locator(".moreModels summary").click();
  await p.getByRole("button", { name: /VX400 Pro/ }).click();
  await button(p, "Devam et").click();
  await p.getByRole("button", { name: /Duvar montajı için şase/ }).click();
  await button(p, "Devam et").click();
  await button(p, "Devam et").click();
  await p.getByLabel("Ekipman ekle").selectOption("NS060-5A");
  await p.getByLabel("NS060-5A adet").fill("2");
  await expect(p.locator(".calcBox")).toContainText("11.971,20 USD");
  await p.screenshot({ path: "test-results/priced-draft.png", fullPage: true });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await button(p, "Projeyi kaydet").first().click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await button(p, "Projeler").click();
  await expect(p.locator(".projectRow").first()).toContainText("14.365,44 USD");
  await p.locator(".projectRow").first().click();
  for (const price of ["11.971,20 USD", "2.394,24 USD", "14.365,44 USD"])
    await expect(p.locator(".calcBox")).toContainText(price);
  await expect(p.locator(".preview")).toContainText("NS060-5A × 2");
  for (const term of ["HDMI 2.0", "USB oynatma", "799 W", "2.458 W"])
    await expect(p.locator(".preview")).toContainText(term);
  const downloaded = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  const file = await downloaded;
  await file.saveAs("test-results/admin.pdf");
  expect(file.suggestedFilename()).toMatch(/^Cletech-.+pdf$/);
  await button(p, "Karanlık moda geç").click();
  await p.screenshot({ path: "test-results/dark-mobile.png", fullPage: true });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.setViewportSize({ width: 1350, height: 950 });
  await p.screenshot({ path: "test-results/dark.png", fullPage: true });
  await p.reload();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await p.screenshot({ path: "test-results/dark-main.png", fullPage: true });
  await button(p, "Açık moda geç").click();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "light");
});

test("Satış hesabı kayıttan hemen sonra teknik PDF alır ve düzenlemeden önizler", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByLabel("Kullanıcı adı").fill("satis");
  await p.getByLabel("Parola").fill("test-sales");
  await button(p, "Giriş yap").click();
  await button(p, "Yeni proje oluştur").click();
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,86 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Projeyi kaydet").first().click();
  const download = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await download).saveAs("test-results/sales.pdf");
  await button(p, "Önizle").click();
  await expect(p.locator(".preview")).not.toContainText("USD");
  await expect(p.locator(".steps")).toHaveCount(0);
  await button(p, "Düzenle").click();
  await p.locator(".option").last().click();
  await expect(button(p, "PDF indir")).toHaveCount(0);
});

test("Küçük ekranda ekonomik model, giriş filtresi ve kayıtlı TB kontrolcüsü", async ({
  page: p,
}) => {
  await enter(p);
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "2,5 mm").click();
  await button(p, "Devam et").click();
  await p.getByLabel("Genişlik (mm)").fill("1920");
  await p.getByLabel("Yükseklik (mm)").fill("480");
  await button(p, "Yerleşimleri hesapla").click();
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  const first = p.locator(".moduleChoice").first();
  await expect(first).toContainText("TU20 Pro");
  await expect(first).toContainText("115,00 USD");
  await expect(p.locator(".moduleChoice:visible")).toHaveCount(1);
  await expect(p.locator("form")).toContainText("15 model incelendi");
  await p.screenshot({
    path: "test-results/recommendation.png",
    fullPage: true,
  });
  await p.getByLabel("Giriş sinyali").selectOption("dp");
  await expect(p.locator(".tag")).toHaveCount(0);
  await p.getByLabel("Giriş sinyali").selectOption("dvi");
  await expect(first).toContainText("MCTRL300");
  await p.getByLabel("Giriş sinyali").selectOption("taurus");
  await expect(first).toContainText("TB10 Plus");
  await first.click();
  await button(p, "Devam et").click();
  await p.getByRole("button", { name: /Zeminden tavana askılı şase/ }).click();
  await button(p, "Devam et").click();
  await expect(p.locator(".costLine").first()).toContainText("200,00 USD");
  await expect(p.locator(".costLine").last()).toContainText("100,00 USD");
  await button(p, "Devam et").click();
  await expect(p.locator(".calcBox")).toContainText("1.553,33 USD");
  await button(p, "Projeyi kaydet").first().click();
  await button(p, "Önizle").first().click();
  await expect(p.locator(".preview")).toContainText("TB10 Plus");
  await expect(p.locator(".preview")).toContainText("HDMI girişi yok");
  await expect(p.locator(".preview")).toContainText("Dahili medya oynatıcı");
  await expect(p.locator(".calcBox")).toContainText("1.553,33 USD");
  const pdf = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await pdf).saveAs("test-results/small.pdf");
});

test("Dikey LDO için 9:16 kılavuzları, güç seçenekleri ve koruma sınıfı", async ({
  page: p,
}) => {
  await enter(p);
  await p.getByPlaceholder("Firma veya müşteri adı").fill("DEMO müşteri");
  await p.getByPlaceholder("Proje adını girin").fill("Dikey dış mekân");
  await button(p, "Devam et").click();
  await p.getByText("Dış mekân", { exact: true }).first().click();
  await button(p, "Devam et").click();
  await button(p, "Katalog referansları").click();
  await button(p, "3,906 mm").click();
  await button(p, "Devam et").click();
  await p.getByLabel("Genişlik (mm)").fill("2000");
  await p.getByLabel("Yükseklik (mm)").fill("3000");
  await button(p, "Yerleşimleri hesapla").click();
  await p.locator(".option").first().click();
  await expect(p.locator(".measured")).toContainText("9:16");
  await expect(p.locator('[data-guide="width"]')).toHaveAttribute(
    "stroke-dasharray",
    "7 5",
  );
  await expect(p.locator('[data-guide="height"]')).toHaveAttribute(
    "stroke",
    "#ffdc41",
  );
  await expect(p.locator(".readings")).toContainText("960 / 1.020 W");
  await expect(p.locator(".readings")).toContainText("IP66 (modül)");
  await p.setViewportSize({ width: 375, height: 820 });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.locator(".summary").screenshot({ path: "test-results/portrait.png" });
  await button(p, "Projeyi kaydet").first().click();
  await button(p, "Önizle").click();
  await expect(p.locator(".preview")).toContainText("177 kg");
  const pdf = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await pdf).saveAs("test-results/portrait.pdf");
});
test("Katalog kartı yönetici tarafından tamamlanabilir, teknik değişiklik yeniden onay ister", async ({
  page: p,
}) => {
  await enter(p);
  await button(p, "Ürünler").click();
  await button(p, "Katalog referansları").click();
  await p
    .locator("tr")
    .filter({ hasText: "LDI P1.86" })
    .getByRole("button", { name: "Ekle" })
    .click();
  await p.getByLabel("Ürün kodu").fill("TEST-LDI-186");
  await expect(p.getByLabel("Parlaklık (nit)")).toHaveValue("800");
  await expect(p.getByLabel("IP sınıfı")).toHaveValue("");
  const check = p.getByRole("checkbox");
  await check.check();
  await p.getByLabel("IP sınıfı").fill("TEST");
  await expect(check).not.toBeChecked();
  await check.check();
  await button(p, "Ürünü kaydet").click();
  await p
    .locator("tr")
    .filter({ hasText: "TEST-LDI-186" })
    .getByRole("button", { name: "Düzenle" })
    .click();
  await expect(check).toBeChecked();
});

test("Ana sayfa, son beş proje, tüm kayıtlar ve proje arama", async ({
  page: p,
}) => {
  test.setTimeout(50000);
  await p.goto("/");
  await p.getByLabel("Kullanıcı adı").fill("admin");
  await p.getByLabel("Parola").fill("test-admin");
  await button(p, "Giriş yap").click();
  await expect(p.getByRole("heading", { name: "Proje merkezi" })).toBeVisible();
  // Seed only the isolated in-memory Playwright server, independently of other tests.
  const samples = ["Fuaye", "Sahne", "Konferans salonu", "Vitrin"];
  const product = references.find((x) => x.code === "LDI P1.86")!;
  for (let i = 0; i < 20; i++) {
    const width = 640 * (2 + (i % 5));
    const height = 480 * (2 + (i % 4));
    const response = await p.request.post("/api", {
      headers: { "X-Cletech": "1" },
      data: {
        action: "draft",
        data: {
          ...blank,
          customer: "Örnek firma " + (i + 1),
          project: samples[i % 4] + " ekranı " + (i + 1),
          area: "indoor",
          width: String(width),
          height: String(height),
          reference: true,
          choice: layoutKey(product, layouts(width, height, product)[0]),
        },
      },
    });
    expect(response.ok()).toBe(true);
  }
  const logo = p.locator("header .wordmark");
  await expect(logo).toHaveJSProperty("complete", true);
  expect(
    await logo.evaluate((e: HTMLImageElement) => e.naturalWidth),
  ).toBeGreaterThan(0);
  await button(p, "Yeni proje oluştur").click();
  await p.getByPlaceholder("Firma veya müşteri adı").fill("Işık A.Ş.");
  await p.getByPlaceholder("Proje adını girin").fill("Şehir Meydanı");
  await p.getByLabel("Yetkili kişi").fill("Çağrı Ünlü");
  await p.getByLabel("Telefon").fill("+90 (532) 555 30 70");
  await p.getByPlaceholder("Şehir, ilçe").fill("Üsküdar");
  await p.locator("textarea").fill("Vardiya değişiminde");
  await button(p, "Ana sayfa").click();
  await button(p, "Kaydedilmemiş projeye devam et").click();
  await expect(p.getByLabel("Yetkili kişi")).toHaveValue("Çağrı Ünlü");
  await button(p, "Projeyi kaydet").click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await button(p, "Cletech ana sayfası").click();
  const rows = p.locator(".projectRow");
  await expect(rows.first()).toContainText("Şehir Meydanı");
  await expect(rows).toHaveCount(5);
  for (const width of [1440, 1024, 825, 768, 390, 350]) {
    await p.setViewportSize({ width, height: 920 });
    await p.evaluate(() => document.fonts.ready);
    expect(
      await p.evaluate(() => document.body.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if ([1440, 390].includes(width))
      await p.screenshot({
        path: "test-results/home-" + width + ".png",
        fullPage: true,
      });
  }
  await button(p, "Tüm projeleri gör").click();
  await expect(rows).toHaveCount(20);
  await button(p, "Daha fazla göster").click();
  await expect(rows.nth(20)).toBeVisible();
  await button(p, "Ana sayfa").click();
  await button(p, "Proje ara").click();
  const search = p.getByRole("textbox", { name: "Proje ara" });
  await expect(search).toBeFocused();
  for (const q of [
    "05325553070",
    "isik sehir",
    "Çağrı",
    "Üsküdar",
    "vardiya",
  ]) {
    await search.fill(q);
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Şehir Meydanı");
  }
  await rows.first().click();
  await expect(p.locator(".preview")).toContainText("Çağrı Ünlü");
  await button(p, "Projelere dön").click();
  await expect(search).toHaveValue("vardiya");
  await search.fill("olmayan-deneme-cc500");
  await expect(p.getByText("Eşleşen proje bulunamadı")).toBeVisible();
  await button(p, "Aramayı temizle").click();
  await expect(search).toHaveValue("");
  await button(p, "Ana sayfa").click();
  await rows.first().click();
  await button(p, "Ana sayfaya dön").click();
  await button(p, "Yeni proje oluştur").click();
  await expect(p.getByPlaceholder("Proje adını girin")).toHaveValue("");
  await p.locator(".user > button").first().click();
  await button(p, "Çıkış yap").click();
  await p.getByLabel("Kullanıcı adı").fill("satis");
  await p.getByLabel("Parola").fill("test-sales");
  await button(p, "Giriş yap").click();
  await button(p, "Proje ara").click();
  await search.fill("05325553070");
  await expect(rows).toHaveCount(0);
  await expect(p.locator(".projectAmount")).toHaveCount(0);
});

test("Kayıt sırasında HTML veya boş yanıt gelirse proje korunur, kayıp onay çift kayıt oluşturmaz", async ({
  page: p,
}) => {
  await enter(p);
  const name = "Kayıt dayanıklılığı";
  const field = p.getByPlaceholder("Proje adını girin");
  await field.fill(name);
  let attempts = 0;
  await p.route("**/api", async (route) => {
    if (route.request().postDataJSON().action !== "draft")
      return route.continue();
    attempts++;
    if (attempts === 1)
      return route.fulfill({
        status: 502,
        contentType: "text/html",
        body: "<html>Bad gateway</html>",
      });
    if (attempts === 2)
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: "",
      });
    if (attempts === 3) {
      const response = await route.fetch();
      expect(response.ok()).toBeTruthy();
      return route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html>proxy</html>",
      });
    }
    return route.continue();
  });
  await button(p, "Projeyi kaydet").click();
  await expect(p.locator(".toast.error")).toContainText("Kayıt doğrulanamadı");
  await expect(field).toHaveValue(name);
  await expect(p.getByText("Kaydedilmedi", { exact: true })).toBeVisible();
  await button(p, "Projeyi kaydet").click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  expect(attempts).toBe(4);
  await button(p, "Projeler").click();
  await expect(p.locator(".projectRow").filter({ hasText: name })).toHaveCount(
    1,
  );
});

test("Oturum dolarsa aynı hesapla girişten sonra projeye devam edilir", async ({
  page: p,
}) => {
  await enter(p);
  const field = p.getByPlaceholder("Proje adını girin");
  await field.fill("Süresi dolan oturum");
  await p.context().clearCookies();
  await button(p, "Projeyi kaydet").click();
  await expect(p.getByText(/Oturumunuz sona erdi/)).toBeVisible();
  await p.getByLabel("Kullanıcı adı").fill("admin");
  await p.getByLabel("Parola").fill("test-admin");
  await button(p, "Giriş yap").click();
  await expect(field).toHaveValue("Süresi dolan oturum");
  await button(p, "Projeyi kaydet").click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await field.fill("Yalnızca yöneticiye ait");
  await p.context().clearCookies();
  await button(p, "Projeyi kaydet").click();
  await p.getByLabel("Kullanıcı adı").fill("satis");
  await p.getByLabel("Parola").fill("test-sales");
  await button(p, "Giriş yap").click();
  await button(p, "Yeni proje oluştur").click();
  await expect(field).toHaveValue("");
});

test("6 × 3 m dış mekan satış projesinde eski istemci, kayıp güncelleme ve aynı anda düzenleme", async ({
  request,
}) => {
  const post = (data: object) =>
    request.post("/api", { headers: { "X-Cletech": "1" }, data });
  expect(
    (
      await post({ action: "login", role: "satis", password: "test-sales" })
    ).ok(),
  ).toBeTruthy();
  const product = references.find(
    (x) => x.series === "LDO" && x.pitch === 3.906,
  )!;
  const choice = layoutKey(product, layouts(6000, 3000, product)[0]);
  const data = {
    ...blank,
    customer: "Test",
    project: "Satış saha",
    choice,
    area: "outdoor",
    width: "6000",
    height: "3000",
    reference: true,
    controller: "VX400 Pro",
    signal: "hd",
    profile: "standard",
    chassis: "wall-out",
    extras: [{ label: "Ulaşım", value: "", currency: "USD" }],
  };
  const created = await post({ action: "draft", data });
  expect(created.ok()).toBeTruthy();
  const original = (await created.json()).drafts[0];
  const edit = {
    action: "draft",
    id: original.id,
    expectedUpdated: original.updated,
    data: { ...data, notes: "Montaj" },
  };
  const saved = await post(edit);
  expect(saved.ok()).toBeTruthy();
  const first = (await saved.json()).drafts[0];
  expect(first.updated).toBeGreaterThan(original.updated);
  expect(first.data.notes).toBe("Montaj");
  const replay = await post(edit);
  expect((await replay.json()).drafts[0]).toEqual(first);
  expect((await post({ ...edit, data })).status()).toBe(409);
  expect(
    (await post({ action: "open" }).then((r) => r.json())).drafts[0],
  ).toEqual(first);
});

test("Şase yönetimi, ikon yükleme, satış yetkisi ve yeni şase ile proje", async ({
  page: p,
  request,
}) => {
  test.setTimeout(55000);
  await enter(p);
  await button(p, "Fiyatlar").click();
  await button(p, "Şase ve işçilik").click();
  await expect(p.locator(".frameEdit svg:not(.lucide)")).toHaveCount(7);
  await p.screenshot({ path: "test-results/frames-admin.png", fullPage: true });
  await button(p, "Yeni şase").click();
  const modal = p.getByRole("dialog");
  await modal.getByLabel("Şase adı").fill("Tek ayaklı totem");
  await modal.getByLabel("Kullanım alanı").selectOption("outdoor");
  await modal.getByLabel("Şase (USD / m²)").fill("125");
  await modal.getByLabel("İşçilik (USD / m²)").fill("75");
  await p.setViewportSize({ width: 375, height: 780 });
  await p.screenshot({ path: "test-results/frame-modal.png" });
  const upload = modal.getByLabel("Şase ikonu");
  await upload.setInputFiles({
    name: "yanlis.png",
    mimeType: "image/png",
    buffer: Buffer.from("not png"),
  });
  await button(p, "Şaseyi kaydet").click();
  await expect(modal.getByRole("alert")).toContainText("İkon yüklenemedi");
  await upload.setInputFiles("public/cletech.jpg");
  await expect(modal.locator("img")).toHaveJSProperty("naturalWidth", 200);
  await button(p, "Şaseyi kaydet").click();
  await expect(modal).toHaveCount(0);
  const edit = button(p, "Tek ayaklı totem şasesini düzenle");
  await expect(edit.locator("img")).toHaveJSProperty("naturalWidth", 200);
  const src = await edit.locator("img").getAttribute("src");
  expect((await request.get(src!)).status()).toBe(404);
  await edit.click();
  await expect(modal.getByLabel("Kullanım alanı")).toBeDisabled();
  await modal.getByLabel("Şase adı").fill("Tek ayaklı test totemi");
  await button(p, "Şaseyi kaydet").click();
  await expect(modal).toHaveCount(0);
  await p.getByLabel("Tek ayaklı test totemi işçilik").fill("80");
  await button(p, "Fiyatları kaydet").click();
  await expect(p.getByText("Birim fiyatlar kaydedildi.")).toBeVisible();
  await p.reload();
  await button(p, "Yeni proje oluştur").click();
  await p.getByPlaceholder("Firma veya müşteri adı").fill("Örnek firma");
  await p.getByPlaceholder("Proje adını girin").fill("Şase örneği");
  await button(p, "Devam et").click();
  await p.getByText("Dış mekân", { exact: true }).first().click();
  await button(p, "Devam et").click();
  await button(p, "Katalog referansları").click();
  await button(p, "3,906 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await p.getByLabel("Giriş sinyali").selectOption("taurus");
  await p.locator(".moduleChoice").first().click();
  await button(p, "Devam et").click();
  await expect(p.locator(".frameChoices .frameIcon")).toHaveCount(5);
  const row = p.getByRole("button", { name: /Tek ayaklı test totemi/ });
  await expect(row.locator("img")).toHaveJSProperty("naturalWidth", 200);
  await row.click();
  await expect(row).toHaveAttribute("aria-pressed", "true");
  await button(p, "Karanlık moda geç").click();
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p
    .locator(".frameChoices")
    .screenshot({ path: "test-results/frames-dark.png" });
  await p.setViewportSize({ width: 1360, height: 960 });
  await button(p, "Açık moda geç").click();
  await button(p, "Devam et").click();
  await expect(p.locator(".costLine").first()).toContainText("800,00 USD");
  await expect(p.locator(".costLine").last()).toContainText("500,00 USD");
  await button(p, "Projeyi kaydet").first().click();
  await button(p, "Önizle").first().click();
  await expect(p.locator(".preview")).toContainText("Tek ayaklı test totemi");
  await expect(p.locator(".preview")).toContainText("Dahili medya oynatıcı");
  const download = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await download).saveAs("test-results/frame.pdf");
  const post = (data: object) =>
    request.post("/api", { headers: { "X-Cletech": "1" }, data });
  const sales = await (
    await post({ action: "login", role: "satis", password: "test-sales" })
  ).json();
  expect(sales.book).toBeUndefined();
  const [code, title, icon] = sales.frames.outdoor.at(-1);
  expect(title).toBe("Tek ayaklı test totemi");
  expect((await request.get(icon)).headers()["content-type"]).toBe(
    "image/webp",
  );
  expect(
    (
      await post({
        action: "frame",
        revision: 0,
        data: { area: "outdoor", name: "Test", frame: "", labor: "" },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await post({
        action: "draft",
        data: { ...blank, area: "indoor", chassis: code },
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await post({
        action: "draft",
        data: {
          ...blank,
          area: "outdoor",
          chassis: "outdoor-0000000000000000",
        },
      })
    ).status(),
  ).toBe(400);
  const saved = await (
    await post({
      action: "draft",
      data: { ...blank, area: "outdoor", chassis: code },
    })
  ).json();
  expect(saved.drafts[0].frameName).toBe(title);
});

test("Mevcut şasenin ikonu değiştirilir ve varsayılan çizim geri yüklenir", async ({
  page: p,
}) => {
  await enter(p);
  await button(p, "Fiyatlar").click();
  await button(p, "Şase ve işçilik").click();
  const edit = button(p, "Totem kabini ile birlikte şasesini düzenle");
  await edit.click();
  await p.getByLabel("Şase ikonu").setInputFiles("public/cletech.jpg");
  await button(p, "Şaseyi kaydet").click();
  await expect(edit.locator("img")).toHaveJSProperty("naturalWidth", 200);
  await edit.click();
  await button(p, "İkonu kaldır").click();
  await button(p, "Şaseyi kaydet").click();
  await expect(edit.locator(".frameIcon svg")).toBeVisible();
  await expect(p.getByLabel("Totem kabini ile birlikte işçilik")).toHaveValue(
    "250",
  );
});

test("Katalog fiyatı, ticari ad ve ürün kartı çift yönlü güncellenir", async ({
  page: p,
}) => {
  await enter(p);
  await button(p, "Ürünler").click();
  await button(p, "Katalog referansları").click();
  const row = (code: string) => p.locator("tbody tr").filter({ hasText: code });
  const modal = p.getByRole("dialog");
  await row("LDO P3.906").locator(".rateButton").click();
  await modal.getByLabel("Birim fiyat (USD)").fill("1625,50");
  await button(p, "Kaydet").click();
  await expect(row("LDO P3.906")).toContainText("1.625,50 USD / m²");
  await row("LDC P0.78").getByRole("button", { name: "Ekle" }).click();
  await p.getByLabel("Ürün kodu").fill("DEMO-LDC-078");
  await p.getByLabel("Birim maliyet").fill("117.25");
  await p.getByLabel("Fiyat tipi").selectOption("kabinet");
  await button(p, "Ürünü kaydet").click();
  await expect(row("DEMO-LDC-078")).toContainText("117,25 USD / kabinet");
  await p.reload();
  await button(p, "Fiyatlar").click();
  await expect(p.getByLabel("LDO P3.91 USD / m²")).toHaveValue("1625,50");
  await expect(
    p.locator(".priceRow").filter({ hasText: "LDO P3.91" }),
  ).toHaveCount(1);
  const price = p.getByLabel("LDC P0.78 USD / kabinet");
  await expect(price).toHaveValue("117.25");
  await price.fill("123,50");
  await button(p, "Fiyatları kaydet").click();
  await expect(p.getByText("Birim fiyatlar kaydedildi.")).toBeVisible();
  await button(p, "Ürünler").click();
  await expect(row("DEMO-LDC-078")).toContainText("123,50 USD / kabinet");
  await button(p, "Katalog referansları").click();
  await expect(row("LDC P0.78")).toContainText("123,50 USD / kabinet");
});
test("Kontrolcü ve aksesuar ekleme, otomatik seçim, proje ve satış sınırları", async ({
  page: p,
  request,
}) => {
  test.setTimeout(50000);
  await enter(p);
  await button(p, "Fiyatlar").click();
  await button(p, "Kontrolcüler").click();
  await button(p, "Yeni kontrolcü").click();
  const modal = p.getByRole("dialog");
  await modal.getByLabel("Marka ve model").fill("Test C1");
  await modal.getByLabel("Birim fiyat").fill("50");
  await modal.getByLabel("Özellikler").fill("Test oynatıcı");
  await button(p, "Kaydet").click();
  await expect(
    p.getByRole("button", { name: "Test C1 düzenle" }),
  ).toBeVisible();
  await expect(
    p.locator(".priceRow").filter({ hasText: "Test C1" }),
  ).toContainText("Elle seçim");
  await button(p, "Test C1 düzenle").click();
  for (const [label, v] of Object.entries({
    "Toplam piksel kapasitesi": "2000000",
    "Çıkış portu sayısı": "4",
    "Azami genişlik": "2048",
    "Azami yükseklik": "2048",
    "Port başına piksel": "600000",
  }))
    await modal.getByLabel(label).fill(v);
  await modal.getByLabel("HDMI · 1920").check();
  await p.screenshot({ path: "test-results/controller-form.png" });
  await button(p, "Kaydet").click();
  await expect(
    p.locator(".priceRow").filter({ hasText: "Test C1" }),
  ).toContainText("Otomatik eşleştirme");
  await button(p, "Yeni aksesuar").click();
  await modal.getByLabel("Aksesuar adı").fill("Test modülü");
  await modal.getByLabel("Birim fiyat").fill("31,20");
  await button(p, "Kaydet").click();
  await expect(button(p, "Test modülü düzenle")).toBeVisible();
  await p.setViewportSize({ width: 375, height: 820 });
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.screenshot({
    path: "test-results/device-list-mobile.png",
    fullPage: true,
  });
  await p.setViewportSize({ width: 1280, height: 940 });
  await p.reload();
  await button(p, "Yeni proje oluştur").click();
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,86 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Kontrolcü seç").click();
  await expect(p.locator(".moduleChoice").first()).toContainText("Test C1");
  await p.locator(".moduleChoice").first().click();
  await button(p, "Devam et").click();
  await p.locator(".frameChoice").first().click();
  await button(p, "Devam et").click();
  await button(p, "Devam et").click();
  await p.getByLabel("Ekipman ekle").selectOption("Test modülü");
  await p.getByLabel("Test modülü adet").fill("2");
  await expect(
    p.locator(".costLine").filter({ hasText: "Test modülü" }),
  ).toContainText("62,40 USD");
  await button(p, "Projeyi kaydet").first().click();
  await button(p, "Önizle").first().click();
  for (const value of [
    "Test C1",
    "Test oynatıcı",
    "Test modülü × 2",
    "62,40 USD",
  ])
    await expect(p.locator(".preview")).toContainText(value);
  const pdf = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await pdf).saveAs("test-results/custom-device.pdf");
  const post = (data: object) =>
    request.post("/api", { headers: { "X-Cletech": "1" }, data });
  const sales = await (
    await post({ action: "login", role: "satis", password: "test-sales" })
  ).json();
  expect(sales).not.toHaveProperty("book");
  expect(sales.order[0]).toBe("Test C1");
  expect(
    sales.custom.find((d: { code: string }) => d.code === "Test modülü"),
  ).not.toHaveProperty("price");
  expect(
    (
      await post({
        action: "device",
        data: { code: "Test", kind: "accessory" },
        price: "1",
        edit: false,
        revision: 0,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await post({
        action: "panel",
        data: { ref: "ref-LDC-0.78", basis: "m²", price: "10" },
        revision: 0,
      })
    ).status(),
  ).toBe(403);
});

test("Kayıtlı projede CRM, birden fazla ekipman, PDF ve numara ile arama", async ({
  page: p,
}) => {
  test.setTimeout(60000);
  await enter(p);
  const quote = p.getByLabel("CRM Teklif Numarası");
  const order = p.getByLabel("CRM Sipariş Numarası");
  await expect(quote).toHaveCount(0);
  await customer(p);
  await button(p, "Katalog referansları").click();
  await button(p, "1,86 mm").click();
  await measure(p);
  await p.locator(".option").first().click();
  await button(p, "Projeyi kaydet").first().click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await button(p, "Projeler").click();
  await p.locator(".projectRow").first().click();
  await button(p, "Düzenle").click();
  await quote.fill("TKL-000741");
  await order.fill("SİP/003918");
  await p.screenshot({ path: "test-results/crm-edit.png", fullPage: true });
  await button(p, "Kontrolcü seç").click();
  await p.locator(".moduleChoice").first().click();
  await button(p, "Devam et").click();
  await p.locator(".frameChoice").first().click();
  await button(p, "Devam et").click();
  await button(p, "Devam et").click();
  const add = p.getByLabel("Ekipman ekle");
  await add.selectOption("NS060-5A");
  await button(p, "Kalem 1 artır").click();
  await add.selectOption("TB40");
  await add.selectOption("NS060-5A");
  await add.selectOption("TB60");
  await p.getByLabel("Kalem 4 modeli").selectOption("TB50");
  await button(p, "Kalem 4 sil").click();
  await expect(p.locator(".equipmentLine")).toHaveCount(3);
  await expect(p.locator(".equipmentLine").first()).toContainText("300,00 USD");
  await expect(p.locator(".summary")).toContainText("3 kalem · 4 adet");
  await p
    .locator(".equipmentItems")
    .screenshot({ path: "test-results/crm-lines.png" });
  await p.setViewportSize({ width: 375, height: 870 });
  await button(p, "Karanlık moda geç").click();
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p
    .locator(".equipmentItems")
    .screenshot({ path: "test-results/crm-dark.png" });
  await button(p, "Projeyi kaydet").first().click();
  await expect(p.getByText("Kaydedildi", { exact: true })).toBeVisible();
  await p.reload();
  await button(p, "Proje ara").click();
  const search = p.getByRole("textbox", { name: "Proje ara" });
  for (const query of ["TKL000741", "sip003918"]) {
    await search.fill(query);
    await expect(p.locator(".projectRow")).toHaveCount(1);
    await expect(p.locator(".projectRow")).toContainText("SİP/003918");
  }
  await p.locator(".projectRow").first().click();
  for (const text of [
    "TKL-000741",
    "SİP/003918",
    "NS060-5A × 2 adet",
    "TB40 × 1 adet",
    "NS060-5A × 1 adet",
  ])
    await expect(p.locator(".preview")).toContainText(text);
  const download = p.waitForEvent("download");
  await button(p, "PDF indir").click();
  await (await download).saveAs("test-results/crm.pdf");
  await button(p, "Düzenle").click();
  await expect(quote).toHaveValue("TKL-000741");
  await expect(order).toHaveValue("SİP/003918");
  expect(await p.evaluate(() => document.body.scrollWidth)).toBe(375);
  await p.getByRole("button", { name: /Müşteri ve proje/ }).click();
  await quote.fill("");
  await button(p, "Projeyi kaydet").first().click();
  await button(p, "Önizle").click();
  await expect(p.locator(".preview")).not.toContainText("TKL-000741");
  await expect(p.locator(".preview")).toContainText("SİP/003918");
});
