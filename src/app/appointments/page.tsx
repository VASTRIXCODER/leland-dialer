"use client";

import React, { useMemo, useState } from "react";
import { useDialer } from "@/lib/store";
import { Appointment, AppointmentStatus } from "@/lib/types";
import { money, relativeDay, shortDateTime, timeOnly, weekdayLong } from "@/lib/format";
import { Btn, EmptyState, StatCard, Avatar } from "@/components/ui";
import { Icon } from "@/components/icons";

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  scheduled: "bg-leaf-100 text-leaf-800 border-leaf-200",
  completed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  cancelled: "bg-rose-50 text-rose-600 border-rose-200",
  no_show: "bg-amber-50 text-amber-700 border-amber-200",
};
const STATUS_LABEL: Record<AppointmentStatus, string> = {
  scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled", no_show: "No-show",
};

type View = "upcoming" | "all" | "past";

export default function AppointmentsPage() {
  const appts = useDialer((s) => s.appointments);
  const updateAppt = useDialer((s) => s.updateAppointment);
  const [view, setView] = useState<View>("upcoming");

  const now = Date.now();
  const sorted = useMemo(() => [...appts].sort((a, b) => a.datetime.localeCompare(b.datetime)), [appts]);

  const list = useMemo(() => {
    if (view === "upcoming") return sorted.filter((a) => new Date(a.datetime).getTime() > now - 3600000 && a.status === "scheduled");
    if (view === "past") return sorted.filter((a) => new Date(a.datetime).getTime() <= now - 3600000 || a.status !== "scheduled").reverse();
    return sorted;
  }, [sorted, view, now]);

  const grouped = useMemo(() => {
    const g = new Map<string, Appointment[]>();
    for (const a of list) {
      const key = relativeDay(a.datetime);
      if (!g.has(key)) g.set(key, []);
      g.get(key)!.push(a);
    }
    return [...g.entries()];
  }, [list]);

  const stats = useMemo(() => {
    const upcoming = appts.filter((a) => a.status === "scheduled" && new Date(a.datetime).getTime() > now - 3600000);
    const completed = appts.filter((a) => a.status === "completed");
    const incentive = upcoming.filter((a) => a.incentiveEligible === true).length;
    const bills = upcoming.map((a) => a.monthlyBill).filter((b): b is number => b != null);
    const avg = bills.length ? bills.reduce((x, y) => x + y, 0) / bills.length : null;
    return { upcoming: upcoming.length, completed: completed.length, incentive, avg };
  }, [appts, now]);

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Upcoming consults" value={stats.upcoming} icon="calendar" />
        <StatCard label="Completed" value={stats.completed} icon="check" accent="ink" />
        <StatCard label="Incentive-eligible" value={stats.incentive} icon="star" accent="sun" hint="Credit 650+ flagged" />
        <StatCard label="Avg bill · upcoming" value={stats.avg ? `${money(stats.avg)}` : "—"} icon="bolt" accent="sky" hint="Qualified homeowners" />
      </section>

      <div className="flex items-center gap-1.5">
        {(["upcoming", "past", "all"] as View[]).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-bold capitalize transition-colors ${
              view === v ? "bg-ink-900 text-white" : "text-moss hover:bg-paper hover:text-pine"
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={view === "upcoming" ? "No upcoming consults" : "Nothing here yet"}
          sub="Consults Riley books with qualified homeowners land here automatically."
        />
      ) : (
        <div className="space-y-6">
          {grouped.map(([day, items]) => (
            <div key={day}>
              <div className="mb-2.5 flex items-center gap-3">
                <h3 className="font-display text-[14px] font-bold text-pine">{day}</h3>
                <div className="h-px flex-1 bg-line" />
                <span className="text-[11.5px] font-semibold text-sage">{items.length} consult{items.length === 1 ? "" : "s"}</span>
              </div>
              <div className="space-y-2.5">
                {items.map((a) => <ApptCard key={a.id} a={a} onUpdate={(p) => updateAppt(a.id, p)} />)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ApptCard({ a, onUpdate }: { a: Appointment; onUpdate: (p: Partial<Appointment>) => void }) {
  const [open, setOpen] = useState(false);
  const isPast = new Date(a.datetime).getTime() <= Date.now() - 3600000;
  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 p-4">
        <div className="grid w-16 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-leaf-500 to-leaf-800 py-2.5 text-white">
          <div className="text-[10px] font-bold uppercase tracking-wide opacity-90">{weekdayLong(a.datetime).split(",")[0].slice(0, 3)}</div>
          <div className="font-display text-[18px] font-bold leading-none tabular">{timeOnly(a.datetime).replace(/\s/g, "")}</div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <Avatar a={a.leadName.split(" ")[0]} b={a.leadName.split(" ")[1]} className="!size-7 !text-[10px]" />
            <span className="truncate font-display text-[15px] font-bold text-pine">{a.leadName}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-moss">
            <span className="flex items-center gap-1"><Icon name={a.type === "in_home" ? "home" : "volume"} size={12.5} /> {a.type === "in_home" ? "In-home" : "Virtual"}</span>
            <span className="flex items-center gap-1"><Icon name="mapPin" size={12.5} /> {a.city}, {a.state}</span>
            {a.monthlyBill && <span className="flex items-center gap-1"><Icon name="bolt" size={12.5} /> {money(a.monthlyBill)}/mo</span>}
            {a.incentiveEligible && <span className="flex items-center gap-1 font-semibold text-sun-700"><Icon name="star" size={12.5} /> Incentive-eligible</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[a.status]}`}>{STATUS_LABEL[a.status]}</span>
          {a.status === "scheduled" && (
            a.confirmed
              ? <span className="hidden items-center gap-1 text-[11.5px] font-semibold text-leaf-700 sm:flex"><Icon name="check" size={13} strokeWidth={2.5} /> Confirmed</span>
              : <span className="hidden items-center gap-1 text-[11.5px] font-semibold text-amber-600 sm:flex"><Icon name="clock" size={13} /> Pending</span>
          )}
          <Btn size="sm" variant="ghost" icon="chevDown" onClick={() => setOpen((v) => !v)} />
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-paper/50 px-4 py-3.5">
          <div className="mb-3 grid grid-cols-2 gap-3 text-[12.5px] sm:grid-cols-4">
            <div><div className="font-semibold text-sage">When</div><div className="text-pine">{shortDateTime(a.datetime)}</div></div>
            <div><div className="font-semibold text-sage">Format</div><div className="text-pine">{a.type === "in_home" ? "In-home" : "Virtual"} · 30–45 min</div></div>
            <div><div className="font-semibold text-sage">Cost</div><div className="text-pine">Free · no obligation</div></div>
            <div><div className="font-semibold text-sage">Booked</div><div className="text-pine">{relativeDay(a.createdAt)}</div></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {a.status === "scheduled" && !a.confirmed && <Btn size="sm" icon="check" onClick={() => onUpdate({ confirmed: true })}>Mark confirmed</Btn>}
            {a.status === "scheduled" && !isPast && <Btn size="sm" variant="outline" icon="check" onClick={() => onUpdate({ status: "completed" })}>Mark completed</Btn>}
            {a.status === "scheduled" && isPast && (
              <>
                <Btn size="sm" variant="outline" icon="check" onClick={() => onUpdate({ status: "completed" })}>Completed</Btn>
                <Btn size="sm" variant="outline" icon="alert" onClick={() => onUpdate({ status: "no_show" })}>No-show</Btn>
              </>
            )}
            {a.status !== "cancelled" && a.status !== "completed" && <Btn size="sm" variant="danger" icon="x" onClick={() => onUpdate({ status: "cancelled" })}>Cancel</Btn>}
            {(a.status === "cancelled" || a.status === "no_show") && <Btn size="sm" variant="outline" icon="refresh" onClick={() => onUpdate({ status: "scheduled" })}>Reschedule</Btn>}
          </div>
        </div>
      )}
    </div>
  );
}
