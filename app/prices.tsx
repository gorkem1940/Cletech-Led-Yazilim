import { DeviceDialog, type DeviceSave } from "./catalog-dialogs";
import { useState, useEffect } from "react";
import { Monitor, Network, Boxes, Save, RotateCcw, Info } from "lucide-react";
import type { FrameCatalog, FrameInput } from "../lib/installation-cost";
import { FrameIcon } from "./frame-icon";
import FrameEditor from "./frame-editor";
import { Plus, Pencil } from "lucide-react";
import {
  devices,
  listedPanels,
  schemaForPrices,
  type PriceBook,
} from "../lib/price-list";
import { models, automatic, type Device } from "../lib/controller-matching";
import { areas } from "../lib/catalog";
import { num } from "./products";
export default function PriceEditor({
  frames,
  custom,
  saveDevice,
  saveFrame,
  book,
  busy,
  save,
  onDirty,
}: {
  custom: Device[];
  saveDevice: DeviceSave;
  frames: FrameCatalog;
  saveFrame: (input: FrameInput) => Promise<void>;
  onDirty: (v: PriceBook | null) => void;
  book: PriceBook;
  busy: boolean;
  save: (data: PriceBook) => void;
}) {
  const [device, openDevice] = useState<Device>();
  const [editing, edit] = useState<{ initial: FrameInput; src?: string }>();
  const [tab, show] = useState(0);
  const [values, setValues] = useState(book.values);
  useEffect(() => {
    setValues(book.values);
  }, [book.revision]);
  function change(next: PriceBook["values"]) {
    setValues(next);
    onDirty(
      Object.keys(next).some((k) => next[k] !== book.values[k])
        ? { ...book, values: next }
        : null,
    );
  }
  const changed = Object.keys(values).filter(
    (k) => values[k] !== book.values[k],
  );
  const missing = Object.keys(values).filter((k) => !values[k]);
  const valid = schemaForPrices(frames, custom, book.values).safeParse(
    values,
  ).success;
  function field(key: string, label: string) {
    return (
      <label
        className={"priceField " + (changed.includes(key) ? "modified" : "")}
      >
        <span>
          {key.startsWith("frame.") ? "Şase · USD / m²" : "İşçilik · USD / m²"}
        </span>
        <input
          aria-label={label}
          placeholder="Fiyat eksik"
          inputMode="decimal"
          value={values[key] ?? ""}
          maxLength={12}
          onChange={(e) => change({ ...values, [key]: e.target.value })}
          aria-invalid={!/^(?:\d{1,9}(?:[.,]\d{1,2})?)?$/.test(values[key])}
        />
      </label>
    );
  }
  return (
    <>
      <div className="title">
        <div className="flex gap-3 items-center">
          <h1>Birim fiyatlar</h1>
          <span className="pill">USD</span>
        </div>
        <span className="coverage">
          {Object.keys(values).length - missing.length} fiyat · {missing.length}{" "}
          eksik
        </span>
      </div>
      <div className="card catalog priceEditor">
        <div className="tabs">
          {[Monitor, Network, Boxes].map((Icon, i) => (
            <button
              key={i}
              className={tab === i ? "active" : ""}
              onClick={() => show(i)}
            >
              <Icon />
              {["LED ekran", "Kontrolcüler", "Şase ve işçilik"][i]}
            </button>
          ))}
        </div>
        <div className="note">
          <Info />
          Kayıtlı birim fiyatlar tüm projelerde kullanılır. Boş tutarlar eksik
          sayılır. Değişiklikleri kaydettiğinizde mevcut projelerin hesabı da
          güncellenir.
        </div>
        {tab === 0 && (
          <>
            <div className="priceHead">
              <span>Seri ve ticari ad</span>
              <span>Teknik pitch</span>
              <span>Birim fiyat (USD)</span>
            </div>
            {listedPanels(book.values).map((r) => (
              <div className="priceRow" key={r.label}>
                <div>
                  <strong>{r.label}</strong>
                  <small>
                    {r.area === "indoor" ? "İç mekân" : "Dış mekân"} · USD /{" "}
                    {r.basis}
                  </small>
                </div>
                <span>{num(r.technical)} mm</span>
                {field(r.key, r.label + " USD / " + r.basis)}
              </div>
            ))}
          </>
        )}
        {tab === 1 && (
          <>
            <div className="frameHeading frameManage">
              <div>
                <h2>Kontrolcüler ve aksesuarlar</h2>
                {changed.length > 0 && (
                  <small>
                    Yeni kayıt için fiyat değişikliklerini kaydedin veya geri
                    alın.
                  </small>
                )}
              </div>
              <div className="deviceTools">
                {(["controller", "accessory"] as const).map((kind) => (
                  <button
                    key={kind}
                    disabled={busy || !!changed.length}
                    className={kind === "controller" ? "primary" : "secondary"}
                    onClick={() =>
                      openDevice({ code: "", kind, signals: [], functions: "" })
                    }
                  >
                    <Plus />
                    {kind === "controller" ? "Yeni kontrolcü" : "Yeni aksesuar"}
                  </button>
                ))}
              </div>
            </div>
            {device && (
              <DeviceDialog
                initial={device}
                prices={book.values}
                save={saveDevice}
                busy={busy}
                close={() => openDevice(undefined)}
              />
            )}
            <div className="priceHead">
              <span>Model</span>
              <span>Kullanım</span>
              <span>USD / adet</span>
            </div>
            {custom.map((d) => (
              <div className="priceRow" key={d.code}>
                <button
                  className="deviceName"
                  aria-label={d.code + " düzenle"}
                  disabled={busy || !!changed.length}
                  onClick={() => openDevice(d)}
                >
                  <strong>{d.code}</strong>
                  <Pencil />
                </button>
                <span>
                  {d.kind === "accessory"
                    ? "Aksesuar"
                    : automatic(d)
                      ? "Otomatik eşleştirme"
                      : "Kontrolcü · Elle seçim"}
                </span>
                {field(d.code, d.code + " USD / adet")}
              </div>
            ))}
            {devices.map((code) => (
              <div className="priceRow" key={code}>
                <strong>{code}</strong>
                <span>
                  {code === "NS060-5A"
                    ? "Işık sensörü"
                    : models.some((m) => m === code)
                      ? "Otomatik eşleştirme"
                      : "Teknik föy bekleniyor"}
                </span>
                {field(code, code + " USD / adet")}
              </div>
            ))}
          </>
        )}
        {tab === 2 && (
          <div className="frameHeading frameManage">
            <div>
              <h2>Şase yönetimi</h2>
              <small>
                {changed.length
                  ? "Şase eklemeden veya düzenlemeden önce fiyat değişikliklerini kaydedin ya da geri alın."
                  : "Şase adını veya ikonunu değiştirmek için kalem simgesini kullanın."}
              </small>
            </div>
            <button
              className="primary"
              disabled={busy || !!changed.length}
              onClick={() =>
                edit({
                  initial: { area: "indoor", name: "", frame: "", labor: "" },
                })
              }
            >
              <Plus />
              Yeni şase
            </button>
          </div>
        )}
        {editing && (
          <FrameEditor
            {...editing}
            close={() => edit(undefined)}
            save={saveFrame}
            busy={busy}
          />
        )}
        {tab === 2 &&
          (["indoor", "outdoor"] as const).map((area) => (
            <section key={area}>
              <div className="priceHead double">
                <span>{areas[area]}</span>
                <span>Şase · USD / m²</span>
                <span>İşçilik · USD / m²</span>
              </div>
              {frames[area].map(([code, label, src]) => (
                <div className="priceRow double" key={code}>
                  <button
                    className="frameEdit"
                    disabled={busy || !!changed.length}
                    aria-label={label + " şasesini düzenle"}
                    onClick={() =>
                      edit({
                        src,
                        initial: {
                          id: code,
                          area,
                          name: label,
                          frame: values["frame." + code],
                          labor: values["labor." + code],
                        },
                      })
                    }
                  >
                    <FrameIcon code={code} src={src} />
                    <strong>{label}</strong>
                    <Pencil />
                  </button>
                  {field("frame." + code, label + " şase")}
                  {field("labor." + code, label + " işçilik")}
                </div>
              ))}
            </section>
          ))}
        <div
          className={changed.length ? "priceActions editing" : "priceActions"}
        >
          <small>
            {!valid
              ? "En fazla iki ondalıklı, pozitif veya sıfır tutar girin."
              : changed.length
                ? changed.length + " değişiklik bekliyor"
                : "Liste güncel"}
          </small>
          <button
            className="back"
            disabled={busy || !changed.length}
            onClick={() => change(book.values)}
          >
            <RotateCcw />
            Vazgeç
          </button>
          <button
            className="primary"
            disabled={busy || !changed.length || !valid}
            onClick={() => save({ revision: book.revision, values })}
          >
            <Save />
            Fiyatları kaydet
          </button>
        </div>
      </div>
    </>
  );
}
