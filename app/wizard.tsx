import { Readings } from "./readings";
import { technicalReadings } from "../lib/technical";
import Diagram from "./diagram";
import { panelRate, usd, type Prices } from "../lib/price-list";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  MapPin,
  UserRound,
  Mail,
  Phone,
  Check,
  FolderClosed,
  Save,
  Eye,
  Download,
  Monitor,
  Sun,
  Grid2X2,
  Ruler,
  Layers3,
  Info,
  Maximize,
  ScanLine,
  ClipboardList,
  ChevronRight,
  Network,
  HardHat,
  ReceiptText,
  Boxes,
  FileText,
  ShoppingBag,
} from "lucide-react";
import { areas, type PublicProduct } from "../lib/catalog";
import { type Draft, millimetres } from "../lib/draft";
import { references } from "../lib/reference";
import { layouts, type Layout } from "../lib/cabinet-layout";
import { num, size, source } from "./products";

const steps = [
  "Müşteri ve proje",
  "Kullanım alanı",
  "Piksel aralığı",
  "Ekran ölçüleri",
];
const pair = (x: number, y: number) => num(x) + " × " + num(y);
const diff = (n: number) => (n > 0 ? "+" : "") + num(n);
const pixels = (l: Layout) =>
  l.resolution
    ? pair(l.resolution.width, l.resolution.height) + " px"
    : "Veri eksik";
