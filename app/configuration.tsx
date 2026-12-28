import { FrameIcon } from "./frame-icon";
import { Costs } from "./costs";
import {
  sheet,
  equipmentCodes,
  equipmentTotal,
  usd,
  type Prices,
} from "../lib/price-list";
import type { PublicProduct } from "../lib/catalog";
import {
  Check,
  ExternalLink,
  Info,
  Plus,
  Minus,
  Trash2,
  Boxes,
  Network,
  HardHat,
  ReceiptText,
  Settings2,
} from "lucide-react";
import {
  recommendations,
  type ModelCode,
  type Device,
  automatic,
  signals,
  vendorPage,
  manual,
} from "../lib/controller-matching";
import {
  type FrameCatalog,
  formatMoney,
  installCost,
  type Extra,
} from "../lib/installation-cost";
import { areas } from "../lib/catalog";
import { equipmentLimit, type Draft } from "../lib/draft";
import type { Layout } from "../lib/cabinet-layout";
import { num } from "./products";

type Section = { d: Draft; edit: (v: Partial<Draft>) => void };
function portColor(port: number) {
  return [
    "#235bec",
    "#007e85",
    "#7349bf",
    "#b45322",
    "#426794",
    "#a63869",
    "#33725c",
    "#464cb1",
  ][(port - 1) % 8];
}
function PortMap({ l, per }: { l: Layout; per: number }) {
  if (l.count > 500) return null;
  return (
    <div className="wiringScroll">
      <div
        className="wiring"
        aria-label="Kabinetlere göre portlar"
        style={{
          gridTemplateColumns: "repeat(" + l.cols + ",minmax(32px,1fr))",
        }}
      >
        {Array.from({ length: l.count }, (_, i) => {
          const row = Math.floor(i / l.cols),
            col = i % l.cols;
          const order = row * l.cols + (row % 2 ? l.cols - 1 - col : col);
          const port = Math.floor(order / per) + 1;
          return (
            <span
              key={i}
              style={{ background: portColor(port) }}
              title={`Satır ${row + 1}, sütun ${col + 1} · P${port} / ${(order % per) + 1}. kabinet`}
            >
              P{port}
            </span>
          );
        })}
      </div>
    </div>
  );
}
export function Nova({
  custom,
  order,
  d,
  edit,
  l,
  prices,
}: Section & {
  l: Layout;
  prices?: Prices;
  order: ModelCode[];
  custom: Device[];
}) {
  const { matches, possible, best } = recommendations(l, d, order, custom);
  const manualModels = custom.filter(
    (c) => c.kind === "controller" && !automatic(c),
  );
  const manualSelection = manualModels.find((c) => c.code === d.controller);
  const selected = possible.find((m) => m.model.code === d.controller);
  const alternatives = possible.filter((m) => m !== best && m !== selected);
  const card = ({ model, ports }: (typeof possible)[number]) => (
    <button
      type="button"
      className="moduleChoice"
      key={model.code}
      aria-pressed={selected?.model === model}
      onClick={() =>
        edit({ controller: d.controller === model.code ? "" : model.code })
      }
    >
      <span className="radioMark">
        {selected?.model === model && <Check />}
      </span>
      <span>
        <strong>{model.code}</strong>
        <small>{model.inputs}</small>
        {prices && <small>{usd(prices[model.code])} / adet</small>}
        <small>
          {num(model.pixels)} px · {ports.length} / {model.ports} port
          kullanılır
        </small>
      </span>
      {model === best?.model && <span className="tag">En uygun fiyat</span>}
    </button>
  );

  const plan = d.controller ? selected : best;
  const ready = d.signal && d.profile === "standard" && l.resolution;
  return (
    <>
      <h2>
        <Network />
        Kontrolcü seçimi
      </h2>
      <p>
        Esnek girişte tüm modeller ekranın piksel ve port ihtiyacına göre
        karşılaştırılır. Belirli bir bağlantı gerekiyorsa giriş sinyalini seçin.
      </p>
      <div className="fields">
        <label>
          Giriş sinyali
          <select
            value={d.signal}
            onChange={(e) =>
              edit({
                signal: e.target.value as Draft["signal"],
                controller: "",
              })
            }
          >
            <option value="">Henüz belirlenmedi</option>
            {Object.entries(signals).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Çıkış profili
          <select
            value={d.profile}
            onChange={(e) =>
              edit({
                profile: e.target.value as Draft["profile"],
                controller: "",
              })
            }
          >
            <option value="">Henüz belirlenmedi</option>
            <option value="standard">Standart · 8 bit / 60 Hz</option>
            <option value="special">10 bit, HDR, yedekli veya özel</option>
          </select>
        </label>
      </div>
      <div className="note">
        <Info />
        {!l.resolution
          ? "Kabinet çözünürlüğü eksik. Teknik veri bekleniyor."
          : d.profile === "special"
            ? "Özel çıkış için alıcı kart ve port kapasitesi doğrulanmalı. Teknik veri bekleniyor."
            : !ready
              ? "Giriş ve çıkış bilgileri tamamlanana kadar model seçimi beklemede. Bu adımı boş geçebilirsiniz."
              : !possible.length
                ? "Bu giriş ve yerleşimle tek cihaz yeterli görünmüyor. Teknik kontrol gerekiyor."
                : !best
                  ? possible.some(
                      (m) =>
                        m.model.code === "VX2000 Pro" &&
                        order.includes(m.model.code),
                    )
                    ? "Ekranın piksel yükü için daha küçük bir model yeterli. Seçilen giriş üst seviye cihaz gerektiriyor. Giriş seçimini kontrol edin."
                    : "Uygun modeller için fiyat eksik. Otomatik öneri yapılamadı."
                  : num(l.resolution.width * l.resolution.height) +
                    " piksel · " +
                    matches.length +
                    " model incelendi, " +
                    possible.length +
                    " model uygun. Fiyatı girilmiş en ekonomik seçeneği teklife eklemek için seçin."}
      </div>
      {best && card(best)}
      {selected && selected !== best && card(selected)}
      {alternatives.length > 0 && (
        <details className="moreModels" key={d.signal + d.profile}>
          <summary>
            {best ? "Diğer uygun modeller" : "Elle seçilebilen modeller"} (
            {alternatives.length})
          </summary>
          {alternatives.map(card)}
        </details>
      )}
      {!!manualModels.length && (
        <div className="manualDevices">
          <label>
            Elle seçim · Teknik bilgileri eksik kontrolcüler
            <select
              value={manualSelection?.code ?? ""}
              onChange={(e) => edit({ controller: e.target.value })}
            >
              <option value="">Elle seçim yok</option>
              {manualModels.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                  {prices ? " · " + usd(prices[c.code]) : ""}
                </option>
              ))}
            </select>
          </label>
          <small>
            Bu modeller otomatik önerilere katılmaz. Kapasiteyi ve girişleri
            ayrıca doğrulayın.
          </small>
        </div>
      )}
      {plan && (
        <div className="plan">
          <div className="line">
            <strong>{plan.model.code} · Port dağılımı</strong>
            <small>{plan.ports.length} çıkış</small>
          </div>
          <p>{plan.model.functions}</p>
          <p>
            Sol üstten başlayarak her satırda yön değiştiren örnek manuel
            bağlantı. Kabinetler bölünmez.
          </p>
          <PortMap l={l} per={plan.ports[0].count} />
          <div className="portGrid">
            {plan.ports.map((port) => (
              <div key={port.number}>
                <strong style={{ color: portColor(port.number) }}>
                  P{port.number}
                </strong>{" "}
                · {port.count} kabinet
                <small>{num(port.pixels)} px</small>
                <div>
                  <i
                    style={{
                      background: portColor(port.number),
                      width: (100 * port.pixels) / plan.model.perPort + "%",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <small>
            8 bit ·{" "}
            {plan.model.planningLimit
              ? "Port başına planlama sınırı"
              : "Port başına en fazla"}{" "}
            {num(plan.model.perPort)} px
            {plan.model.planningLimit &&
              " · Toplam kapasite çıkış sayısına bölündü. Gerçek port yükünü kurulumda doğrulayın."}
          </small>
        </div>
      )}
      <small>
        VC4 için teknik föy bekleniyor. NS060-5A ışık sensörüdür. Her ikisi de
        ek ekipman olarak kullanılabilir.
      </small>
      <details open={!possible.length && !!ready}>
        <summary>Teknik karşılaştırma ve kaynaklar ({matches.length})</summary>
        {matches.map(({ model: m, reasons }) => (
          <div key={m.code} className="spec">
            <div className="line">
              <strong>{m.code}</strong>
              {m.source && (
                <a
                  className="link"
                  href={m.source}
                  target="_blank"
                  rel="noreferrer"
                >
                  Teknik föy <ExternalLink />
                </a>
              )}
            </div>
            <small>
              {num(m.pixels)} px · {m.ports} {m.source ? "× 1 GbE" : "çıkış"} ·{" "}
              {num(m.perPort)} px/port (8 bit
              {m.planningLimit ? " · planlama sınırı" : ""})
            </small>
            <small>
              Hesapta azami genişlik {num(m.width)} px · Azami yükseklik{" "}
              {num(m.height)} px
            </small>
            <small>{m.inputs}</small>
            <small>{m.functions}</small>
            <small>
              {m.verified
                ? "Doğrulama " +
                  m.verified.split("-").reverse().join(".") +
                  " · v" +
                  m.version
                : "Yönetici tarafından girildi"}
              {prices && " · " + usd(prices[m.code])}
            </small>
            <p>
              {reasons.length
                ? reasons.join(" ")
                : "Seçilen profile ve hesaplanan port yüküne uygun."}
            </p>
          </div>
        ))}
        <div className="line">
          <a
            href={vendorPage}
            className="link"
            target="_blank"
            rel="noreferrer"
          >
            NovaStar VX Pro <ExternalLink />
          </a>
          <a href={manual} className="link" target="_blank" rel="noreferrer">
            VX Pro kılavuzu <ExternalLink />
          </a>
        </div>
      </details>
    </>
  );
}
export function Frame({
  d,
  edit,
  prices,
  frames,
}: Section & { prices?: Prices; frames: FrameCatalog }) {
  if (!d.area) return null;
  return (
    <>
      <h2>
        <Boxes />
        Şase seçimi
      </h2>
      <p>{areas[d.area]} için taşıyıcı yapıyı seçin.</p>
      <div className="frameChoices">
        {frames[d.area].map(([id, title, icon]) => (
          <button
            type="button"
            key={id}
            className="moduleChoice frameChoice"
            aria-pressed={d.chassis === id}
            onClick={() => edit({ chassis: d.chassis === id ? "" : id })}
          >
            <span className="radioMark">{d.chassis === id && <Check />}</span>
            <FrameIcon code={id} src={icon} />
            <span className="frameCaption">{title}</span>
            {prices && (
              <small>
                {prices["frame." + id]
                  ? usd(prices["frame." + id]) + " / m²"
                  : "Fiyat eksik"}
              </small>
            )}
          </button>
        ))}
      </div>
      <div className="note">
        <Info />
        Şase tipi projede saklanır. Ölçülendirme ve yapısal uygunluk için statik
        mühendis onayı gerekir. Şase maliyeti montaj bedeline dahil değildir.
      </div>
    </>
  );
}
export function Installation({
  frames,
  d,
  l,
  prices,
  openPrices,
  choose,
}: {
  d: Draft;
  l: Layout;
  prices?: Prices;
  openPrices: () => void;
  frames: FrameCatalog;
  choose: () => void;
}) {
  if (!d.area) return null;
  const frame = frames[d.area].find(([id]) => id === d.chassis);
  return (
    <>
      <h2>
        <HardHat />
        Montaj işçiliği
      </h2>
      <p>
        {areas[d.area]} · {frame?.[1] ?? "Şase tipi seçilmedi"}
      </p>
      {!frame ? (
        <button className="secondary" type="button" onClick={choose}>
          Şase seç
        </button>
      ) : (
        <>
          <div className="calcBox">
            <small>
              Gerçek ekran alanı · {num(l.width)} × {num(l.height)} mm
            </small>
            <strong>{num(l.area)} m²</strong>
          </div>
          {prices &&
            ["frame.", "labor."].map((prefix) => {
              const value = prices[prefix + d.chassis];
              const cost = installCost(l, value);
              return (
                <div className="costLine" key={prefix}>
                  <span>
                    {prefix === "frame." ? "Şase" : "Montaj işçiliği"}
                    <small>
                      {num(l.area)} m² × {usd(value)} / m²
                    </small>
                  </span>
                  <strong>
                    {cost === null ? "Fiyat eksik" : formatMoney(cost)}
                  </strong>
                </div>
              );
            })}
        </>
      )}
      {prices && (
        <>
          <div className="note">
            <Info />
            Şase ve işçilik tutarları alanla çarpıldıktan sonra ayrı ayrı 100
            USD’nin bir üst katına yuvarlanır. Tam katlar değişmez.
          </div>
          <button type="button" className="link" onClick={openPrices}>
            <Settings2 />
            Birim fiyatları düzenle
          </button>
        </>
      )}
    </>
  );
}
export function Expenses({
  custom,
  d,
  edit,
  l,
  p,
  prices,
}: Section & {
  l: Layout;
  p: PublicProduct;
  prices?: Prices;
  custom: Device[];
}) {
  const equipment = equipmentCodes(custom);
  function patch(i: number, value: Partial<Extra>) {
    edit({
      extras: d.extras.map((row, j) => (i === j ? { ...row, ...value } : row)),
    });
  }
  const summary = prices ? sheet(d, p, l, prices) : null;
  return (
    <>
      <h2>
        <Network />
        Ek ekipman ve aksesuarlar
      </h2>
      <p>
        Her seçim yeni bir kalem ekler. Bir kalemde birden çok adet kullanabilir
        veya aynı modeli ayrı satırlara ekleyebilirsiniz.
      </p>
      {d.equipment.length > 0 && (
        <div className="equipmentItems">
          {d.equipment.map((row, i) => {
            const total = equipmentTotal(prices?.[row.code], row.quantity);
            function patchRow(change: Partial<typeof row>) {
              edit({
                equipment: d.equipment.map((r, j) =>
                  i === j ? { ...r, ...change } : r,
                ),
              });
            }
            return (
              <div
                className="equipmentLine"
                key={i}
                role="group"
                aria-label={"Ekipman " + (i + 1)}
              >
                <label className="equipmentModel">
                  Kalem {i + 1}
                  <select
                    aria-label={"Kalem " + (i + 1) + " modeli"}
                    value={row.code}
                    onChange={(e) => patchRow({ code: e.target.value })}
                  >
                    {equipment.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="equipmentQuantity">
                  <label htmlFor={"qty-" + i}>Adet</label>
                  <div>
                    <button
                      type="button"
                      disabled={row.quantity <= 1}
                      aria-label={"Kalem " + (i + 1) + " azalt"}
                      onClick={() => patchRow({ quantity: row.quantity - 1 })}
                    >
                      <Minus />
                    </button>
                    <input
                      id={"qty-" + i}
                      type="number"
                      required
                      inputMode="numeric"
                      aria-label={row.code + " adet"}
                      value={row.quantity || ""}
                      min={1}
                      max={9999}
                      step={1}
                      onChange={(e) => {
                        const quantity = Number(e.target.value);
                        if (
                          Number.isInteger(quantity) &&
                          quantity >= 0 &&
                          quantity <= 9999
                        )
                          patchRow({ quantity });
                      }}
                    />
                    <button
                      type="button"
                      disabled={row.quantity >= 9999}
                      aria-label={"Kalem " + (i + 1) + " artır"}
                      onClick={() => patchRow({ quantity: row.quantity + 1 })}
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  className="removeEquipment"
                  aria-label={"Kalem " + (i + 1) + " sil"}
                  title="Kalemi sil"
                  onClick={() =>
                    edit({ equipment: d.equipment.filter((_, j) => i !== j) })
                  }
                >
                  <Trash2 />
                </button>
                {prices && (
                  <div className="equipmentAmount">
                    <small>
                      {prices[row.code]
                        ? usd(prices[row.code]) + " / adet"
                        : "Fiyat eksik"}
                    </small>
                    <strong>{total === null ? "—" : formatMoney(total)}</strong>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      {d.equipment.length < equipmentLimit ? (
        <label className="addEquipment">
          <Plus /> Ekipman ekle
          <select
            aria-label="Ekipman ekle"
            value=""
            onChange={(e) => {
              const code = equipment.find((x) => x === e.target.value);
              if (code)
                edit({ equipment: [...d.equipment, { code, quantity: 1 }] });
            }}
          >
            <option value="">
              {d.equipment.length
                ? "Yeni kalem seçin"
                : "Model veya aksesuar seçin"}
            </option>
            {equipment.map((code) => (
              <option key={code} value={code}>
                {code}
                {code === "NS060-5A" ? " · Işık sensörü" : ""}
                {prices ? " · " + usd(prices[code]) : ""}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>En fazla {equipmentLimit} kalem eklenebilir.</p>
      )}
      <small className="equipmentHelp">
        Ek ekipmanın teknik uygunluğunu ayrıca kontrol edin.
      </small>
      <hr />
      <h2>
        <ReceiptText />
        Diğer giderler
      </h2>
      <p>
        Otomatik hesaplanamayan ek giderleri ayrı satırlar halinde ekleyin.
        {!prices && " Maliyet tutarlarını yalnızca yönetici girebilir."}
      </p>
      {d.extras.map((row, i) => (
        <div className="expense" key={i}>
          <div className="line">
            <strong>Gider {i + 1}</strong>
            <button
              type="button"
              className="link"
              aria-label={"Gider " + (i + 1) + " sil"}
              onClick={() =>
                edit({ extras: d.extras.filter((_, j) => i !== j) })
              }
            >
              <Trash2 />
              Sil
            </button>
          </div>
          <label>
            Gider açıklaması
            <input
              value={row.label}
              maxLength={120}
              placeholder="Örn. şehir dışı nakliye"
              onChange={(e) => patch(i, { label: e.target.value })}
            />
          </label>
          {prices && (
            <label className="expenseAmount">
              Gider {i + 1} tutarı (USD)
              <input
                inputMode="decimal"
                value={row.value}
                placeholder="Girilmedi"
                maxLength={12}
                onChange={(e) => {
                  if (/^\d{0,9}([.,]\d{0,2})?$/.test(e.target.value))
                    patch(i, { value: e.target.value });
                }}
              />
            </label>
          )}
        </div>
      ))}
      <button
        type="button"
        className="secondary addExpense"
        disabled={d.extras.length >= 50}
        onClick={() =>
          edit({
            extras: [...d.extras, { label: "", value: "", currency: "USD" }],
          })
        }
      >
        <Plus />
        Gider ekle
      </button>
      {summary && (
        <>
          <hr />
          <Costs summary={summary} area={num(l.area)} count={l.count} />
        </>
      )}
    </>
  );
}
