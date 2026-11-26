import { useMemo, useState } from 'react';

export default function SparklineChart({
  data = [],
  color = '#a1a1aa',
  height = 110,
  unit = '%',
  threshold = 80,
  label = 'Telemetry'
}) {
  const [hoverIdx, setHoverIdx] = useState(null);
  const width = 460;
  const padX = 8;
  const padY = 12;

  const points = useMemo(() => {
    if (!data.length) return [];
    const maxVal = 100;
    const minVal = 0;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    return data.map((item, i) => {
      const x = data.length === 1 ? width / 2 : padX + (i / (data.length - 1)) * usableW;
      const ratio = (Math.max(minVal, Math.min(maxVal, item.value)) - minVal) / (maxVal - minVal);
      const y = padY + (1 - ratio) * usableH;
      return { x, y, ...item };
    });
  }, [data, height]);

  const linePath = useMemo(() => {
    if (!points.length) return '';
    return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  }, [points]);

  const areaPath = useMemo(() => {
    if (!points.length) return '';
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${height - padY} L ${first.x.toFixed(1)} ${height - padY} Z`;
  }, [linePath, points, height]);

  const thresholdY = padY + (1 - threshold / 100) * (height - padY * 2);
  const activePoint = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : points[points.length - 1];
  const gradId = `grad-${label.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;

  return (
    <div className="spark-wrap">
      <div className="spark-readout">
        <span className="spark-title">{label}</span>
        {activePoint ? (
          <span className="spark-val" style={{ color }}>
            {activePoint.value.toFixed(1)}
            {unit} <small>{activePoint.time}</small>
          </span>
        ) : (
          <span className="spark-val">Awaiting samples…</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="spark-svg"
        preserveAspectRatio="none"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          if (!points.length) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * width;
          let nearest = 0;
          let minDist = Infinity;
          points.forEach((p, idx) => {
            const d = Math.abs(p.x - relX);
            if (d < minDist) {
              minDist = d;
              nearest = idx;
            }
          });
          setHoverIdx(nearest);
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.32" />
            <stop offset="100%" stopColor={color} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[25, 50, 75].map((pct) => {
          const gy = padY + (1 - pct / 100) * (height - padY * 2);
          return <line key={pct} x1={padX} y1={gy} x2={width - padX} y2={gy} className="spark-grid" />;
        })}

        {/* Threshold line */}
        <line
          x1={padX}
          y1={thresholdY}
          x2={width - padX}
          y2={thresholdY}
          className="spark-threshold"
        />

        {points.length > 0 && (
          <>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </>
        )}

        {activePoint && (
          <>
            <line
              x1={activePoint.x}
              y1={padY}
              x2={activePoint.x}
              y2={height - padY}
              stroke="rgba(255,255,255,0.22)"
              strokeDasharray="3 3"
            />
            <circle cx={activePoint.x} cy={activePoint.y} r="4" fill={color} stroke="#07090d" strokeWidth="2" />
          </>
        )}
      </svg>
    </div>
  );
}
