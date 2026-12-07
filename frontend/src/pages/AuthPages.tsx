import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, KeyRound, Lock, Mail, User as UserIcon, Zap } from "lucide-react";
import { GlowButton, PageTransition } from "../animations/motion";
import { useAuth } from "../context/AuthContext";
import { authApi } from "../services/api";

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(username, password);
      navigate("/dashboard");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string; non_field_errors?: string[] } } })
          ?.response?.data?.non_field_errors?.[0] ||
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Authentication failed. Verify your credentials.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
  };

  return (
    <PageTransition className="flex min-h-screen items-center justify-center bg-[#101510] px-4 py-12">
      <div className="energy-panel w-full max-w-md rounded-3xl p-8 shadow-card">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#A3AD9F] hover:text-[#B7F56A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Landing
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#B7F56A]/50 bg-[#192019]">
            <Zap className="h-5 w-5 text-[#B7F56A]" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5F7F0]">Sign In</h1>
            <p className="text-xs text-[#A3AD9F]">Access Smart Energy Intelligence OS</p>
          </div>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#A3AD9F]">
              Username or Email
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-[#A3AD9F]" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin or analyst@gridmind.ai"
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] py-2.5 pl-10 pr-4 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#A3AD9F]">Password</label>
              <Link to="/forgot-password" className="text-xs text-[#B7F56A] hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#A3AD9F]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] py-2.5 pl-10 pr-4 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
          </div>

          <GlowButton type="submit" disabled={submitting} className="w-full">
            {submitting ? "Authenticating..." : "Enter Control Center"}
          </GlowButton>
        </form>

        <div className="mt-6 rounded-2xl border border-[#303B2F] bg-[#101510]/70 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A3AD9F]">
            Seeded Local Demo Roles
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickFill("admin", "Admin@1234")}
              className="rounded-lg border border-[#303B2F] bg-[#192019] py-1.5 text-[11px] text-[#B7F56A] hover:border-[#B7F56A]"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => quickFill("analyst", "Analyst@1234")}
              className="rounded-lg border border-[#303B2F] bg-[#192019] py-1.5 text-[11px] text-[#D8FF9A] hover:border-[#B7F56A]"
            >
              Analyst
            </button>
            <button
              type="button"
              onClick={() => quickFill("user", "User@1234")}
              className="rounded-lg border border-[#303B2F] bg-[#192019] py-1.5 text-[11px] text-[#F5F7F0] hover:border-[#B7F56A]"
            >
              User
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#A3AD9F]">
          New to the platform?{" "}
          <Link to="/register" className="font-semibold text-[#B7F56A] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </PageTransition>
  );
};

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "USER",
    organization: "Smart Facility",
    facility_name: "Main Building",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err: unknown) {
      const data = (err as { response?: { data?: Record<string, string | string[]> } })?.response
        ?.data;
      const firstErr = data
        ? Object.values(data)
            .flat()
            .join(" ")
        : "Registration failed.";
      setError(firstErr);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="flex min-h-screen items-center justify-center bg-[#101510] px-4 py-12">
      <div className="energy-panel w-full max-w-md rounded-3xl p-8 shadow-card">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-[#A3AD9F] hover:text-[#B7F56A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Landing
        </Link>

        <h1 className="mt-5 font-display text-2xl font-bold">Create Account</h1>
        <p className="mt-1 text-xs text-[#A3AD9F]">
          Join Smart Energy Consumption Prediction
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#A3AD9F]">Username</label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A3AD9F]">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              >
                <option value="USER">Regular User</option>
                <option value="ANALYST">Energy Analyst</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A3AD9F]">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#A3AD9F]">Organization</label>
              <input
                type="text"
                value={form.organization}
                onChange={(e) => setForm({ ...form, organization: e.target.value })}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#A3AD9F]">Facility</label>
              <input
                type="text"
                value={form.facility_name}
                onChange={(e) => setForm({ ...form, facility_name: e.target.value })}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-[#A3AD9F]">Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
            />
          </div>

          <GlowButton type="submit" disabled={submitting} className="w-full">
            {submitting ? "Creating Account..." : "Create Account"}
          </GlowButton>
        </form>

        <p className="mt-5 text-center text-xs text-[#A3AD9F]">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[#B7F56A] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </PageTransition>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await authApi.forgotPassword(email);
      setMessage(res.data.detail);
      if (res.data.reset_token) {
        setToken(res.data.reset_token);
      }
      setStep("confirm");
    } catch {
      setError("Failed to generate reset token.");
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await authApi.resetPassword(token, newPassword);
      setStep("done");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Could not reset password.";
      setError(msg);
    }
  };

  return (
    <PageTransition className="flex min-h-screen items-center justify-center bg-[#101510] px-4 py-12">
      <div className="energy-panel w-full max-w-md rounded-3xl p-8">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs text-[#A3AD9F] hover:text-[#B7F56A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <KeyRound className="h-6 w-6 text-[#B7F56A]" />
          <h1 className="font-display text-xl font-bold">Password Recovery</h1>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}
        {message && (
          <div className="mt-4 rounded-xl border border-[#B7F56A]/40 bg-[#B7F56A]/10 p-3 text-xs text-[#D8FF9A]">
            {message}
          </div>
        )}

        {step === "request" && (
          <form onSubmit={handleRequest} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">Registered Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#A3AD9F]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#303B2F] bg-[#101510] py-2.5 pl-10 pr-4 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
                />
              </div>
            </div>
            <GlowButton type="submit" className="w-full">
              Generate Reset Token
            </GlowButton>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={handleConfirm} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">Reset Token</label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 font-mono text-xs text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs text-[#A3AD9F]">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#303B2F] bg-[#101510] px-3.5 py-2 text-sm text-[#F5F7F0] outline-none focus:border-[#B7F56A]"
              />
            </div>
            <GlowButton type="submit" className="w-full">
              Confirm New Password
            </GlowButton>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-[#D8FF9A]">Your password has been updated securely.</p>
            <Link
              to="/login"
              className="block w-full rounded-full bg-[#B7F56A] py-2.5 text-center text-sm font-semibold text-[#101510]"
            >
              Return to Sign In
            </Link>
          </div>
        )}
      </div>
    </PageTransition>
  );
};
