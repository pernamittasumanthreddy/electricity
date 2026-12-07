import React, { useEffect, useState } from "react";
import { DollarSign, Save, UserCheck } from "lucide-react";
import { GlowButton, PageTransition } from "../animations/motion";
import { useAuth } from "../context/AuthContext";
import { DashboardLayout } from "../layouts/DashboardLayout";
import { authApi, energyApi } from "../services/api";
import type { ElectricityTariff } from "../types";

export const TariffsProfilePage: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [tariffs, setTariffs] = useState<ElectricityTariff[]>([]);
  const [costSummary, setCostSummary] = useState<{
    daily_kwh: number;
    daily_cost: number;
    weekly_cost: number;
    monthly_cost: number;
    flat_monthly_cost: number;
    potential_savings_monthly: number;
    tariff: ElectricityTariff;
  } | null>(null);

  const [tariffForm, setTariffForm] = useState({
    name: "Custom Facility TOU Tariff",
    currency: "USD",
    currency_symbol: "$",
    flat_rate_per_kwh: 0.14,
    peak_rate_per_kwh: 0.24,
    off_peak_rate_per_kwh: 0.08,
    peak_start_hour: 17,
    peak_end_hour: 21,
    use_time_of_use: true,
    is_default: true,
  });

  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    organization: user?.profile?.organization || "",
    facility_name: user?.profile?.facility_name || "",
    alert_threshold_pct: user?.profile?.alert_threshold_pct ?? 20,
    monthly_budget_limit: user?.profile?.monthly_budget_limit ?? 1500,
  });
  const [msg, setMsg] = useState("");

  const loadTariffsAndCost = async () => {
    const [tRes, cRes] = await Promise.all([energyApi.getTariffs(), energyApi.getCostEstimate()]);
    const tList: ElectricityTariff[] = tRes.data.results || tRes.data || [];
    setTariffs(tList);
    setCostSummary(cRes.data);
  };

  useEffect(() => {
    loadTariffsAndCost();
  }, []);

  const handleSaveTariff = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    await energyApi.createTariff(tariffForm);
    await loadTariffsAndCost();
    setMsg("Custom electricity tariff saved and set as active billing profile.");
  };

  const handleActivateTariff = async (id: number) => {
    await energyApi.updateTariff(id, { is_default: true });
    await loadTariffsAndCost();
    setMsg("Active tariff updated.");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    await authApi.updateProfile(profileForm);
    await refreshProfile();
    setMsg("User profile and alert thresholds updated.");
  };

  const sym = costSummary?.tariff.currency_symbol || "$";

  return (
    <DashboardLayout
      title="Tariffs, Cost Estimation & Profile"
      subtitle="Configure custom kWh electricity rates, Time-of-Use windows, and facility alert thresholds"
    >
      <PageTransition className="space-y-6">
        {msg && (
          <div className="rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {msg}
          </div>
        )}

        {/* Cost Estimation Cards */}
        {costSummary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Estimated Daily Cost</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#F5F7F0]">
                {sym}
                {costSummary.daily_cost}
              </div>
              <span className="text-[11px] text-[#A3AD9F]">{costSummary.daily_kwh} kWh/day avg</span>
            </div>
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Estimated Weekly Cost</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#F5F7F0]">
                {sym}
                {costSummary.weekly_cost}
              </div>
            </div>
            <div className="energy-panel rounded-2xl border-[#B7F56A]/35 p-5">
              <span className="text-xs text-[#D8FF9A]">Estimated Monthly Bill</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#B7F56A]">
                {sym}
                {costSummary.monthly_cost}
              </div>
              <span className="text-[11px] text-[#A3AD9F]">
                Flat rate equivalent: {sym}
                {costSummary.flat_monthly_cost}
              </span>
            </div>
            <div className="energy-panel rounded-2xl p-5">
              <span className="text-xs text-[#A3AD9F]">Potential Peak-Shift Savings</span>
              <div className="mt-2 font-display text-2xl font-bold text-[#D8FF9A]">
                {sym}
                {costSummary.potential_savings_monthly}/mo
              </div>
              <span className="text-[11px] text-[#A3AD9F]">By shifting 25% of peak load</span>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Tariff Configurator */}
          <form onSubmit={handleSaveTariff} className="energy-panel rounded-2xl p-6 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-[#B7F56A]" />
                <h2 className="font-display text-lg font-semibold">
                  Configure User-Defined Electricity Tariff
                </h2>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: "Standard TOU", flat: 0.14, peak: 0.22, offPeak: 0.09, start: 17, end: 21, tou: true },
                { label: "Commercial Peak", flat: 0.16, peak: 0.28, offPeak: 0.1, start: 14, end: 20, tou: true },
                { label: "Night Saver", flat: 0.13, peak: 0.21, offPeak: 0.06, start: 16, end: 22, tou: true },
                { label: "Flat Rate", flat: 0.15, peak: 0.15, offPeak: 0.15, start: 17, end: 21, tou: false },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setTariffForm({
                      ...tariffForm,
                      name: `${preset.label} Plan`,
                      flat_rate_per_kwh: preset.flat,
                      peak_rate_per_kwh: preset.peak,
                      off_peak_rate_per_kwh: preset.offPeak,
                      peak_start_hour: preset.start,
                      peak_end_hour: preset.end,
                      use_time_of_use: preset.tou,
                    })
                  }
                  className="rounded-full border border-[#303B2F] bg-[#101510] px-3 py-1 text-[11px] text-[#A3AD9F] transition hover:border-[#B7F56A] hover:text-[#B7F56A]"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs text-[#A3AD9F]">Tariff Plan Name</label>
                <input
                  type="text"
                  required
                  value={tariffForm.name}
                  onChange={(e) => setTariffForm({ ...tariffForm, name: e.target.value })}
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Currency Symbol</label>
                <input
                  type="text"
                  maxLength={4}
                  value={tariffForm.currency_symbol}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, currency_symbol: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Flat Rate (/kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffForm.flat_rate_per_kwh}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, flat_rate_per_kwh: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Peak Rate (/kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffForm.peak_rate_per_kwh}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, peak_rate_per_kwh: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Off-Peak Rate (/kWh)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={tariffForm.off_peak_rate_per_kwh}
                  onChange={(e) =>
                    setTariffForm({
                      ...tariffForm,
                      off_peak_rate_per_kwh: Number(e.target.value),
                    })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Peak Start Hour (0-23)</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={tariffForm.peak_start_hour}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, peak_start_hour: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Peak End Hour (0-23)</label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={tariffForm.peak_end_hour}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, peak_end_hour: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0]"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-[#A3AD9F]">
                <input
                  type="checkbox"
                  checked={tariffForm.use_time_of_use}
                  onChange={(e) =>
                    setTariffForm({ ...tariffForm, use_time_of_use: e.target.checked })
                  }
                  className="accent-[#B7F56A]"
                />
                Use Time-of-Use Peak/Off-Peak Pricing
              </label>

              <GlowButton type="submit">
                <Save className="h-4 w-4" /> Save & Activate Tariff
              </GlowButton>
            </div>

            {/* Saved Tariffs */}
            <div className="mt-6 space-y-2 border-t border-[#303B2F] pt-4">
              <span className="text-xs font-semibold text-[#A3AD9F]">Saved Tariff Profiles</span>
              {tariffs.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between rounded-xl border border-[#303B2F] bg-[#101510]/60 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-medium text-[#F5F7F0]">{t.name}</span>
                    <span className="ml-2 font-mono text-[#A3AD9F]">
                      {t.currency_symbol}
                      {t.peak_rate_per_kwh} peak / {t.currency_symbol}
                      {t.off_peak_rate_per_kwh} off-peak
                    </span>
                  </div>
                  {t.is_default ? (
                    <span className="rounded-full bg-[#B7F56A]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#B7F56A]">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleActivateTariff(t.id)}
                      className="text-[#B7F56A] hover:underline"
                    >
                      Activate
                    </button>
                  )}
                </div>
              ))}
            </div>
          </form>

          {/* Profile Settings */}
          <form onSubmit={handleSaveProfile} className="energy-panel rounded-2xl p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-[#B7F56A]" />
              <h2 className="font-display text-lg font-semibold">Profile & Alert Settings</h2>
            </div>

            <div className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#A3AD9F]">First Name</label>
                  <input
                    type="text"
                    value={profileForm.first_name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, first_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A3AD9F]">Last Name</label>
                  <input
                    type="text"
                    value={profileForm.last_name}
                    onChange={(e) =>
                      setProfileForm({ ...profileForm, last_name: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Organization</label>
                <input
                  type="text"
                  value={profileForm.organization}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, organization: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-[#A3AD9F]">Facility Name</label>
                <input
                  type="text"
                  value={profileForm.facility_name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, facility_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#A3AD9F]">Spike Alert (%)</label>
                  <input
                    type="number"
                    value={profileForm.alert_threshold_pct}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        alert_threshold_pct: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A3AD9F]">Monthly Budget</label>
                  <input
                    type="number"
                    value={profileForm.monthly_budget_limit}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        monthly_budget_limit: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0]"
                  />
                </div>
              </div>

              <GlowButton type="submit" className="w-full">
                Update Profile
              </GlowButton>
            </div>
          </form>
        </div>
      </PageTransition>
    </DashboardLayout>
  );
};
