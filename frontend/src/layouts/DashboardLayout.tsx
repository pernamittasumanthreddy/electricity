import React, { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  Cpu,
  Database,
  DollarSign,
  GitCompare,
  LogOut,
  Menu,
  Shield,
  Sliders,
  X,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services/api";
import type { NotificationItem } from "../types";

export const DashboardLayout: React.FC<{
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}> = ({ children, title, subtitle, actions }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    authApi
      .getNotifications()
      .then((res) => setNotifications(res.data.results || res.data || []))
      .catch(() => {});
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markAllRead = async () => {
    await authApi.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  const navItems = [
    { to: "/dashboard", label: "Intelligence Hub", icon: BarChart3 },
    { to: "/forecasting", label: "ML Forecasting", icon: Cpu },
    { to: "/compare", label: "Meter Comparison", icon: GitCompare },
    { to: "/anomalies", label: "Anomalies & Insights", icon: AlertTriangle },
    { to: "/datasets", label: "Datasets & ETL", icon: Database },
    { to: "/tariffs", label: "Tariffs & Profile", icon: DollarSign },
  ];

  if (user?.role === "ADMIN") {
    navItems.push({ to: "/admin", label: "Admin Control", icon: Shield });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#101510] p-4">
      <div>
        <Link to="/" className="mb-8 flex items-center gap-3 px-2 pt-1">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#B7F56A]/50 bg-[#192019] shadow-glow-sm">
            <Zap className="h-4 w-4 text-[#B7F56A]" />
          </div>
          <div>
            <span className="block font-display text-sm font-bold tracking-wider text-[#F5F7F0]">
              SMART ENERGY
            </span>
            <span className="block text-[10px] uppercase tracking-[0.2em] text-[#B7F56A]">
              GridMind OS
            </span>
          </div>
        </Link>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "border border-[#B7F56A]/40 bg-[#192019] text-[#B7F56A] shadow-glow-sm"
                      : "border border-transparent text-[#A3AD9F] hover:bg-[#192019]/60 hover:text-[#F5F7F0]"
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#303B2F] pt-4">
        <div className="rounded-xl border border-[#303B2F] bg-[#192019]/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#F5F7F0]">{user?.username}</span>
            <span className="rounded-full border border-[#B7F56A]/40 bg-[#B7F56A]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#B7F56A]">
              {user?.role}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-[#A3AD9F]">
            {user?.profile?.facility_name || "Smart Facility"}
          </p>
        </div>

        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#303B2F] py-2 text-xs font-medium text-[#A3AD9F] transition hover:border-red-400/50 hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#101510] text-[#F5F7F0]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#303B2F] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 border-r border-[#303B2F] bg-[#101510]">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#303B2F] bg-[#101510]/85 backdrop-blur-xl">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileOpen(true)}
                className="rounded-lg border border-[#303B2F] p-2 text-[#F5F7F0] lg:hidden"
                aria-label="Open Navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#B7F56A]" />
                  <h1 className="font-display text-lg font-bold tracking-tight sm:text-xl">
                    {title}
                  </h1>
                </div>
                {subtitle && <p className="text-xs text-[#A3AD9F]">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {actions}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative rounded-xl border border-[#303B2F] bg-[#192019] p-2.5 text-[#F5F7F0] transition hover:border-[#B7F56A]/60"
                  aria-label="Smart Alert Center"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#B7F56A] text-[10px] font-bold text-[#101510]">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#303B2F] bg-[#192019] p-4 shadow-card">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#B7F56A]">
                        Smart Alert Center
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={markAllRead}
                          className="text-[11px] text-[#A3AD9F] hover:text-[#F5F7F0]"
                        >
                          Mark all read
                        </button>
                        <button onClick={() => setNotifOpen(false)}>
                          <X className="h-4 w-4 text-[#A3AD9F]" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-72 space-y-2 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="py-4 text-center text-xs text-[#A3AD9F]">
                          No alerts right now.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`rounded-xl border p-2.5 text-xs ${
                              n.is_read
                                ? "border-[#303B2F]/60 bg-[#101510]/40 text-[#A3AD9F]"
                                : "border-[#B7F56A]/40 bg-[#101510]/80 text-[#F5F7F0]"
                            }`}
                          >
                            <div className="font-semibold">{n.title}</div>
                            <p className="mt-0.5 text-[11px] text-[#A3AD9F]">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
              <Link
                to="/tariffs"
                className="hidden rounded-xl border border-[#303B2F] bg-[#192019] p-2.5 text-[#A3AD9F] transition hover:border-[#B7F56A]/60 hover:text-[#F5F7F0] sm:flex"
                title="Settings & Tariffs"
              >
                <Sliders className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};
