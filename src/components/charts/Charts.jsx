import { useState } from 'react';

export function VerticalBarChart({ data = [], height = 220, barColor = '#2563eb' }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
          height,
          paddingTop: 26,
          paddingBottom: 8,
          minWidth: Math.max(320, data.length * 56),
          borderBottom: '1px solid var(--border-light)',
        }}
      >
        {data.map((item, idx) => {
          const pct = Math.round((item.value / maxVal) * 100);
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
                gap: 6,
                position: 'relative',
              }}
            >
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: isHovered ? 'var(--electric-600)' : 'var(--text-primary)',
                }}
              >
                {item.value}
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 40,
                  height: `${item.value === 0 ? 0 : Math.max(4, pct * 0.72)}%`,
                  background: item.color || barColor,
                  borderRadius: '6px 6px 0 0',
                  opacity: hoveredIdx !== null && !isHovered ? 0.65 : 1,
                  transition: 'all 180ms ease',
                  boxShadow: isHovered ? '0 4px 10px rgba(37,99,235,0.28)' : 'none',
                }}
                title={`${item.label}: ${item.value}`}
              />
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: 'flex',
          gap: 10,
          paddingTop: 8,
          minWidth: Math.max(320, data.length * 56),
        }}
      >
        {data.map((item) => (
          <div
            key={item.label}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 11,
              fontWeight: 500,
              color: 'var(--text-muted)',
              lineHeight: 1.25,
              wordBreak: 'break-word',
            }}
          >
            {item.shortLabel || item.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyAreaChart({ data = [], height = 210 }) {
  const [hovered, setHovered] = useState(null);
  const width = 520;
  const padX = 36;
  const padY = 24;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const maxVal = Math.max(4, ...data.map((d) => d.value));

  const points = data.map((d, i) => {
    const x = padX + (data.length > 1 ? (i / (data.length - 1)) * innerW : innerW / 2);
    const y = padY + innerH - (d.value / maxVal) * innerH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : '';

  return (
    <div style={{ width: '100%' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="veraAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
          const y = padY + innerH * frac;
          const labelVal = Math.round(maxVal * (1 - frac));
          return (
            <g key={frac}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray="3 3"
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#64748b"
              >
                {labelVal}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#veraAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => (
          <g
            key={p.label}
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={hovered === idx ? 6 : 4.2}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth="2.5"
            />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="11"
              fill="#64748b"
              fontWeight="500"
            >
              {p.label}
            </text>
            {hovered === idx && (
              <g>
                <rect
                  x={p.x - 24}
                  y={p.y - 30}
                  width="48"
                  height="22"
                  rx="5"
                  fill="#0f172a"
                />
                <text
                  x={p.x}
                  y={p.y - 15}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#ffffff"
                >
                  {p.value} ODS
                </text>
              </g>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function DonutChart({ segments = [], size = 164, centerLabel = 'Total' }) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const computedSegments = segments.reduce((acc, seg) => {
    if (seg.value <= 0 || total <= 0) return acc;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    const segLen = (seg.value / total) * circumference;
    acc.push({
      ...seg,
      dashArray: `${segLen} ${circumference - segLen}`,
      dashOffset: -prevOffset,
      nextOffset: prevOffset + segLen,
    });
    return acc;
  }, []);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {computedSegments.map((seg) => (
            <circle
              key={seg.label}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={seg.dashArray}
              strokeDashoffset={seg.dashOffset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          ))}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
            {total}
          </span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>
            {centerLabel}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 160 }}>
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          return (
            <div
              key={seg.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                fontSize: 12.5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: seg.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>{seg.label}</span>
              </div>
              <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                {seg.value} <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
