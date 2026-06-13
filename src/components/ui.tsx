"use client";

import React, { useEffect } from "react";
import { CallOutcome, LeadStatus, OUTCOME_LABEL, STATUS_LABEL } from "@/lib/types";
import { Icon, IconName } from "./icons";

/* ── chips ─────────────────────────────────────────────────── */

const STATUS_STYLE: Record<LeadStatus, string> = {
  new: "bg-stone-100 text-stone-700 border-stone-200",
  queued: "bg-sky-50 text-sky-700 border-sky-200",
  booked: "bg-leaf-100 text-leaf-800 border-leaf-200",
  callback: "bg-amber-50 text-amber-700 border-amber-200",
  info_only: "bg-cyan-50 text-cyan-700 border-cyan-200",
  not_qualified: "bg-zinc-100 text-zinc-600 border-zinc-200",
  not_interested: "bg-rose-50 text-rose-600 border-rose-200",
  voicemail: "bg-violet-50 text-violet-700 border-violet-200",
  wrong_number: "bg-stone-100 text-stone-500 border-stone-200",
  existing_customer: "bg-indigo-50 text-indigo-700 border-indigo-200",
  dnc: "bg-red-600 text-white border-red-600",
};

export function StatusChip({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${STATUS_STYLE[status]}`}>
      {status === "booked" && <Icon name="check" size={11} strokeWidth={2.6} />}
      {status === "dnc" && <Icon name="ban" size={11} strokeWidth={2.4} />}
      {STATUS_LABEL[status]}
    </span>
  );
}

export function OutcomeChip({ outcome }: { outcome: CallOutcome }) {
  return <StatusChip status={outcome as LeadStatus} />;
}
// outcome ids are a subset of lead statuses, so the same style map applies
void OUTCOME_LABEL;

/* ── buttons ───────────────────────────────────────────────── */

type BtnVariant = "primary" | "dark" | "ghost" | "outline" | "danger" | "sun";

const BTN: Record<BtnVariant, string> = {
  primary: "bg-leaf-600 text-white hover:bg-leaf-700 shadow-sm",
  dark: "bg-ink-900 text-white hover:bg-ink-800 shadow-sm",
  sun: "bg-sun-400 text-ink-900 hover:bg-sun-500 shadow-sm",
  ghost: "text-moss hover:bg-leaf-50 hover:text-pine",
  outline: "border border-line bg-white text-pine hover:border-leaf-400 hover:text-leaf-700",
  danger: "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100",
};

export function Btn({
  variant = "primary", icon, children, className = "", size = "md", ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant; icon?: IconName; size?: "sm" | "md" | "lg";
}) {
  const pad = size === "sm" ? "px-2.5 py-1.5 text-xs" : size === "lg" ? "px-5 py-2.5 text-sm" : "px-3.5 py-2 text-sm";
  return (
    <button
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${pad} ${BTN[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={size === "sm" ? 14 : 16} strokeWidth={2} />}
      {children}
    </button>
  );
}

/* ── cards & layout ────────────────────────────────────────── */

export function SectionHead({
  title, sub, right,
}: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[17px] font-bold tracking-tight text-pine">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-moss">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function StatCard({
  label, value, hint, icon, accent = "leaf",
}: { label: string; value: React.ReactNode; hint?: React.ReactNode; icon: IconName; accent?: "leaf" | "sun" | "ink" | "sky" }) {
  const ring = {
    leaf: "bg-leaf-100 text-leaf-700",
    sun: "bg-sun-200/70 text-sun-700",
    ink: "bg-ink-900 text-leaf-300",
    sky: "bg-sky-100 text-sky-700",
  }[accent];
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-sage">{label}</div>
          <div className="mt-1.5 font-display text-[26px] font-bold leading-none tracking-tight text-pine tabular">{value}</div>
          {hint && <div className="mt-1.5 text-[12px] text-moss">{hint}</div>}
        </div>
        <div className={`grid size-9 shrink-0 place-items-center rounded-xl ${ring}`}>
          <Icon name={icon} size={17} strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon, title, sub, action,
}: { icon: IconName; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-white/60 px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-2xl bg-leaf-50 text-leaf-600">
        <Icon name={icon} size={22} strokeWidth={1.7} />
      </div>
      <div className="font-display text-[15px] font-bold text-pine">{title}</div>
      {sub && <div className="max-w-sm text-[13px] text-moss">{sub}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/* ── overlays ──────────────────────────────────────────────── */

export function Modal({
  open, onClose, title, children, wide,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative w-full ${wide ? "max-w-2xl" : "max-w-md"} animate-rise rounded-2xl bg-white p-5 shadow-pop`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-[16px] font-bold text-pine">{title}</h3>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-sage hover:bg-paper hover:text-pine">
            <Icon name="x" size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({
  open, onClose, children, width = "max-w-xl",
}: { open: boolean; onClose: () => void; children: React.ReactNode; width?: string }) {
  useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`absolute inset-y-0 right-0 w-full ${width} animate-[drawer_.32s_cubic-bezier(.21,.8,.32,1)_both] overflow-y-auto bg-white shadow-pop`}>
        <style>{`@keyframes drawer{from{transform:translateX(40px);opacity:.4}to{transform:translateX(0);opacity:1}}`}</style>
        {children}
      </div>
    </div>
  );
}

