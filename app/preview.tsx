import { Readings } from "./readings";
import { ArrowLeft, Trash2, Download, PencilLine, Info } from "lucide-react";
import { report, caution, num, type Section } from "../lib/report";
import type { PublicProduct } from "../lib/catalog";
import type { Saved } from "../lib/draft";
import type { Prices } from "../lib/price-list";
import Diagram from "./diagram";
import { Costs } from "./costs";

function Details({ section }: { section: Section }) {
  return (
    <section className="card form">
      <h2>{section.title}</h2>
      <dl>
        {section.rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {label === "Teknik kaynak" ? (
                <a
                  className="link"
                  href={value}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {value}
                </a>
              ) : (
                value || "—"
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export default function Preview({
  saved,
  products,
  prices,
  back,
  backLabel,
  edit,
  remove,
  download,
  busy,
}: {
  saved: Saved;
  products: PublicProduct[];
  prices?: Prices;
  back: () => void;
  backLabel: string;
  edit: () => void;
  remove: () => void;
  download: () => void;
  busy: boolean;
}) {
  const r = report(saved, products, prices);
  return (
    <div className="preview">
      <button className="link" onClick={back}>
        <ArrowLeft />
        {backLabel}
      </button>
      <div className="title">
        <div>
          <h1>{saved.data.project || "İsimsiz proje"}</h1>
          <small>Proje önizlemesi · {r.date}</small>
        </div>
        <div className="tools">
          <button className="deleteLink" disabled={busy} onClick={remove}>
            <Trash2 />
            Projeyi sil
          </button>
          <button className="secondary" onClick={edit}>
            <PencilLine />
            Düzenle
          </button>
          <button className="primary" onClick={download} disabled={busy}>
            <Download />
            {busy ? "Hazırlanıyor…" : "PDF indir"}
          </button>
        </div>
      </div>
      <div className="workspace">
        <div className="sections">
          <Details section={r.customer} />
          <Details section={r.screen} />
          {!!r.technical.length && (
            <section className="card form">
              <Readings rows={r.technical} />
              {!r.verified && (
                <small>
                  Teknik bilgiler ürün kartında doğrulandıktan sonra PDF’ye
                  eklenir.
                </small>
              )}
            </section>
          )}
          <Details section={r.setup} />
          <div className="note">
            <Info />
            {caution}
          </div>
        </div>
        <aside className="card reviewPanel">
          {r.l && <Diagram layout={r.l} />}
          <div className="summaryBody">
            {r.costs && r.l ? (
              <Costs summary={r.costs} area={num(r.l.area)} count={r.l.count} />
            ) : (
              <h2>{prices ? "Maliyet bekleniyor" : "Teknik proje"}</h2>
            )}
            <p>
              {!r.l ? "Hesaplama için bir kabinet yerleşimi seçin. " : null}
              {prices
                ? "Yönetici PDF’si kurum içi maliyetleri içerir."
                : "PDF’de teknik seçimler ve proje bilgileri yer alır."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
