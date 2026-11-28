/**
 * 和風モチーフの SVG（藤・竹・龍・雲）
 * 装飾用。色は currentColor / props で指定。
 */

interface MotifProps {
  className?: string;
  style?: React.CSSProperties;
}

/** 藤の花房（上から垂れ下がる） */
export function WisteriaCluster({ className, style }: MotifProps) {
  const blossoms: Array<[number, number, number]> = [
    [30, 12, 7], [22, 26, 7], [38, 28, 6], [28, 42, 7], [18, 54, 6], [36, 56, 6],
    [26, 70, 6], [34, 84, 5], [22, 96, 5], [30, 110, 5], [26, 124, 4], [30, 138, 3],
  ];
  return (
    <svg viewBox="0 0 60 150" className={className} style={style} aria-hidden="true">
      <path d="M30 0 C30 30 30 60 30 140" stroke="#6b4f9e" strokeWidth="1.2" fill="none" opacity="0.6" />
      {/* 葉 */}
      <path d="M30 6 C38 4 44 10 40 16 C34 14 32 10 30 6Z" fill="#5f8f57" opacity="0.8" />
      <path d="M30 6 C22 4 16 10 20 16 C26 14 28 10 30 6Z" fill="#6f9f67" opacity="0.8" />
      {blossoms.map(([x, y, r], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={i % 2 === 0 ? "#b79ae0" : "#9d7fd6"} opacity="0.9" />
          <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.45} fill="#e6d7fa" opacity="0.9" />
        </g>
      ))}
    </svg>
  );
}

/** 竹（節つき） */
export function BambooStalk({ className, style }: MotifProps) {
  const nodes = [30, 80, 130, 180, 230, 280];
  return (
    <svg viewBox="0 0 40 320" className={className} style={style} aria-hidden="true">
      <rect x="14" y="0" width="12" height="320" rx="4" fill="#5b8b52" />
      <rect x="14" y="0" width="4" height="320" rx="2" fill="#7fb072" opacity="0.7" />
      {nodes.map((y) => (
        <rect key={y} x="12" y={y} width="16" height="3" rx="1.5" fill="#3d6636" />
      ))}
      {/* 葉 */}
      <path d="M26 60 C48 50 62 58 70 70 C52 72 38 70 26 60Z" fill="#6aa15f" />
      <path d="M14 140 C-6 132 -18 142 -24 154 C-6 156 6 152 14 140Z" fill="#6aa15f" />
      <path d="M26 210 C46 198 60 206 68 218 C50 220 36 218 26 210Z" fill="#7fb072" />
    </svg>
  );
}

/** 龍（シルエット・うねる胴体） */
export function DragonSilhouette({ className, style }: MotifProps) {
  return (
    <svg viewBox="0 0 400 160" className={className} style={style} aria-hidden="true">
      <path
        d="M10 110 C60 40 110 40 160 90 C200 130 240 130 280 80 C310 45 340 50 372 70"
        fill="none"
        stroke="currentColor"
        strokeWidth="18"
        strokeLinecap="round"
      />
      {/* 背びれ */}
      {[60, 100, 140, 180, 220, 260, 300].map((x, i) => {
        const y = [58, 48, 70, 104, 120, 98, 60][i];
        return <path key={x} d={`M${x} ${y} l8 -18 l8 18Z`} fill="currentColor" opacity="0.8" />;
      })}
      {/* 頭 */}
      <path d="M372 70 C388 62 396 70 392 84 C386 92 374 92 366 86 L358 78 Z" fill="currentColor" />
      <path d="M380 62 l10 -20 l2 22Z" fill="currentColor" />
      <path d="M390 66 l14 -14 l-2 20Z" fill="currentColor" />
      <circle cx="381" cy="76" r="2.4" fill="#f6f1e7" />
      {/* ひげ */}
      <path d="M392 84 C400 92 404 104 396 116" stroke="currentColor" strokeWidth="2" fill="none" />
      {/* 宝珠 */}
      <circle cx="338" cy="104" r="9" fill="#c9a227" opacity="0.9" />
    </svg>
  );
}

/** 雲（瑞雲） */
export function AuspiciousCloud({ className, style }: MotifProps) {
  return (
    <svg viewBox="0 0 120 50" className={className} style={style} aria-hidden="true">
      <path
        d="M10 40 C0 40 0 24 12 24 C12 10 34 8 38 20 C44 6 70 6 74 20 C86 12 104 20 100 32 C114 32 114 44 100 44 Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** 舞い散る藤の花びら（CSS アニメーション） */
export function FallingPetals({ count = 14 }: { count?: number }) {
  const petals = Array.from({ length: count }, (_, i) => {
    const left = (i * 97) % 100;
    const duration = 8 + ((i * 37) % 7);
    const delay = -((i * 53) % 9);
    const drift = ((i % 2 === 0 ? 1 : -1) * (20 + ((i * 13) % 50)));
    const scale = 0.7 + ((i * 29) % 6) / 10;
    return (
      <span
        key={i}
        className="petal"
        style={
          {
            left: `${left}%`,
            "--petal-duration": `${duration}s`,
            "--petal-delay": `${delay}s`,
            "--petal-drift": `${drift}px`,
            "--petal-scale": scale,
          } as React.CSSProperties
        }
      />
    );
  });
  return <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">{petals}</div>;
}
