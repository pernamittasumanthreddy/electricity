import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Table } from "lucide-react";
import { energyApi } from "../services/api";

interface TelemetryRow {
  id: number;
  meter_code: string;
  timestamp: string;
  consumption_kwh: number;
  temperature: number | null;
  humidity: number | null;
  is_weekend: boolean;
}

export const TelemetryTable: React.FC<{ meterId?: number }> = ({ meterId }) => {
  const [rows, setRows] = useState<TelemetryRow[]>([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [meterId]);

  useEffect(() => {
    if (!meterId) return;
    setLoading(true);
    energyApi
      .getRecords({ meter_id: meterId, page })
      .then((res) => {
        setRows(res.data.results || []);
        setHasNext(Boolean(res.data.next));
      })
      .catch(() => {
        setRows([]);
      })
      .finally(() => setLoading(false));
  }, [meterId, page]);

  return (
    <div className="energy-panel overflow-x-auto rounded-2xl p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Table className="h-4 w-4 text-[#B7F56A]" />
          <div>
            <h2 className="font-display text-lg font-semibold">Audited Meter Telemetry</h2>
            <p className="text-xs text-[#A3AD9F]">
              Paginated hourly records stored in the meter repository
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
            className="rounded-lg border border-[#303B2F] p-1.5 text-[#A3AD9F] hover:border-[#B7F56A] disabled:opacity-40"
            aria-label="Previous Page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-mono text-[#F5F7F0]">Page {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!hasNext || loading}
            className="rounded-lg border border-[#303B2F] p-1.5 text-[#A3AD9F] hover:border-[#B7F56A] disabled:opacity-40"
            aria-label="Next Page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <table className="mt-4 w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
            <th className="py-2 pr-4">Timestamp</th>
            <th className="py-2 pr-4">Consumption</th>
            <th className="py-2 pr-4">Temp</th>
            <th className="py-2 pr-4">Humidity</th>
            <th className="py-2">Day Type</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#303B2F]/60">
          {rows.slice(0, 8).map((r) => (
            <tr key={r.id}>
              <td className="py-2.5 pr-4 font-mono text-[#A3AD9F]">
                {new Date(r.timestamp).toLocaleString()}
              </td>
              <td className="py-2.5 pr-4 font-mono font-semibold text-[#B7F56A]">
                {r.consumption_kwh} kWh
              </td>
              <td className="py-2.5 pr-4 font-mono">
                {r.temperature !== null ? `${r.temperature}°C` : "—"}
              </td>
              <td className="py-2.5 pr-4 font-mono">
                {r.humidity !== null ? `${r.humidity}%` : "—"}
              </td>
              <td className="py-2.5 text-[#A3AD9F]">{r.is_weekend ? "Weekend" : "Weekday"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
