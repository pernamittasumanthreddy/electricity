import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const LandingNavbar: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-[#303B2F]/60 bg-[#101510]/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#B7F56A]/50 bg-[#192019] shadow-glow-sm">
            <Zap className="h-4 w-4 text-[#B7F56A]" />
          </div>
          <div>
            <span className="block font-display text-sm font-bold tracking-wider text-[#F5F7F0]">
              SMART ENERGY
            </span>
            <span className="block text-[10px] uppercase tracking-[0.22em] text-[#B7F56A]">
              Consumption Prediction
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 text-sm text-[#A3AD9F] md:flex">
          <a href="#overview" className="transition hover:text-[#F5F7F0]">
            Overview
          </a>
          <a href="#engine" className="transition hover:text-[#F5F7F0]">
            Prediction Engine
          </a>
          <a href="#technology" className="transition hover:text-[#F5F7F0]">
            ML Stack
          </a>
          <a href="#insights" className="transition hover:text-[#F5F7F0]">
            Live Telemetry
          </a>
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated ? (
            <Link
              to="/dashboard"
              className="rounded-full bg-[#B7F56A] px-5 py-2 text-xs font-semibold uppercase tracking-wider text-[#101510] shadow-glow-sm transition hover:bg-[#D8FF9A]"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full border border-[#303B2F] px-4 py-2 text-xs font-medium text-[#F5F7F0] transition hover:border-[#B7F56A]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#B7F56A] px-5 py-2 text-xs font-semibold text-[#101510] shadow-glow-sm transition hover:bg-[#D8FF9A]"
              >
                Explore Platform
              </Link>
            </>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-[#303B2F] p-2 text-[#F5F7F0] md:hidden"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-[#303B2F] bg-[#101510] px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3 text-sm text-[#A3AD9F]">
            <a href="#overview" onClick={() => setOpen(false)}>
              Overview
            </a>
            <a href="#engine" onClick={() => setOpen(false)}>
              Prediction Engine
            </a>
            <a href="#technology" onClick={() => setOpen(false)}>
              ML Stack
            </a>
            <a href="#insights" onClick={() => setOpen(false)}>
              Live Telemetry
            </a>
            <div className="mt-2 flex gap-3">
              <Link
                to={isAuthenticated ? "/dashboard" : "/login"}
                className="flex-1 rounded-full bg-[#B7F56A] py-2 text-center text-xs font-semibold text-[#101510]"
              >
                {isAuthenticated ? "Dashboard" : "Sign In"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
