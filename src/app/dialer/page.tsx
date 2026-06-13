"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDialer, callableLeads } from "@/lib/store";
import { AgentFacts, RileyEngine, buildCapture, mulberry32 } from "@/lib/agent/engine";
import { PERSONAS, pickPersona } from "@/lib/agent/personas";
import { parseIntents } from "@/lib/agent/parse";
import { buildSystemPrompt } from "@/lib/agent/systemPrompt";
import { Appointment, CallOutcome, CallRecord, CaptureSchema, Lead, OUTCOME_LABEL, Turn } from "@/lib/types";
import { formatDuration, money, uid } from "@/lib/format";
import { Avatar, Btn, EmptyState, OutcomeChip } from "@/components/ui";
import { Icon } from "@/components/icons";

type Phase = "idle" | "ringing" | "live" | "wrapup";
type Mode = "demo" | "practice" | "live";

const MODE_META: Record<Mode, { label: string; sub: string }> = {
  demo: { label: "Demo", sub: "Riley + simulated homeowner" },
  practice: { label: "Practice", sub: "You play the homeowner" },
  live: { label: "Live AI", sub: "Riley runs on Claude" },
};

function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.05;
  const v = window.speechSynthesis.getVoices().find((x) => x.lang.startsWith("en") && /female|Samantha|Google US/i.test(x.name))
    || window.speechSynthesis.getVoices().find((x) => x.lang.startsWith("en"));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function DialerPage() {
  const router = useRouter();
  const leads = useDialer((s) => s.leads);
  const settings = useDialer((s) => s.settings);
  const dialLeadId = useDialer((s) => s.dialLeadId);
  const setDialLead = useDialer((s) => s.setDialLead);
  const recordCall = useDialer((s) => s.recordCall);

  const queue = useMemo(() => callableLeads(leads), [leads]);

  const [leadId, setLeadId] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<Mode>("demo");
  const [personaId, setPersonaId] = useState<string>("auto");
  const [liveAvailable, setLiveAvailable] = useState<boolean | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [typing, setTyping] = useState<null | "agent" | "prospect">(null);
  const [elapsed, setElapsed] = useState(0);
  const [voice, setVoice] = useState(settings.voiceEnabled);
  const [facts, setFacts] = useState<AgentFacts | null>(null);
  const [outcome, setOutcome] = useState<CallOutcome | null>(null);
  const [capture, setCapture] = useState<CaptureSchema | null>(null);
  const [input, setInput] = useState("");
  const [showJson, setShowJson] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [personaLabel, setPersonaLabel] = useState("");
  const [finalDuration, setFinalDuration] = useState(0);

  const engineRef = useRef<RileyEngine | null>(null);
  const runRef = useRef(0);
  const startRef = useRef<number>(0);
  const turnCountRef = useRef(0);
  const savedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const liveMsgsRef = useRef<{ role: "user" | "assistant"; content: string }[]>([]);

  const lead = leads.find((l) => l.id === leadId) || null;

  // pick up "Call now" from the Leads page, else default to head of queue
  useEffect(() => {
    if (dialLeadId) {
      setLeadId(dialLeadId);
      setDialLead(null);
    } else if (!leadId && queue.length) {
      setLeadId(queue[0].id);
    }
  }, [dialLeadId, queue, leadId, setDialLead]);

  useEffect(() => {
    fetch("/api/agent").then((r) => r.json()).then((d) => setLiveAvailable(Boolean(d.configured))).catch(() => setLiveAvailable(false));
  }, []);

  // call timer
  useEffect(() => {
    if (phase !== "live" && phase !== "ringing") return;
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 500);
    return () => clearInterval(t);
  }, [phase]);

  // autoscroll transcript
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, typing]);

  const pushTurn = useCallback((speaker: Turn["speaker"], text: string) => {
    setTurns((t) => [...t, { speaker, text, at: new Date().toISOString() }]);
    turnCountRef.current += 1;
  }, []);

  const syncFacts = useCallback(() => {
    if (engineRef.current) setFacts({ ...engineRef.current.facts });
  }, []);

  /** Persist exactly once. */
  const finalize = useCallback((finalOutcome: CallOutcome, finalTurns: Turn[], finalFacts: AgentFacts, l: Lead, eng: "scripted" | "claude") => {
    if (savedRef.current) return;
    savedRef.current = true;
    const cap = buildCapture(l, finalFacts, finalOutcome, settings);
    const rec: CallRecord = {
      id: uid("C-"),
      leadId: l.id,
      leadName: `${l.firstName} ${l.lastName}`,
      startedAt: new Date(startRef.current).toISOString(),
      durationSec: Math.max(1, Math.floor((Date.now() - startRef.current) / 1000)),
      outcome: finalOutcome,
      transcript: finalTurns,
      capture: cap,
      engine: eng,
    };
    let appt: Omit<Appointment, "id" | "createdAt"> | undefined;
    if (finalOutcome === "booked" && cap.appointment.datetime) {
      appt = {
        leadId: l.id,
        leadName: rec.leadName,
        city: l.city,
        state: l.state,
        datetime: cap.appointment.datetime,
        type: (cap.appointment.type || "virtual") as "virtual" | "in_home",
        confirmed: true,
        status: "scheduled",
        incentiveEligible: cap.incentive_eligible,
        monthlyBill: cap.qualification.monthly_electric_bill,
      };
    }
    recordCall(rec, { appointment: appt });
    setCapture(cap);
    setOutcome(finalOutcome);
    setFinalDuration(rec.durationSec);
    setPhase("wrapup");
  }, [recordCall, settings]);

  const endRun = useCallback(() => {
    runRef.current += 1;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setTyping(null);
  }, []);

  /* ── demo mode: full simulation ─────────────────────────── */
  const runDemo = useCallback(async (l: Lead) => {
    const myRun = ++runRef.current;
    const alive = () => runRef.current === myRun;
    const engine = new RileyEngine(settings, l);
    engineRef.current = engine;
    const persona = pickPersona(l, personaId);
    setPersonaLabel(persona.label);
    const rng = mulberry32(`${l.id}:${l.callCount}:sim`);
    const allTurns: Turn[] = [];
    const add = (sp: Turn["speaker"], text: string) => {
      const t = { speaker: sp, text, at: new Date().toISOString() };
      allTurns.push(t);
      setTurns((x) => [...x, t]);
    };

    await sleep(1500 + rng() * 900); // ringing…
    if (!alive()) return;
    setPhase("live");

    if (persona.voicemail) {
      add("system", "No answer — call connected to voicemail.");
      await sleep(900);
      if (!alive()) return;
      setTyping("agent");
      await sleep(1300);
      if (!alive()) return;
      setTyping(null);
      const vm = engine.voicemail();
      add("agent", vm);
      if (voice) speak(vm);
      await sleep(1400);
      if (!alive()) return;
      finalize("voicemail", allTurns, engine.facts, l, "scripted");
      return;
    }

    // Riley opens
    setTyping("agent");
    await sleep(1100 + rng() * 500);
    if (!alive()) return;
    setTyping(null);
    const open = engine.opening();
    add("agent", open);
    if (voice) speak(open);
    syncFacts();

    let turnNo = 0;
    while (alive() && turnNo < 26) {
      // prospect replies
      setTyping("prospect");
      await sleep(1200 + rng() * 1100);
      if (!alive()) return;
      setTyping(null);
      const reply = persona.reply(engine.prompt, turnNo, rng, l);
      add("prospect", reply);
      turnNo += 2;

      // Riley responds
      setTyping("agent");
      await sleep(800 + Math.min(reply.length * 14, 900) + rng() * 600);
      if (!alive()) return;
      setTyping(null);
      const res = engine.respond(reply);
      add("agent", res.line);
      if (voice) speak(res.line);
      syncFacts();

      if (res.done) {
        await sleep(1500);
        if (!alive()) return;
        finalize(res.done, allTurns, engine.facts, l, "scripted");
        return;
      }
    }
    if (alive()) finalize("callback", allTurns, engine.facts, l, "scripted");
  }, [settings, personaId, voice, syncFacts, finalize]);

  /* ── practice mode: scripted Riley, human homeowner ─────── */
  const startPractice = useCallback(async (l: Lead) => {
    const myRun = ++runRef.current;
    const alive = () => runRef.current === myRun;
    const engine = new RileyEngine(settings, l);
    engineRef.current = engine;
    await sleep(1300);
    if (!alive()) return;
    setPhase("live");
    setTyping("agent");
    await sleep(900);
    if (!alive()) return;
    setTyping(null);
    const open = engine.opening();
    pushTurn("agent", open);
    if (voice) speak(open);
    syncFacts();
  }, [settings, voice, pushTurn, syncFacts]);

  /* ── live mode: Claude-powered Riley ────────────────────── */
  const startLive = useCallback(async (l: Lead) => {
    const myRun = ++runRef.current;
    const alive = () => runRef.current === myRun;
    setLiveError(null);
    // shadow engine tracks facts from prospect lines for the gates panel
    engineRef.current = new RileyEngine(settings, l);
    liveMsgsRef.current = [];
    await sleep(1200);
    if (!alive()) return;
    setPhase("live");
    setTyping("agent");
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ system: buildSystemPrompt(settings, l), messages: [] }),
      });
      const data = await res.json();
      if (!alive()) return;
      setTyping(null);
      if (!res.ok) throw new Error(data.error || "Agent unavailable");
      liveMsgsRef.current = [{ role: "assistant", content: data.line }];
      pushTurn("agent", data.line);
      if (voice) speak(data.line);
      syncFacts();
    } catch (e) {
      if (!alive()) return;
      setTyping(null);
      setLiveError(String(e instanceof Error ? e.message : e));
      pushTurn("system", "Live AI unavailable — falling back to the scripted engine for this call.");
      const open = engineRef.current!.opening();
      pushTurn("agent", open);
      if (voice) speak(open);
      setMode("practice");
    }
  }, [settings, voice, pushTurn, syncFacts]);

  /* ── shared: user (homeowner) sends a line ──────────────── */
  const sendProspect = useCallback(async (text: string) => {
    const l = lead;
    const engine = engineRef.current;
    if (!l || !engine || phase !== "live" || !text.trim()) return;
    const myRun = runRef.current;
    const alive = () => runRef.current === myRun;
    pushTurn("prospect", text.trim());
    setInput("");

    if (mode === "live" && !liveError) {
      // facts panel via shadow parse (don't let the shadow FSM close the call)
      const it = parseIntents(text);
      const f = engine.facts;
      if (it.own) f.homeowner = true;
      if (it.rent && !it.own) f.homeowner = false;
      if (it.bill !== null && f.bill === null) f.bill = it.bill;
      if (it.creditYes) f.credit = true;
      else if (it.creditNo) f.credit = false;
      else if (it.creditUnsure && f.credit === null) f.credit = "unknown";
      if (it.time && !f.slot) f.slot = it.time;
      if (it.email) f.email = it.email;
      setFacts({ ...f });

      liveMsgsRef.current.push({ role: "user", content: text.trim() });
      setTyping("agent");
      try {
        const res = await fetch("/api/agent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ system: buildSystemPrompt(settings, l), messages: liveMsgsRef.current }),
        });
        const data = await res.json();
        if (!alive()) return;
        setTyping(null);
        if (!res.ok) throw new Error(data.error || "Agent error");
        liveMsgsRef.current.push({ role: "assistant", content: data.line });
        pushTurn("agent", data.line);
        if (voice) speak(data.line);
        if (it.dnc) {
          await sleep(1200);
          if (alive()) finalize("dnc", [...turns, { speaker: "prospect", text, at: new Date().toISOString() }, { speaker: "agent", text: data.line, at: new Date().toISOString() }], engine.facts, l, "claude");
        }
      } catch (e) {
        if (!alive()) return;
        setTyping(null);
        setLiveError(String(e instanceof Error ? e.message : e));
        pushTurn("system", "Live AI hiccup — you can keep going, Riley switched to the scripted engine.");
        setMode("practice");
      }
      return;
    }

    // scripted Riley
    setTyping("agent");
    await sleep(700 + Math.min(text.length * 10, 800));
    if (!alive()) return;
    setTyping(null);
    const res = engine.respond(text);
    pushTurn("agent", res.line);
    if (voice) speak(res.line);
    syncFacts();
    if (res.done) {
      await sleep(1400);
      if (!alive()) return;
      const all = [...turns, { speaker: "prospect" as const, text: text.trim(), at: new Date().toISOString() }, { speaker: "agent" as const, text: res.line, at: new Date().toISOString() }];
      finalize(res.done, all, engine.facts, l, "scripted");
    }
  }, [lead, phase, mode, liveError, settings, voice, turns, pushTurn, syncFacts, finalize]);

  /* ── controls ───────────────────────────────────────────── */
  const startCall = useCallback(() => {
    if (!lead) return;
    savedRef.current = false;
    setTurns([]);
    setFacts(null);
    setOutcome(null);
    setCapture(null);
    setShowJson(false);
    setElapsed(0);
    setLiveError(null);
    startRef.current = Date.now();
    setPhase("ringing");
    if (mode === "demo") runDemo(lead);
    else if (mode === "practice") startPractice(lead);
    else startLive(lead);
  }, [lead, mode, runDemo, startPractice, startLive]);

  const [needDisposition, setNeedDisposition] = useState(false);
  const [manualSlot, setManualSlot] = useState("");

  const endCallEarly = useCallback(() => {
    endRun();
    if (!lead || savedRef.current) { setPhase("idle"); return; }
    if (engineRef.current?.done) return; // finalize already in-flight
    setPhase("wrapup");
    setNeedDisposition(true);
    const d = new Date(Date.now() + 86400000);
    d.setHours(18, 0, 0, 0);
    setManualSlot(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}T18:00`);
  }, [endRun, lead]);

  const applyDisposition = useCallback((o: CallOutcome) => {
    if (!lead || !engineRef.current) return;
    const f = engineRef.current.facts;
    if (o === "booked" && !f.slot && manualSlot) {
      f.slot = { date: new Date(manualSlot), label: new Date(manualSlot).toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" }) };
    }
    setNeedDisposition(false);
    finalize(o, turns, f, lead, mode === "live" ? "claude" : "scripted");
  }, [lead, manualSlot, turns, mode, finalize]);

  const nextCall = useCallback(() => {
    endRun();
    setPhase("idle");
    setTurns([]);
    setOutcome(null);
    setCapture(null);
    setFacts(null);
    setNeedDisposition(false);
    const next = callableLeads(useDialer.getState().leads).find((l) => l.id !== leadId);
    setLeadId(next ? next.id : null);
  }, [endRun, leadId]);

  useEffect(() => () => endRun(), [endRun]);

  /* ── render ─────────────────────────────────────────────── */

  if (!lead && queue.length === 0 && phase === "idle") {
    return (
      <EmptyState
        icon="phone"
        title="No callable leads in the queue"
        sub="Everyone's either booked, closed out, or on the Do-Not-Call list. Add or import leads to keep Riley dialing."
        action={<Btn icon="users" onClick={() => router.push("/leads")}>Go to Leads</Btn>}
      />
    );
  }

  const inCall = phase === "ringing" || phase === "live";
  const gates = computeGates(facts, lead, settings);

  return (
    <div className="space-y-4">
      {/* queue rail */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wider text-sage">Up next</span>
        {queue.slice(0, 8).map((l) => (
          <button
            key={l.id}
            disabled={inCall}
            onClick={() => setLeadId(l.id)}
            className={`flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[12px] font-semibold transition-all disabled:opacity-50 ${
              l.id === leadId ? "border-leaf-500 bg-leaf-50 text-leaf-800 shadow-sm" : "border-line bg-white text-moss hover:border-leaf-300"
            }`}
          >
            <Avatar a={l.firstName} b={l.lastName} className="!size-6 !text-[9px]" />
            {l.firstName} {l.lastName[0]}.
            <span className="text-[10px] font-medium text-sage">{l.city}</span>
          </button>
        ))}
        {queue.length === 0 && <span className="text-[12px] text-sage">Queue is empty</span>}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
        {/* ── call stage ── */}
        <section className="card overflow-hidden">
          {/* header */}
          <div className="glow-panel flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white">
            {lead ? (
              <div className="flex items-center gap-3.5">
                <div className={`relative ${phase === "ringing" ? "animate-ring rounded-full" : ""}`}>
                  <Avatar a={lead.firstName} b={lead.lastName} className="!size-12 !text-[16px]" />
                  {phase === "live" && <span className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-ink-900 bg-leaf-400" />}
                </div>
                <div>
                  <div className="font-display text-[17px] font-bold leading-tight">{lead.firstName} {lead.lastName}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-[#a9c2b2]">
                    <span className="tabular">{lead.phone}</span>
                    <span className="flex items-center gap-1"><Icon name="mapPin" size={11.5} /> {lead.city}, {lead.state}</span>
                    {lead.monthlyBill && <span className="flex items-center gap-1"><Icon name="bolt" size={11.5} /> ~{money(lead.monthlyBill)}/mo</span>}
                  </div>
                </div>
              </div>
            ) : <div className="text-sm text-[#a9c2b2]">Pick a lead from the queue</div>}

            <div className="flex items-center gap-2.5">
              {inCall && (
                <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[12.5px] font-bold tabular">
                  {phase === "ringing"
                    ? <><span className="size-2 animate-pulse-soft rounded-full bg-sun-400" /> Ringing…</>
                    : <><span className="flex h-3 items-end gap-[2px]">{[0, 1, 2].map((i) => <span key={i} className="w-[3px] animate-wave rounded-full bg-leaf-400" style={{ height: 12, animationDelay: `${i * 0.15}s` }} />)}</span> {formatDuration(elapsed)}</>}
                </span>
              )}
              <button
                onClick={() => setVoice((v) => !v)}
                title={voice ? "Voice on" : "Voice off"}
                className={`grid size-9 place-items-center rounded-lg transition-colors ${voice ? "bg-sun-400 text-ink-900" : "bg-white/10 text-[#a9c2b2] hover:bg-white/20"}`}
              >
                <Icon name={voice ? "volume" : "volumeOff"} size={16} strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* mode bar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-paper/60 px-5 py-2.5">
            {(Object.keys(MODE_META) as Mode[]).map((md) => {
              const disabled = inCall || (md === "live" && liveAvailable === false);
              return (
                <button
                  key={md}
                  disabled={disabled}
                  onClick={() => setMode(md)}
                  title={md === "live" && liveAvailable === false ? "Set ANTHROPIC_API_KEY to enable Live AI" : MODE_META[md].sub}
                  className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                    mode === md ? "bg-ink-900 text-white" : "bg-white text-moss ring-1 ring-line hover:text-pine"
                  }`}
                >
                  {MODE_META[md].label}
                  {md === "live" && <span className={`ml-1.5 inline-block size-1.5 rounded-full ${liveAvailable ? "bg-leaf-400" : "bg-stone-300"}`} />}
                </button>
              );
            })}
            <span className="hidden text-[11.5px] text-sage sm:inline">· {MODE_META[mode].sub}</span>
            {mode === "demo" && (
              <select
                value={personaId}
                disabled={inCall}
                onChange={(e) => setPersonaId(e.target.value)}
                className="ml-auto rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px] font-semibold text-moss outline-none focus:border-leaf-500"
              >
                <option value="auto">Persona: surprise me</option>
                {PERSONAS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            )}
          </div>

          {/* transcript */}
          <div ref={scrollRef} className="h-[430px] space-y-3.5 overflow-y-auto bg-[linear-gradient(180deg,#fbfdfb, #f6f9f6)] px-5 py-5">
            {turns.length === 0 && !typing && (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <div className="grid size-14 place-items-center rounded-2xl bg-leaf-50 text-leaf-600">
                  <Icon name="headset" size={26} strokeWidth={1.6} />
                </div>
                <div>
                  <div className="font-display text-[15px] font-bold text-pine">
                    {phase === "wrapup" ? "Call complete" : `Riley's ready to call ${lead?.firstName ?? "…"}`}
                  </div>
                  <div className="mx-auto mt-1 max-w-sm text-[12.5px] leading-relaxed text-moss">
                    {mode === "demo" && "Watch a full simulated conversation — Riley qualifies honestly and only books real fits."}
                    {mode === "practice" && "You type as the homeowner; scripted Riley follows the GNRG playbook to the letter."}
                    {mode === "live" && "Riley runs on Claude with the full GNRG master prompt. You play the homeowner."}
                  </div>
                </div>
              </div>
            )}

            {turns.map((t, i) => <Bubble key={i} t={t} agentName={settings.agentName} leadFirst={lead?.firstName || "Prospect"} />)}

            {typing && (
              <div className={`flex ${typing === "agent" ? "justify-start" : "justify-end"}`}>
                <div className={`flex items-center gap-1.5 rounded-2xl px-4 py-3 ${typing === "agent" ? "bg-ink-900" : "border border-line bg-white"}`}>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className={`size-1.5 animate-pulse-soft rounded-full ${typing === "agent" ? "bg-leaf-300" : "bg-stone-400"}`} style={{ animationDelay: `${i * 0.18}s` }} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* controls */}
          <div className="border-t border-line bg-white px-5 py-4">
            {phase === "idle" && (
              <div className="flex items-center justify-between gap-3">
                <div className="text-[12.5px] text-moss">
                  {lead ? <>Dialing <b className="text-pine">{lead.firstName} {lead.lastName}</b> · {lead.phone}</> : "Select a lead above"}
                </div>
                <Btn size="lg" icon="phone" disabled={!lead} onClick={startCall}>Start call</Btn>
              </div>
            )}

            {inCall && mode === "demo" && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-[12.5px] text-moss">
                  <Icon name="sparkle" size={14} className="text-sun-600" />
                  Persona: <b className="text-pine">{personaLabel || "…"}</b>
                </div>
                <Btn variant="danger" icon="phoneOff" onClick={endCallEarly}>End call</Btn>
              </div>
            )}

            {inCall && mode !== "demo" && (
              <form
                className="flex items-center gap-2.5"
                onSubmit={(e) => { e.preventDefault(); sendProspect(input); }}
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={phase !== "live" || typing === "agent"}
                  placeholder={phase === "live" ? `Reply as ${lead?.firstName ?? "the homeowner"}…` : "Connecting…"}
                  className="input-base flex-1"
                  autoFocus
                />
                <Btn type="submit" icon="arrowRight" disabled={phase !== "live" || !input.trim() || typing === "agent"}>Send</Btn>
                <Btn type="button" variant="danger" icon="phoneOff" onClick={endCallEarly} />
              </form>
            )}

            {phase === "wrapup" && !needDisposition && outcome && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <OutcomeChip outcome={outcome} />
                  <span className="text-[12.5px] text-moss">Saved to CRM · {formatDuration(finalDuration)}</span>
                </div>
                <div className="flex gap-2">
                  <Btn variant="outline" icon="refresh" onClick={() => { setPhase("idle"); }}>Redial</Btn>
                  <Btn icon="skip" onClick={nextCall}>Next call</Btn>
                </div>
              </div>
            )}

            {phase === "wrapup" && needDisposition && (
              <div className="space-y-3">
                <div className="text-[13px] font-bold text-pine">How did this call end?</div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(OUTCOME_LABEL) as CallOutcome[]).map((o) => (
                    <button key={o} onClick={() => applyDisposition(o)} className="rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-moss transition-colors hover:border-leaf-500 hover:text-leaf-700">
                      {OUTCOME_LABEL[o]}
                    </button>
                  ))}
                </div>
                {!facts?.slot && (
                  <div className="flex items-center gap-2 text-[12px] text-moss">
                    <Icon name="calendar" size={14} />
                    If booked, consult time:
                    <input type="datetime-local" value={manualSlot} onChange={(e) => setManualSlot(e.target.value)} className="input-base !w-auto !py-1.5" />
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ── right rail ── */}
        <div className="space-y-4">
          {/* fit check */}
          <section className="card p-5">
            <div className="mb-3.5 flex items-center justify-between">
              <h3 className="font-display text-[15px] font-bold text-pine">The Fit Check</h3>
              <span className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${
                gates.qualified === true ? "bg-leaf-100 text-leaf-800" : gates.qualified === false ? "bg-zinc-100 text-zinc-600" : "bg-paper text-sage"
              }`}>
                {gates.qualified === true ? "Qualified" : gates.qualified === false ? "Not a fit" : "In progress"}
              </span>
            </div>
            <div className="space-y-2.5">
              <GateRow icon="home" label="Homeowner & decision-maker" state={gates.homeowner} detail={gates.homeowner === "fail" ? "Renting — honest exit" : undefined} />
              <GateRow icon="mapPin" label={`In ${settings.serviceAreasSpoken}`} state={gates.area} detail={lead ? `${lead.city}, ${lead.state}` : undefined} />
              <GateRow icon="bolt" label={`Bill ≥ ${money(settings.minMonthlyBill)}/mo`} state={gates.bill} detail={facts?.bill != null ? `Reported ${money(facts.bill)}/mo` : undefined} />
              <div className="my-1 border-t border-dashed border-line" />
              <GateRow icon="star" label={`Credit ${settings.creditThreshold}+ · incentive flag`} state={gates.credit} bonus
                detail={facts?.credit === "unknown" ? "Unsure — never a disqualifier" : facts?.credit === false ? "Below — still options, no judgment" : facts?.credit === true ? "Special incentives unlocked" : undefined} />
            </div>
            {facts?.slot && (
              <div className="mt-3.5 flex items-center gap-2.5 rounded-xl bg-sun-200/50 px-3.5 py-2.5 text-[12.5px] font-semibold text-sun-700">
                <Icon name="calendar" size={15} /> Consult: {facts.slot.label} · {facts.apptType === "in_home" ? "in-home" : "virtual"}
              </div>
            )}
            {facts?.disclosed && (
              <div className="mt-2 flex items-center gap-2 text-[11.5px] font-medium text-moss">
                <Icon name="check" size={12} className="text-leaf-600" /> AI disclosure given
              </div>
            )}
          </section>

          {/* capture json */}
          {capture && (
            <section className="card overflow-hidden">
              <button onClick={() => setShowJson((v) => !v)} className="flex w-full items-center justify-between px-5 py-3.5 text-left">
                <span className="flex items-center gap-2 font-display text-[14px] font-bold text-pine">
                  <Icon name="fileText" size={15} className="text-leaf-600" /> CRM capture record
                </span>
                <Icon name="chevDown" size={15} className={`text-sage transition-transform ${showJson ? "rotate-180" : ""}`} />
              </button>
              {showJson && (
                <div className="border-t border-line">
                  <pre className="max-h-72 overflow-auto bg-ink-950 p-4 text-[11px] leading-relaxed text-leaf-200">
                    {JSON.stringify(capture, null, 2)}
                  </pre>
                  <div className="flex justify-end bg-ink-950 px-3 pb-3">
                    <Btn size="sm" variant="outline" icon="copy" onClick={() => navigator.clipboard?.writeText(JSON.stringify(capture, null, 2))}>Copy JSON</Btn>
                  </div>
                </div>
              )}
              <div className="border-t border-line bg-paper/60 px-5 py-3 text-[12px] leading-relaxed text-moss">
                {capture.call_summary}
              </div>
            </section>
          )}

          {/* compliance card */}
          <section className="rounded-2xl border border-leaf-200 bg-leaf-50/70 p-5">
            <div className="flex items-center gap-2 font-display text-[13.5px] font-bold text-leaf-900">
              <Icon name="shield" size={15} /> No-forcing rules
            </div>
            <ul className="mt-2.5 space-y-1.5 text-[12px] leading-relaxed text-leaf-800">
              <li>• One gentle re-ask max — then a warm exit</li>
              <li>• Bill under {money(settings.minMonthlyBill)} → honest "not worth it yet"</li>
              <li>• "Take me off your list" → instant DNC, forever</li>
              <li>• No $0-bill guarantees, no credit pulls, ever</li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

/* ── helpers ─────────────────────────────────────────────────── */

function Bubble({ t, agentName, leadFirst }: { t: Turn; agentName: string; leadFirst: string }) {
  if (t.speaker === "system") {
    return (
      <div className="flex justify-center">
        <span className="rounded-full bg-stone-200/70 px-3.5 py-1 text-[11px] font-semibold text-stone-600">{t.text}</span>
      </div>
    );
  }
  const isAgent = t.speaker === "agent";
  return (
    <div className={`flex animate-rise items-end gap-2.5 ${isAgent ? "justify-start" : "justify-end"}`}>
      {isAgent && (
        <div className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sun-300 to-sun-600 text-[10px] font-bold text-ink-900">
          {agentName[0]}
        </div>
      )}
      <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed shadow-sm ${
        isAgent ? "rounded-bl-md bg-ink-900 text-[#e9f4ed]" : "rounded-br-md border border-line bg-white text-pine"
      }`}>
        <div className={`mb-0.5 text-[10px] font-bold uppercase tracking-wider ${isAgent ? "text-leaf-300" : "text-sage"}`}>
          {isAgent ? `${agentName} · GNRG` : leadFirst}
        </div>
        {t.text}
      </div>
    </div>
  );
}

