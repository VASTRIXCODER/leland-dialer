"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useDialer, callableLeads } from "@/lib/store";
import { BarChart, Btn, Donut, EmptyState, Funnel, OutcomeChip, SectionHead, StatCard, Avatar } from "@/components/ui";
import { Icon } from "@/components/icons";
import { CallOutcome } from "@/lib/types";
import { formatDuration, money, pct, relativeDay, timeAgo, timeOfDay, timeOnly } from "@/lib/format";

const CONNECTED: CallOutcome[] = ["booked", "not_qualified", "not_interested", "callback", "info_only", "dnc", "existing_customer"];

const DONUT_COLORS: Record<string, string> = {
  booked: "#1f8b49",
  callback: "#f59e0b",
  info_only: "#06b6d4",
  not_qualified: "#a8a29e",
  not_interested: "#fb7185",
  voicemail: "#a78bfa",
  other: "#d6d3d1",
};

export default function Dashboard() {
  const leads = useDialer((s) => s.leads);
  const calls = useDialer((s) => s.calls);
  const appts = useDialer((s) => s.appointments);

  const m = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const d7 = Date.now() - 7 * 86400000;
    const d14 = Date.now() - 14 * 86400000;

    const today = calls.filter((c) => new Date(c.startedAt).getTime() >= startOfToday);
    const last7 = calls.filter((c) => new Date(c.startedAt).getTime() >= d7);
    const last14 = calls.filter((c) => new Date(c.startedAt).getTime() >= d14);

    const connected7 = last7.filter((c) => CONNECTED.includes(c.outcome));
    const qualified7 = last7.filter((c) => c.capture.qualification.qualified === true);
    const booked7 = last7.filter((c) => c.outcome === "booked");

    const qualifiedBills = calls
      .filter((c) => c.capture.qualification.qualified === true && c.capture.qualification.monthly_electric_bill)
      .map((c) => c.capture.qualification.monthly_electric_bill as number);
    const avgBill = qualifiedBills.length
      ? qualifiedBills.reduce((a, b) => a + b, 0) / qualifiedBills.length
      : null;

    // 14-day volume series
    const days: { label: string; total: number; booked: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const next = new Date(day.getTime() + 86400000);
      const inDay = calls.filter((c) => {
        const t = new Date(c.startedAt).getTime();
        return t >= day.getTime() && t < next.getTime();
      });
      days.push({
        label: i === 0 ? "Today" : day.toLocaleDateString("en-US", { weekday: "narrow" }),
        total: inDay.length,
        booked: inDay.filter((c) => c.outcome === "booked").length,
      });
    }

    // outcome donut, last 14 days
    const counts = new Map<string, number>();
    for (const c of last14) counts.set(c.outcome, (counts.get(c.outcome) || 0) + 1);
    const order = ["booked", "callback", "info_only", "not_qualified", "not_interested", "voicemail"];
    const segments = order
      .map((k) => ({ label: k, value: counts.get(k) || 0, color: DONUT_COLORS[k] }))
      .filter((s) => s.value > 0);
    const otherCount = last14.length - segments.reduce((s, x) => s + x.value, 0);
    if (otherCount > 0) segments.push({ label: "other", value: otherCount, color: DONUT_COLORS.other });

    const funnel = [
      { label: "Dialed", value: last14.length },
      { label: "Connected", value: last14.filter((c) => CONNECTED.includes(c.outcome)).length },
      { label: "Qualified", value: last14.filter((c) => c.capture.qualification.qualified === true).length },
      { label: "Booked", value: last14.filter((c) => c.outcome === "booked").length },
    ];

    const upcoming = appts
      .filter((a) => a.status === "scheduled" && new Date(a.datetime).getTime() > Date.now() - 3600000)
      .sort((a, b) => a.datetime.localeCompare(b.datetime))
      .slice(0, 4);

    return {
      today,
      bookedToday: today.filter((c) => c.outcome === "booked").length,
      connectRate: last7.length ? (connected7.length / last7.length) * 100 : 0,
      qualRate: connected7.length ? (qualified7.length / connected7.length) * 100 : 0,
      booked7: booked7.length,
      avgBill,
      days,
      segments,
      last14: last14.length,
      funnel,
      upcoming,
      recent: calls.slice(0, 5),
    };
  }, [calls, appts]);

  const queue = callableLeads(leads);

  return (
    <div className="space-y-5">
      {/* ── hero strip ── */}
      <section className="glow-panel relative overflow-hidden rounded-2xl p-6 text-white lg:p-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.16em] text-sun-300">
              <Icon name="sun" size={14} strokeWidth={2.2} /> Good {timeOfDay()}
            </div>
            <h2 className="mt-1.5 font-display text-[26px] font-bold leading-tight tracking-tight lg:text-[30px]">
              {queue.length > 0 ? (
                <>{queue.length} homeowner{queue.length === 1 ? "" : "s"} ready in the queue</>
              ) : (
                <>Queue's clear — nice work</>
              )}
            </h2>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-[#b9cfc0]">
              Riley qualifies on the utility bill, surfaces the credit incentive as upside, and never forces
              the appointment. <span className="text-leaf-300">Trust first, booking second.</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-center sm:block">
              <div className="font-display text-[24px] font-bold leading-none text-sun-300 tabular">{m.bookedToday}</div>
              <div className="mt-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#9db4a6]">Booked today</div>
            </div>
            <Link
              href="/dialer"
              className="inline-flex items-center gap-2 rounded-xl bg-sun-400 px-5 py-3 font-display text-[14.5px] font-bold text-ink-900 shadow-pop transition-colors hover:bg-sun-300"
            >
              <Icon name="phone" size={17} strokeWidth={2.2} /> Start dialing
            </Link>
          </div>
        </div>
      </section>

      {/* ── KPIs ── */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Calls today" value={m.today.length} icon="phone" hint={`${m.bookedToday} booked · ${m.today.filter((c) => c.outcome === "voicemail").length} voicemail`} />
        <StatCard label="Connect rate · 7d" value={pct(m.connectRate)} icon="headset" accent="sky" hint="Reached a live person" />
        <StatCard label="Qualified rate · 7d" value={pct(m.qualRate)} icon="check" hint="Of connected conversations" />
        <StatCard label="Consults booked · 7d" value={m.booked7} icon="calendar" accent="sun" hint={m.avgBill ? `Avg bill of qualified: ${money(m.avgBill)}/mo` : "No qualified calls yet"} />
      </section>

      {/* ── charts ── */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <SectionHead
            title="Call volume — last 14 days"
            sub="Dark bars are booked consults"
            right={
              <div className="flex items-center gap-3 text-[11.5px] font-semibold text-moss">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-leaf-200" /> Calls</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-leaf-600" /> Booked</span>
              </div>
            }
          />
          <BarChart data={m.days} />
        </div>

        <div className="card p-5">
          <SectionHead title="Outcomes · 14d" sub="Where conversations land" />
          <div className="flex items-center gap-5">
            <Donut segments={m.segments} centerLabel={String(m.last14)} centerSub="CALLS" />
            <div className="min-w-0 flex-1 space-y-1.5">
              {m.segments.map((s) => (
                <div key={s.label} className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="flex min-w-0 items-center gap-2 font-medium text-moss">
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                    <span className="truncate capitalize">{s.label.replace("_", " ")}</span>
                  </span>
                  <span className="font-bold text-pine tabular">{s.value}</span>
                </div>
              ))}
              {m.segments.length === 0 && <div className="text-[12.5px] text-sage">No calls in the last 14 days.</div>}
            </div>
          </div>
        </div>
      </section>

      {/* ── funnel + upcoming + recent ── */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <SectionHead title="Honest funnel · 14d" sub="Booked the right homeowners, not the most" />
          <Funnel steps={m.funnel} />
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-leaf-50 p-3 text-[12px] leading-relaxed text-leaf-800">
            <Icon name="shield" size={15} className="mt-0.5 shrink-0" />
            A consult booked with an unqualified or unwilling homeowner is a failure, not a win.
          </div>
        </div>

        <div className="card p-5">
          <SectionHead
            title="Upcoming consults"
            right={<Link href="/appointments" className="text-[12.5px] font-semibold text-leaf-700 hover:text-leaf-800">View all →</Link>}
          />
          {m.upcoming.length === 0 ? (
            <EmptyState icon="calendar" title="Nothing scheduled" sub="Booked consults will show up here." />
          ) : (
            <div className="space-y-2.5">
              {m.upcoming.map((a) => (
                <div key={a.id} className="flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-leaf-300">
                  <div className="grid w-12 shrink-0 place-items-center rounded-lg bg-leaf-50 py-1.5 text-leaf-800">
                    <div className="text-[10px] font-bold uppercase">{relativeDay(a.datetime).slice(0, 5)}</div>
                    <div className="font-display text-[13px] font-bold leading-none tabular">{timeOnly(a.datetime)}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-bold text-pine">{a.leadName}</div>
                    <div className="truncate text-[11.5px] text-moss">
                      {a.city}, {a.state} · {a.type === "in_home" ? "In-home" : "Virtual"} · {money(a.monthlyBill)}/mo
                    </div>
                  </div>
                  {a.confirmed
                    ? <span className="rounded-full bg-leaf-100 px-2 py-0.5 text-[10.5px] font-bold text-leaf-800">Confirmed</span>
                    : <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-700">Pending</span>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <SectionHead
            title="Recent calls"
            right={<Link href="/calls" className="text-[12.5px] font-semibold text-leaf-700 hover:text-leaf-800">Full log →</Link>}
          />
          {m.recent.length === 0 ? (
            <EmptyState icon="phone" title="No calls yet" sub="Hit Start dialing to put Riley to work." action={<Btn variant="primary" icon="phone" onClick={() => (window.location.href = "/dialer")}>Start dialing</Btn>} />
          ) : (
            <div className="space-y-1">
              {m.recent.map((c) => (
                <Link key={c.id} href="/calls" className="flex items-center gap-3 rounded-xl p-2.5 transition-colors hover:bg-paper">
                  <Avatar a={c.leadName.split(" ")[0] || "?"} b={c.leadName.split(" ")[1]} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13.5px] font-bold text-pine">{c.leadName}</div>
                    <div className="text-[11.5px] text-moss">{timeAgo(c.startedAt)} · {formatDuration(c.durationSec)}</div>
                  </div>
                  <OutcomeChip outcome={c.outcome} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
