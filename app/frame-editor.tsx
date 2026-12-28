import { useState, useRef, useEffect } from "react";
import { Save, Upload, X } from "lucide-react";
import { FrameIcon } from "./frame-icon";
import { areas } from "../lib/catalog";
import { frameSchema, type FrameInput } from "../lib/installation-cost";

export default function FrameEditor({
  initial,
  src,
  save,
  close,
  busy,
}: {
  initial: FrameInput;
  src?: string;
  save: (input: FrameInput) => Promise<void>;
  close: () => void;
  busy: boolean;
}) {
  const [value, update] = useState(initial);
  const [message, warn] = useState("");
  const [reading, setReading] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function upload(file?: File) {
    if (!file) return;
    if (
      file.size > 2097152 ||
      !["image/png", "image/jpeg", "image/webp"].includes(file.type)
    ) {
      warn("En fazla 2 MB boyutunda PNG, JPEG veya WebP dosyası seçin.");
      return;
    }
    warn("");
    const reader = new FileReader();
    setReading(true);
    reader.onloadend = () => {
      setReading(false);
      if (typeof reader.result !== "string") return warn("Dosya okunamadı.");
      const icon = reader.result;
      update((old) => ({ ...old, icon }));
    };
    reader.readAsDataURL(file);
  }
  const icon = value.icon === undefined ? src : (value.icon ?? undefined);
  return (
    <dialog
      ref={modal}
      aria-labelledby="frameTitle"
      className="frameModal card"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          const parsed = frameSchema.safeParse(value);
          if (!parsed.success)
            return warn(
              !value.name.trim()
                ? "Şase adını girin."
                : "Fiyatları en fazla iki ondalık basamakla girin.",
            );
          warn("");
          try {
            await save(parsed.data);
            close();
          } catch (err) {
            warn(err instanceof Error ? err.message : "Şase kaydedilemedi.");
          }
        }}
      >
        <div className="frameHeading">
          <h2 id="frameTitle">{value.id ? "Şaseyi düzenle" : "Yeni şase"}</h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Pencereyi kapat"
            onClick={close}
          >
            <X />
          </button>
        </div>
        <div className="frameUpload">
          <FrameIcon code={value.id} src={icon} />
          <div>
            <label className="link">
              <Upload />
              {icon ? "İkonu değiştir" : "İkon yükle"}
              <input
                className="sr-only"
                aria-label="Şase ikonu"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={reading || busy}
                onChange={(e) => {
                  upload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <small>PNG, JPEG veya WebP · En fazla 2 MB</small>
            {icon && (
              <button
                className="link removeIcon"
                type="button"
                onClick={() => {
                  update({ ...value, icon: null });
                  warn("");
                }}
              >
                İkonu kaldır
              </button>
            )}
          </div>
        </div>
        <label>
          Şase adı
          <input
            required
            maxLength={80}
            placeholder="Örn. Tek ayaklı totem"
            value={value.name}
            onChange={(e) => update({ ...value, name: e.target.value })}
          />
        </label>
        <label>
          Kullanım alanı
          <select
            disabled={!!value.id}
            value={value.area}
            onChange={(e) =>
              update({ ...value, area: e.target.value as FrameInput["area"] })
            }
          >
            <option value="indoor">{areas.indoor}</option>
            <option value="outdoor">{areas.outdoor}</option>
          </select>
        </label>
        <div className="fields">
          {(["frame", "labor"] as const).map((key) => (
            <label key={key}>
              {key === "frame" ? "Şase" : "İşçilik"} (USD / m²)
              <input
                inputMode="decimal"
                placeholder="Fiyat eksik"
                maxLength={12}
                value={value[key]}
                onChange={(e) => update({ ...value, [key]: e.target.value })}
              />
            </label>
          ))}
        </div>
        <small>
          {value.id
            ? "Bu değişiklikler şaseyi kullanan mevcut projelere de yansır."
            : "Boş bıraktığınız fiyatlar eksik olarak işaretlenir."}
        </small>
        {message && <p role="alert">{message}</p>}
        <div className="frameButtons">
          <button
            type="button"
            className="back"
            disabled={busy}
            onClick={close}
          >
            Vazgeç
          </button>
          <button type="submit" className="primary" disabled={reading || busy}>
            <Save />
            Şaseyi kaydet
          </button>
        </div>
      </form>
    </dialog>
  );
}
