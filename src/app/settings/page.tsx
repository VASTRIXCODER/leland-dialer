"use client";

import React, { useEffect, useState } from "react";
import { useDialer } from "@/lib/store";
import { DEFAULT_SETTINGS } from "@/lib/types";
import { hourLabel } from "@/lib/format";
import { Btn, Field, SectionHead, Toggle } from "@/components/ui";
import { Icon } from "@/components/icons";

export default function SettingsPage() {
  const settings = useDialer((s) => s.settings);
  const updateSettings = useDialer((s) => s.updateSettings);
  const resetDemoData = useDialer((s) => s.resetDemoData);
  const clearAllData = useDialer((s) => s.clearAllData);
  const leads = useDialer((s) => s.leads);
  const calls = useDialer((s) => s.calls);
  const appts = useDialer((s) => s.appointments);

  const [form, setForm] = useState(settings);
  const [saved, setSaved] = useState(false);
  const [live, setLive] = useState<{ configured: boolean; model: string } | null>(null);

  useEffect(() => setForm(settings), [settings]);
  useEffect(() => {
    fetch("/api/agent").then((r) => r.json()).then(setLive).catch(() => setLive({ configured: false, model: "—" }));
  }, []);

  const dirty = JSON.stringify(form) !== JSON.stringify(settings);

  const save = () => {
    updateSettings({ ...form, serviceAreas: form.serviceAreas.map((s) => s.toUpperCase()) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm({ ...form, [k]: v });

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-8">
      {/* live AI status */}
      <section className={`rounded-2xl border p-5 ${live?.configured ? "border-leaf-200 bg-leaf-50" : "border-line bg-white"}`}>
        <div className="flex items-start gap-4">
          <div className={`grid size-11 shrink-0 place-items-center rounded-xl ${live?.configured ? "bg-leaf-600 text-white" : "bg-paper text-sage"}`}>
            <Icon name="sparkle" size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-display text-[15px] font-bold text-pine">Live AI mode</h3>
              <span className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide ${live?.configured ? "bg-leaf-100 text-leaf-700" : "bg-stone-100 text-stone-500"}`}>
                {live === null ? "Checking…" : live.configured ? "Connected" : "Not configured"}
              </span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-moss">
              {live?.configured
                ? <>Riley can run on Claude (<code className="rounded bg-paper px-1.5 py-0.5 text-[12px] font-semibold text-pine">{live.model}</code>) using the full GNRG master prompt. Switch to <strong>Live AI</strong> on the Dialer.</>
                : <>The dialer runs fully on the built-in scripted engine — no key needed. To let Riley think with Claude, set <code className="rounded bg-paper px-1.5 py-0.5 text-[12px] font-semibold text-pine">ANTHROPIC_API_KEY</code> in the environment and restart.</>}
            </p>
          </div>
        </div>
      </section>

      {/* agent variables */}
      <section className="card p-6">
        <SectionHead title="Agent variables" sub="Section 0 of the master prompt — these flow through every call, the Fit Check, and the Playbook." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Agent name"><input className="input-base" value={form.agentName} onChange={(e) => set("agentName", e.target.value)} /></Field>
          <Field label="Company"><input className="input-base" value={form.company} onChange={(e) => set("company", e.target.value)} /></Field>
          <div className="sm:col-span-2">
            <Field label="Company (spoken)" hint="Said spelled out on first mention"><input className="input-base" value={form.companySpoken} onChange={(e) => set("companySpoken", e.target.value)} /></Field>
          </div>
          <Field label="Callback number"><input className="input-base" value={form.callbackNumber} onChange={(e) => set("callbackNumber", e.target.value)} /></Field>
          <Field label="Email"><input className="input-base" value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="License"><input className="input-base" value={form.license} onChange={(e) => set("license", e.target.value)} /></Field>
          <Field label="HQ"><input className="input-base" value={form.hq} onChange={(e) => set("hq", e.target.value)} /></Field>
          <Field label="Service areas" hint="State codes, comma-separated">
            <input className="input-base uppercase" value={form.serviceAreas.join(", ")} onChange={(e) => set("serviceAreas", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} />
          </Field>
          <Field label="Service areas (spoken)"><input className="input-base" value={form.serviceAreasSpoken} onChange={(e) => set("serviceAreasSpoken", e.target.value)} /></Field>
        </div>
      </section>

      {/* qualification thresholds */}
      <section className="card p-6">
        <SectionHead title="Qualification thresholds" sub="The hard gate and the bonus flag." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimum monthly bill ($)" hint="Gate 3 — the core qualifier">
            <input className="input-base" type="number" min="0" value={form.minMonthlyBill} onChange={(e) => set("minMonthlyBill", parseInt(e.target.value) || 0)} />
          </Field>
          <Field label="Credit threshold" hint="Bonus flag — incentive eligibility, never a gate">
            <input className="input-base" type="number" min="0" value={form.creditThreshold} onChange={(e) => set("creditThreshold", parseInt(e.target.value) || 0)} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={`Call window opens — ${hourLabel(form.callHoursStart)}`}>
            <input className="w-full accent-leaf-600" type="range" min="0" max="23" value={form.callHoursStart} onChange={(e) => set("callHoursStart", parseInt(e.target.value))} />
          </Field>
          <Field label={`Call window closes — ${hourLabel(form.callHoursEnd)}`}>
            <input className="w-full accent-leaf-600" type="range" min="1" max="24" value={form.callHoursEnd} onChange={(e) => set("callHoursEnd", parseInt(e.target.value))} />
          </Field>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-paper px-4 py-3 text-[12.5px] leading-relaxed text-moss">
          <Icon name="clock" size={15} className="mt-0.5 shrink-0 text-leaf-600" />
          TCPA compliance: Riley only dials between {hourLabel(form.callHoursStart)} and {hourLabel(form.callHoursEnd)} prospect-local time. The dashboard shows whether the window is open.
        </div>
      </section>

      {/* consult + voice */}
      <section className="card p-6">
        <SectionHead title="Consultation & voice" />
        <Field label="Consult type" hint="Described to the homeowner at the booking ask">
          <input className="input-base" value={form.consultType} onChange={(e) => set("consultType", e.target.value)} />
        </Field>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-line p-4">
          <div>
            <div className="text-[13.5px] font-bold text-pine">Speak calls aloud by default</div>
            <div className="text-[12px] text-moss">Uses your browser's text-to-speech during live calls. Toggle anytime on the dialer.</div>
          </div>
          <Toggle checked={form.voiceEnabled} onChange={(v) => set("voiceEnabled", v)} />
        </div>
      </section>

      {/* save bar */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-line bg-white/90 px-5 py-3.5 shadow-pop backdrop-blur">
        <div className="text-[13px] font-semibold">
          {saved ? <span className="flex items-center gap-1.5 text-leaf-700"><Icon name="check" size={15} strokeWidth={2.5} /> Settings saved</span>
            : dirty ? <span className="text-amber-600">Unsaved changes</span>
            : <span className="text-sage">All changes saved</span>}
        </div>
        <div className="flex gap-2">
          <Btn variant="outline" onClick={() => setForm(DEFAULT_SETTINGS)} disabled={JSON.stringify(form) === JSON.stringify(DEFAULT_SETTINGS)}>Restore defaults</Btn>
          <Btn icon="check" onClick={save} disabled={!dirty}>Save changes</Btn>
        </div>
      </div>

      {/* data management */}
      <section className="card p-6">
        <SectionHead title="Data" sub="Everything lives in your browser's local storage — nothing leaves this device except live-AI turns." />
        <div className="mb-4 grid grid-cols-3 gap-3 text-center">
          {[["Leads", leads.length], ["Calls", calls.length], ["Appointments", appts.length]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-paper px-3 py-3">
              <div className="font-display text-[20px] font-bold text-pine tabular">{v}</div>
              <div className="text-[10.5px] font-bold uppercase tracking-wide text-sage">{k}</div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="outline" icon="refresh" onClick={() => { if (confirm("Replace all current data with the GNRG demo dataset?")) resetDemoData(); }}>Reset demo data</Btn>
          <Btn variant="danger" icon="trash" onClick={() => { if (confirm("Permanently clear all leads, calls, and appointments? This can't be undone.")) clearAllData(); }}>Clear everything</Btn>
        </div>
      </section>

      <p className="text-center text-[11.5px] text-sage">
        GNRG Dialer · AI Solar Qualification Desk · built on the GNRG Master System Prompt v1.0
      </p>
    </div>
  );
}
