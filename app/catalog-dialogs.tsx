import { useEffect, useRef, useState, type ReactNode } from "react";
import { Save, X } from "lucide-react";
import {
  automatic,
  deviceSchema,
  signals,
  type Signal,
  type Device,
} from "../lib/controller-matching";
import { amount } from "../lib/installation-cost";
import { panelRate, type PanelInput, type Prices } from "../lib/price-list";
import type { PublicProduct } from "../lib/catalog";

type DialogProps = { busy: boolean; close: () => void };
function CatalogDialog({
  busy,
  close,
  title,
  submit,
  children,
}: DialogProps & {
  title: string;
  submit: () => Promise<void>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className="frameModal catalogDialog card"
      ref={dialog}
      aria-labelledby="catalogDialogTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            await submit();
            close();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Kayıt yapılamadı.");
          }
        }}
      >
        <div className="frameHeading">
          <h2 id="catalogDialogTitle">{title}</h2>
          <button
            type="button"
            aria-label="Pencereyi kapat"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
        {error && <p role="alert">{error}</p>}
        <div className="frameButtons">
          <button
            type="button"
            className="back"
            disabled={busy}
            onClick={close}
          >
            Vazgeç
          </button>
          <button type="submit" className="primary" disabled={busy}>
            <Save />
            Kaydet
          </button>
        </div>
      </form>
    </dialog>
  );
}
function priceCheck(value: string) {
  if (!amount.safeParse(value).success)
    throw new Error("USD tutarını en fazla iki ondalık basamakla girin.");
}
export function PanelDialog({
  product,
  prices,
  save,
  ...props
}: DialogProps & {
  product: PublicProduct;
  prices: Prices;
  save: (input: PanelInput) => Promise<void>;
}) {
  const rate = panelRate(product, prices)!;
  const [price, setPrice] = useState(rate.value ?? "");
  const [basis, setBasis] = useState(rate.basis);
  return (
    <CatalogDialog
      {...props}
      title={product.code + " · Birim fiyat"}
      submit={async () => {
        priceCheck(price);
        await save({ ref: product.id, price, basis });
      }}
    >
      <div className="fields">
        <label>
          Birim fiyat (USD)
          <input
            inputMode="decimal"
            maxLength={12}
            value={price}
            placeholder="Fiyat eksik"
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          Fiyat tipi
          <select
            value={basis}
            onChange={(e) => setBasis(e.target.value as PanelInput["basis"])}
          >
            <option>m²</option>
            <option>kabinet</option>
          </select>
        </label>
      </div>
      <small>
        Bu fiyat, Fiyatlar → LED ekran bölümündeki {rate.label} satırına ve
        bağlı ürün kartlarına uygulanır. Boş bırakırsanız maliyet eksik görünür.
      </small>
    </CatalogDialog>
  );
}

export type DeviceSave = (
  data: Device,
  price: string,
  edit: boolean,
) => Promise<void>;
const fields = [
  ["pixels", "Toplam piksel kapasitesi"],
  ["ports", "Çıkış portu sayısı"],
  ["width", "Azami genişlik (px)"],
  ["height", "Azami yükseklik (px)"],
  ["perPort", "Port başına piksel"],
] as const;
export function DeviceDialog({
  initial,
  prices,
  save,
  ...props
}: DialogProps & { initial: Device; prices: Prices; save: DeviceSave }) {
  const editing = !!initial.code;
  const [device, setDevice] = useState(initial);
  const [price, setPrice] = useState(prices[initial.code] ?? "");
  const controller = device.kind === "controller";
  const title = controller
    ? editing
      ? "Kontrolcüyü düzenle"
      : "Yeni kontrolcü"
    : editing
      ? "Aksesuarı düzenle"
      : "Yeni aksesuar";
  return (
    <CatalogDialog
      {...props}
      title={title}
      submit={async () => {
        priceCheck(price);
        const data = deviceSchema.safeParse(device);
        if (!data.success)
          throw new Error("Model adını ve teknik değerleri kontrol edin.");
        await save(data.data, price, editing);
      }}
    >
      <div className="fields">
        <label>
          {controller ? "Marka ve model" : "Aksesuar adı"}
          <input
            required
            disabled={editing}
            value={device.code}
            maxLength={60}
            onChange={(e) => setDevice({ ...device, code: e.target.value })}
          />
        </label>
        <label>
          Birim fiyat (USD / adet)
          <input
            inputMode="decimal"
            maxLength={12}
            value={price}
            placeholder="Fiyat eksik"
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
      </div>
      <label>
        {controller ? "Özellikler" : "Açıklama"}
        <input
          maxLength={250}
          value={device.functions}
          placeholder={
            controller ? "Örn. dahili medya oynatıcı" : "İsteğe bağlı"
          }
          onChange={(e) => setDevice({ ...device, functions: e.target.value })}
        />
      </label>
      {controller ? (
        <>
          <small>
            {automatic(device)
              ? "Kapasite ve giriş bilgileri tamamlandı. Fiyatı girilen uygun modeller otomatik önerilere katılır."
              : "Teknik bilgiler eksikse model yalnızca elle seçilebilir. Otomatik öneri için tüm sınırları ve en az bir girişi belirtin."}
          </small>
          <details className="deviceDetails" open={editing || undefined}>
            <summary>Teknik bilgiler ve girişler</summary>
            <div className="fields">
              {fields.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    min={1}
                    max={key === "ports" ? 256 : 1000000000}
                    step={1}
                    value={device[key] ?? ""}
                    onChange={(e) =>
                      setDevice({
                        ...device,
                        [key]: e.target.value
                          ? Number(e.target.value)
                          : undefined,
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <fieldset>
              <legend>Desteklenen girişler</legend>
              {(Object.keys(signals) as Signal[])
                .filter((s) => s !== "auto")
                .map((s) => (
                  <label key={s}>
                    <input
                      type="checkbox"
                      checked={device.signals.includes(s)}
                      onChange={(e) =>
                        setDevice({
                          ...device,
                          signals: e.target.checked
                            ? [...device.signals, s]
                            : device.signals.filter((v) => v !== s),
                        })
                      }
                    />
                    {signals[s]}
                  </label>
                ))}
            </fieldset>
          </details>
        </>
      ) : (
        <small>
          Aksesuarı proje sihirbazında Diğer giderler → Ekipman ekle alanından
          seçebilirsiniz.
        </small>
      )}
    </CatalogDialog>
  );
}
