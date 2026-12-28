import { useDeferredValue, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronRight,
  FolderOpen,
  FolderPlus,
  FolderSearch,
  FilePenLine,
  Search,
  Plus,
  X,
  Monitor,
} from "lucide-react";
import { areas, type PublicProduct } from "../lib/catalog";
import type { Saved } from "../lib/draft";
import type { Prices } from "../lib/price-list";
import { resolveChoice } from "../lib/selection";
import { projectFilter, projectIndex } from "../lib/project-search";

type Props = {
  home: boolean;
  projects: Saved[];
  products: PublicProduct[];
  prices?: Prices;
  create: () => void;
  open: (s: Saved) => void;
  list: (search: boolean) => void;
  query: string;
  change: (s: string) => void;
  focusSearch: boolean;
  resume?: () => void;
};
const recentCount = 5;
const pageSize = 20;
const updated = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const today = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "Europe/Istanbul",
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});
function ProjectItem({
  record,
  products,
  open,
  admin,
}: {
  record: Saved;
  products: PublicProduct[];
  open: () => void;
  admin: boolean;
}) {
  const d = record.data;
  const l = resolveChoice(d, products);
  return (
    <button type="button" className="projectRow" onClick={open}>
      <span className="projectMain">
        <span className="projectThumb" aria-hidden>
          {l ? (
            <span
              style={{
                width: Math.max(2, Math.min(45, (30 * l.width) / l.height)),
                height: Math.max(2, Math.min(30, (45 * l.height) / l.width)),
                backgroundSize: 100 / l.cols + "% " + 100 / l.rows + "%",
              }}
            />
          ) : (
            <Monitor />
          )}
        </span>
        <span>
          <strong>{d.project.trim() || "İsimsiz proje"}</strong>
          <small>
            {d.customer.trim() || d.contact || "Firma belirtilmedi"}
          </small>
          {(d.crmQuoteNumber || d.crmOrderNumber) && (
            <small className="crmInfo">
              {[
                d.crmQuoteNumber && "Teklif " + d.crmQuoteNumber,
                d.crmOrderNumber && "Sipariş " + d.crmOrderNumber,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          )}
        </span>
      </span>
      <span className="projectScreen">
        {d.area ? areas[d.area] : "Mekân seçilmedi"}
        <small>
          {l
            ? l.width.toLocaleString("tr-TR", { maximumFractionDigits: 4 }) +
              " × " +
              l.height.toLocaleString("tr-TR", { maximumFractionDigits: 4 }) +
              " mm"
            : "Ölçü bekleniyor"}
        </small>
      </span>
      {admin && (
        <span className="projectAmount">
          {record.total || "—"}
          {record.missing ? <small>Kısmi toplam</small> : null}
        </span>
      )}
      <span className="projectTime">{updated.format(record.updated)}</span>
      <ChevronRight />
    </button>
  );
}
function ProjectList({
  items,
  products,
  prices,
  open,
  more,
}: { items: Saved[]; more?: () => void } & Pick<
  Props,
  "products" | "prices" | "open"
>) {
  return (
    <div className={"projectList card" + (prices ? "" : " technicalList")}>
      <div className="listLabels" aria-hidden>
        <span>Proje ve firma</span>
        <span>Ekran</span>
        {prices && <span>KDV dâhil</span>}
        <span>Son güncelleme</span>
      </div>
      {items.map((s) => (
        <ProjectItem
          key={s.id}
          record={s}
          products={products}
          admin={!!prices}
          open={() => open(s)}
        />
      ))}
      {more && (
        <button className="link loadMore" onClick={more}>
          Daha fazla göster
        </button>
      )}
    </div>
  );
}
export default function Projects({
  home,
  projects,
  products,
  prices,
  create,
  open,
  list,
  query,
  change,
  focusSearch,
  resume,
}: Props) {
  const [limit, setLimit] = useState(pageSize);
  const deferred = useDeferredValue(query);
  const searching = !home && !!deferred.trim();
  const index = useMemo(
    () =>
      searching ? projects.map((s) => projectIndex(s, products, prices)) : [],
    [projects, products, prices, searching],
  );
  const results = useMemo(() => {
    if (home) return projects.slice(0, recentCount);
    if (!searching) return projects;
    const matches = projectFilter(deferred);
    return projects.filter((_, i) => matches(index[i]));
  }, [home, searching, projects, index, deferred]);
  function filter(text: string) {
    change(text);
    setLimit(pageSize);
  }
  return (
    <div className="projectHub">
      {home ? (
        <>
          <div className="title">
            <h1>Proje merkezi</h1>
            <span className="hubDate">
              <CalendarDays />
              {today.format(Date.now())}
            </span>
          </div>
          <div className="shortcuts">
            <button className="newProject" onClick={create}>
              <span className="shortcutIcon">
                <FolderPlus />
              </span>
              <strong>Yeni proje oluştur</strong>
              <ArrowUpRight />
            </button>
            <button onClick={() => list(false)}>
              <span className="shortcutIcon">
                <FolderOpen />
              </span>
              <strong>Tüm projeleri gör</strong>
              <ArrowUpRight />
            </button>
            <button onClick={() => list(true)}>
              <span className="shortcutIcon">
                <Search />
              </span>
              <strong>Proje ara</strong>
              <ArrowUpRight />
            </button>
          </div>
          {resume && (
            <button onClick={resume} className="resumeWork">
              <FilePenLine />
              Kaydedilmemiş projeye devam et
              <ArrowRight />
            </button>
          )}
          <div className="recentHeading">
            <h2>Son projeler</h2>
            {projects.length > 0 && (
              <button className="link" onClick={() => list(false)}>
                Tümünü gör
                <ArrowRight />
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="title">
            <h1>Projeler</h1>
            <button className="primary" onClick={create}>
              <Plus />
              Yeni proje oluştur
            </button>
          </div>
          <div className="projectSearch card">
            <Search />
            <input
              aria-label="Proje ara"
              placeholder="Proje, firma, telefon veya CRM numarası ara"
              autoFocus={focusSearch}
              value={query}
              onChange={(e) => filter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") filter("");
              }}
            />
            {query && (
              <button aria-label="Aramayı temizle" onClick={() => filter("")}>
                <X />
              </button>
            )}
          </div>
          <div className="resultCount" role="status">
            {results.length} {searching ? "sonuç" : "proje"}
          </div>
        </>
      )}
      {results.length ? (
        <ProjectList
          items={results.slice(0, limit)}
          products={products}
          prices={prices}
          open={open}
          more={
            !home && results.length > limit
              ? () => setLimit(limit + pageSize)
              : undefined
          }
        />
      ) : (
        <div className="card empty">
          <FolderSearch />
          <h2>{searching ? "Eşleşen proje bulunamadı" : "Henüz proje yok"}</h2>
          {searching ? (
            <button className="link" onClick={() => filter("")}>
              Tüm projeleri göster
            </button>
          ) : (
            <p>Kaydettiğiniz projeler burada görünecek.</p>
          )}
        </div>
      )}
    </div>
  );
}