/* ── form bits ─────────────────────────────────────────────── */

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-moss">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-sage">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2.5"
      aria-pressed={checked}
    >
      <span className={`relative h-6 rounded-full transition-colors ${checked ? "bg-leaf-600" : "bg-stone-300"}`} style={{ width: 42 }}>
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </span>
      {label && <span className="text-sm font-medium text-pine">{label}</span>}
    </button>
  );
}

/* ── charts (hand-rolled SVG) ──────────────────────────────── */

export function BarChart({
  data, height = 132,
}: { data: { label: string; total: number; booked: number }[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div className="flex items-end gap-[6px]" style={{ height }}>
      {data.map((d, i) => {
        const h = (d.total / max) * (height - 26);
        const bh = d.total ? (d.booked / d.total) * h : 0;
        return (
          <div key={i} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className="pointer-events-none absolute -top-1 z-10 hidden -translate-y-full whitespace-nowrap rounded-lg bg-ink-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-pop group-hover:block">
              {d.label}: {d.total} call{d.total === 1 ? "" : "s"}{d.booked ? `, ${d.booked} booked` : ""}
            </div>
            <div className="relative w-full max-w-[26px] cursor-default">
              <div
                className="w-full rounded-md bg-leaf-200 transition-colors group-hover:bg-leaf-300"
                style={{ height: Math.max(d.total ? 4 : 2, h) }}
              />
              {bh > 0 && (
                <div className="absolute bottom-0 w-full rounded-md bg-leaf-600" style={{ height: Math.max(4, bh) }} />
              )}
            </div>
            <div className="text-[9.5px] font-medium text-sage">{d.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export function Donut({
  segments, size = 148, thickness = 17, centerLabel, centerSub,
}: {
  segments: { value: number; color: string; label: string }[];
  size?: number; thickness?: number; centerLabel: string; centerSub: string;
}) {
  const total = Math.max(1, segments.reduce((s, x) => s + x.value, 0));
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  // Precompute each arc's start fraction so we never mutate during render.
  const visible = segments.filter((s) => s.value > 0);
  const arcs = visible.reduce<{ color: string; frac: number; start: number }[]>((acc, s) => {
    const prev = acc.length ? acc[acc.length - 1] : null;
    const start = prev ? prev.start + prev.frac : 0;
    return [...acc, { color: s.color, frac: s.value / total, start }];
  }, []);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#eef3ee" strokeWidth={thickness} />
      {arcs.map((s, i) => {
        const dash = s.frac * C;
        const offset = C * 0.25 - s.start * C;
        return (
          <circle
            key={i} cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke={s.color} strokeWidth={thickness}
            strokeDasharray={`${Math.max(0, dash - 2.5)} ${C - dash + 2.5}`}
            strokeDashoffset={offset} strokeLinecap="round"
          />
        );
      })}
      <text x="50%" y="47%" textAnchor="middle" className="fill-pine font-display" style={{ fontSize: 26, fontWeight: 700 }}>
        {centerLabel}
      </text>
      <text x="50%" y="60%" textAnchor="middle" className="fill-sage" style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: 0.4 }}>
        {centerSub}
      </text>
    </svg>
  );
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const max = Math.max(1, steps[0]?.value ?? 1);
  const colors = ["bg-ink-900", "bg-leaf-700", "bg-leaf-600", "bg-leaf-500"];
  return (
    <div className="space-y-2.5">
      {steps.map((s, i) => {
        const w = Math.max(8, (s.value / max) * 100);
        const prev = i === 0 ? null : steps[i - 1].value;
        const conv = prev ? Math.round((s.value / Math.max(1, prev)) * 100) : null;
        return (
          <div key={s.label}>
            <div className="mb-1 flex items-baseline justify-between text-[12px]">
              <span className="font-semibold text-moss">{s.label}</span>
              <span className="font-bold text-pine tabular">
                {s.value}
                {conv !== null && <span className="ml-1.5 font-medium text-sage">{conv}%</span>}
              </span>
            </div>
            <div className="h-[18px] overflow-hidden rounded-md bg-paper">
              <div className={`h-full rounded-md ${colors[i % colors.length]} transition-all`} style={{ width: `${w}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── misc ──────────────────────────────────────────────────── */

export function Avatar({ a, b, className = "" }: { a: string; b?: string; className?: string }) {
  const txt = ((a[0] || "") + (b?.[0] || "")).toUpperCase();
  return (
    <div className={`grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-leaf-500 to-leaf-800 font-display text-[12.5px] font-bold text-white ${className}`}>
      {txt}
    </div>
  );
}

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} width="16" height="16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
