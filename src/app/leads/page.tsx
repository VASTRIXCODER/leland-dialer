"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDialer } from "@/lib/store";
import { Lead, LeadStatus } from "@/lib/types";
import { formatPhone, money, timeAgo } from "@/lib/format";
import { Avatar, Btn, Drawer, EmptyState, Field, Modal, OutcomeChip, StatusChip } from "@/components/ui";
import { Icon } from "@/components/icons";

const FILTERS: { id: LeadStatus | "all" | "callable"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "callable", label: "Callable" },
  { id: "booked", label: "Booked" },
  { id: "callback", label: "Callbacks" },
  { id: "info_only", label: "Info sent" },
  { id: "not_qualified", label: "Not qualified" },
  { id: "dnc", label: "DNC" },
];

const CALLABLE: LeadStatus[] = ["new", "queued", "callback", "voicemail", "info_only"];

const CSV_TEMPLATE = `first_name,last_name,phone,email,address,city,state,zip,monthly_bill
Jane,Doe,(214) 555-0100,jane.doe@email.com,123 Sunrise Ln,Dallas,TX,75201,180
John,Smith,(559) 555-0101,jsmith@email.com,88 Vine St,Fresno,CA,93710,
`;

function parseCsv(text: string): Partial<Lead>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const split = (line: string) => {
    const out: string[] = [];
    let cur = "", q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) { out.push(cur.trim()); cur = ""; }
      else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const head = split(lines[0].toLowerCase());
  const idx = (...names: string[]) => head.findIndex((h) => names.includes(h.replace(/[^a-z_]/g, "")));
  const iF = idx("first_name", "firstname", "first");
  const iL = idx("last_name", "lastname", "last");
  const iP = idx("phone", "phone_number", "mobile");
  const iE = idx("email");
  const iA = idx("address", "address1", "address_line1", "street");
  const iC = idx("city");
  const iS = idx("state", "st");
  const iZ = idx("zip", "zipcode", "zip_code", "postal");
  const iB = idx("monthly_bill", "bill", "electric_bill");
  return lines.slice(1).map((line) => {
    const c = split(line);
    const bill = iB >= 0 ? parseFloat((c[iB] || "").replace(/[^0-9.]/g, "")) : NaN;
    return {
      firstName: iF >= 0 ? c[iF] : "",
      lastName: iL >= 0 ? c[iL] : "",
      phone: iP >= 0 ? c[iP] : "",
      email: iE >= 0 ? c[iE] : "",
      address1: iA >= 0 ? c[iA] : "",
      city: iC >= 0 ? c[iC] : "",
      state: iS >= 0 ? c[iS] : "",
      zip: iZ >= 0 ? c[iZ] : "",
      monthlyBill: Number.isFinite(bill) ? bill : null,
    };
  });
}

