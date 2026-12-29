interface DailyPoint {
  date: string;
  total: number;
  desktop: number;
  mobile: number;
}

interface VisitorChartProps {
  data: DailyPoint[];
}

export function VisitorChart({ data }: VisitorChartProps) {
  const maxVal = Math.max(4, ...data.map((d) => d.total));
  const chartHeight = 180;
  const barGroupWidth = 64;
  const width = Math.max(448, data.length * barGroupWidth + 40);

  return (
    <div className="overflow-x-auto">
      <div className="flex items-center gap-5 text-xs text-neutral-400 mb-4">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-[#FACC15] inline-block" />
          Masaüstü
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-white inline-block" />
          Mobil
        </span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${chartHeight + 36}`}
        className="w-full min-w-[420px] h-[220px]"
        role="img"
        aria-label="Son 7 günlük masaüstü ve mobil ziyaretçi grafiği"
      >
        {[0, 0.5, 1].map((step) => {
          const y = chartHeight - step * (chartHeight - 16);
          return (
            <g key={step}>
              <line
                x1={0}
                x2={width}
                y1={y}
                y2={y}
                stroke="#262626"
                strokeWidth="1"
              />
              <text
                x={2}
                y={y - 4}
                fill="#737373"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                {Math.round(maxVal * step)}
              </text>
            </g>
          );
        })}

        {data.map((point, idx) => {
          const xBase = 36 + idx * barGroupWidth;
          const desktopH = Math.round((point.desktop / maxVal) * (chartHeight - 20));
          const mobileH = Math.round((point.mobile / maxVal) * (chartHeight - 20));
          const shortDate = point.date.slice(5);
          return (
            <g key={point.date}>
              <rect
                x={xBase}
                y={chartHeight - desktopH}
                width={18}
                height={Math.max(desktopH, point.desktop > 0 ? 4 : 0)}
                fill="#FACC15"
              />
              <rect
                x={xBase + 22}
                y={chartHeight - mobileH}
                width={18}
                height={Math.max(mobileH, point.mobile > 0 ? 4 : 0)}
                fill="#FFFFFF"
              />
              <text
                x={xBase + 20}
                y={chartHeight + 20}
                textAnchor="middle"
                fill="#A3A3A3"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                {shortDate}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
