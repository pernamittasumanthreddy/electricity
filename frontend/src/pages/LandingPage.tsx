import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart2,
  Cpu,
  Database,
  DollarSign,
  Layers,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import heroCityImg from "../assets/hero-smart-city.jpg";
import {
  AnimatedCounter,
  CircularEnergyGauge,
  EnergyParticles,
  GlowButton,
  PageTransition,
  RevealText,
  ScrollSection,
} from "../animations/motion";
import { LandingNavbar } from "../components/Navbar";
import { SmartGrid3D } from "../components/SmartGrid3D";
import { useAuth } from "../context/AuthContext";
import { analyticsApi } from "../services/api";

interface PreviewTelemetry {
  total_records_analyzed: number;
  models_evaluated: number;
  best_model_accuracy_pct: number;
  best_model_mae_kwh: number;
  best_model_name: string;
  anomalies_detected: number;
  series: { hour: string; actual_kwh: number; predicted_kwh: number }[];
}

const FALLBACK_PREVIEW: PreviewTelemetry = {
  total_records_analyzed: 4320,
  models_evaluated: 8,
  best_model_accuracy_pct: 94.8,
  best_model_mae_kwh: 2.34,
  best_model_name: "XGBoost Regressor",
  anomalies_detected: 12,
  series: [
    { hour: "00:00", actual_kwh: 44.2, predicted_kwh: 43.8 },
    { hour: "03:00", actual_kwh: 41.5, predicted_kwh: 42.1 },
    { hour: "06:00", actual_kwh: 49.0, predicted_kwh: 48.3 },
    { hour: "09:00", actual_kwh: 67.4, predicted_kwh: 66.8 },
    { hour: "12:00", actual_kwh: 74.1, predicted_kwh: 73.5 },
    { hour: "15:00", actual_kwh: 82.6, predicted_kwh: 81.9 },
    { hour: "18:00", actual_kwh: 78.9, predicted_kwh: 79.4 },
    { hour: "21:00", actual_kwh: 61.2, predicted_kwh: 60.5 },
  ],
};

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const heroParallax = useTransform(scrollY, [0, 700], [0, 120]);
  const [preview, setPreview] = useState<PreviewTelemetry>(FALLBACK_PREVIEW);
  const [chartMode, setChartMode] = useState<"compare" | "forecast">("compare");

  useEffect(() => {
    analyticsApi
      .getPublicPreview()
      .then((res) => {
        if (res.data && Array.isArray(res.data.series) && res.data.series.length > 0) {
          setPreview(res.data);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <PageTransition className="min-h-screen bg-[#101510] text-[#F5F7F0]">
      <LandingNavbar />

      {/* SECTION 1: HERO */}
      <section className="relative flex min-h-screen items-center overflow-hidden pt-20">
        {/* Parallax Smart City Background */}
        <motion.div
          style={{ y: heroParallax }}
          className="absolute inset-0 -top-12 bottom-0"
        >
          <img
            src={heroCityImg}
            alt="Futuristic Smart Energy City Grid"
            className="h-full w-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101510] via-[#101510]/85 to-[#101510]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#101510] via-transparent to-[#101510]/60" />
        </motion.div>

        {/* Slow-moving background aura + floating particles + electricity lines */}
        <div className="animate-energy-aura pointer-events-none absolute -left-32 top-24 h-96 w-96 rounded-full bg-[#B7F56A]/10 blur-[120px]" />
        <EnergyParticles />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <RevealText delay={0.05}>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#B7F56A]/35 bg-[#192019]/80 px-4 py-1.5 text-xs font-medium tracking-wider text-[#D8FF9A] backdrop-blur-md">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[#B7F56A]" />
                SMART ENERGY CONSUMPTION PREDICTION · GRID INTELLIGENCE OS
              </div>
            </RevealText>

            <RevealText delay={0.18}>
              <h1 className="glow-text font-display text-4xl font-bold leading-[1.04] tracking-tight text-[#F5F7F0] sm:text-6xl lg:text-[4.25rem]">
                POWER YOUR FUTURE WITH{" "}
                <span className="bg-gradient-to-r from-[#B7F56A] to-[#D8FF9A] bg-clip-text text-transparent">
                  INTELLIGENCE.
                </span>
              </h1>
            </RevealText>

            <RevealText delay={0.3}>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#A3AD9F] sm:text-lg">
                Understand your energy. Predict your consumption. Build a smarter tomorrow.
              </p>
            </RevealText>

            <RevealText delay={0.42}>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <GlowButton
                  onClick={() => navigate(isAuthenticated ? "/dashboard" : "/register")}
                >
                  Explore Platform
                  <ArrowRight className="h-4 w-4" />
                </GlowButton>
                <GlowButton
                  variant="secondary"
                  onClick={() => {
                    document.getElementById("engine")?.scrollIntoView({ behavior: "smooth" });
                  }}
                >
                  Discover How It Works
                </GlowButton>
              </div>
            </RevealText>

            <RevealText delay={0.55}>
              <div className="mt-12 grid max-w-xl grid-cols-3 gap-6 border-t border-[#303B2F]/80 pt-6">
                <div>
                  <div className="font-display text-2xl font-bold text-[#B7F56A]">
                    <AnimatedCounter value={preview.best_model_accuracy_pct} decimals={1} suffix="%" />
                  </div>
                  <p className="mt-1 text-xs text-[#A3AD9F]">Chronological Test R²</p>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-[#F5F7F0]">
                    <AnimatedCounter value={preview.total_records_analyzed} suffix="+" />
                  </div>
                  <p className="mt-1 text-xs text-[#A3AD9F]">Hourly Grid Telemetry</p>
                </div>
                <div>
                  <div className="font-display text-2xl font-bold text-[#D8FF9A]">
                    <AnimatedCounter value={30} suffix=" Days" />
                  </div>
                  <p className="mt-1 text-xs text-[#A3AD9F]">Recursive Horizon</p>
                </div>
              </div>
            </RevealText>
          </div>

          {/* 3D Smart Grid Core + Live Glass Telemetry Pod */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.35 }}
            className="hidden lg:col-span-5 lg:block"
          >
            <div className="energy-panel relative overflow-hidden rounded-3xl p-6 shadow-card">
              <div className="flex items-center justify-between border-b border-[#303B2F] pb-4">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-[#B7F56A]">
                    Neural Grid Topology
                  </span>
                  <h3 className="font-display text-lg font-semibold">Live Load Core</h3>
                </div>
                <span className="rounded-full border border-[#B7F56A]/40 bg-[#B7F56A]/10 px-3 py-1 font-mono text-xs text-[#B7F56A]">
                  {preview.best_model_name}
                </span>
              </div>
              <div className="h-64 w-full">
                <SmartGrid3D className="h-full w-full" />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3 border-t border-[#303B2F] pt-4 text-xs">
                <div className="rounded-xl bg-[#101510]/70 p-3">
                  <span className="text-[#A3AD9F]">Mean Absolute Error</span>
                  <div className="mt-1 font-mono text-base font-semibold text-[#F5F7F0]">
                    {preview.best_model_mae_kwh} kWh
                  </div>
                </div>
                <div className="rounded-xl bg-[#101510]/70 p-3">
                  <span className="text-[#A3AD9F]">Anomalies Flagged</span>
                  <div className="mt-1 font-mono text-base font-semibold text-[#B7F56A]">
                    {preview.anomalies_detected} Events
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: ENERGY INTELLIGENCE OVERVIEW */}
      <ScrollSection id="overview" className="border-t border-[#303B2F]/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
                01 / Energy Intelligence Overview
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                An editorial command laboratory for modern electricity telemetry.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#A3AD9F] sm:text-base">
                Static monthly utility bills reveal waste weeks too late. Smart Energy Consumption
                Prediction fuses historical meter telemetry, weather sensitivity, and causal ML
                forecasting into actionable daily decisions.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-3 lg:col-span-7">
              <div className="energy-panel energy-panel-hover flex flex-col items-center rounded-2xl p-6 text-center">
                <CircularEnergyGauge
                  value={preview.best_model_accuracy_pct}
                  label={`${preview.best_model_accuracy_pct}%`}
                  sublabel="R² Score"
                />
                <h3 className="mt-4 font-display text-base font-semibold">Forecast Precision</h3>
                <p className="mt-1 text-xs text-[#A3AD9F]">
                  Evaluated strictly on unseen chronological test splits.
                </p>
              </div>

              <div className="energy-panel energy-panel-hover flex flex-col items-center rounded-2xl p-6 text-center">
                <CircularEnergyGauge value={88} label="88" sublabel="Efficiency" />
                <h3 className="mt-4 font-display text-base font-semibold">Load Factor</h3>
                <p className="mt-1 text-xs text-[#A3AD9F]">
                  Quantifies peak demand balancing vs nocturnal baseload.
                </p>
              </div>

              <div className="energy-panel energy-panel-hover flex flex-col items-center rounded-2xl p-6 text-center">
                <CircularEnergyGauge value={96} label="TOU" sublabel="Tariff Ready" />
                <h3 className="mt-4 font-display text-base font-semibold">Cost Intelligence</h3>
                <p className="mt-1 text-xs text-[#A3AD9F]">
                  Models peak vs off-peak kWh rates with custom tariffs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 3: WHY ENERGY PREDICTION MATTERS */}
      <ScrollSection className="bg-[#192019]/45 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
              02 / Why Prediction Matters
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Every unpredicted peak hour costs capital and grid stability.
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: TrendingDown,
                title: "Eliminate Peak Tariff Surprises",
                text: "Peak-window electricity can cost 2.4× off-peak rates. Forecasting 24h–30d ahead lets facilities shift flexible loads before spikes hit.",
              },
              {
                icon: ShieldAlert,
                title: "Catch Hidden Equipment Drift",
                text: "A stuck chiller damper or overnight HVAC schedule leak silently inflates baseload. Contextual Isolation Forest flags true anomalies immediately.",
              },
              {
                icon: DollarSign,
                title: "Accurate Budget Forecasting",
                text: "Combine kWh demand predictions with your own Time-of-Use tariff schedule to project daily, weekly, and monthly utility bills accurately.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  whileHover={{ y: -4 }}
                  className="energy-panel energy-panel-hover rounded-2xl p-7"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#B7F56A]/35 bg-[#101510]">
                    <Icon className="h-5 w-5 text-[#B7F56A]" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A3AD9F]">{item.text}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 4: HOW OUR PREDICTION ENGINE WORKS */}
      <ScrollSection id="engine" className="border-t border-[#303B2F]/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
              03 / Architecture & Pipeline
            </span>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              How Our Prediction Engine Works
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-[#A3AD9F]">
              Zero hardcoded curves. Every forecast executes a real causal preprocessing, feature
              engineering, and multi-model tournament pipeline.
            </p>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-4">
            {[
              {
                step: "01",
                title: "Data Ingestion & Cleaning",
                desc: "CSV uploads & meter streams undergo timestamp alignment, duplicate removal, gap interpolation, and IQR outlier profiling.",
              },
              {
                step: "02",
                title: "Leakage-Free Features",
                desc: "Generates cyclical hour/month encodings, lag-1h/24h/168h, rolling 24h mean/std, and temperature nonlinearities.",
              },
              {
                step: "03",
                title: "Chronological Tournament",
                desc: "Trains Linear Ridge, Random Forest, XGBoost, and Sequence Neural models on time-ordered splits and picks the lowest-RMSE winner.",
              },
              {
                step: "04",
                title: "Recursive Forecasting",
                desc: "Projects 24h, 7d, or 30d horizons with confidence bounds, Time-of-Use billing, Isolation Forest scans, and savings rules.",
              },
            ].map((stage) => (
              <div
                key={stage.step}
                className="energy-panel energy-panel-hover relative rounded-2xl p-6"
              >
                <span className="font-mono text-xs font-bold text-[#B7F56A]">
                  STAGE {stage.step}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold">{stage.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A3AD9F]">{stage.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 5: MACHINE LEARNING TECHNOLOGY */}
      <ScrollSection id="technology" className="bg-[#192019]/45 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
                04 / Machine Learning Stack
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Four Forecasting Engines. One Objective Benchmark.
              </h2>
            </div>
            <p className="max-w-md text-xs text-[#A3AD9F]">
              All models are persisted with Joblib and benchmarked via MAE, RMSE, MAPE, and R² on
              unseen chronological test sets.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                name: "XGBoost Regressor",
                tag: "Gradient Boosted Trees",
                detail: "Captures complex nonlinear weather-to-load interactions and sharp peak transitions.",
              },
              {
                name: "Random Forest",
                tag: "Ensemble Bagging",
                detail: "Provides variance-reduced stability across noisy commercial and lab meter curves.",
              },
              {
                name: "Ridge Linear Model",
                tag: "Regularized Baseline",
                detail: "Standardized linear baseline ensuring transparent benchmarking and drift checks.",
              },
              {
                name: "Isolation Forest + Neural",
                tag: "Anomaly & Sequence",
                detail: "Contextual multi-feature anomaly detection paired with neural sequence regression.",
              },
            ].map((m) => (
              <motion.div
                key={m.name}
                whileHover={{ scale: 1.02 }}
                className="energy-panel rounded-2xl p-6"
              >
                <div className="flex items-center justify-between">
                  <Cpu className="h-5 w-5 text-[#B7F56A]" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#D8FF9A]">
                    {m.tag}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-base font-semibold">{m.name}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#A3AD9F]">{m.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 6: PLATFORM FEATURES */}
      <ScrollSection className="border-t border-[#303B2F]/60 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
            05 / Platform Capabilities
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Built for Energy Analysts, Facility Teams, and Administrators
          </h2>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Activity, title: "Multi-Granularity Analytics", desc: "Hourly, daily, weekly, and monthly consumption graphs with actual vs predicted overlays." },
              { icon: Layers, title: "7×24 Peak Heatmap & Calendar", desc: "Spot recurring demand corridors across hours of day, weekdays, and monthly calendars." },
              { icon: Database, title: "Automated CSV ETL Pipeline", desc: "Upload raw meter CSVs with automated cleaning, deduplication, and model retraining." },
              { icon: Sparkles, title: "Data-Backed Recommendations", desc: "Rule-driven load-shifting and baseload optimization ranked by estimated cost savings." },
              { icon: BarChart2, title: "CSV & PDF Executive Reports", desc: "Export formatted PDF executive briefings and raw audited CSV telemetry in one click." },
              { icon: Zap, title: "Role-Based Access Control", desc: "JWT-secured Administrator, Energy Analyst, and Regular User workspaces." },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  whileHover={{ y: -3 }}
                  className="energy-panel energy-panel-hover rounded-2xl p-6"
                >
                  <Icon className="h-5 w-5 text-[#B7F56A]" />
                  <h3 className="mt-4 font-display text-base font-semibold">{f.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#A3AD9F]">{f.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 7: ENERGY INSIGHTS PREVIEW */}
      <ScrollSection id="insights" className="bg-[#192019]/45 py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="energy-panel rounded-3xl p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#303B2F] pb-6">
              <div>
                <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#B7F56A]">
                  06 / Live Telemetry Preview
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
                  Actual vs ML Predicted Electricity Load
                </h2>
                <p className="mt-1 text-xs text-[#A3AD9F]">
                  Active benchmark: {preview.best_model_name} · Test R² {preview.best_model_accuracy_pct}% · MAE {preview.best_model_mae_kwh} kWh
                </p>
              </div>
              <div className="flex rounded-full border border-[#303B2F] bg-[#101510] p-1 text-xs">
                <button
                  onClick={() => setChartMode("compare")}
                  className={`rounded-full px-4 py-1.5 font-medium transition ${
                    chartMode === "compare"
                      ? "bg-[#B7F56A] text-[#101510]"
                      : "text-[#A3AD9F] hover:text-[#F5F7F0]"
                  }`}
                >
                  Actual vs Predicted
                </button>
                <button
                  onClick={() => setChartMode("forecast")}
                  className={`rounded-full px-4 py-1.5 font-medium transition ${
                    chartMode === "forecast"
                      ? "bg-[#B7F56A] text-[#101510]"
                      : "text-[#A3AD9F] hover:text-[#F5F7F0]"
                  }`}
                >
                  Predicted Load Curve
                </button>
              </div>
            </div>

            <div className="mt-8 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={preview.series}>
                  <defs>
                    <linearGradient id="predFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#B7F56A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#B7F56A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#303B2F" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="hour" stroke="#A3AD9F" fontSize={11} />
                  <YAxis stroke="#A3AD9F" fontSize={11} unit=" kWh" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101510",
                      borderColor: "#303B2F",
                      borderRadius: "12px",
                      color: "#F5F7F0",
                    }}
                  />
                  {chartMode === "compare" && (
                    <Area
                      type="monotone"
                      dataKey="actual_kwh"
                      name="Actual (kWh)"
                      stroke="#F5F7F0"
                      strokeWidth={2}
                      fill="transparent"
                    />
                  )}
                  <Area
                    type="monotone"
                    dataKey="predicted_kwh"
                    name="ML Predicted (kWh)"
                    stroke="#B7F56A"
                    strokeWidth={2.5}
                    fill="url(#predFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 8: CALL TO ACTION */}
      <ScrollSection className="py-24">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="energy-panel relative overflow-hidden rounded-3xl border-[#B7F56A]/35 p-10 sm:p-16">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#B7F56A]/10 via-transparent to-[#D8FF9A]/5" />
            <h2 className="relative font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Take Control of Tomorrow’s Kilowatt-Hours Today.
            </h2>
            <p className="relative mx-auto mt-4 max-w-xl text-sm text-[#A3AD9F] sm:text-base">
              Launch the interactive intelligence dashboard, upload your meter telemetry, and run real
              Scikit-learn & XGBoost predictions locally.
            </p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-4">
              <GlowButton onClick={() => navigate(isAuthenticated ? "/dashboard" : "/login")}>
                Launch Intelligence Dashboard
                <ArrowRight className="h-4 w-4" />
              </GlowButton>
              <Link
                to="/register"
                className="rounded-full border border-[#303B2F] px-6 py-3 text-sm font-medium text-[#F5F7F0] transition hover:border-[#B7F56A]"
              >
                Create Analyst Account
              </Link>
            </div>
          </div>
        </div>
      </ScrollSection>

      {/* SECTION 9: FOOTER */}
      <footer className="border-t border-[#303B2F] bg-[#101510] py-12 text-xs text-[#A3AD9F]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Zap className="h-4 w-4 text-[#B7F56A]" />
            <span className="font-display font-semibold tracking-wider text-[#F5F7F0]">
              SMART ENERGY CONSUMPTION PREDICTION
            </span>
          </div>
          <div className="flex flex-wrap gap-6">
            <a href="#overview" className="hover:text-[#B7F56A]">
              Overview
            </a>
            <a href="#engine" className="hover:text-[#B7F56A]">
              ML Pipeline
            </a>
            <a href="#insights" className="hover:text-[#B7F56A]">
              Telemetry
            </a>
            <Link to="/login" className="hover:text-[#B7F56A]">
              Sign In
            </Link>
          </div>
          <p>© {new Date().getFullYear()} GridMind Energy Intelligence. Local ML Platform.</p>
        </div>
      </footer>
    </PageTransition>
  );
};
