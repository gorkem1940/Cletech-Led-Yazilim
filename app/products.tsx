import { PanelDialog } from "./catalog-dialogs";
import {
  panelRate,
  type PanelInput,
  usd,
  type Prices,
} from "../lib/price-list";
import { useState } from "react";
import {
  ArrowLeft,
  Box,
  ExternalLink,
  Plus,
  Search,
  Pencil,
  BookOpen,
  PackageOpen,
  ChevronRight,
} from "lucide-react";
import {
  areas,
  emptyProduct,
  type Product,
  type PublicProduct,
} from "../lib/catalog";
import { references, ratings } from "../lib/reference";
export const num = (n: number | null | undefined) =>
  n == null ? "—" : n.toLocaleString("tr-TR", { maximumFractionDigits: 10 });
export function size(p: PublicProduct) {
  return p.width && p.height
    ? num(p.width) + " × " + num(p.height) + " mm"
    : "Ölçü eksik";
}
export const source = (p: PublicProduct) =>
  p.source ? (
    <a
      href={p.source}
      target="_blank"
      rel="noopener noreferrer"
      className="link"
      onClick={(e) => e.stopPropagation()}
    >
      Kaynak <ExternalLink size={13} />
    </a>
  ) : null;

type Props = {
  savePanel: (input: PanelInput) => Promise<void>;
  prices?: Prices;
  products: PublicProduct[];
  admin: boolean;
  save: (data: Product, id?: string) => Promise<void>;
  busy: boolean;
};
export default function Products({
  savePanel,
  products,
  admin,
  save,
  busy,
  prices,
}: Props) {
  const [showRef, refs] = useState(false),
    [filter, set] = useState(""),
    [query, search] = useState("");
  const [pricing, setPricing] = useState<PublicProduct>();
  function card(p: PublicProduct) {
    const rate = prices && panelRate(p, prices);
    const linked = showRef || !!p.referenceId;
    return {
      ...p,
      ...(showRef ? { id: "", code: "", referenceId: p.id } : {}),
      ...(linked && prices
        ? {
            basis: rate?.basis ?? "m²",
            cost: rate?.value ? Number(rate.value.replace(",", ".")) : null,
          }
        : {}),
    };
  }
  function costCell(p: PublicProduct) {
    if (!prices) return "—";
    const rate = panelRate(p, prices);
    const cost = rate?.value ? usd(rate.value) + " / " + rate.basis : "";
    if (showRef)
      return (
        <button
          className="rateButton"
          disabled={busy}
          onClick={() => setPricing(p)}
        >
          <Pencil />
          {cost || "Fiyat gir"}
        </button>
      );
    return p.cost != null
      ? num(p.cost) + " " + p.currency + " / " + p.basis
      : cost || "—";
  }
  const [item, edit] = useState<PublicProduct | null>(null);
  const rows = (showRef ? references : products).filter(
    (p) =>
      (!filter || filter === p.area) &&
      (p.code + " " + p.series)
        .toLocaleLowerCase("tr")
        .includes(query.trim().toLocaleLowerCase("tr")),
  );
  function open(p: PublicProduct | null) {
    edit(p);
    window.scrollTo(0, 0);
  }
  if (item) {
    const { id, ...fields } = item;
    const ref = references.find(
      (r) => r.source === item.source && r.pitch === item.pitch,
    );
    const options = ref && ratings(ref);
    const hints = options
      ? [
          ["Parlaklık", options.nits, "nit"],
          ["Ortalama güç", options.average, "W/m²"],
          ["Azami güç", options.maximum, "W/m²"],
        ].flatMap(([label, values, unit]) =>
          Array.isArray(values) && values.length > 1
            ? [label + " " + values.map(num).join(" / ") + " " + unit]
            : [],
        )
      : [];

    return (
      <Editor
        key={id}
        hints={hints}
        value={{ ...emptyProduct, ...fields }}
        admin={admin}
        id={id}
        busy={busy}
        close={() => open(null)}
        submit={async (p) => {
          const linked = references.find((r) => r.id === p.referenceId);
          if (
            linked &&
            (linked.series !== p.series ||
              linked.pitch !== p.pitch ||
              linked.area !== p.area)
          )
            p = { ...p, referenceId: undefined };
          await save(p, id || undefined);
          open(null);
          refs(false);
          set("");
          search("");
        }}
      />
    );
  }
  return (
    <>
      <div className="title">
        <h1>Ürünler</h1>
        {admin && (
          <button
            className="primary"
            onClick={() => open({ ...emptyProduct, id: "" })}
          >
            <Plus />
            Ürün ekle
          </button>
        )}
      </div>
      {pricing && prices && (
        <PanelDialog
          busy={busy}
          product={pricing}
          save={savePanel}
          prices={prices}
          close={() => setPricing(undefined)}
        />
      )}
      <div className="card catalog">
        <div className="tabs">
          <button
            className={!showRef ? "active" : ""}
            onClick={() => refs(false)}
          >
            <Box />
            Ürün listesi ({products.length})
          </button>
          <button
            className={showRef ? "active" : ""}
            onClick={() => refs(true)}
          >
            <BookOpen />
            Katalog referansları
          </button>
        </div>
        <div className="toolbar">
          <label className="search">
            <Search />
            <input
              placeholder="Kod veya seri ara"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Mekân filtresi"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">Tüm mekânlar</option>
            <option value="indoor">İç mekân</option>
            <option value="outdoor">Dış mekân</option>
          </select>
        </div>
        {showRef && (
          <p className="note">
            {admin &&
              "Birim maliyete tıklayarak fiyat listesini doğrudan güncelleyebilirsiniz. "}
            Katalog verilerini ürün kartına aktarmak ve eksik alanları
            tamamlamak için Ekle düğmesini kullanın. Birden fazla seçeneği olan
            alanları ürüne göre doldurun. L1 ve XRL kapsam dışıdır.
          </p>
        )}
        {!rows.length ? (
          <div className="empty">
            <PackageOpen />
            <h2>{query || filter ? "Ürün bulunamadı" : "Henüz ürün yok"}</h2>
            <p>
              {query || filter
                ? "Arama veya filtreyi değiştirin."
                : "Teknik ölçüleri katalogdan inceleyebilirsiniz."}
            </p>
            {!showRef && (
              <button
                className="secondary"
                onClick={() => {
                  refs(true);
                  set("");
                  search("");
                }}
              >
                Kataloğu incele <ChevronRight />
              </button>
            )}
          </div>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>{showRef ? "Referans" : "Ürün kodu"}</th>
                  <th>Mekân</th>
                  <th>Pitch</th>
                  <th>Kabinet</th>
                  <th>Çözünürlük</th>
                  {admin && <th>Birim maliyet</th>}
                  <th>{showRef ? "Veri" : "Durum"}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.code}</strong>
                      {!showRef && <small>{p.series}</small>}
                    </td>
                    <td>{areas[p.area]}</td>
                    <td>{p.pitch ? num(p.pitch) + " mm" : "—"}</td>
                    <td>{size(p)}</td>
                    <td>
                      {p.pxWidth && p.pxHeight
                        ? p.pxWidth + " × " + p.pxHeight + " px"
                        : "Eksik"}
                    </td>
                    {admin && <td>{costCell(p)}</td>}
                    <td>
                      {showRef ? source(p) : p.active ? "Aktif" : "Pasif"}
                    </td>
                    <td>
                      {(!showRef || admin) && (
                        <button className="link" onClick={() => open(card(p))}>
                          {showRef ? (
                            <>
                              <Plus />
                              Ekle
                            </>
                          ) : admin ? (
                            <>
                              <Pencil />
                              Düzenle
                            </>
                          ) : (
                            "İncele"
                          )}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
function Editor({
  hints,
  value,
  admin,
  id,
  busy,
  close,
  submit,
}: {
  hints: string[];
  value: Product;
  admin: boolean;
  id: string;
  busy: boolean;
  close: () => void;
  submit: (p: Product) => Promise<void>;
}) {
  const [p, update] = useState(value);
  function change(k: keyof Product, v: unknown) {
    update((prev) => ({
      ...prev,
      ...(["active", "cost", "basis", "technicalVerified"].includes(k)
        ? {}
        : { technicalVerified: false }),
      [k]: v,
    }));
  }
  function field(k: keyof Product, name: string, numeric = false) {
    const pixelCount = k === "pxWidth" || k === "pxHeight";
    return (
      <label>
        {name}
        {k === "code" && <b> *</b>}
        <input
          required={k === "code"}
          maxLength={k === "source" ? 1200 : 80}
          type={numeric ? "number" : k === "source" ? "url" : "text"}
          min={
            numeric ? (pixelCount ? 1 : k === "cost" ? 0 : 0.0001) : undefined
          }
          step={numeric ? (pixelCount ? 1 : "any") : undefined}
          value={String(p[k] ?? "")}
          placeholder="—"
          onChange={(e) =>
            change(
              k,
              numeric
                ? e.target.value === ""
                  ? null
                  : Number(e.target.value)
                : e.target.value,
            )
          }
        />
      </label>
    );
  }
  function select(k: keyof Product, name: string, options: string[]) {
    return (
      <label>
        {name}
        <select
          value={String(p[k] ?? "")}
          onChange={(e) => change(k, e.target.value || null)}
        >
          <option value="">Belirtilmedi</option>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <>
      <div className="title">
        <h1>{!admin ? "Ürün bilgileri" : id ? "Ürün düzenle" : "Ürün ekle"}</h1>
        <button className="secondary" onClick={close}>
          <ArrowLeft />
          Ürünler
        </button>
      </div>
      <form
        className="card form editor"
        onSubmit={(e) => {
          e.preventDefault();
          submit({ ...p, currency: p.cost === null ? null : "USD" }).catch(
            () => {},
          );
        }}
      >
        <fieldset disabled={!admin}>
          <h2>Ürün bilgileri</h2>
          <div className="fields">
            {field("code", "Ürün kodu")}
            {field("series", "Seri")}
            <label>
              Kullanım alanı
              <select
                value={p.area}
                onChange={(e) => change("area", e.target.value)}
              >
                <option value="indoor">İç mekân</option>
                <option value="outdoor">Dış mekân</option>
              </select>
            </label>
            <label>
              Durum
              <select
                value={p.active ? "1" : "0"}
                onChange={(e) => change("active", e.target.value === "1")}
              >
                <option value="1">Aktif</option>
                <option value="0">Pasif</option>
              </select>
            </label>
          </div>
          <hr />
          <h2>Kabinet özellikleri</h2>
          {hints.length > 0 && (
            <div className="note">
              Katalog seçenekleri · {hints.join(" · ")}. Bu ürün için
              doğruladığınız değerleri girin.
            </div>
          )}
          <div className="fields">
            {field("width", "Genişlik (mm)", true)}
            {field("height", "Yükseklik (mm)", true)}
            {field("pxWidth", "Yatay çözünürlük (px)", true)}
            {field("pxHeight", "Dikey çözünürlük (px)", true)}
            {field("pitch", "Piksel aralığı (mm)", true)}
            {field("weight", "Tek kabinet ağırlığı (kg)", true)}
            {field("brightness", "Parlaklık (nit)", true)}
            {field("refresh", "Yenileme hızı (Hz)", true)}
            {field("avgPower", "Ortalama güç", true)}
            {select("avgUnit", "Ortalama güç birimi", ["W/m²", "W/kabinet"])}
            {field("maxPower", "Azami güç", true)}
            {select("maxUnit", "Azami güç birimi", ["W/m²", "W/kabinet"])}
            {field("ip", "IP sınıfı")}
            {field("source", "Teknik kaynak URL’si")}
          </div>
          {admin && (
            <label className="verifySource">
              <input
                type="checkbox"
                checked={!!p.technicalVerified}
                disabled={!p.source.trim()}
                onChange={(e) => change("technicalVerified", e.target.checked)}
              />
              <span>
                Teknik bilgileri kaynaktan doğruladım. PDF’de göster.
                <small>
                  Kaynak bağlantısı gereklidir. Teknik alanları değiştirirseniz
                  yeniden doğrulayın.
                </small>
              </span>
            </label>
          )}
          {admin && (
            <>
              <hr />
              <h2>Alış maliyeti</h2>
              {value.referenceId && (
                <p className="note">
                  {value.series === p.series &&
                  value.pitch === p.pitch &&
                  value.area === p.area
                    ? "Birim maliyet, Fiyatlar → LED ekran listesindeki katalog fiyatını da günceller."
                    : "Seri, mekân veya piksel aralığı değiştiği için bu fiyat yalnızca ürün kartına kaydedilir."}
                </p>
              )}
              <div className="fields">
                {field("cost", "Birim maliyet (USD)", true)}
                {select("basis", "Fiyat tipi", ["m²", "kabinet"])}
              </div>
            </>
          )}
        </fieldset>
        <div className="actions">
          <span>Eksik değerleri boş bırakın.</span>
          {admin && (
            <button className="primary" disabled={busy}>
              Ürünü kaydet
            </button>
          )}
        </div>
      </form>
    </>
  );
}
