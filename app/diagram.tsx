import type { Layout } from "../lib/cabinet-layout";
import { drawing } from "../lib/report";
export default function Diagram({ layout }: { layout: Layout }) {
  const {
    x,
    y,
    w,
    h,
    vertical,
    horizontal,
    width,
    height,
    caption,
    guides,
    format,
    bounds,
  } = drawing(layout);
  const left = bounds.x - 9,
    top = bounds.y - 9;
  return (
    <div className="screenArt measured">
      <svg
        viewBox="0 0 360 260"
        role="img"
        aria-label={
          caption +
          ", genişlik " +
          width +
          ", yükseklik " +
          height +
          ". " +
          format +
          " kırmızı kesikli çizgi genişliğe, sarı çizgi yüksekliğe göre."
        }
      >
        <defs>
          <linearGradient id="cabinetBlue" x1="0" y1="0" x2=".9" y2="1">
            <stop stopColor="#3188f4" />
            <stop offset="1" stopColor="#1644a8" />
          </linearGradient>
        </defs>
        <g fill="none" stroke="#b0dcff" strokeWidth="1.1">
          <rect x={x} y={y} width={w} height={h} fill="url(#cabinetBlue)" />
          {vertical.map((v) => (
            <path key={v} d={`M${x + v} ${y}v${h}`} />
          ))}
          {horizontal.map((v) => (
            <path key={v} d={`M${x} ${y + v}h${w}`} />
          ))}
          <path
            stroke="#77d9ff"
            d={`M${x} ${top}h${w}m0 -4v8M${x} ${top - 4}v8M${left} ${y}v${h}m-4 0h8M${left - 4} ${y}h8`}
          />
          <path
            stroke="#8ccdfd"
            opacity=".6"
            strokeDasharray="2 3"
            d={`M${x} ${top}V${y}M${x + w} ${top}V${y}M${left} ${y}H${x}M${left} ${y + h}H${x}`}
          />
          {[...guides].reverse().map((g) => (
            <rect
              data-guide={g.dashed ? "width" : "height"}
              key={g.label}
              x={g.x}
              y={g.y}
              width={g.w}
              height={g.h}
              stroke={g.color}
              strokeWidth={g.dashed ? 2.8 : 2.1}
              strokeDasharray={g.dashed ? "7 5" : undefined}
            />
          ))}
        </g>
        <g fill="white" textAnchor="middle" fontSize="14" fontWeight="750">
          <text x={194} y={top - 10}>
            {width}
          </text>
          <text transform={`translate(${left - 10} 120) rotate(-90)`}>
            {height}
          </text>
          <text x={180} y="216" fill="#c0dcff" fontSize="12">
            {caption}
          </text>
          <text x="36" y="243" fontSize="13">
            {format}
          </text>
          {guides.map((g, i) => (
            <g key={g.label} transform={`translate(${69 + i * 137} 239)`}>
              <path
                d="M0 0h20"
                stroke={g.color}
                strokeWidth="2.5"
                strokeDasharray={g.dashed ? "5 3" : undefined}
              />
              <text
                x={26}
                y={4}
                textAnchor="start"
                fontSize="11.5"
                fontWeight="650"
              >
                {g.label}
              </text>
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