type GateState = "pass" | "fail" | "pending" | "bonus" | "neutral";

function GateRow({ icon, label, state, detail, bonus }: { icon: Parameters<typeof Icon>[0]["name"]; label: string; state: GateState; detail?: string; bonus?: boolean }) {
  const box =
    state === "pass" ? "bg-leaf-100 text-leaf-700"
    : state === "fail" ? "bg-rose-50 text-rose-500"
    : state === "bonus" ? "bg-sun-200/70 text-sun-700"
    : "bg-paper text-sage";
  return (
    <div className="flex items-center gap-3">
      <div className={`grid size-8 shrink-0 place-items-center rounded-lg ${box}`}>
        <Icon name={state === "pass" ? "check" : state === "fail" ? "x" : icon} size={15} strokeWidth={2.2} />
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-[12.5px] font-semibold ${state === "pending" || state === "neutral" ? "text-moss" : "text-pine"}`}>
          {label}
          {bonus && <span className="ml-1.5 rounded bg-sun-200/70 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-sun-700">Bonus</span>}
        </div>
        {detail && <div className="text-[11px] text-sage">{detail}</div>}
      </div>
    </div>
  );
}

function computeGates(facts: AgentFacts | null, lead: Lead | null, settings: { serviceAreas: string[]; minMonthlyBill: number }) {
  const homeowner: GateState = facts?.homeowner === true ? "pass" : facts?.homeowner === false ? "fail" : "pending";
  const knownArea = lead ? settings.serviceAreas.includes(lead.state) : null;
  const area: GateState = facts?.inArea === true || (facts == null && knownArea) || (facts && facts.inArea === null && knownArea)
    ? "pass" : facts?.inArea === false ? "fail" : "pending";
  const bill: GateState = facts?.bill == null ? "pending" : facts.bill >= settings.minMonthlyBill ? "pass" : "fail";
  const credit: GateState = facts?.credit === true ? "bonus" : facts?.credit == null ? "pending" : "neutral";
  const qualified = homeowner === "fail" || area === "fail" || bill === "fail"
    ? false
    : homeowner === "pass" && area === "pass" && bill === "pass"
      ? true
      : null;
  return { homeowner, area, bill, credit, qualified };
}
