export type LeadStatus =
  | "new"
  | "queued"
  | "booked"
  | "callback"
  | "info_only"
  | "not_qualified"
  | "not_interested"
  | "voicemail"
  | "wrong_number"
  | "existing_customer"
  | "dnc";

export type CallOutcome =
  | "booked"
  | "not_qualified"
  | "not_interested"
  | "callback"
  | "info_only"
  | "voicemail"
  | "wrong_number"
  | "dnc"
  | "existing_customer";

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
  status: LeadStatus;
  monthlyBill: number | null;
  isHomeowner: boolean | null;
  credit650: boolean | "unknown" | null;
  notes: string;
  createdAt: string;
  lastCalledAt: string | null;
  callCount: number;
}

export type Speaker = "agent" | "prospect" | "system";

export interface Turn {
  speaker: Speaker;
  text: string;
  at: string;
}

/** Section 11 — Data Capture Schema, written to the CRM on every call. */
export interface CaptureSchema {
  contact: {
    first_name: string;
    last_name: string;
    phone: string;
    email: string;
    address_line1: string;
    city: string;
    state: string;
    zip: string;
  };
  qualification: {
    is_homeowner: boolean | null;
    monthly_electric_bill: number | null;
    in_service_area: boolean | null;
    meets_bill_minimum: boolean | null;
    credit_650_plus: boolean | "unknown" | null;
    qualified: boolean | null;
  };
  incentive_eligible: boolean | null;
  outcome: CallOutcome | "";
  appointment: {
    datetime: string;
    type: "virtual" | "in_home" | "";
    confirmed: boolean | null;
  };
  consent: {
    sms_consent: boolean | null;
    ai_disclosure_given: boolean | null;
    dnc: boolean;
  };
  call_summary: string;
}

export interface CallRecord {
  id: string;
  leadId: string;
  leadName: string;
  startedAt: string;
  durationSec: number;
  outcome: CallOutcome;
  transcript: Turn[];
  capture: CaptureSchema;
  engine: "scripted" | "claude";
}

export type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no_show";

export interface Appointment {
  id: string;
  leadId: string;
  leadName: string;
  city: string;
  state: string;
  datetime: string;
  type: "virtual" | "in_home";
  confirmed: boolean;
  status: AppointmentStatus;
  createdAt: string;
  incentiveEligible: boolean | null;
  monthlyBill: number | null;
}

/** Section 0 — configurable variables. */
export interface AppSettings {
  agentName: string;
  company: string;
  companySpoken: string;
  callbackNumber: string;
  email: string;
  license: string;
  hq: string;
  serviceAreas: string[]; // state codes
  serviceAreasSpoken: string;
  minMonthlyBill: number;
  creditThreshold: number;
  callHoursStart: number; // 24h local
  callHoursEnd: number;
  consultType: string;
  voiceEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  agentName: "Riley",
  company: "GNRG Inc",
  companySpoken: "GNRG — that's G-N-R-G",
  callbackNumber: "(833) 464-4674",
  email: "info@gnrg.co",
  license: "TDLR Lic #36752",
  hq: "Dallas, Texas",
  serviceAreas: ["TX", "CA"],
  serviceAreasSpoken: "Texas and California",
  minMonthlyBill: 100,
  creditThreshold: 650,
  callHoursStart: 8,
  callHoursEnd: 20,
  consultType: "free, no-obligation solar consultation (about 30–45 minutes, virtual or in-home)",
  voiceEnabled: false,
};

export const OUTCOME_LABEL: Record<CallOutcome, string> = {
  booked: "Booked",
  not_qualified: "Not qualified",
  not_interested: "Not interested",
  callback: "Callback",
  info_only: "Info only",
  voicemail: "Voicemail",
  wrong_number: "Wrong number",
  dnc: "DNC",
  existing_customer: "Existing customer",
};

export const STATUS_LABEL: Record<LeadStatus, string> = {
  new: "New",
  queued: "In queue",
  booked: "Booked",
  callback: "Callback",
  info_only: "Info sent",
  not_qualified: "Not qualified",
  not_interested: "Not interested",
  voicemail: "Voicemail",
  wrong_number: "Wrong number",
  existing_customer: "Customer",
  dnc: "Do Not Call",
};
