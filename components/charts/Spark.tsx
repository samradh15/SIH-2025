import React from "react";

export default function Spark({
  values,
  height = 56,
  stroke = "rgba(56,189,248,0.95)", // sky-400-ish
}: {
  values: number[];
  height?: number;
  stroke?: string;
}) {
  if (!values?.length) return <div className="h-[56px]" />;

  const w = 240;
  const h = height;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;

  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (w - 8) + 4;
    const y = h - ((v - min) / span) * (h - 8) - 4;
    return `${x},${y}`;
  });

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} aria-hidden>
      <defs>
        <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.8" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        points={pts.join(" ")}
      />
      <polygon
        fill="url(#sg)"
        points={`${pts.join(" ")} ${w - 4},${h - 2} 4,${h - 2}`}
      />
    </svg>
  );
}