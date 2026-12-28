import { frameArt } from "../lib/frame-art";
import { useState } from "react";

// Each illustration uses the same LED grid, with the attachment points shown
// in the surrounding structure. Custom images are served as static WebP.
export function FrameIcon({ code, src }: { code?: string; src?: string }) {
  const [broken, failed] = useState<string>();
  const art = frameArt(code);
  return (
    <span className="frameIcon" aria-hidden="true">
      {src && broken !== src ? (
        <img alt="" src={src} onError={() => failed(src)} />
      ) : (
        <svg
          viewBox="0 0 100 76"
          fill="none"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeWidth="2.7"
        >
          {art.support.map((d) => (
            <path key={d} d={d} fill={art.totem ? "currentColor" : "none"} />
          ))}
          {art.sun && <path d={art.sun} strokeWidth="1.6" />}
          <g
            transform={
              "translate(" + art.x + " " + art.y + ") scale(" + art.scale + ")"
            }
          >
            <rect width="62" height="36" rx="3" className="frameScreen" />
            <path d={art.grid} stroke="white" opacity=".55" strokeWidth="1" />
            <path d={art.light} fill="white" opacity=".14" stroke="none" />
          </g>
        </svg>
      )}
    </span>
  );
}
