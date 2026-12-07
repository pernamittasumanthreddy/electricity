import React, { useEffect, useState } from "react";
import { CheckCircle2, Cpu, Play, RefreshCw } from "lucide-react";
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { GlowButton, PageTransition } from "../animations/motion";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { energyApi, forecastingApi } from "../services/api";
import type { EnergyMeter, MLModelItem, PredictionBatch } from "../types";

export const ForecastingPage: React.FC = () => {
  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [meterId, setMeterId] = useState<number | undefined>(undefined);
  const [models, setModels] = useState<MLModelItem[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<number | undefined>(undefined);
  const [horizon, setHorizon] = useState<"24h" | "7d" | "30d">("24h");
  const [batch, setBatch] = useState<PredictionBatch | null>(null);
  const [history, setHistory] = useState<PredictionBatch[]>([]);
  const [predicting, setPredicting] = useState(false);
  const [training, setTraining] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    energyApi.getMeters().then((res) => {
      const list: EnergyMeter[] = res.data.results || res.data || [];
      setMeters(list);
      if (list.length > 0) setMeterId(list[0].id);
    });
  }, []);

  const loadModelsAndHistory = async (mId?: number) => {
    const [mRes, hRes] = await Promise.all([
      forecastingApi.getModels(mId),
      forecastingApi.getHistory(mId),
    ]);
    const modelList: MLModelItem[] = mRes.data.results || mRes.data || [];
    setModels(modelList);
    const active = modelList.find((m) => m.is_active);
    if (active) setSelectedModelId(active.id);

    const histList: PredictionBatch[] = hRes.data.results || hRes.data || [];
    setHistory(histList);
  };

  useEffect(() => {
    if (!meterId) return;
    loadModelsAndHistory(meterId);
    handlePredict("24h", meterId);
  }, [meterId]);

  const handlePredict = async (targetHorizon = horizon, targetMeter = meterId) => {
    if (!targetMeter) return;
    setPredicting(true);
    setErrorMsg("");
    try {
      const res = await forecastingApi.predict({
        meter_id: targetMeter,
        horizon: targetHorizon,
        model_id: selectedModelId,
      });
      setBatch(res.data);
      const hRes = await forecastingApi.getHistory(targetMeter);
      setHistory(hRes.data.results || hRes.data || []);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Prediction failed.";
      setErrorMsg(msg);
    } finally {
      setPredicting(false);
    }
  };

  const handleTrain = async () => {
    if (!meterId) return;
    setTraining(true);
    setStatusMsg("");
    setErrorMsg("");
    try {
      const res = await forecastingApi.trainModels({ meter_id: meterId });
      setStatusMsg(res.data.detail);
      await loadModelsAndHistory(meterId);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Training failed.";
      setErrorMsg(msg);
    } finally {
      setTraining(false);
    }
  };

  // Combine actual historical points and forecast points cleanly separated
  const combinedChartData = React.useMemo(() => {
    if (!batch) return [];
    const histPts = (batch.historical_actuals || []).map((h) => ({
      timestamp: h.timestamp,
      label: new Date(h.timestamp).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
      }),
      actual_kwh: h.actual_kwh,
      predicted_kwh: null as number | null,
      lower_bound_kwh: null as number | null,
      upper_bound_kwh: null as number | null,
    }));

    const forecastPts = (batch.records || []).map((r) => ({
      timestamp: r.timestamp,
      label: new Date(r.timestamp).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
      }),
      actual_kwh: null as number | null,
      predicted_kwh: r.predicted_kwh,
      lower_bound_kwh: r.lower_bound_kwh,
      upper_bound_kwh: r.upper_bound_kwh,
    }));

    // For 30d (720h), downsample every 6 hours for crisp chart legibility
    const allPts = [...histPts, ...forecastPts];
    if (horizon === "30d") {
      return allPts.filter((_, idx) => idx % 6 === 0);
    }
    return allPts;
  }, [batch, horizon]);

  const modelComparisonData = models.slice(0, 4).map((m) => ({
    name: m.name.replace(" Regressor", "").replace(" (LSTM-Equiv)", ""),
    rmse: m.evaluation?.rmse ?? 0,
    mae: m.evaluation?.mae ?? 0,
    r2_pct: Number(((m.evaluation?.r2_score ?? 0) * 100).toFixed(1)),
  }));

  const activeFeatureDrivers =
    models.find((m) => m.id === selectedModelId)?.feature_importances ||
    models.find((m) => m.is_active)?.feature_importances ||
    [];

  return (
    <DashboardLayout
      title="ML Forecasting & Model Lab"
      subtitle="Run recursive 24h / 7d / 30d predictions using Joblib-persisted Scikit-learn & XGBoost models"
      actions={
        <GlowButton onClick={handleTrain} disabled={training} variant="secondary">
          <RefreshCw className={`h-4 w-4 ${training ? "animate-spin" : ""}`} />
          {training ? "Training 4 Models..." : "Retrain ML Pipeline"}
        </GlowButton>
      }
    >
      <PageTransition className="space-y-6">
        {statusMsg && (
          <div className="rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Controls Bar */}
        <div className="energy-panel flex flex-wrap items-end gap-4 rounded-2xl p-5">
          <div>
            <label className="mb-1.5 block text-xs text-[#A3AD9F]">Building / Meter</label>
            <select
              value={meterId ?? ""}
              onChange={(e) => setMeterId(Number(e.target.value))}
              className="rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
            >
              {meters.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.meter_code} · {m.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs text-[#A3AD9F]">Forecast Horizon</label>
            <div className="flex rounded-xl border border-[#303B2F] bg-[#101510] p-1 text-xs">
              {(["24h", "7d", "30d"] as const).map((h) => (
                <button
                  key={h}
                  onClick={() => setHorizon(h)}
                  className={`rounded-lg px-4 py-1.5 font-semibold transition ${
                    horizon === h
                      ? "bg-[#B7F56A] text-[#101510]"
                      : "text-[#A3AD9F] hover:text-[#F5F7F0]"
                  }`}
                >
                  Next {h.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="min-w-[220px] flex-1">
            <label className="mb-1.5 block text-xs text-[#A3AD9F]">Trained ML Model</label>
            <select
              value={selectedModelId ?? ""}
              onChange={(e) => setSelectedModelId(Number(e.target.value))}
              className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} {m.is_best ? "(Best RMSE)" : ""} · R²{" "}
                  {m.evaluation?.r2_score.toFixed(3)}
                </option>
              ))}
            </select>
          </div>

          <GlowButton onClick={() => handlePredict(horizon, meterId)} disabled={predicting}>
            <Play className="h-4 w-4" />
            {predicting ? "Running Forecast..." : "Generate Forecast"}
          </GlowButton>
        </div>

        {/* Summary Metrics for Current Forecast */}
        {batch && (
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Total Forecast ({batch.horizon})</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#B7F56A]">
                {batch.total_predicted_kwh.toLocaleString()} kWh
              </div>
            </div>
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Estimated Forecast Cost</span>
              <div className="mt-2 font-display text-2xl font-bold">
                {batch.currency_symbol}
                {batch.estimated_cost.toLocaleString()}
              </div>
            </div>
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Projected Peak Load</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#D8FF9A]">
                {batch.peak_predicted_kwh.toFixed(1)} kWh/h
              </div>
            </div>
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Active Model</span>
              <div className="mt-2 truncate font-display text-base font-bold">
                {batch.model_name}
              </div>
            </div>
          </div>
        )}

        {/* Main Actual vs Forecast Chart */}
        <div className="energy-panel rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Historical Actuals vs ML Forecast Horizon
              </h2>
              <p className="text-xs text-[#A3AD9F]">
                Solid white: observed meter history · Electric lime & shaded band: recursive ML
                prediction with 95% residual interval
              </p>
            </div>
          </div>

          <div className="mt-6 h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={combinedChartData}>
                <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" stroke="#A3AD9F" fontSize={10} minTickGap={24} />
                <YAxis stroke="#A3AD9F" fontSize={11} unit=" kWh" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#101510",
                    borderColor: "#303B2F",
                    borderRadius: "12px",
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="upper_bound_kwh"
                  name="Upper Bound (kWh)"
                  stroke="none"
                  fill="#B7F56A"
                  fillOpacity={0.14}
                />
                <Line
                  type="monotone"
                  dataKey="actual_kwh"
                  name="Actual Historical (kWh)"
                  stroke="#F5F7F0"
                  strokeWidth={2.2}
                  dot={false}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="predicted_kwh"
                  name="ML Forecast (kWh)"
                  stroke="#B7F56A"
                  strokeWidth={2.6}
                  dot={false}
                  connectNulls={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model Performance Comparison */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="energy-panel overflow-x-auto rounded-2xl p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-[#B7F56A]" />
              <h2 className="font-display text-lg font-semibold">
                Model Performance Comparison (Chronological Test Split)
              </h2>
            </div>
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
                  <th className="py-2.5 pr-3">Model</th>
                  <th className="py-2.5 pr-3">MAE</th>
                  <th className="py-2.5 pr-3">RMSE</th>
                  <th className="py-2.5 pr-3">R² Score</th>
                  <th className="py-2.5 pr-3">MAPE</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B2F]/60">
                {models.map((m) => (
                  <tr key={m.id} className="hover:bg-[#101510]/50">
                    <td className="py-3 pr-3 font-medium text-[#F5F7F0]">{m.name}</td>
                    <td className="py-3 pr-3 font-mono">{m.evaluation?.mae.toFixed(2)}</td>
                    <td className="py-3 pr-3 font-mono text-[#D8FF9A]">
                      {m.evaluation?.rmse.toFixed(2)}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[#B7F56A]">
                      {m.evaluation?.r2_score.toFixed(3)}
                    </td>
                    <td className="py-3 pr-3 font-mono">{m.evaluation?.mape.toFixed(1)}%</td>
                    <td className="py-3">
                      {m.is_best ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#B7F56A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#B7F56A]">
                          <CheckCircle2 className="h-3 w-3" /> Selected
                        </span>
                      ) : (
                        <span className="text-[#A3AD9F]">Evaluated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="energy-panel rounded-2xl p-6 lg:col-span-5">
            <h2 className="font-display text-lg font-semibold">RMSE & MAE Benchmark</h2>
            <p className="text-xs text-[#A3AD9F]">Lower error bars indicate tighter accuracy</p>
            <div className="mt-4 h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelComparisonData}>
                  <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#A3AD9F" fontSize={10} />
                  <YAxis stroke="#A3AD9F" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101510",
                      borderColor: "#303B2F",
                      borderRadius: "12px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="rmse" name="RMSE (kWh)" fill="#B7F56A" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="mae" name="MAE (kWh)" fill="#A3AD9F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Feature Drivers */}
        {activeFeatureDrivers.length > 0 && (
          <div className="energy-panel rounded-2xl p-6">
            <h2 className="font-display text-lg font-semibold">
              Top ML Feature Drivers
            </h2>
            <p className="text-xs text-[#A3AD9F]">
              Normalized importance weights showing which temporal, lag, and weather signals drive predictions
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {activeFeatureDrivers.map((f) => (
                <div
                  key={f.feature}
                  className="rounded-xl border border-[#303B2F] bg-[#101510]/70 p-3.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#F5F7F0]">{f.feature}</span>
                    <span className="font-mono font-semibold text-[#B7F56A]">
                      {f.importance_pct}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#303B2F]">
                    <div
                      className="h-full rounded-full bg-[#B7F56A]"
                      style={{ width: `${Math.min(100, f.importance_pct * 2)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Prediction History */}
        <div className="energy-panel overflow-x-auto rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold">Prediction Audit History</h2>
          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Meter</th>
                <th className="py-2 pr-4">Horizon</th>
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Total Predicted</th>
                <th className="py-2">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303B2F]/60">
              {history.slice(0, 8).map((h) => (
                <tr key={h.id}>
                  <td className="py-2.5 pr-4 font-mono text-[#A3AD9F]">
                    {new Date(h.created_at).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4">{h.meter_code}</td>
                  <td className="py-2.5 pr-4 font-mono uppercase text-[#B7F56A]">{h.horizon}</td>
                  <td className="py-2.5 pr-4">{h.model_name}</td>
                  <td className="py-2.5 pr-4 font-mono">{h.total_predicted_kwh} kWh</td>
                  <td className="py-2.5 font-mono">
                    {h.currency_symbol}
                    {h.estimated_cost}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
};
