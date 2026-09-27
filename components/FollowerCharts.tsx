"use client";

/** 粉丝增长趋势折线图 */
export function GrowthLineChart({ data }: { data: { date: string; count: number }[] }) {
  if (data.length === 0) return <EmptyChart />;

  const width = 720;
  const height = 260;
  const padL = 36;
  const padR = 16;
  const padT = 20;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const max = Math.max(1, ...data.map((d) => d.count));
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;

  const points = data.map((d, i) => {
    const x = padL + i * stepX;
    const y = padT + innerH - (d.count / max) * innerH;
    return { x, y, ...d };
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaD =
    `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${padT + innerH}` +
    ` L ${points[0].x.toFixed(1)} ${padT + innerH} Z`;

  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) => Math.round((max * i) / yTicks));

  // x 轴标签：显示每 5 天的日期（MM-DD）
  const xLabelEvery = Math.ceil(data.length / 6);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="粉丝增长趋势">
      {/* y 轴网格与标签 */}
      {yTickVals.map((v, i) => {
        const y = padT + innerH - (v / max) * innerH;
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={padL + innerW} y2={y} stroke="#e5e7eb" strokeWidth={1} />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af">
              {v}
            </text>
          </g>
        );
      })}

      {/* 区域填充 */}
      <path d={areaD} fill="url(#growthArea)" opacity={0.3} />
      <defs>
        <linearGradient id="growthArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* 折线 */}
      <path d={pathD} fill="none" stroke="#2563eb" strokeWidth={2} strokeLinejoin="round" />

      {/* 数据点 */}
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={2.5} fill="#2563eb" />
      ))}

      {/* x 轴标签 */}
      {points.map((p, i) => {
        if (i % xLabelEvery !== 0 && i !== points.length - 1) return null;
        const label = p.date.slice(5); // MM-DD
        return (
          <text
            key={i}
            x={p.x}
            y={padT + innerH + 20}
            textAnchor="middle"
            fontSize={10}
            fill="#9ca3af"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

/** 关注时段分布柱状图 */
export function HourlyBarChart({ data }: { data: number[] }) {
  if (!data || data.length === 0) return <EmptyChart />;

  const width = 720;
  const height = 260;
  const padL = 36;
  const padR = 16;
  const padT = 20;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const max = Math.max(1, ...data);
  const barW = innerW / data.length;
  const barPad = barW * 0.2;

  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) => Math.round((max * i) / yTicks));

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="关注时段分布">
      {yTickVals.map((v, i) => {
        const y = padT + innerH - (v / max) * innerH;
        return (
          <g key={i}>
            <line x1={padL} y1={y} x2={padL + innerW} y2={y} stroke="#e5e7eb" strokeWidth={1} />
            <text x={padL - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9ca3af">
              {v}
            </text>
          </g>
        );
      })}

      {data.map((v, i) => {
        const x = padL + i * barW + barPad;
        const h = (v / max) * innerH;
        const y = padT + innerH - h;
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW - barPad * 2}
              height={h}
              fill="#10b981"
              rx={2}
            />
            {i % 3 === 0 && (
              <text
                x={x + (barW - barPad * 2) / 2}
                y={padT + innerH + 20}
                textAnchor="middle"
                fontSize={10}
                fill="#9ca3af"
              >
                {i}点
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function EmptyChart() {
  return (
    <div className="h-[200px] flex items-center justify-center text-sm text-gray-400">
      暂无数据
    </div>
  );
}