function download(name: string, content: string, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

const EMPTY_FORM = { firstName: "", lastName: "", phone: "", email: "", address1: "", city: "", state: "TX", zip: "", monthlyBill: "" };

export default function LeadsPage() {
  const router = useRouter();
  const leads = useDialer((s) => s.leads);
  const calls = useDialer((s) => s.calls);
  const addLead = useDialer((s) => s.addLead);
  const updateLead = useDialer((s) => s.updateLead);
  const deleteLead = useDialer((s) => s.deleteLead);
  const importLeads = useDialer((s) => s.importLeads);
  const setDialLead = useDialer((s) => s.setDialLead);
  const settings = useDialer((s) => s.settings);

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return leads.filter((l) => {
      if (filter === "callable" && !CALLABLE.includes(l.status)) return false;
      if (filter !== "all" && filter !== "callable" && l.status !== filter) return false;
      if (!needle) return true;
      return `${l.firstName} ${l.lastName} ${l.phone} ${l.city} ${l.state} ${l.email}`.toLowerCase().includes(needle);
    });
  }, [leads, q, filter]);

  const open = leads.find((l) => l.id === openId) || null;
  const openCalls = useMemo(() => calls.filter((c) => c.leadId === openId), [calls, openId]);

  const counts = useMemo(() => ({
    total: leads.length,
    callable: leads.filter((l) => CALLABLE.includes(l.status)).length,
    booked: leads.filter((l) => l.status === "booked").length,
    dnc: leads.filter((l) => l.status === "dnc").length,
  }), [leads]);

  const callNow = (id: string) => {
    setDialLead(id);
    router.push("/dialer");
  };

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.phone.trim()) return;
    const bill = parseFloat(form.monthlyBill);
    addLead({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      address1: form.address1.trim(),
      city: form.city.trim(),
      state: form.state.trim().toUpperCase(),
      zip: form.zip.trim(),
      status: "new",
      monthlyBill: Number.isFinite(bill) ? bill : null,
      isHomeowner: null,
      credit650: null,
      notes: "",
    });
    setForm({ ...EMPTY_FORM });
    setAdding(false);
  };

  const onImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCsv(String(reader.result || ""));
      const n = importLeads(rows);
      setImportMsg(`${n} new lead${n === 1 ? "" : "s"} imported${rows.length - n > 0 ? ` · ${rows.length - n} skipped (missing data or duplicate phone)` : ""}`);
      setTimeout(() => setImportMsg(null), 6000);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4">
      {/* stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total leads", v: counts.total, icon: "users" as const },
          { label: "Callable now", v: counts.callable, icon: "phone" as const },
          { label: "Consults booked", v: counts.booked, icon: "calendar" as const },
          { label: "DNC honored", v: counts.dnc, icon: "ban" as const },
        ].map((s) => (
          <div key={s.label} className="card flex items-center gap-3 px-4 py-3">
            <div className="grid size-8 place-items-center rounded-lg bg-leaf-50 text-leaf-700"><Icon name={s.icon} size={15} strokeWidth={2} /></div>
            <div>
              <div className="font-display text-[18px] font-bold leading-none text-pine tabular">{s.v}</div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-sage">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* toolbar */}
      <div className="card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-[200px] flex-1">
          <Icon name="search" size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-sage" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, city…" className="input-base !pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition-colors ${
                filter === f.id ? "bg-ink-900 text-white" : "text-moss hover:bg-paper hover:text-pine"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ""; }} />
          <Btn variant="outline" size="sm" icon="upload" onClick={() => fileRef.current?.click()}>Import CSV</Btn>
          <Btn variant="outline" size="sm" icon="download" onClick={() => download("gnrg-leads-template.csv", CSV_TEMPLATE, "text/csv")}>Template</Btn>
          <Btn size="sm" icon="plus" onClick={() => setAdding(true)}>Add lead</Btn>
        </div>
      </div>

      {importMsg && (
        <div className="animate-rise flex items-center gap-2 rounded-xl border border-leaf-200 bg-leaf-50 px-4 py-2.5 text-[13px] font-semibold text-leaf-800">
          <Icon name="check" size={15} strokeWidth={2.4} /> {importMsg}
        </div>
      )}

      {/* table */}
      {filtered.length === 0 ? (
        <EmptyState icon="users" title="No leads match" sub={q ? "Try a different search." : "Import a CSV or add your first lead to get Riley dialing."} action={<Btn icon="plus" onClick={() => setAdding(true)}>Add lead</Btn>} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-line bg-paper/70 text-[11px] font-bold uppercase tracking-wider text-sage">
                  <th className="px-4 py-3">Lead</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Avg bill</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Last call</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id} onClick={() => setOpenId(l.id)} className="cursor-pointer border-b border-line/70 transition-colors last:border-0 hover:bg-leaf-50/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar a={l.firstName} b={l.lastName} />
                        <div className="min-w-0">
                          <div className="font-bold text-pine">{l.firstName} {l.lastName}</div>
                          <div className="text-[11.5px] text-sage tabular">{formatPhone(l.phone)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-moss">
                      {l.city}{l.city && ", "}
                      <span className={settings.serviceAreas.includes(l.state) ? "" : "font-bold text-amber-600"}>{l.state}</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-pine tabular">{l.monthlyBill ? `${money(l.monthlyBill)}/mo` : <span className="font-normal text-sage">—</span>}</td>
                    <td className="px-4 py-3"><StatusChip status={l.status} /></td>
                    <td className="px-4 py-3 text-moss">{l.lastCalledAt ? timeAgo(l.lastCalledAt) : <span className="text-sage">never</span>}{l.callCount > 1 && <span className="ml-1 text-[10.5px] text-sage">×{l.callCount}</span>}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                        {l.status !== "dnc" && (
                          <Btn size="sm" variant="outline" icon="phone" onClick={() => callNow(l.id)}>Call</Btn>
                        )}
                        <Btn size="sm" variant="ghost" icon="chevRight" onClick={() => setOpenId(l.id)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* add lead modal */}
      <Modal open={adding} onClose={() => setAdding(false)} title="Add a lead" wide>
        <form onSubmit={submitAdd} className="grid grid-cols-2 gap-3.5">
          <Field label="First name"><input className="input-base" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
          <Field label="Last name"><input className="input-base" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
          <Field label="Phone"><input className="input-base" required placeholder="(214) 555-0100" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><input className="input-base" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <div className="col-span-2"><Field label="Street address"><input className="input-base" value={form.address1} onChange={(e) => setForm({ ...form, address1: e.target.value })} /></Field></div>
          <Field label="City"><input className="input-base" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3.5">
            <Field label="State"><input className="input-base uppercase" maxLength={2} value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></Field>
            <Field label="ZIP"><input className="input-base" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} /></Field>
          </div>
          <Field label="Avg monthly bill ($)" hint="Optional — Riley asks on the call"><input className="input-base" type="number" min="0" value={form.monthlyBill} onChange={(e) => setForm({ ...form, monthlyBill: e.target.value })} /></Field>
          <div className="col-span-2 mt-1 flex justify-end gap-2">
            <Btn type="button" variant="outline" onClick={() => setAdding(false)}>Cancel</Btn>
            <Btn type="submit" icon="plus">Add lead</Btn>
          </div>
        </form>
      </Modal>

      {/* lead drawer */}
      <Drawer open={!!open} onClose={() => setOpenId(null)}>
        {open && (
          <div>
            <div className="glow-panel px-6 py-6 text-white">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <Avatar a={open.firstName} b={open.lastName} className="!size-14 !text-[18px]" />
                  <div>
                    <div className="font-display text-[20px] font-bold leading-tight">{open.firstName} {open.lastName}</div>
                    <div className="mt-1 flex items-center gap-2"><StatusChip status={open.status} /></div>
                  </div>
                </div>
                <button onClick={() => setOpenId(null)} className="grid size-9 place-items-center rounded-lg bg-white/10 text-white hover:bg-white/20"><Icon name="x" size={16} /></button>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/[0.07] px-2 py-2.5">
                  <div className="font-display text-[16px] font-bold text-sun-300 tabular">{open.monthlyBill ? money(open.monthlyBill) : "—"}</div>
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#9db4a6]">Avg bill / mo</div>
                </div>
                <div className="rounded-xl bg-white/[0.07] px-2 py-2.5">
                  <div className="font-display text-[16px] font-bold tabular">{open.callCount}</div>
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#9db4a6]">Calls</div>
                </div>
                <div className="rounded-xl bg-white/[0.07] px-2 py-2.5">
                  <div className="font-display text-[16px] font-bold">{open.credit650 === true ? "650+" : open.credit650 === false ? "<650" : "?"}</div>
                  <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#9db4a6]">Credit flag</div>
                </div>
              </div>
            </div>

            <div className="space-y-5 px-6 py-5">
              <div className="flex flex-wrap gap-2">
                {open.status !== "dnc" && <Btn icon="phone" onClick={() => callNow(open.id)}>Call now</Btn>}
                {open.status !== "dnc" ? (
                  <Btn variant="danger" icon="ban" onClick={() => updateLead(open.id, { status: "dnc" })}>Mark DNC</Btn>
                ) : (
                  <span className="flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-[12.5px] font-bold text-red-600"><Icon name="ban" size={14} /> On Do-Not-Call list — never recall</span>
                )}
                <Btn variant="outline" icon="trash" onClick={() => { if (confirm(`Delete ${open.firstName} ${open.lastName} and their appointments? Call history is kept.`)) { setOpenId(null); deleteLead(open.id); } }}>Delete</Btn>
              </div>

              <section>
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sage">Contact</h4>
                <div className="card divide-y divide-line/70 !shadow-none">
                  {[
                    ["Phone", formatPhone(open.phone)],
                    ["Email", open.email || "—"],
                    ["Address", [open.address1, open.city, `${open.state} ${open.zip}`].filter(Boolean).join(", ") || "—"],
                    ["Homeowner", open.isHomeowner === true ? "Yes" : open.isHomeowner === false ? "No (renter)" : "Unknown"],
                    ["Created", timeAgo(open.createdAt)],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                      <span className="font-semibold text-sage">{k}</span>
                      <span className="font-medium text-pine">{v}</span>
                    </div>
                  ))}
                </div>
              </section>

              {open.notes && (
                <section>
                  <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sage">Notes</h4>
                  <div className="rounded-xl bg-sun-200/40 px-4 py-3 text-[13px] leading-relaxed text-pine">{open.notes}</div>
                </section>
              )}

              <section>
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sage">Call history ({openCalls.length})</h4>
                {openCalls.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12.5px] text-sage">No calls yet — Riley hasn't reached out.</div>
                ) : (
                  <div className="space-y-2.5">
                    {openCalls.map((c) => (
                      <details key={c.id} className="card overflow-hidden !shadow-none">
                        <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 [&::-webkit-details-marker]:hidden">
                          <div className="flex items-center gap-2.5">
                            <OutcomeChip outcome={c.outcome} />
                            <span className="text-[12px] text-moss">{timeAgo(c.startedAt)}</span>
                          </div>
                          <Icon name="chevDown" size={14} className="text-sage" />
                        </summary>
                        <div className="border-t border-line bg-paper/50 px-4 py-3">
                          <p className="mb-3 text-[12.5px] italic leading-relaxed text-moss">"{c.capture.call_summary}"</p>
                          <div className="space-y-2">
                            {c.transcript.map((t, i) => (
                              <div key={i} className={`text-[12px] leading-relaxed ${t.speaker === "system" ? "text-center text-sage" : ""}`}>
                                {t.speaker !== "system" && (
                                  <b className={t.speaker === "agent" ? "text-leaf-700" : "text-pine"}>
                                    {t.speaker === "agent" ? "Riley" : open.firstName}:{" "}
                                  </b>
                                )}
                                <span className="text-moss">{t.text}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </details>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
