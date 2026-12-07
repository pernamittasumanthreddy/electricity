import React, { useEffect, useState } from "react";
import { Cpu, Database, Shield, Users } from "lucide-react";
import { PageTransition } from "../animations/motion";
import { DashboardLayout } from "../layouts/DashboardLayout";
import {
  analyticsApi,
  anomaliesApi,
  authApi,
  datasetsApi,
  forecastingApi,
} from "../services/api";
import type { AnomalyItem, MLModelItem, UploadedDataset, User } from "../types";

export const AdminPanelPage: React.FC = () => {
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [models, setModels] = useState<MLModelItem[]>([]);
  const [datasets, setDatasets] = useState<UploadedDataset[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [msg, setMsg] = useState("");

  const loadAdmin = async () => {
    const [sumRes, uRes, mRes, dRes, aRes] = await Promise.all([
      analyticsApi.getAdminSummary(),
      authApi.getUsers(),
      forecastingApi.getModels(),
      datasetsApi.list(),
      anomaliesApi.list(),
    ]);
    setSummary(sumRes.data);
    setUsers(uRes.data.results || uRes.data || []);
    setModels(mRes.data.results || mRes.data || []);
    setDatasets(dRes.data.results || dRes.data || []);
    setAnomalies(aRes.data.results || aRes.data || []);
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const handleRoleChange = async (userId: number, role: string) => {
    await authApi.updateUser(userId, { role });
    setMsg("User role updated.");
    await loadAdmin();
  };

  const handleToggleActive = async (userId: number, currentActive: boolean) => {
    try {
      await authApi.updateUser(userId, { is_active: !currentActive });
      setMsg("User status updated.");
      await loadAdmin();
    } catch (err: unknown) {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Could not update user status.";
      setMsg(detail);
    }
  };

  const handleActivateModel = async (id: number) => {
    await forecastingApi.activateModel(id);
    setMsg("Active forecasting model switched.");
    await loadAdmin();
  };

  return (
    <DashboardLayout
      title="Administrator Control Center"
      subtitle="Manage user roles, monitor datasets, activate forecasting models, and audit system telemetry"
    >
      <PageTransition className="space-y-6">
        {msg && (
          <div className="rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {msg}
          </div>
        )}

        {/* System Analytics KPIs */}
        {summary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: "Total Users", val: summary.total_users },
              { label: "Energy Meters", val: summary.total_meters },
              { label: "Hourly Records", val: summary.total_records.toLocaleString() },
              { label: "Trained ML Models", val: summary.trained_models },
              { label: "Open Anomalies", val: summary.open_anomalies },
            ].map((item) => (
              <div key={item.label} className="energy-panel rounded-2xl p-5">
                <span className="text-xs text-[#A3AD9F]">{item.label}</span>
                <div className="mt-2 font-display text-2xl font-bold text-[#B7F56A]">
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* User Management */}
        <div className="energy-panel overflow-x-auto rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#B7F56A]" />
            <h2 className="font-display text-lg font-semibold">User & Role Management</h2>
          </div>

          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
                <th className="py-2.5 pr-4">Username</th>
                <th className="py-2.5 pr-4">Email</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303B2F]/60">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-medium text-[#F5F7F0]">{u.username}</td>
                  <td className="py-3 pr-4 text-[#A3AD9F]">{u.email}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded-lg border border-[#303B2F] bg-[#101510] px-2.5 py-1 text-xs text-[#F5F7F0]"
                    >
                      <option value="ADMIN">ADMIN</option>
                      <option value="ANALYST">ANALYST</option>
                      <option value="USER">USER</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        u.is_active
                          ? "bg-[#B7F56A]/15 text-[#B7F56A]"
                          : "bg-red-500/15 text-red-300"
                      }`}
                    >
                      {u.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td className="py-3">
                    <button
                      onClick={() => handleToggleActive(u.id, u.is_active)}
                      className="rounded-lg border border-[#303B2F] px-3 py-1 text-[11px] hover:border-[#B7F56A]"
                    >
                      {u.is_active ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ML Models Management */}
        <div className="energy-panel overflow-x-auto rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#B7F56A]" />
            <h2 className="font-display text-lg font-semibold">Forecasting Model Registry</h2>
          </div>

          <table className="mt-4 w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#303B2F] text-[#A3AD9F]">
                <th className="py-2 pr-4">Model</th>
                <th className="py-2 pr-4">Meter</th>
                <th className="py-2 pr-4">Version</th>
                <th className="py-2 pr-4">RMSE</th>
                <th className="py-2 pr-4">R²</th>
                <th className="py-2">Active</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#303B2F]/60">
              {models.slice(0, 12).map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 pr-4 font-medium text-[#F5F7F0]">{m.name}</td>
                  <td className="py-2.5 pr-4 font-mono">{m.meter_code}</td>
                  <td className="py-2.5 pr-4 font-mono text-[#A3AD9F]">{m.version}</td>
                  <td className="py-2.5 pr-4 font-mono">{m.evaluation?.rmse.toFixed(2)}</td>
                  <td className="py-2.5 pr-4 font-mono text-[#B7F56A]">
                    {m.evaluation?.r2_score.toFixed(3)}
                  </td>
                  <td className="py-2.5">
                    {m.is_active ? (
                      <span className="rounded-full bg-[#B7F56A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#B7F56A]">
                        Active
                      </span>
                    ) : (
                      <button
                        onClick={() => handleActivateModel(m.id)}
                        className="rounded-lg border border-[#303B2F] px-2.5 py-1 text-[11px] hover:border-[#B7F56A]"
                      >
                        Activate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Datasets & Recent Anomalies */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="energy-panel rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#B7F56A]" />
              <h2 className="font-display text-base font-semibold">Uploaded Datasets</h2>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              {datasets.length === 0 ? (
                <p className="text-[#A3AD9F]">No user-uploaded datasets yet.</p>
              ) : (
                datasets.slice(0, 5).map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl border border-[#303B2F] bg-[#101510]/60 p-3"
                  >
                    <span>{d.name}</span>
                    <span className="font-mono text-[#B7F56A]">{d.cleaned_rows} rows</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="energy-panel rounded-2xl p-6">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#B7F56A]" />
              <h2 className="font-display text-base font-semibold">Recent Anomaly Alerts</h2>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              {anomalies.slice(0, 5).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between rounded-xl border border-[#303B2F] bg-[#101510]/60 p-3"
                >
                  <span className="truncate pr-3">
                    {a.meter_code} · {a.consumption_kwh} kWh
                  </span>
                  <span className="font-mono text-[#D8FF9A]">{a.severity}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
};
