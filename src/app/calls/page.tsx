"use client";

import React, { useMemo, useState } from "react";
import { useDialer } from "@/lib/store";
import { CallOutcome, CallRecord, OUTCOME_LABEL } from "@/lib/types";
import { formatDuration, money, shortDateTime, timeAgo } from "@/lib/format";
import { Avatar, Btn, Drawer, EmptyState, OutcomeChip, StatCard } from "@/components/ui";
import { Icon } from "@/components/icons";

const OUTCOME_FILTERS: (CallOutcome | "all")[] = ["all", "booked", "callback", "info_only", "not_qualified", "not_interested", "voicemail", "dnc"];

export default function CallsPage() {
  const calls = useDialer((s) => s.calls);
  const [q, setQ] = useState("");
  const [outcome, setOutcome] = useState<CallOutcome | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return calls.filter((c) => {
      if (outcome !== "all" && c.outcome !== outcome) return false;
      if (!needle) return true;
      return (c.leadName + " " + c.capture.call_summary).toLowerCase().includes(needle);
    });
  }, [calls, q, outcome]);

  const open = calls.find((c) => c.id === openId) || null;

  const stats = useMemo(() => {
    const total = calls.length;
    const booked = calls.filter((c) => c.outcome === "booked").length;
    const totalSec = calls.reduce((s, c) => s + c.durationSec, 0);
    const avg = total ? totalSec / total : 0;
    return { total, booked, talkMin: Math.round(totalSec / 60), avg };
  }, [calls]);

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total calls" value={stats.total} icon="phone" />
        <StatCard label="Consults booked" value={stats.booked} icon="calendar" accent="sun" hint={stats.total ? `${Math.round((stats.booked / stats.total) * 100)}% of all calls` : undefined} />
        <StatCard label="Talk time" value={`${stats.talkMin}m`} icon="clock" accent="sky" />
        <StatCard label="Avg call length" value={formatDuration(stats.avg)} icon="headset" accent="ink" />
      </section>

      <div className="card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Icon name="search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-sage" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search calls, summaries…" className="input-base !pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {OUTCOME_FILTERS.map((o) => (
            <button key={o} onClick={() => setOutcome(o)} className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${outcome === o ? "bg-ink-900 text-white" : "text-moss hover:bg-paper hover:text-pine"}`}>
              {o === "all" ? "All" : OUTCOME_LABEL[o]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="list" title="No calls found" sub={calls.length === 0 ? "Once Riley starts dialing, every conversation shows up here." : "Try a different filter or search."} />
      ) : (
        <div className="card divide-y divide-line/70 overflow-hidden">
          {filtered.map((c) => (
            <button key={c.id} onClick={() => setOpenId(c.id)} className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-leaf-50/40">
              <Avatar a={c.leadName.split(" ")[0]} b={c.leadName.split(" ")[1]} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-bold text-pine">{c.leadName}</span>
                  {c.engine === "claude" && <span className="rounded bg-ink-900 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-leaf-300">Live AI</span>}
                </div>
                <div className="truncate text-[12px] text-moss">{c.capture.call_summary}</div>
              </div>
              <div className="hidden text-right text-[11.5px] text-sage sm:block">
                <div>{timeAgo(c.startedAt)}</div>
                <div className="tabular">{formatDuration(c.durationSec)}</div>
              </div>
              <OutcomeChip outcome={c.outcome} />
              <Icon name="chevRight" size={15} className="text-sage" />
            </button>
          ))}
        </div>
      )}

      <Drawer open={!!open} onClose={() => setOpenId(null)} width="max-w-2xl">
        {open && <CallDetail c={open} onClose={() => setOpenId(null)} />}
      </Drawer>
    </div>
  );
}

function CallDetail({ c, onClose }: { c: CallRecord; onClose: () => void }) {
  const [tab, setTab] = useState<"transcript" | "capture">("transcript");
  const first = c.leadName.split(" ")[0];
  const q = c.capture.qualification;
  return (
    <div>
      <div className="glow-panel px-6 py-5 text-white">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <Avatar a={c.leadName.split(" ")[0]} b={c.leadName.split(" ")[1]} className="!size-12 !text-[15px]" />
            <div>
              <div className="font-display text-[18px] font-bold leading-tight">{c.leadName}</div>
              <div className="mt-1 flex items-center gap-2 text-[12px] text-[#a9c2b2]">
                <OutcomeChip outcome={c.outcome} />
                <span>{shortDateTime(c.startedAt)}</span>
                <span>· {formatDuration(c.durationSec)}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="grid size-9 place-items-center rounded-lg bg-white/10 hover:bg-white/20"><Icon name="x" size={16} /></button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-line px-6 pt-3">
        {(["transcript", "capture"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-t-lg px-4 py-2.5 text-[13px] font-bold capitalize transition-colors ${tab === t ? "border-b-2 border-leaf-600 text-pine" : "text-sage hover:text-moss"}`}>
            {t === "capture" ? "CRM capture" : "Transcript"}
          </button>
        ))}
      </div>

      <div className="px-6 py-5">
        {tab === "transcript" ? (
          <div className="space-y-3">
            {c.transcript.map((t, i) => {
              if (t.speaker === "system") return <div key={i} className="flex justify-center"><span className="rounded-full bg-stone-100 px-3 py-1 text-[11px] font-semibold text-stone-500">{t.text}</span></div>;
              const isAgent = t.speaker === "agent";
              return (
                <div key={i} className={`flex items-end gap-2.5 ${isAgent ? "justify-start" : "justify-end"}`}>
                  {isAgent && <div className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sun-300 to-sun-600 text-[10px] font-bold text-ink-900">R</div>}
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${isAgent ? "rounded-bl-md bg-ink-900 text-[#e9f4ed]" : "rounded-br-md border border-line bg-white text-pine"}`}>
                    <div className={`mb-0.5 text-[10px] font-bold uppercase tracking-wider ${isAgent ? "text-leaf-300" : "text-sage"}`}>{isAgent ? "Riley · GNRG" : first}</div>
                    {t.text}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-sun-200/40 px-4 py-3 text-[13px] leading-relaxed text-pine">
              <span className="font-bold">Summary: </span>{c.capture.call_summary}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <QualCard label="Homeowner" value={q.is_homeowner === true ? "Yes" : q.is_homeowner === false ? "No" : "—"} good={q.is_homeowner === true} />
              <QualCard label="In service area" value={q.in_service_area === true ? "Yes" : q.in_service_area === false ? "No" : "—"} good={q.in_service_area === true} />
              <QualCard label="Monthly bill" value={q.monthly_electric_bill ? money(q.monthly_electric_bill) : "—"} good={q.meets_bill_minimum === true} />
              <QualCard label="Bill ≥ minimum" value={q.meets_bill_minimum === true ? "Met" : q.meets_bill_minimum === false ? "Below" : "—"} good={q.meets_bill_minimum === true} />
              <QualCard label="Credit 650+" value={q.credit_650_plus === true ? "Yes" : q.credit_650_plus === false ? "No" : q.credit_650_plus === "unknown" ? "Unsure" : "—"} good={q.credit_650_plus === true} bonus />
              <QualCard label="Qualified" value={q.qualified === true ? "Yes" : q.qualified === false ? "No" : "—"} good={q.qualified === true} />
            </div>

            <details className="card overflow-hidden !shadow-none">
              <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-[13px] font-bold text-pine [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2"><Icon name="fileText" size={15} className="text-leaf-600" /> Raw capture JSON (Section 11)</span>
                <Icon name="chevDown" size={14} className="text-sage" />
              </summary>
              <pre className="max-h-80 overflow-auto bg-ink-950 p-4 text-[11px] leading-relaxed text-leaf-200">{JSON.stringify(c.capture, null, 2)}</pre>
              <div className="flex justify-end bg-ink-950 px-3 pb-3">
                <Btn size="sm" variant="outline" icon="copy" onClick={() => navigator.clipboard?.writeText(JSON.stringify(c.capture, null, 2))}>Copy JSON</Btn>
              </div>
            </details>
          </div>
        )}
      </div>
    </div>
  );
}

function QualCard({ label, value, good, bonus }: { label: string; value: string; good: boolean; bonus?: boolean }) {
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 ${good ? (bonus ? "border-sun-300 bg-sun-200/30" : "border-leaf-200 bg-leaf-50") : "border-line bg-white"}`}>
      <div className="flex items-center justify-between">
        <div className="text-[10.5px] font-bold uppercase tracking-wide text-sage">{label}</div>
        {good && <Icon name={bonus ? "star" : "check"} size={13} strokeWidth={2.4} className={bonus ? "text-sun-600" : "text-leaf-600"} />}
      </div>
      <div className="mt-1 font-display text-[15px] font-bold text-pine">{value}</div>
    </div>
  );
}
