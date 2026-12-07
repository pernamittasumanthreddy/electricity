import React, { useEffect, useState } from "react";
import {
  Calendar,
  Download,
  FileText,
  Flame,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CircularEnergyGauge, PageTransition } from "../animations/motion";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { analyticsApi, energyApi, reportsApi } from "../services/api";
import type {
  ActualVsPredictedPoint,
  DashboardOverview,
  EnergyMeter,
  PeakAnalysisData,
  SeriesPoint,
} from "../types";

export const DashboardPage: React.FC = () => {
  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [selectedMeterId, setSelectedMeterId] = useState<number | undefined>(undefined);
  const [granularity, setGranularity] = useState<"hourly" | "daily" | "weekly" | "monthly">("daily");
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [series, setSeries] = useState<SeriesPoint[]>([]);
  const [avp, setAvp] = useState<ActualVsPredictedPoint[]>([]);
  const [peakData, setPeakData] = useState<PeakAnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    energyApi.getMeters().then((res) => {
      const list: EnergyMeter[] = res.data.results || res.data || [];
      setMeters(list);
      if (list.length > 0 && !selectedMeterId) {
        setSelectedMeterId(list[0].id);
      }
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      analyticsApi.getOverview(selectedMeterId),
      analyticsApi.getSeries(granularity, selectedMeterId),
      analyticsApi.getPeakAnalysis(selectedMeterId),
    ])
      .then(([ovRes, serRes, peakRes]) => {
        setOverview(ovRes.data);
        setSeries(serRes.data.series || []);
        setAvp(serRes.data.actual_vs_predicted || []);
        setPeakData(peakRes.data);
      })
      .finally(() => setLoading(false));
  }, [selectedMeterId, granularity]);

  const handleExport = async (type: "csv" | "pdf") => {
    setDownloading(type);
    try {
      const res =
        type === "csv"
          ? await reportsApi.downloadCsv(selectedMeterId)
          : await reportsApi.downloadPdf(selectedMeterId);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `smart_energy_report.${type}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(null);
    }
  };

  const maxHeatmapVal = Math.max(
    1,
    ...(peakData?.heatmap.flatMap((d) => d.hours.map((h) => h.avg_kwh)) || [1])
  );

  const sym = overview?.currency_symbol || "$";

  return (
    <DashboardLayout
      title="Energy Intelligence Hub"
      subtitle="Real-time historical consumption, peak profiling, efficiency scoring, and tariff projections"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedMeterId ?? ""}
            onChange={(e) => setSelectedMeterId(Number(e.target.value))}
            className="rounded-xl border border-[#303B2F] bg-[#192019] px-3 py-2 text-xs text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
            aria-label="Select Energy Meter"
          >
            {meters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.meter_code} · {m.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => handleExport("csv")}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#303B2F] bg-[#192019] px-3 py-2 text-xs font-medium text-[#F5F7F0] hover:border-[#B7F56A]"
          >
            <Download className="h-3.5 w-3.5 text-[#B7F56A]" />
            {downloading === "csv" ? "Exporting..." : "CSV"}
          </button>
          <button
            onClick={() => handleExport("pdf")}
            disabled={downloading !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#B7F56A] px-3.5 py-2 text-xs font-semibold text-[#101510] hover:bg-[#D8FF9A]"
          >
            <FileText className="h-3.5 w-3.5" />
            {downloading === "pdf" ? "Building PDF..." : "PDF Report"}
          </button>
        </div>
      }
    >
      <PageTransition className="space-y-6">
        {loading && !overview ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-2xl bg-[#192019]" />
            ))}
          </div>
        ) : (
          <>
            {/* A. ENERGY OVERVIEW KPI CARDS */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <div className="energy-panel rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-[#A3AD9F]">
                  <span>Total Consumption</span>
                  <Zap className="h-4 w-4 text-[#B7F56A]" />
                </div>
                <div className="mt-3 font-display text-2xl font-bold">
                  {overview?.total_consumption_kwh.toLocaleString()} <span className="text-sm font-normal text-[#A3AD9F]">kWh</span>
                </div>
                <div className="mt-2 flex items-center gap-1 text-xs">
                  {(overview?.trend_pct || 0) <= 0 ? (
                    <TrendingDown className="h-3.5 w-3.5 text-[#B7F56A]" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span className="text-[#A3AD9F]">
                    {overview?.trend_pct && overview.trend_pct > 0 ? `+${overview.trend_pct}%` : `${overview?.trend_pct ?? 0}%`} vs prior 7d
                  </span>
                </div>
              </div>

              <div className="energy-panel rounded-2xl p-5">
                <div className="text-xs text-[#A3AD9F]">Average Daily Load</div>
                <div className="mt-3 font-display text-2xl font-bold">
                  {overview?.avg_daily_kwh.toLocaleString()} <span className="text-sm font-normal text-[#A3AD9F]">kWh/d</span>
                </div>
                <div className="mt-2 text-xs text-[#A3AD9F]">
                  Active Meter: <span className="text-[#F5F7F0]">{overview?.meter?.meter_code}</span>
                </div>
              </div>

              <div className="energy-panel rounded-2xl border-[#B7F56A]/35 p-5">
                <div className="text-xs text-[#D8FF9A]">Predicted Next 24h</div>
                <div className="mt-3 font-display text-2xl font-bold text-[#B7F56A]">
                  {overview?.predicted_next_day_kwh.toLocaleString()} <span className="text-sm font-normal text-[#A3AD9F]">kWh</span>
                </div>
                <div className="mt-2 truncate text-xs text-[#A3AD9F]">
                  Model: {overview?.active_model?.name || "Trained ML"}
                </div>
              </div>

              <div className="energy-panel rounded-2xl p-5">
                <div className="text-xs text-[#A3AD9F]">Est. Monthly Bill (TOU)</div>
                <div className="mt-3 font-display text-2xl font-bold">
                  {sym}
                  {overview?.estimated_monthly_bill.toLocaleString()}
                </div>
                <div className="mt-2 text-xs text-[#A3AD9F]">
                  Open Anomalies:{" "}
                  <span className={overview?.open_anomalies ? "text-amber-300" : "text-[#B7F56A]"}>
                    {overview?.open_anomalies ?? 0}
                  </span>
                </div>
              </div>

              <div className="energy-panel flex items-center justify-between rounded-2xl p-4">
                <div>
                  <div className="text-xs text-[#A3AD9F]">Efficiency Score</div>
                  <div className="mt-1 font-display text-lg font-bold text-[#B7F56A]">
                    Grade {overview?.efficiency.grade}
                  </div>
                  <p className="mt-1 text-[11px] text-[#A3AD9F]">
                    Load Factor {overview?.efficiency.load_factor}%
                  </p>
                </div>
                <CircularEnergyGauge
                  value={overview?.efficiency.score || 0}
                  size={84}
                  strokeWidth={7}
                  label={`${overview?.efficiency.score || 0}`}
                />
              </div>
            </div>

            {/* B. CONSUMPTION ANALYTICS & ACTUAL VS PREDICTED */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="energy-panel rounded-2xl p-6 lg:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-semibold">
                      Electricity Consumption Analytics
                    </h2>
                    <p className="text-xs text-[#A3AD9F]">
                      Aggregated kWh usage across time granularities
                    </p>
                  </div>
                  <div className="flex rounded-full border border-[#303B2F] bg-[#101510] p-1 text-xs">
                    {(["hourly", "daily", "weekly", "monthly"] as const).map((g) => (
                      <button
                        key={g}
                        onClick={() => setGranularity(g)}
                        className={`rounded-full px-3 py-1 capitalize transition ${
                          granularity === g
                            ? "bg-[#B7F56A] font-semibold text-[#101510]"
                            : "text-[#A3AD9F] hover:text-[#F5F7F0]"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={series}>
                      <defs>
                        <linearGradient id="kwhGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#B7F56A" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#B7F56A" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#A3AD9F" fontSize={11} />
                      <YAxis stroke="#A3AD9F" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#101510",
                          borderColor: "#303B2F",
                          borderRadius: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="consumption_kwh"
                        name="Consumption (kWh)"
                        stroke="#B7F56A"
                        strokeWidth={2.2}
                        fill="url(#kwhGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="energy-panel rounded-2xl p-6 lg:col-span-5">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Actual vs Predicted (Test Set)
                  </h2>
                  <p className="text-xs text-[#A3AD9F]">
                    Chronological holdout validation · R² = {overview?.active_model?.r2_score?.toFixed(3) ?? "—"}
                  </p>
                </div>
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={avp}>
                      <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="timestamp"
                        tickFormatter={(v) => String(v).slice(11, 16)}
                        stroke="#A3AD9F"
                        fontSize={10}
                      />
                      <YAxis stroke="#A3AD9F" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#101510",
                          borderColor: "#303B2F",
                          borderRadius: "12px",
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="actual_kwh"
                        name="Actual kWh"
                        stroke="#F5F7F0"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="predicted_kwh"
                        name="Predicted kWh"
                        stroke="#B7F56A"
                        strokeWidth={2}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* C. PEAK USAGE ANALYSIS, HEATMAP & WEEKDAY VS WEEKEND */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Peak Hours & Peak vs Off-Peak */}
              <div className="energy-panel rounded-2xl p-6 lg:col-span-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <Flame className="h-4 w-4 text-[#B7F56A]" />
                      <h2 className="font-display text-lg font-semibold">
                        Peak Demand & Off-Peak Comparison
                      </h2>
                    </div>
                    <p className="text-xs text-[#A3AD9F]">
                      Peak Tariff Window: {peakData?.peak_vs_offpeak.peak_window}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#303B2F] bg-[#101510] p-3.5">
                    <span className="text-[11px] uppercase tracking-wider text-[#A3AD9F]">
                      Peak Window (30d)
                    </span>
                    <div className="mt-1 font-display text-lg font-bold text-[#D8FF9A]">
                      {peakData?.peak_vs_offpeak.peak_kwh.toLocaleString()} kWh
                    </div>
                    <div className="text-xs text-[#A3AD9F]">
                      Cost: {sym}
                      {peakData?.peak_vs_offpeak.peak_cost.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#303B2F] bg-[#101510] p-3.5">
                    <span className="text-[11px] uppercase tracking-wider text-[#A3AD9F]">
                      Off-Peak Window (30d)
                    </span>
                    <div className="mt-1 font-display text-lg font-bold text-[#F5F7F0]">
                      {peakData?.peak_vs_offpeak.off_peak_kwh.toLocaleString()} kWh
                    </div>
                    <div className="text-xs text-[#A3AD9F]">
                      Cost: {sym}
                      {peakData?.peak_vs_offpeak.off_peak_cost.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="mt-5 h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={peakData?.peak_hours || []}>
                      <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" stroke="#A3AD9F" fontSize={10} interval={2} />
                      <YAxis stroke="#A3AD9F" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#101510",
                          borderColor: "#303B2F",
                          borderRadius: "12px",
                        }}
                      />
                      <Bar dataKey="avg_kwh" name="Avg Hourly kWh" fill="#B7F56A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Weekday vs Weekend Pattern Comparison */}
              <div className="energy-panel rounded-2xl p-6 lg:col-span-6">
                <h2 className="font-display text-lg font-semibold">
                  Weekday vs Weekend Pattern Comparison
                </h2>
                <p className="text-xs text-[#A3AD9F]">
                  Hourly load profile divergence between operating weekdays and weekends
                </p>
                <div className="mt-6 h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={peakData?.weekday_vs_weekend || []}>
                      <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="hour" stroke="#A3AD9F" fontSize={10} interval={2} />
                      <YAxis stroke="#A3AD9F" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#101510",
                          borderColor: "#303B2F",
                          borderRadius: "12px",
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="weekday_kwh"
                        name="Weekday (kWh)"
                        stroke="#B7F56A"
                        strokeWidth={2.4}
                        dot={false}
                      />
                      <Line
                        type="monotone"
                        dataKey="weekend_kwh"
                        name="Weekend (kWh)"
                        stroke="#A3AD9F"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* UNIQUE FEATURES: PEAK HEATMAP + USAGE CALENDAR + INTELLIGENCE TIMELINE */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Peak Consumption Heatmap (7x24) */}
              <div className="energy-panel overflow-x-auto rounded-2xl p-6 lg:col-span-7">
                <h2 className="font-display text-lg font-semibold">
                  Peak Consumption Heatmap (Day × Hour)
                </h2>
                <p className="text-xs text-[#A3AD9F]">
                  Brighter lime cells identify recurring high-demand windows across the week
                </p>
                <div className="mt-5 min-w-[600px] space-y-1.5">
                  <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-[9px] text-[#A3AD9F]">
                    <span />
                    {Array.from({ length: 24 }, (_, h) => (
                      <span key={h} className="text-center">
                        {h % 3 === 0 ? `${h}` : ""}
                      </span>
                    ))}
                  </div>
                  {peakData?.heatmap.map((row) => (
                    <div
                      key={row.day}
                      className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] items-center gap-1"
                    >
                      <span className="font-mono text-[11px] text-[#A3AD9F]">{row.day}</span>
                      {row.hours.map((cell) => {
                        const alpha = Math.max(0.12, cell.avg_kwh / maxHeatmapVal);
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
              </div>

              {/* Electricity Usage Calendar */}
              <div className="energy-panel rounded-2xl p-6 lg:col-span-5">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#B7F56A]" />
                  <h2 className="font-display text-lg font-semibold">
                    Electricity Usage Calendar (35 Days)
                  </h2>
                </div>
                <p className="text-xs text-[#A3AD9F]">
                  Daily total kWh intensity across the recent 5-week cycle
                </p>
                <div className="mt-5 grid grid-cols-7 gap-2">
                  {peakData?.calendar.map((day) => (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.kwh} kWh (${sym}${day.cost})`}
                      className="flex flex-col items-center justify-center rounded-xl border border-[#303B2F] p-2 text-center transition hover:border-[#B7F56A]"
                      style={{
                        backgroundColor: `rgba(183, 245, 106, ${(0.08 + day.intensity * 0.42).toFixed(2)})`,
                      }}
                    >
                      <span className="font-mono text-[10px] text-[#A3AD9F]">
                        {day.date.slice(5)}
                      </span>
                      <span className="mt-0.5 text-xs font-semibold text-[#F5F7F0]">
                        {Math.round(day.kwh)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* ENERGY INTELLIGENCE TIMELINE */}
            <div className="energy-panel rounded-2xl p-6">
              <h2 className="font-display text-lg font-semibold">
                Energy Intelligence Timeline
              </h2>
              <p className="text-xs text-[#A3AD9F]">
                Chronological feed of dataset ingestions, ML model selections, forecasts, and anomalies
              </p>
              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {overview?.timeline.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start gap-3 rounded-xl border border-[#303B2F] bg-[#101510]/70 p-4"
                  >
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-[#B7F56A] shadow-[0_0_8px_#B7F56A]" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F5F7F0]">{ev.title}</span>
                        <span className="rounded-full border border-[#303B2F] px-2 py-0.5 font-mono text-[10px] text-[#B7F56A]">
                          {ev.type}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#A3AD9F]">{ev.detail}</p>
                      <span className="mt-1 block font-mono text-[10px] text-[#6D776A]">
                        {new Date(ev.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </PageTransition>
    </DashboardLayout>
  );
};
