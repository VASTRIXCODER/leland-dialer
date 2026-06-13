"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo, LogoMark } from "./Logo";
import { Icon, IconName } from "./icons";
import { useDialer, callableLeads } from "@/lib/store";
import { hourLabel, withinCallHours } from "@/lib/format";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Dashboard", icon: "grid" },
  { href: "/dialer", label: "Dialer", icon: "phone" },
  { href: "/leads", label: "Leads", icon: "users" },
  { href: "/appointments", label: "Appointments", icon: "calendar" },
  { href: "/calls", label: "Call Log", icon: "list" },
  { href: "/playbook", label: "Playbook", icon: "book" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

const TITLES: Record<string, { title: string; sub: string }> = {
  "/": { title: "Command Center", sub: "Today's pipeline at a glance" },
  "/dialer": { title: "Dialer", sub: "Riley qualifies — you watch the gates" },
  "/leads": { title: "Leads", sub: "Your homeowner pipeline" },
  "/appointments": { title: "Appointments", sub: "Booked solar consultations" },
  "/calls": { title: "Call Log", sub: "Every conversation, captured" },
  "/playbook": { title: "Playbook", sub: "How Riley runs an honest call" },
  "/settings": { title: "Settings", sub: "Agent variables & data" },
};

function DialWindow() {
  const settings = useDialer((s) => s.settings);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  const open = withinCallHours(settings.callHoursStart, settings.callHoursEnd, now);
  return (
    <div className={`hidden items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-semibold sm:flex ${
      open ? "border-leaf-200 bg-leaf-50 text-leaf-700" : "border-amber-200 bg-amber-50 text-amber-700"
    }`}>
      <span className={`size-2 rounded-full ${open ? "animate-pulse-soft bg-leaf-500" : "bg-amber-500"}`} />
      {open ? "Dialing window open" : "Outside dialing window"}
      <span className="hidden font-medium opacity-70 lg:inline">
        · {hourLabel(settings.callHoursStart)}–{hourLabel(settings.callHoursEnd)} local
      </span>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const hydrated = useDialer((s) => s.hydrated);
  const leads = useDialer((s) => s.leads);
  const queueCount = callableLeads(leads).length;
  const meta = TITLES[pathname] ?? TITLES["/"];

  return (
    <div className="flex min-h-screen">
      {/* ── sidebar ── */}
      <aside className="glow-panel sticky top-0 z-40 flex h-screen w-[78px] shrink-0 flex-col border-r border-ink-700/60 lg:w-[248px]">
        <div className="flex items-center px-4 pb-5 pt-5 lg:px-5">
          <span className="hidden lg:block"><Logo /></span>
          <span className="mx-auto lg:hidden"><LogoMark size={40} /></span>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((n) => {
            const active = pathname === n.href;
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition-colors lg:px-3.5 ${
                  active
                    ? "bg-leaf-500/15 text-white shadow-[inset_0_0_0_1px_rgb(46_168_93/0.35)]"
                    : "text-[#9db4a6] hover:bg-white/5 hover:text-white"
                }`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-lg transition-colors ${active ? "bg-leaf-500 text-white" : "bg-white/5 text-[#9db4a6] group-hover:text-white"}`}>
                  <Icon name={n.icon} size={15.5} strokeWidth={2} />
                </span>
                <span className="hidden lg:inline">{n.label}</span>
                {n.href === "/dialer" && queueCount > 0 && (
                  <span className="ml-auto hidden rounded-full bg-sun-400 px-2 py-0.5 text-[10.5px] font-bold text-ink-900 lg:inline tabular">
                    {queueCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 pb-4 lg:px-4">
          <div className="hidden rounded-xl border border-white/10 bg-white/[0.045] p-3.5 lg:block">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-sun-300 to-sun-600 font-display text-[12px] font-bold text-ink-900">R</div>
                <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-ink-900 bg-leaf-400" />
              </div>
              <div className="leading-tight">
                <div className="text-[13px] font-bold text-white">Riley</div>
                <div className="text-[10.5px] font-medium text-leaf-300">AI agent · online</div>
              </div>
            </div>
            <div className="mt-3 border-t border-white/10 pt-2.5 text-[10px] leading-relaxed text-[#86a191]">
              TDLR Lic #36752 · BBB Accredited
              <br />Trust first, booking second.
            </div>
          </div>
          <div className="mt-3 hidden px-1 text-[9.5px] font-medium tracking-wide text-[#5d7466] lg:block">
            © {new Date().getFullYear()} GNRG Inc · gnrg.co
          </div>
        </div>
      </aside>

      {/* ── main ── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-5 py-3.5 lg:px-8">
            <div className="min-w-0">
              <h1 className="font-display text-[19px] font-bold leading-tight tracking-tight text-pine">{meta.title}</h1>
              <p className="hidden truncate text-[12.5px] text-moss sm:block">{meta.sub}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <DialWindow />
              {pathname !== "/dialer" && (
                <button
                  onClick={() => router.push("/dialer")}
                  className="inline-flex items-center gap-2 rounded-lg bg-leaf-600 px-3.5 py-2 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-leaf-700"
                >
                  <Icon name="phone" size={15} strokeWidth={2.1} />
                  <span className="hidden sm:inline">Start dialing</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 py-6 lg:px-8">
          {hydrated ? children : <ShellSkeleton />}
        </main>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-2xl border border-line bg-white/70" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-[300px] animate-pulse rounded-2xl border border-line bg-white/70 lg:col-span-2" />
        <div className="h-[300px] animate-pulse rounded-2xl border border-line bg-white/70" />
      </div>
    </div>
  );
}
