import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle, Lightbulb, RefreshCw, ShieldCheck } from "lucide-react";
import { GlowButton, PageTransition } from "../animations/motion";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { anomaliesApi, energyApi, recommendationsApi } from "../services/api";
import type { AnomalyItem, EnergyMeter, RecommendationItem } from "../types";

export const AnomaliesRecommendationsPage: React.FC = () => {
  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [meterId, setMeterId] = useState<number | undefined>(undefined);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string>("ALL");
  const [scanning, setScanning] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [banner, setBanner] = useState("");

  useEffect(() => {
    energyApi.getMeters().then((res) => {
      const list: EnergyMeter[] = res.data.results || res.data || [];
      setMeters(list);
      if (list.length > 0) setMeterId(list[0].id);
    });
  }, []);

  const fetchData = async (mId?: number) => {
    const [aRes, rRes] = await Promise.all([
      anomaliesApi.list(mId ? { meter_id: mId } : {}),
      recommendationsApi.list(mId),
    ]);
    setAnomalies(aRes.data.results || aRes.data || []);
    setRecommendations(rRes.data.results || rRes.data || []);
  };

  useEffect(() => {
    fetchData(meterId);
  }, [meterId]);

  const handleRunScan = async () => {
    setScanning(true);
    setBanner("");
    try {
      const res = await anomaliesApi.scan(meterId);
      setBanner(res.data.detail);
      await fetchData(meterId);
    } finally {
      setScanning(false);
    }
  };

  const handleResolve = async (id: number) => {
    await anomaliesApi.resolve(id);
    setAnomalies((prev) => prev.map((a) => (a.id === id ? { ...a, is_resolved: true } : a)));
  };

  const handleGenerateRecs = async () => {
    setGenerating(true);
    setBanner("");
    try {
      const res = await recommendationsApi.generate(meterId);
      setBanner(res.data.detail);
      await fetchData(meterId);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggleRec = async (id: number) => {
    const res = await recommendationsApi.toggleApplied(id);
    setRecommendations((prev) => prev.map((r) => (r.id === id ? res.data : r)));
  };

  const filteredAnomalies =
    severityFilter === "ALL"
      ? anomalies
      : anomalies.filter((a) => a.severity === severityFilter);

  const severityBadge = (sev: string) => {
    if (sev === "CRITICAL") return "border-red-500/50 bg-red-500/15 text-red-300";
    if (sev === "HIGH") return "border-amber-500/50 bg-amber-500/15 text-amber-300";
    if (sev === "MEDIUM") return "border-yellow-500/40 bg-yellow-500/10 text-yellow-200";
    return "border-[#B7F56A]/40 bg-[#B7F56A]/10 text-[#B7F56A]";
  };

  return (
    <DashboardLayout
      title="Anomalies & Energy Insights"
      subtitle="Isolation Forest contextual anomaly detection and data-driven savings recommendations"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={meterId ?? ""}
            onChange={(e) => setMeterId(Number(e.target.value))}
            className="rounded-xl border border-[#303B2F] bg-[#192019] px-3 py-2 text-xs text-[#F5F7F0]"
          >
            {meters.map((m) => (
              <option key={m.id} value={m.id}>
                {m.meter_code} · {m.name}
              </option>
            ))}
          </select>
          <GlowButton onClick={handleRunScan} disabled={scanning}>
            <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`} />
            {scanning ? "Scanning..." : "Run Isolation Forest"}
          </GlowButton>
        </div>
      }
    >
      <PageTransition className="space-y-6">
        {banner && (
          <div className="rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {banner}
          </div>
        )}

        {/* Anomaly Detection Panel */}
        <div className="energy-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-[#B7F56A]" />
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Contextual Anomaly Detection Log
                </h2>
                <p className="text-xs text-[#A3AD9F]">
                  Flags unexpected nighttime surges, abnormal drops, and sudden shifts against
                  hourly baselines
                </p>
              </div>
            </div>

            <div className="flex rounded-full border border-[#303B2F] bg-[#101510] p-1 text-xs">
              {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((sev) => (
                <button
                  key={sev}
                  onClick={() => setSeverityFilter(sev)}
                  className={`rounded-full px-3 py-1 transition ${
                    severityFilter === sev
                      ? "bg-[#B7F56A] font-semibold text-[#101510]"
                      : "text-[#A3AD9F] hover:text-[#F5F7F0]"
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 space-y-3">
            {filteredAnomalies.length === 0 ? (
              <div className="rounded-xl border border-[#303B2F] bg-[#101510]/60 p-6 text-center text-xs text-[#A3AD9F]">
                No anomalies matching this filter. Click "Run Isolation Forest" to scan recent telemetry.
              </div>
            ) : (
              filteredAnomalies.map((a) => (
                <div
                  key={a.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#303B2F] bg-[#101510]/70 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${severityBadge(
                          a.severity
                        )}`}
                      >
                        {a.severity}
                      </span>
                      <span className="font-mono text-xs text-[#F5F7F0]">
                        {new Date(a.timestamp).toLocaleString()}
                      </span>
                      <span className="text-xs text-[#A3AD9F]">· {a.meter_code}</span>
                    </div>
                    <p className="text-xs text-[#F5F7F0]">{a.explanation}</p>
                    <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[#A3AD9F]">
                      <span>Observed: {a.consumption_kwh} kWh</span>
                      <span>
                        Expected: {a.expected_min_kwh}–{a.expected_max_kwh} kWh
                      </span>
                      <span>Score: {a.anomaly_score.toFixed(3)}</span>
                    </div>
                  </div>

                  <div>
                    {a.is_resolved ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#B7F56A]/40 bg-[#B7F56A]/10 px-3 py-1 text-xs text-[#B7F56A]">
                        <ShieldCheck className="h-3.5 w-3.5" /> Resolved
                      </span>
                    ) : (
                      <button
                        onClick={() => handleResolve(a.id)}
                        className="rounded-full border border-[#303B2F] bg-[#192019] px-4 py-1.5 text-xs font-medium text-[#F5F7F0] hover:border-[#B7F56A]"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Energy Recommendation Engine */}
        <div className="energy-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-[#B7F56A]" />
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Energy Optimization Recommendation Engine
                </h2>
                <p className="text-xs text-[#A3AD9F]">
                  Rule-based insights computed from your observed peak share, night baseload, and
                  tariff rates
                </p>
              </div>
            </div>
            <GlowButton variant="secondary" onClick={handleGenerateRecs} disabled={generating}>
              {generating ? "Analyzing..." : "Refresh Recommendations"}
            </GlowButton>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {recommendations.map((rec) => (
              <div
                key={rec.id}
                className={`rounded-2xl border p-5 transition ${
                  rec.is_applied
                    ? "border-[#B7F56A]/40 bg-[#101510]/40 opacity-80"
                    : "border-[#303B2F] bg-[#101510]/80"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full border border-[#B7F56A]/35 bg-[#B7F56A]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#B7F56A]">
                    {rec.priority} PRIORITY
                  </span>
                  <button
                    onClick={() => handleToggleRec(rec.id)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium ${
                      rec.is_applied
                        ? "bg-[#B7F56A] text-[#101510]"
                        : "border border-[#303B2F] text-[#A3AD9F] hover:border-[#B7F56A] hover:text-[#F5F7F0]"
                    }`}
                  >
                    <CheckCircle className="h-3 w-3" />
                    {rec.is_applied ? "Applied" : "Mark Applied"}
                  </button>
                </div>

                <h3 className="mt-3 font-display text-base font-semibold text-[#F5F7F0]">
                  {rec.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A3AD9F]">{rec.description}</p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#303B2F] pt-3 font-mono text-[11px]">
                  <span className="text-[#D8FF9A]">
                    Est. Savings: {rec.estimated_savings_kwh} kWh (${rec.estimated_savings_cost}/mo)
                  </span>
                  <span className="text-[#A3AD9F]">{rec.rationale_metric}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
};
