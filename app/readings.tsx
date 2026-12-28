import { Gauge } from "lucide-react";
import type { Reading } from "../lib/technical";
export function Readings({ rows }: { rows: Reading[] }) {
  if (!rows.length) return null;
  return (
    <div className="readings">
      <h2>
        <Gauge /> Teknik özellikler
      </h2>
      {rows.map(({ label, value, detail }) => (
        <div className="reading" key={label}>
          <div>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
          {detail && <small>{detail}</small>}
        </div>
      ))}
    </div>
  );
}
