import React, { useEffect, useState } from "react";
import { Cpu, Database, Eye, FileSpreadsheet, UploadCloud } from "lucide-react";
import { GlowButton, PageTransition } from "../animations/motion";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { datasetsApi, energyApi, forecastingApi } from "../services/api";
import type { EnergyMeter, UploadedDataset } from "../types";

export const DatasetsPage: React.FC = () => {
  const [datasets, setDatasets] = useState<UploadedDataset[]>([]);
  const [meters, setMeters] = useState<EnergyMeter[]>([]);
  const [selectedMeterId, setSelectedMeterId] = useState<string>("");
  const [datasetName, setDatasetName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [training, setTraining] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<{
    columns: string[];
    rows: Record<string, string | number>[];
  } | null>(null);

  const loadAll = async () => {
    const [dRes, mRes] = await Promise.all([datasetsApi.list(), energyApi.getMeters()]);
    setDatasets(dRes.data.results || dRes.data || []);
    const mList: EnergyMeter[] = mRes.data.results || mRes.data || [];
    setMeters(mList);
    if (mList.length > 0 && !selectedMeterId) {
      setSelectedMeterId(String(mList[0].id));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select a .csv file first.");
      return;
    }
    setUploading(true);
    setError("");
    setMessage("");
    const fd = new FormData();
    fd.append("file", file);
    if (datasetName.trim()) fd.append("name", datasetName.trim());
    if (selectedMeterId) fd.append("meter_id", selectedMeterId);

    try {
      const res = await datasetsApi.upload(fd);
      setMessage(
        `Ingested '${res.data.name}': ${res.data.cleaned_rows} cleaned rows (${res.data.duplicates_removed} duplicates removed, ${res.data.missing_filled} missing values imputed).`
      );
      setFile(null);
      setDatasetName("");
      await loadAll();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Dataset upload failed.";
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (id: number) => {
    const res = await datasetsApi.preview(id);
    setPreview({ columns: res.data.columns, rows: res.data.rows });
  };

  const handleTrainAfterUpload = async () => {
    if (!selectedMeterId) return;
    setTraining(true);
    setMessage("");
    setError("");
    try {
      const res = await forecastingApi.trainModels({ meter_id: Number(selectedMeterId) });
      setMessage(res.data.detail);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Training failed.";
      setError(msg);
    } finally {
      setTraining(false);
    }
  };

  return (
    <DashboardLayout
      title="Dataset Upload & ETL Pipeline"
      subtitle="Upload historical electricity CSV datasets with automated cleaning, deduplication, and ML retraining"
      actions={
        <GlowButton variant="secondary" onClick={handleTrainAfterUpload} disabled={training}>
          <Cpu className="h-4 w-4" />
          {training ? "Training Models..." : "Train Models on Meter"}
        </GlowButton>
      }
    >
      <PageTransition className="space-y-6">
        {message && (
          <div className="rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        {/* Upload Form */}
        <form onSubmit={handleUpload} className="energy-panel rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-[#B7F56A]" />
            <h2 className="font-display text-lg font-semibold">Upload Energy Telemetry CSV</h2>
          </div>
          <p className="mt-1 text-xs text-[#A3AD9F]">
            Required columns: <code className="text-[#D8FF9A]">timestamp</code> and{" "}
            <code className="text-[#D8FF9A]">consumption_kwh</code>. Optional:{" "}
            <code>temperature</code>, <code>humidity</code>, <code>meter_id</code>.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">Dataset Label</label>
              <input
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                placeholder="e.g. Q4 Smart Meter Telemetry"
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2.5 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">Default Target Meter</label>
              <select
                value={selectedMeterId}
                onChange={(e) => setSelectedMeterId(e.target.value)}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2.5 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              >
                {meters.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.meter_code} · {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">CSV File (max 20MB)</label>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-xs text-[#A3AD9F] file:mr-3 file:rounded-lg file:border-0 file:bg-[#B7F56A] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-[#101510]"
              />
            </div>
          </div>

          <div className="mt-5">
            <GlowButton type="submit" disabled={uploading}>
              <Database className="h-4 w-4" />
              {uploading ? "Cleaning & Ingesting..." : "Upload & Run Preprocessing"}
            </GlowButton>
          </div>
        </form>

        {/* Uploaded Datasets Table */}
        <div className="energy-panel overflow-x-auto rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-[#B7F56A]" />
            <h2 className="font-display text-lg font-semibold">Ingested Datasets</h2>
          </div>

          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Meter</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 pr-4">Cleaned Rows</th>
                <th className="py-2.5 pr-4">Dupes Removed</th>
                <th className="py-2.5 pr-4">Outliers (IQR)</th>
                <th className="py-2.5">Preview</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303B2F]/60">
              {datasets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-[#A3AD9F]">
                    No custom CSV uploads yet. Seeded telemetry is active; upload a CSV above anytime.
                  </td>
                </tr>
              ) : (
                datasets.map((d) => (
                  <tr key={d.id}>
                    <td className="py-3 pr-4 font-medium text-[#F5F7F0]">{d.name}</td>
                    <td className="py-3 pr-4 font-mono">{d.meter_code}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-[#B7F56A]/15 px-2.5 py-0.5 font-mono text-[10px] text-[#B7F56A]">
                        {d.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono">{d.cleaned_rows}</td>
                    <td className="py-3 pr-4 font-mono">{d.duplicates_removed}</td>
                    <td className="py-3 pr-4 font-mono">{d.outlier_count}</td>
                    <td className="py-3">
                      <button
                        onClick={() => handlePreview(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#303B2F] px-2.5 py-1 text-[11px] hover:border-[#B7F56A]"
                      >
                        <Eye className="h-3 w-3 text-[#B7F56A]" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Preview Modal/Panel */}
        {preview && (
          <div className="energy-panel overflow-x-auto rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold">CSV Sample Preview (First 25 Rows)</h3>
              <button
                onClick={() => setPreview(null)}
                className="text-xs text-[#A3AD9F] hover:text-[#F5F7F0]"
              >
                Close Preview
              </button>
            </div>
            <table className="mt-4 w-full text-left font-mono text-[11px]">
              <thead>
                <tr className="border-b border-[#303B2F] text-[#B7F56A]">
                  {preview.columns.map((c) => (
                    <th key={c} className="py-2 pr-4">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#303B2F]/50">
                {preview.rows.slice(0, 12).map((row, idx) => (
                  <tr key={idx}>
                    {preview.columns.map((c) => (
                      <td key={c} className="py-2 pr-4 text-[#A3AD9F]">
                        {String(row[c] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageTransition>
    </DashboardLayout>
  );
};
