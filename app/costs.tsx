import { Calculator } from "lucide-react";
import { type Breakdown, priceNote, totalRows } from "../lib/price-list";

export function Costs({
  summary,
  area,
  count,
}: {
  summary: Breakdown;
  area: string;
  count: number;
}) {
  return (
    <>
      <h2>
        <Calculator />
        Maliyet dökümü
      </h2>
      <p>
        {area} m² gerçek ekran alanı · {count} kabinet
      </p>
      {summary.lines.map((line, i) => (
        <div className="costLine" key={i}>
          <span>
            {line.label}
            <small>{line.detail}</small>
          </span>
          <strong>{line.cost ?? "Eksik"}</strong>
        </div>
      ))}
      <div className="calcBox">
        <h2>{summary.missing ? "Kısmi toplam" : "Genel toplam"}</h2>
        <small>{priceNote(summary)}</small>
        {totalRows(summary).map(([label, amount]) => (
          <div className="taxRow" key={label}>
            <span>{label}</span>
            <strong>{amount}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
