import React, { useEffect, useState } from "react";
import { GitCompare, Zap } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageTransition } from "../animations/motion";
import { CHART_AXIS_PROPS, CHART_GRID_PROPS, CHART_TOOLTIP_STYLE } from "../charts/chartTheme";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { analyticsApi } from "../services/api";
import type { MeterComparisonSummary } from "../types";

const METER_COLORS = ["#B7F56A", "#F5F7F0", "#D8FF9A", "#7DA85B"];

export const MeterComparisonPage: React.FC = () => {
  const [meters, setMeters] = useState<MeterComparisonSummary[]>([]);
  const [overlay, setOverlay] = useState<Record<string, string | number>[]>([]);
  const [currency, setCurrency] = useState("$");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .compareMeters()
      .then((res) => {
        setMeters(res.data.meters || []);
        setOverlay(res.data.hourly_overlay || []);
        setCurrency(res.data.currency_symbol || "$");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      title="Multi-Meter Comparison"
      subtitle="Benchmark 30-day load curves, peak demand, load factors, and monthly costs across meters"
    >
      <PageTransition className="space-y-6">
        {loading ? (
          <div className="h-64 animate-pulse rounded-2xl bg-[#192019]" />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              {meters.map((m, idx) => (
                <div key={m.meter_id} className="energy-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-mono text-xs text-[#B7F56A]">{m.meter_code}</span>
                      <h2 className="font-display text-lg font-semibold text-[#F5F7F0]">
                        {m.name}
                      </h2>
                    </div>
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: METER_COLORS[idx % METER_COLORS.length] }}
                    />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div className="rounded-xl bg-[#101510] p-3">
                      <span className="text-[#A3AD9F]">Avg Daily</span>
                      <div className="mt-1 font-mono text-sm font-semibold">
                        {m.avg_daily_kwh} kWh
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#101510] p-3">
                      <span className="text-[#A3AD9F]">Peak Demand</span>
                      <div className="mt-1 font-mono text-sm font-semibold text-[#D8FF9A]">
                        {m.peak_kw} kW
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#101510] p-3">
                      <span className="text-[#A3AD9F]">Load Factor</span>
                      <div className="mt-1 font-mono text-sm font-semibold">
                        {m.load_factor_pct}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#101510] p-3">
                      <span className="text-[#A3AD9F]">Est. Monthly</span>
                      <div className="mt-1 font-mono text-sm font-semibold text-[#B7F56A]">
                        {currency}
                        {m.monthly_cost.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="energy-panel rounded-2xl p-6">
              <div className="flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-[#B7F56A]" />
                <h2 className="font-display text-lg font-semibold">
                  24-Hour Overlaid Demand Profile
                </h2>
              </div>
              <p className="text-xs text-[#A3AD9F]">
                Mean hourly kWh consumption across active facility meters over the last 30 days
              </p>

              <div className="mt-6 h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={overlay}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="hour" stroke="#A3AD9F" fontSize={10} interval={2} />
                    <YAxis {...CHART_AXIS_PROPS} unit=" kWh" />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Legend />
                    {meters.map((m, idx) => (
                      <Line
                        key={m.meter_code}
                        type="monotone"
                        dataKey={m.meter_code}
                        name={`${m.meter_code} (${m.name})`}
                        stroke={METER_COLORS[idx % METER_COLORS.length]}
                        strokeWidth={2.2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {meters.length === 0 && (
              <div className="energy-panel flex items-center gap-2 rounded-2xl p-6 text-xs text-[#A3AD9F]">
                <Zap className="h-4 w-4 text-[#B7F56A]" />
                No active energy meters available for comparison.
              </div>
            )}
          </>
        )}
      </PageTransition>
    </DashboardLayout>
  );
};
