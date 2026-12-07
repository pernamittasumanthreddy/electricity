import React, { useEffect, useRef, useState } from "react";
import { motion, useInView } from "framer-motion";

export const RevealText: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 26 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const ScrollSection: React.FC<{
  children: React.ReactNode;
  className?: string;
  id?: string;
  delay?: number;
}> = ({ children, className = "", id, delay = 0 }) => (
  <motion.section
    id={id}
    initial={{ opacity: 0, y: 36 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.section>
);

export const PageTransition: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.35, ease: "easeOut" }}
    className={className}
  >
    {children}
  </motion.div>
);

export const AnimatedCounter: React.FC<{
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}> = ({ value, decimals = 0, suffix = "", prefix = "", duration = 1.4 }) => {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  useEffect(() => {
    if (!inView) return;
    let frameId: number;
    const start = performance.now();
    const target = Number.isFinite(value) ? value : 0;

    const tick = (now: number) => {
      const progress = Math.min((now - start) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration, inView]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
};

export const CircularEnergyGauge: React.FC<{
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}> = ({ value, max = 100, size = 128, strokeWidth = 9, label, sublabel }) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, value / max));
  const offset = circumference * (1 - pct);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#303B2F"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="url(#limeGaugeGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          whileInView={{ strokeDashoffset: offset }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="limeGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B7F56A" />
            <stop offset="100%" stopColor="#D8FF9A" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-display text-2xl font-bold text-[#F5F7F0]">
          {label ?? `${Math.round(value)}`}
        </span>
        {sublabel && <span className="text-[11px] uppercase tracking-wider text-[#A3AD9F]">{sublabel}</span>}
      </div>
    </div>
  );
};

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 23 + 11) % 88}%`,
  size: (i % 3) + 2,
  duration: 5 + (i % 5) * 1.4,
  delay: (i % 4) * 0.6,
}));

export const EnergyParticles: React.FC = () => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden">
    {/* Animated electricity connection lines */}
    <svg
      className="absolute inset-0 h-full w-full opacity-35"
      viewBox="0 0 1440 800"
      preserveAspectRatio="none"
    >
      <motion.path
        d="M-40,560 C240,480 420,620 720,440 C980,280 1180,380 1480,220"
        fill="none"
        stroke="#B7F56A"
        strokeWidth="1.4"
        strokeDasharray="10 14"
        initial={{ strokeDashoffset: 240, opacity: 0.2 }}
        animate={{ strokeDashoffset: 0, opacity: [0.2, 0.65, 0.2] }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
      />
      <motion.path
        d="M-20,670 C300,590 540,490 880,530 C1140,560 1290,410 1490,340"
        fill="none"
        stroke="#D8FF9A"
        strokeWidth="1"
        strokeDasharray="6 18"
        initial={{ strokeDashoffset: 0, opacity: 0.15 }}
        animate={{ strokeDashoffset: -240, opacity: [0.15, 0.5, 0.15] }}
        transition={{ duration: 11, repeat: Infinity, ease: "linear" }}
      />
    </svg>

    {/* Floating glowing energy particles */}
    {PARTICLES.map((p) => (
      <motion.span
        key={p.id}
        className="absolute rounded-full bg-[#B7F56A] shadow-[0_0_12px_#B7F56A]"
        style={{
          left: p.left,
          top: p.top,
          width: p.size,
          height: p.size,
        }}
        animate={{
          y: [0, -24, 0],
          opacity: [0.2, 0.85, 0.2],
          scale: [1, 1.35, 1],
        }}
        transition={{
          duration: p.duration,
          delay: p.delay,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
    ))}
  </div>
);

export const GlowButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary";
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
}> = ({
  children,
  onClick,
  variant = "primary",
  className = "",
  type = "button",
  disabled = false,
}) => {
  const base =
    variant === "primary"
      ? "bg-[#B7F56A] text-[#101510] hover:bg-[#D8FF9A] shadow-[0_0_24px_-4px_rgba(183,245,106,0.55)]"
      : "border border-[#303B2F] bg-[#192019]/80 text-[#F5F7F0] hover:border-[#B7F56A]/70 hover:text-[#D8FF9A]";

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      whileHover={{ scale: disabled ? 1 : 1.025 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold tracking-wide transition-colors disabled:opacity-50 ${base} ${className}`}
    >
      {children}
    </motion.button>
  );
};
