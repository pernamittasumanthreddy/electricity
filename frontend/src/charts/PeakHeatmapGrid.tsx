import React from "react";

interface HeatmapRow {
  day: string;
  dow: number;
  hours: { hour: number; avg_kwh: number }[];
}

export const PeakHeatmapGrid: React.FC<{ rows: HeatmapRow[] }> = ({ rows }) => {
  const maxVal = Math.max(
    1,
    ...rows.flatMap((d) => d.hours.map((h) => h.avg_kwh))
  );

  return (
    <div className="min-w-[600px] space-y-1.5">
      <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-[9px] text-[#A3AD9F]">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} className="text-center">
            {h % 3 === 0 ? `${h}` : ""}
          </span>
        ))}
      </div>
      {rows.map((row) => (
        <div
          key={row.day}
          className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1"
        >
          <span className="font-mono text-[11px] text-[#A3AD9F]">{row.day}</span>
          {row.hours.map((cell) => {
            const alpha = Math.max(0.12, cell.avg_kwh / maxVal);
            return (
              <div
                key={cell.hour}
                title={`${row.day} ${String(cell.hour).padStart(2, "0")}:00 — ${cell.avg_kwh} kWh`}
                className="h-6 rounded-md border border-[#303B2F]/40 transition hover:scale-110"
                style={{
                  backgroundColor: `rgba(183, 245, 106, ${alpha.toFixed(2)})`,
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
};