import { layoutKey as key } from "../lib/selection";
import { Nova, Frame, Installation, Expenses } from "./configuration";
import {
  type FrameCatalog,
  frameLabel,
  installCost,
  formatMoney,
} from "../lib/installation-cost";
const more = ["Kontrolcü", "Şase", "Montaj", "Diğer giderler"];
import type { ModelCode, Device } from "../lib/controller-matching";
type Props = {
  custom: Device[];
  frames: FrameCatalog;
  order: ModelCode[];
  d: Draft;
  step: number;
  update: (patch: Partial<Draft>) => void;
  go: (step: number) => void;
  admin: boolean;
  products: PublicProduct[];
  save: () => void;
  busy: boolean;
  existing: boolean;
  saved: boolean;
  preview: () => void;
  download: () => void;
  openProducts: () => void;
  prices?: Prices;
  openPrices: () => void;
};
export default function Wizard({
  custom,
  frames,
  order,
  d,
  step,
  update,
  go,
  admin,
  products,
  save,
  busy,
  saved,
  existing,
  preview,
  download,
  openProducts,
  prices,
  openPrices,
}: Props) {
  const [message, warn] = useState("");

  const frame = frameLabel(frames, d);
  const [filter, limit] = useState("");
  const w = millimetres(d.width, d.unit),
    h = millimetres(d.height, d.unit);
  const list = (d.reference ? references : products).filter(
    (p) => p.active && p.area === d.area,
  );
  const pitches = Array.from(
    new Set(list.flatMap((p) => (p.pitch ? [p.pitch] : []))),
  ).sort((a, b) => a - b);
  const matches = list.filter((p) => !d.pitch || d.pitch === p.pitch);
  const results =
    (step >= 4 || d.choice) && w && h
      ? matches.map((p) => {
          try {
            return {
              p,
              items: layouts(w, h, p),
              error: "Kabinet ölçüsü eksik",
            };
          } catch {
            return { p, items: [], error: "Hesaplama sınırı aşıldı" };
          }
        })
      : [];
  const chosen = results
    .flatMap(({ p, items }) => items.map((l) => ({ p, l })))
    .find(({ p, l }) => key(p, l) === d.choice);
  const rate = prices && d.chassis ? prices["labor." + d.chassis] : undefined;
  const frameCost =
    prices && d.chassis && chosen
      ? installCost(chosen.l, prices["frame." + d.chassis])
      : null;
  const installation = chosen && rate ? installCost(chosen.l, rate) : null;
  function saveDraft() {
    save();
  }
  function edit(patch: Partial<Draft>) {
    warn("");
    if (patch.choice !== undefined && patch.choice !== d.choice)
      patch.controller = "";
    if (patch.area && patch.area !== d.area) patch.chassis = "";
    update(patch);
  }
  function next(target: number) {
    warn("");
    limit("");
    if (target > step) {
      if (!d.customer.trim() || !d.project.trim())
        return warn("Müşteri ve proje adını girin.");
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
        return warn("Geçerli bir e-posta adresi girin.");
      if (target >= 2 && !d.area) return warn("Kullanım alanını seçin.");
      if (target >= 3 && !matches.length)
        return warn(
          "Bu seçim için ürün yok. Katalog referanslarını inceleyin veya ürün ekleyin.",
        );
      if (target >= 5 && !chosen)
        return warn("Devam etmek için bir kabinet dizilimi seçin.");
      if (target >= 4 && (!w || !h))
        return warn(
          "Geçerli bir genişlik ve yükseklik girin. Ölçüler 0’dan büyük ve en fazla 1.000.000 mm olmalı.",
        );
    }
    if (target === 5 && !d.profile && !d.signal && !d.controller)
      edit({ signal: "auto", profile: "standard" });
    go(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function field(
    k:
      | "customer"
      | "contact"
      | "phone"
      | "email"
      | "project"
      | "location"
      | "crmQuoteNumber"
      | "crmOrderNumber",
    name: string,
    hint: string,
    Icon: typeof Mail,
    required = false,
  ) {
    return (
      <label>
        {name}
        {required && <b> *</b>}
        <span className="input">
          <Icon />
          <input
            required={required}
            placeholder={hint}
            maxLength={k.startsWith("crm") ? 100 : 160}
            type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
            value={d[k]}
            onChange={(e) => edit({ [k]: e.target.value })}
          />
        </span>
      </label>
    );
  }
  return (
    <>
      <div className={saved ? "title savedTitle" : "title"}>
        <div className="flex gap-3 items-center">
          <h1>
            {step >= 5
              ? more[step - 5]
              : step === 4
                ? "Kabinet yerleşimi"
                : existing
                  ? "Proje düzenle"
                  : "Yeni proje"}
          </h1>
          <span className="pill">
            <i />
            {saved ? "Kaydedildi" : "Kaydedilmedi"}
          </span>
        </div>
        <div className="tools">
          {saved && (
            <>
              <button className="secondary" type="button" onClick={preview}>
                <Eye />
                Önizle
              </button>
              <button
                type="button"
                className="primary"
                onClick={download}
                disabled={busy}
              >
                <Download />
                PDF indir
              </button>
            </>
          )}
          <button
            type="button"
            className="secondary"
            onClick={saveDraft}
            disabled={busy}
          >
            <Save />
            Projeyi kaydet
          </button>
        </div>
      </div>
      <nav
        className={step === 4 ? "steps card withLayout" : "steps card"}
        aria-label="Proje adımları"
      >
        {(step >= 5 ? more : step === 4 ? [...steps, "Yerleşim"] : steps).map(
          (name, index) => {
            const i = step >= 5 ? index + 5 : index;
            return (
              <button
                type="button"
                className={i === step ? "current" : i < step ? "done" : ""}
                aria-current={i === step ? "step" : undefined}
                key={name}
                onClick={() => next(i)}
                disabled={i > step + 1}
              >
                <span>{i < step ? <Check /> : i + 1}</span>
                {name}
              </button>
            );
          },
        )}
      </nav>
      {existing && (step === 0 || step === 4) && (
        <section className="card crmBar" aria-label="CRM bilgileri">
          <div>
            <h2>CRM bilgileri</h2>
            <small>İsteğe bağlı</small>
          </div>
          {field(
            "crmQuoteNumber",
            "CRM Teklif Numarası",
            "Teklif numarası",
            FileText,
          )}
          {field(
            "crmOrderNumber",
            "CRM Sipariş Numarası",
            "Sipariş numarası",
            ShoppingBag,
          )}
        </section>
      )}
      <div className="workspace">
        <form
          className="form card"
          onSubmit={(e) => {
            e.preventDefault();
            if (step < 8) next(step + 1);
            else saveDraft();
          }}
        >
          {step >= 5 && (
            <button
              type="button"
              className="link returnLayout"
              onClick={() => next(4)}
            >
              <ArrowLeft />
              Kabinet yerleşimine dön
            </button>
          )}
          {step >= 5 && !chosen && (
            <p role="alert">
              Ürün veya ölçü değişti. Yeniden bir dizilim seçin.
            </p>
          )}
          {step === 0 && (
            <>
              <h2>
                <Building2 />
                Müşteri bilgileri
              </h2>
              <div className="fields">
                {field(
                  "customer",
                  "Firma / Müşteri adı",
                  "Firma veya müşteri adı",
                  Building2,
                  true,
                )}
                {field("contact", "Yetkili kişi", "Ad soyad", UserRound)}
                {field("email", "E-posta", "ornek@firma.com", Mail)}
                {field("phone", "Telefon", "+90 (___) ___ __ __", Phone)}
              </div>
              <hr />
              <h2>
                <FolderClosed />
                Proje bilgileri
              </h2>
              <div className="fields">
                {field(
                  "project",
                  "Proje adı",
                  "Proje adını girin",
                  FolderClosed,
                  true,
                )}
                {field("location", "Proje konumu", "Şehir, ilçe", MapPin)}
                <label className="full">
                  Proje notları <span className="optional">(İsteğe bağlı)</span>
                  <textarea
                    rows={3}
                    placeholder="Proje ile ilgili ek bilgileri yazın..."
                    maxLength={2000}
                    value={d.notes}
                    onChange={(e) => edit({ notes: e.target.value })}
                  />
                </label>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <h2>
                <Layers3 />
                Kullanım alanı
              </h2>
              <p>LED ekran nerede kullanılacak?</p>
              <div className="choices">
                {(["indoor", "outdoor"] as const).map((a) => (
                  <button
                    key={a}
                    type="button"
                    aria-pressed={d.area === a}
                    className="selectCard"
                    onClick={() =>
                      edit(
                        d.area === a
                          ? {}
                          : {
                              area: a,
                              pitch: null,
                              choice: "",
                              reference: !products.some(
                                (p) => p.area === a && p.active,
                              ),
                            },
                      )
                    }
                  >
                    {a === "indoor" ? <Building2 /> : <Sun />}
                    <strong>{areas[a]}</strong>
                    {a === "indoor" ? "Indoor" : "Outdoor"}
                  </button>
                ))}
              </div>
              <div className="note">
                <Info />
                Yalnızca seçtiğiniz kullanım alanına ait ürünler
                karşılaştırılır.
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <h2>
                <Grid2X2 />
                Piksel aralığı
              </h2>
              <p>Bir pitch değeri seçin veya tüm seçenekleri karşılaştırın.</p>
              <div className="tabs">
                <button
                  type="button"
                  className={!d.reference ? "active" : ""}
                  onClick={() =>
                    edit({ reference: false, pitch: null, choice: "" })
                  }
                >
                  Kayıtlı ürünler
                </button>
                <button
                  type="button"
                  className={d.reference ? "active" : ""}
                  onClick={() =>
                    edit({ reference: true, pitch: null, choice: "" })
                  }
                >
                  Katalog referansları
                </button>
              </div>
              {d.reference && (
                <p className="note">
                  <Info />
                  Cletech katalog ölçüleriyle ön hesaplama yapılır. Bu seçim
                  stok veya satış onayı içermez.
                </p>
              )}
              {list.length ? (
                <>
                  <div className="chips">
                    {[null, ...pitches].map((v) => (
                      <button
                        type="button"
                        key={v ?? "all"}
                        aria-pressed={d.pitch === v}
                        onClick={() => edit({ pitch: v, choice: "" })}
                      >
                        {v === null ? "Tümünü karşılaştır" : num(v) + " mm"}
                      </button>
                    ))}
                  </div>
                  <details>
                    <summary>
                      {matches.length} seçenek · Teknik ölçüleri göster
                    </summary>
                    {matches.map((p) => (
                      <div className="line" key={p.id}>
                        <strong>{p.code}</strong>
                        {size(p)} {source(p)}
                      </div>
                    ))}
                  </details>
                </>
              ) : (
                <div className="empty">
                  Bu alanda aktif ürün yok.
                  <button type="button" className="link" onClick={openProducts}>
                    Ürünlere git <ChevronRight />
                  </button>
                </div>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h2>
                <Ruler />
                Ekran ölçüleri
              </h2>
              <p>İstenen ekranın toplam genişliğini ve yüksekliğini girin.</p>
              <div className="chips">
                {(["mm", "cm", "m"] as const).map((u) => (
                  <button
                    type="button"
                    key={u}
                    aria-pressed={d.unit === u}
                    onClick={() => {
                      const convert = (n: number) =>
                        n
                          ? String(
                              Number(
                                (n / { m: 1000, cm: 10, mm: 1 }[u]).toFixed(7),
                              ),
                            ).replace(".", ",")
                          : "";
                      edit({
                        unit: u,
                        width: convert(w),
                        height: convert(h),
                        choice: "",
                      });
                    }}
                  >
                    {u}
                  </button>
                ))}
              </div>
              <div className="fields">
                {(["width", "height"] as const).map((k) => (
                  <label key={k}>
                    {k === "width" ? "Genişlik" : "Yükseklik"} ({d.unit})
                    <b> *</b>
                    <input
                      required
                      inputMode="decimal"
                      maxLength={24}
                      placeholder={"Ölçü girin"}
                      value={d[k]}
                      onChange={(e) =>
                        edit({ [k]: e.target.value, choice: "" })
                      }
                    />
                  </label>
                ))}
              </div>
              <div className="note">
                <Info />
                Kabinetler tam adetle hesaplanır. Her iki eksende hedefin
                altındaki ve üstündeki en yakın ölçüler karşılaştırılır.
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <h2>
                <Grid2X2 />
                Yerleşim alternatifleri
              </h2>
              <p>
                Hedef {pair(w, h)} mm · {matches.length} seçenek. Sütun × satır
                düzenini seçin. Ölçü farkları genişlik / yükseklik sırasındadır.
              </p>
              {matches.length > 1 && (
                <select
                  aria-label="Ürün filtresi"
                  value={filter}
                  onChange={(e) => {
                    limit(e.target.value);
                    if (
                      chosen &&
                      e.target.value &&
                      chosen.p.id !== e.target.value
                    )
                      edit({ choice: "" });
                  }}
                >
                  <option value="">Tüm seçenekler</option>
                  {matches.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code}
                    </option>
                  ))}
                </select>
              )}
              {!matches.length && (
                <p>Ürün bilgisi değişmiş. Piksel aralığını yeniden seçin.</p>
              )}
              {matches.length > 0 && d.choice && !chosen && (
                <p role="alert">
                  Seçilen dizilim artık geçerli değil. Ürün bilgilerini kontrol
                  edip yeniden seçim yapın.
                </p>
              )}
              {chosen && (
                <div className="continueBar">
                  <div>
                    <strong>
                      {chosen.p.code} · {chosen.l.count} kabinet
                    </strong>
                    <small>
                      {num(chosen.l.area)} m² · {pixels(chosen.l)}
                    </small>
                  </div>
                  <button
                    type="button"
                    className="primary"
                    onClick={() => next(5)}
                  >
                    Kontrolcü seç <ArrowRight />
                  </button>
                </div>
              )}
              {results
                .filter((r) => !filter || r.p.id === filter)
                .map(({ p, items, error }) => (
                  <section className="result" key={p.id}>
                    <div className="line">
                      <strong>{p.code}</strong> {size(p)} {source(p)}
                      {prices && p.cost == null && (
                        <RateBadge p={p} prices={prices} />
                      )}
                    </div>
                    {items.length === 0 ? (
                      <p>{error}</p>
                    ) : (
                      items.map((l) => (
                        <button
                          type="button"
                          className="option"
                          key={key(p, l)}
                          aria-pressed={d.choice === key(p, l)}
                          onClick={() => edit({ choice: key(p, l) })}
                        >
                          <span>
                            <strong>{pair(l.cols, l.rows)}</strong>
                            {l.count} adet
                          </span>
                          <span>
                            <strong>{pair(l.width, l.height)} mm</strong>
                            {!l.dx && !l.dy
                              ? "Tam ölçü"
                              : diff(l.dx) + " / " + diff(l.dy) + " mm"}
                          </span>
                          <span>
                            <strong>{num(l.area)} m²</strong>
                            {pixels(l)}
                          </span>
                        </button>
                      ))
                    )}
                  </section>
                ))}
              {admin && (
                <details>
                  <summary>Hesaplama formülü</summary>
                  <p>
                    Her eksende hedef ölçü kabinet ölçüsüne bölünür. Aşağı ve
                    yukarı yuvarlanan pozitif tam sayıların kombinasyonları,
                    mutlak ölçü farklarının toplamına göre sıralanır. Adet =
                    sütun × satır. Gerçek ölçü ve çözünürlük, ilgili eksendeki
                    adet ile kabinetin mm ve px değerlerinin çarpımıdır. Alan =
                    genişlik × yükseklik / 1.000.000 (mm → m²).
                  </p>
                  {chosen && (
                    <p>
                      {num(w)} / {num(chosen.p.width)} → {chosen.l.cols} sütun,{" "}
                      {num(h)} / {num(chosen.p.height)} → {chosen.l.rows} satır.{" "}
                      {chosen.l.count} kabinet · {num(chosen.l.area)} m².
                    </p>
                  )}
                </details>
              )}
              <p className="note">
                <Info />
                Dizilimi seçtikten sonra kontrolcü, şase, montaj ve diğer
                giderler adımlarına geçebilirsiniz.
              </p>
            </>
          )}
          {step === 5 && chosen && (
            <Nova
              custom={custom}
              order={order}
              d={d}
              edit={edit}
              l={chosen.l}
              prices={prices}
            />
          )}
          {step === 6 && chosen && (
            <Frame frames={frames} d={d} edit={edit} prices={prices} />
          )}
          {step === 7 && chosen && (
            <Installation
              frames={frames}
              d={d}
              l={chosen.l}
              prices={prices}
              openPrices={openPrices}
              choose={() => next(6)}
            />
          )}
          {step === 8 && chosen && (
            <Expenses
              custom={custom}
              d={d}
              edit={edit}
              l={chosen.l}
              p={chosen.p}
              prices={prices}
            />
          )}
          {message && <p role="alert">{message}</p>}
          {step === 8 && saved && (
            <div className="savedBar">
              <button type="button" className="link" onClick={preview}>
                <Eye />
                Önizle
              </button>
              <button
                type="button"
                className="secondary"
                onClick={download}
                disabled={busy}
              >
                <Download />
                PDF indir
              </button>
            </div>
          )}
          <div className="actions">
            {step > 0 ? (
              <button
                type="button"
                className="back"
                onClick={() => next(step - 1)}
              >
                <ArrowLeft /> Geri
              </button>
            ) : (
              <span>
                <b>*</b> Zorunlu alanlar
              </span>
            )}
            <button className="primary" disabled={busy}>
              {step === 8
                ? "Projeyi kaydet"
                : step === 3
                  ? "Yerleşimleri hesapla"
                  : "Devam et"}
              {step === 8 ? <Save /> : <ArrowRight />}
            </button>
          </div>
        </form>
        <aside className="card summary">
          {chosen ? (
            <Diagram layout={chosen.l} />
          ) : (
            <div
              className="screenArt"
              role="img"
              aria-label="Temsili LED ekran görseli"
            >
              <div className="screen">
                <div />
              </div>
              <span>LED ekran önizlemesi</span>
            </div>
          )}
          <div className="summaryBody">
            <h2>
              <ClipboardList />
              Proje özeti
            </h2>
            {[
              [Building2, "Müşteri", d.customer],
              [FolderClosed, "Proje", d.project],
              [Layers3, "Kullanım alanı", d.area ? areas[d.area] : ""],
              [
                ScanLine,
                "Piksel aralığı",
                d.pitch
                  ? num(d.pitch) + " mm"
                  : chosen?.p.pitch
                    ? num(chosen.p.pitch) + " mm"
                    : chosen
                      ? "Veri eksik"
                      : step >= 3
                        ? "Tümü"
                        : "",
              ],
              [Maximize, "Hedef ölçü", w && h ? pair(w, h) + " mm" : ""],
              [Grid2X2, "Kabinet", chosen ? chosen.l.count + " adet" : ""],
              ...(chosen
                ? [
                    [Monitor, "Ürün", chosen.p.code],
                    [
                      Ruler,
                      "Gerçek ölçü",
                      pair(chosen.l.width, chosen.l.height) + " mm",
                    ],
                    [Grid2X2, "Alan", num(chosen.l.area) + " m²"],
                    [ScanLine, "Çözünürlük", pixels(chosen.l)],
                    ...(step >= 5 || d.controller
                      ? [[Network, "Kontrolcü", d.controller || "Beklemede"]]
                      : []),
                    ...(step >= 6 || frame
                      ? [[Boxes, "Şase", frame || "Seçilmedi"]]
                      : []),
                    ...(step >= 6 && prices && frameCost !== null
                      ? [[Boxes, "Şase bedeli", formatMoney(frameCost)]]
                      : []),
                    ...(step >= 7 && prices
                      ? [
                          [
                            HardHat,
                            "Montaj",
                            installation === null
                              ? "Fiyat eksik"
                              : formatMoney(installation),
                          ],
                        ]
                      : []),
                    ...(d.equipment.length
                      ? [
                          [
                            Network,
                            "Ek ekipman",
                            d.equipment.length +
                              " kalem · " +
                              d.equipment.reduce(
                                (total, row) => total + row.quantity,
                                0,
                              ) +
                              " adet",
                          ],
                        ]
                      : []),
                    ...(step >= 8 || d.extras.length
                      ? [
                          [
                            ReceiptText,
                            "Diğer giderler",
                            d.extras.length + " kalem",
                          ],
                        ]
                      : []),
                  ]
                : []),
            ].map(([Icon, label, v]) => {
              const I = Icon as typeof Mail;
              return (
                <div className="row" key={String(label)}>
                  <I />
                  {String(label)}
                  <strong>{v ? String(v) : "—"}</strong>
                </div>
              );
            })}
            {chosen && (
              <Readings rows={technicalReadings(chosen.p, chosen.l)} />
            )}
          </div>
        </aside>
      </div>
    </>
  );
}

function RateBadge({ p, prices }: { p: PublicProduct; prices: Prices }) {
  const rate = panelRate(p, prices);
  if (!rate || rate.value === undefined) return null;
  return (
    <small className="unitBadge">
      {rate.label} · {usd(rate.value)} / {rate.basis}
    </small>
  );
}
