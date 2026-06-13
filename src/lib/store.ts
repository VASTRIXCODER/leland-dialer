"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import {
  AppSettings, Appointment, CallRecord, CallOutcome, DEFAULT_SETTINGS, Lead, LeadStatus,
} from "./types";
import { SEED_LEADS, buildSeedAppointments, buildSeedCalls } from "./seed";
import { uid } from "./format";

/** Call outcomes map onto lead statuses 1:1 except these refinements. */
const OUTCOME_TO_STATUS: Record<CallOutcome, LeadStatus> = {
  booked: "booked",
  not_qualified: "not_qualified",
  not_interested: "not_interested",
  callback: "callback",
  info_only: "info_only",
  voicemail: "voicemail",
  wrong_number: "wrong_number",
  dnc: "dnc",
  existing_customer: "existing_customer",
};

interface DialerState {
  hydrated: boolean;
  seeded: boolean;
  leads: Lead[];
  calls: CallRecord[];
  appointments: Appointment[];
  settings: AppSettings;
  /** lead the dialer should load next (set from Leads page "Call now") */
  dialLeadId: string | null;

  setHydrated: (v: boolean) => void;
  seedIfEmpty: () => void;
  resetDemoData: () => void;
  clearAllData: () => void;

  addLead: (l: Omit<Lead, "id" | "createdAt" | "callCount" | "lastCalledAt">) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  importLeads: (rows: Partial<Lead>[]) => number;

  setDialLead: (id: string | null) => void;

  recordCall: (rec: CallRecord, opts?: { appointment?: Omit<Appointment, "id" | "createdAt"> }) => void;
  updateAppointment: (id: string, patch: Partial<Appointment>) => void;

  updateSettings: (patch: Partial<AppSettings>) => void;
}

export const useDialer = create<DialerState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      seeded: false,
      leads: [],
      calls: [],
      appointments: [],
      settings: DEFAULT_SETTINGS,
      dialLeadId: null,

      setHydrated: (v) => set({ hydrated: v }),

      seedIfEmpty: () => {
        const s = get();
        if (s.seeded || s.leads.length > 0) return;
        set({
          seeded: true,
          leads: SEED_LEADS,
          calls: buildSeedCalls(),
          appointments: buildSeedAppointments(),
        });
      },

      resetDemoData: () =>
        set({
          seeded: true,
          leads: SEED_LEADS,
          calls: buildSeedCalls(),
          appointments: buildSeedAppointments(),
          dialLeadId: null,
        }),

      clearAllData: () =>
        set({ seeded: true, leads: [], calls: [], appointments: [], dialLeadId: null }),

      addLead: (l) => {
        const nl: Lead = {
          ...l,
          id: uid("L-"),
          createdAt: new Date().toISOString(),
          lastCalledAt: null,
          callCount: 0,
        };
        set((s) => ({ leads: [nl, ...s.leads] }));
        return nl;
      },

      updateLead: (id, patch) =>
        set((s) => ({ leads: s.leads.map((l) => (l.id === id ? { ...l, ...patch } : l)) })),

      deleteLead: (id) =>
        set((s) => ({
          leads: s.leads.filter((l) => l.id !== id),
          appointments: s.appointments.filter((a) => a.leadId !== id),
          dialLeadId: s.dialLeadId === id ? null : s.dialLeadId,
        })),

      importLeads: (rows) => {
        const existing = new Set(get().leads.map((l) => l.phone.replace(/\D/g, "")));
        const fresh: Lead[] = [];
        for (const r of rows) {
          const phoneDigits = (r.phone || "").replace(/\D/g, "");
          if (!r.firstName || !phoneDigits || existing.has(phoneDigits)) continue;
          existing.add(phoneDigits);
          fresh.push({
            id: uid("L-"),
            firstName: r.firstName,
            lastName: r.lastName || "",
            phone: r.phone || "",
            email: r.email || "",
            address1: r.address1 || "",
            city: r.city || "",
            state: (r.state || "").toUpperCase(),
            zip: r.zip || "",
            status: "new",
            monthlyBill: r.monthlyBill ?? null,
            isHomeowner: null,
            credit650: null,
            notes: r.notes || "",
            createdAt: new Date().toISOString(),
            lastCalledAt: null,
            callCount: 0,
          });
        }
        if (fresh.length) set((s) => ({ leads: [...fresh, ...s.leads] }));
        return fresh.length;
      },

      setDialLead: (id) => set({ dialLeadId: id }),

      recordCall: (rec, opts) =>
        set((s) => {
          const q = rec.capture.qualification;
          const leads = s.leads.map((l) => {
            if (l.id !== rec.leadId) return l;
            return {
              ...l,
              status: OUTCOME_TO_STATUS[rec.outcome],
              lastCalledAt: rec.startedAt,
              callCount: l.callCount + 1,
              monthlyBill: q.monthly_electric_bill ?? l.monthlyBill,
              isHomeowner: q.is_homeowner ?? l.isHomeowner,
              credit650: q.credit_650_plus ?? l.credit650,
              email: rec.capture.contact.email || l.email,
              notes: rec.capture.call_summary || l.notes,
            };
          });
          const appointments = opts?.appointment
            ? [
                { ...opts.appointment, id: uid("A-"), createdAt: new Date().toISOString() },
                ...s.appointments,
              ]
            : s.appointments;
          return { leads, calls: [rec, ...s.calls], appointments };
        }),

      updateAppointment: (id, patch) =>
        set((s) => ({
          appointments: s.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
        })),

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
    }),
    {
      name: "gnrg-dialer-v1",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        seeded: s.seeded,
        leads: s.leads,
        calls: s.calls,
        appointments: s.appointments,
        settings: s.settings,
        dialLeadId: s.dialLeadId,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
        state?.seedIfEmpty();
      },
    },
  ),
);

/** Callable leads for the auto-queue: never DNC / customers / dead numbers. */
export function callableLeads(leads: Lead[]): Lead[] {
  const order: Record<string, number> = { callback: 0, queued: 1, new: 2, voicemail: 3, info_only: 4 };
  return leads
    .filter((l) => l.status in order)
    .sort((a, b) => order[a.status] - order[b.status] || a.createdAt.localeCompare(b.createdAt));
}
