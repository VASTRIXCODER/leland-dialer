import { AppSettings, CallOutcome, CaptureSchema, Lead } from "../types";
import { Intents, ParsedTime, parseIntents } from "./parse";

/** What Riley is currently waiting on — drives both the FSM and the personas. */
export type PromptKind =
  | "permission"
  | "homeowner"
  | "bill"
  | "area"
  | "credit"
  | "booking"
  | "time"
  | "email"
  | "confirm"
  | "callback_when"
  | "info_email"
  | "closing";

export interface AgentFacts {
  homeowner: boolean | null;
  bill: number | null;
  inArea: boolean | null;
  credit: boolean | "unknown" | null;
  slot: ParsedTime | null;
  apptType: "virtual" | "in_home";
  email: string | null;
  smsConsent: boolean | null;
  disclosed: boolean;
  reAsks: number;
  callbackNote: string | null;
}

export interface AgentReply {
  line: string;
  prompt: PromptKind;
  done: CallOutcome | null;
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/** Deterministic PRNG so a given lead+attempt replays consistently. */
export function mulberry32(seedStr: string): () => number {
  let h = 1779033703;
  for (let i = 0; i < seedStr.length; i++) {
    h = Math.imul(h ^ seedStr.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class RileyEngine {
  facts: AgentFacts = {
    homeowner: null, bill: null, inArea: null, credit: null, slot: null,
    apptType: "virtual", email: null, smsConsent: null, disclosed: false,
    reAsks: 0, callbackNote: null,
  };
  prompt: PromptKind = "permission";
  done: CallOutcome | null = null;
  private rng: () => number;

  constructor(
    private s: AppSettings,
    private lead: Lead,
    seed = `${lead.id}:${lead.callCount}`,
  ) {
    this.rng = mulberry32(seed);
    if (s.serviceAreas.includes(lead.state)) this.facts.inArea = true;
  }

  get firstName() { return this.lead.firstName; }

  opening(): string {
    return `Hi, is this ${this.lead.firstName}? … Hey ${this.lead.firstName}, this is ${this.s.agentName} with ${this.s.companySpoken} — we help homeowners around ${this.s.serviceAreasSpoken} cut down their electric bill with solar. Did I catch you at an okay time for just a quick minute?`;
  }

  voicemail(): string {
    return `Hi ${this.lead.firstName}, this is ${this.s.agentName} with GNRG — we help homeowners in ${this.s.serviceAreasSpoken} lower their electric bill with solar. No pressure, just wanted to see if it's a fit. Give us a call back at ${this.s.callbackNumber} whenever's good. Thanks!`;
  }

  /** Advance the conversation with the prospect's utterance. */
  respond(prospectText: string): AgentReply {
    const it = parseIntents(prospectText);

    // ── universal interrupts, any stage ──────────────────────
    if (it.dnc) {
      return this.close("dnc", `Absolutely — I'll take care of that right now, and you won't hear from us again. Sorry for the interruption, and have a good one.`);
    }
    if (it.wrongNumber) {
      return this.close("wrong_number", `Apologies for the mix-up — have a great day.`);
    }
    if (it.existingCustomer) {
      return this.close("existing_customer", `Oh, you're already part of the GNRG family — thank you! Is there anything you need help with? I can connect you with support anytime at ${this.s.callbackNumber}. Take care, ${this.lead.firstName}!`);
    }
    if (it.robot && !this.facts.disclosed) {
      this.facts.disclosed = true;
      return this.stay(`Fair question — I'm a virtual assistant with GNRG, but I can get you straight to a real consultant whenever you'd like. ${this.reAskLine()}`);
    }
    if (it.human) {
      this.prompt = "callback_when";
      return this.reply(`Absolutely — I can have a consultant reach out directly. What's the best time to catch you?`);
    }
    if (it.moving) {
      return this.close("not_interested", `Makes sense — solar's a longer-term home investment, so if you're leaving within a year it may not pay off for you. I'll let you focus on the move. Appreciate your time, ${this.lead.firstName}!`);
    }

    switch (this.prompt) {
      case "permission": return this.onPermission(it);
      case "homeowner": return this.onHomeowner(it);
      case "bill": return this.onBill(it);
      case "area": return this.onArea(it);
      case "credit": return this.onCredit(it);
      case "booking": return this.onBooking(it, prospectText);
      case "time": return this.onTime(it);
      case "email": return this.onEmail(it);
      case "confirm": return this.onConfirm(it);
      case "callback_when": return this.onCallbackWhen(it, prospectText);
      case "info_email": return this.onInfoEmail(it);
      default:
        return this.reply(this.reAskLine());
    }
  }

  // ── stage handlers ─────────────────────────────────────────

  private onPermission(it: Intents): AgentReply {
    if (it.busy || (it.no && !it.notInterested)) {
      this.prompt = "callback_when";
      return this.reply(`Totally understand — when's a better time to reach you?`);
    }
    if (it.notInterested) return this.gentleReframe();
    // "what's this about", yes, or neutral → reason + first gate
    this.prompt = "homeowner";
    return this.reply(pick(this.rng, [
      `Appreciate it. The reason I'm reaching out — energy rates keep climbing, and a lot of folks in your area are switching to solar to lock in their costs and even earn credits back from the utility. Quick question — do you own the home, or are you renting?`,
      `Totally fair — rates keep climbing, and a lot of homeowners near you are using solar to lock in costs and even earn credits back. No pressure either way. Quick question first — do you own the home, or are you renting?`,
    ]));
  }

  private onHomeowner(it: Intents): AgentReply {
    if (it.rent && !it.own) {
      return this.close("not_qualified", `Ah, got it — solar needs you to own the home, so it wouldn't be the right fit right now. I won't take up more of your time, but if you ever buy, we'd love to help. Thanks so much, ${this.lead.firstName}!`);
    }
    if (it.own || it.yes) {
      this.facts.homeowner = true;
      this.prompt = "bill";
      return this.reply(pick(this.rng, [
        `Nice. And roughly, what does your electric bill run you in an average month? Ballpark is fine.`,
        `Got it. And ballpark — what's the electric bill in an average month?`,
      ]));
    }
    if (it.notInterested || it.no) return this.gentleReframe();
    return this.stay(`No worries — just so I don't waste your time: do you own the home, or rent?`);
  }

  private onBill(it: Intents): AgentReply {
    if (it.bill !== null) {
      this.facts.bill = it.bill;
      if (it.bill < this.s.minMonthlyBill) {
        return this.close("not_qualified", `Honestly, ${this.lead.firstName} — at around $${it.bill} a month, solar probably wouldn't save you enough to be worth it right now, and I'd rather tell you that straight than waste your time. If your usage climbs down the road, we'd be glad to help. We're at ${this.s.callbackNumber} if anything changes — have a great one!`);
      }
      if (this.facts.inArea !== true) {
        this.prompt = "area";
        return this.reply(`Okay, around $${it.bill} a month — good to know. And just to confirm, is the home in ${this.s.serviceAreasSpoken}?`);
      }
      return this.valueAndCredit();
    }
    if (it.notInterested) return this.gentleReframe();
    return this.stay(`Even a rough guess works — is it closer to $100, $200, or more?`);
  }

  private onArea(it: Intents): AgentReply {
    const mentioned = it.inAreaState;
    if (mentioned && this.s.serviceAreas.includes(mentioned)) {
      this.facts.inArea = true;
      return this.valueAndCredit();
    }
    if (mentioned && !this.s.serviceAreas.includes(mentioned)) {
      this.facts.inArea = false;
      return this.close("not_qualified", `Ah — we don't serve that area quite yet, we're in ${this.s.serviceAreasSpoken} for now. I won't take more of your time, but if we expand your way, you'd be a great fit. Thanks so much, ${this.lead.firstName}!`);
    }
    if (it.yes) {
      this.facts.inArea = true;
      return this.valueAndCredit();
    }
    if (it.no) {
      this.facts.inArea = false;
      return this.close("not_qualified", `Got it — we're only in ${this.s.serviceAreasSpoken} for now, so I won't take more of your time. If we expand your way, you'd be a great fit. Thanks, ${this.lead.firstName}!`);
    }
    return this.stay(`Just to make sure I'm not wasting your time — is the home in ${this.s.serviceAreasSpoken}?`);
  }

  private valueAndCredit(): AgentReply {
    this.prompt = "credit";
    const bill = this.facts.bill;
    return this.reply(`Okay — a bill around $${bill} a month is exactly where solar tends to make the most sense. With net metering, the power your panels make during the day earns you credits; we've actually had a customer get a $500 check back from their utility after year one. One more quick thing — GNRG has special incentives and financing options that open up if your credit score's around ${this.s.creditThreshold} or above. Ballpark, do you think you're in that range?`);
  }

  private onCredit(it: Intents): AgentReply {
    if (it.creditYes || (it.yes && !it.creditUnsure && !it.creditNo)) {
      this.facts.credit = true;
      this.prompt = "booking";
      return this.reply(`Nice — that means you'd likely qualify for those special incentives, and the consultant can walk you through exactly what they look like for you. The next step is just a ${this.s.consultType} — no obligation, it walks you through your real numbers. Would a weekday evening or a Saturday morning be easier — or is there a better time for you?`);
    }
    if (it.creditNo) this.facts.credit = false;
    else this.facts.credit = "unknown";
    this.prompt = "booking";
    return this.reply(`No problem at all — there are still options either way, and it doesn't affect getting your free quote. The next step is just a ${this.s.consultType} — no obligation, it shows you what the numbers look like for your roof and usage. Would a weekday evening or a Saturday morning be easier — or would you rather I send you some info first?`);
  }

  private onBooking(it: Intents, raw: string): AgentReply {
    if (it.inHome) this.facts.apptType = "in_home";
    if (it.time) {
      this.facts.slot = it.time;
      return this.askEmail();
    }
    if (it.infoOnly) {
      this.prompt = "info_email";
      return this.reply(`Happy to — what's the best email or number to text it to?`);
    }
    if (it.spouse) {
      return this.stay(`Of course — it's a big home decision, you should both be in on it. Want me to find a time that works for the two of you, like a weekday evening or a Saturday morning?`);
    }
    if (it.cost) {
      return this.stay(`Totally fair question — it really depends on your home and your usage, which is exactly what the free consult figures out. A lot of homeowners get started with little to nothing down. Want me to set up a time to get you real numbers, or would you rather I send info first?`);
    }
    if (it.scam) {
      return this.stay(`I get the hesitation — there's a lot of noise out there. GNRG's a licensed Texas company, ${this.s.license}, and BBB accredited. The consult is free and zero obligation — just information so you can decide for yourself. Worth a look, or would info by email be better?`);
    }
    if (it.quotes) {
      return this.stay(`Smart — you're informed then. A GNRG quote just gives you a clean comparison, no pressure. Want one to stack up against the others?`);
    }
    if (it.busy) {
      this.prompt = "callback_when";
      return this.reply(`No problem — when's a better time to reach you?`);
    }
    if (it.notInterested || it.no) return this.gentleReframe();
    if (it.yes) {
      this.prompt = "time";
      return this.reply(`Great. Would a weekday evening work, or is a Saturday morning easier?`);
    }
    // unparsed ramble — restate softly without pressure
    return this.stay(raw.length > 80
      ? `That all makes sense. Whenever you're ready, the consult is free and no-obligation — would a weekday evening or Saturday morning be easier, or should I just send info for now?`
      : `Whatever's easiest — weekday evening, Saturday morning, or I can just send you info first. What sounds best?`);
  }

  private onTime(it: Intents): AgentReply {
    if (it.inHome) this.facts.apptType = "in_home";
    if (it.time) {
      this.facts.slot = it.time;
      return this.askEmail();
    }
    if (it.infoOnly) {
      this.prompt = "info_email";
      return this.reply(`Of course — what's the best email to send it to?`);
    }
    if (it.no || it.notInterested) return this.gentleReframe();
    return this.stay(`Whatever fits your week — just name a day and rough time and I'll make it work.`);
  }

  private askEmail(): AgentReply {
    this.prompt = "email";
    const slot = this.facts.slot!;
    if (this.lead.email) {
      return this.reply(`Perfect — ${slot.label} it is. I'll send the confirmation to ${this.lead.email} — is that still the best email? And is it okay to text you a reminder?`);
    }
    return this.reply(`Perfect — ${slot.label} it is. What's the best email for the confirmation?`);
  }

  private onEmail(it: Intents): AgentReply {
    if (it.email) this.facts.email = it.email;
    else if (it.yes || !it.no) this.facts.email = this.lead.email || null;
    this.facts.smsConsent = !it.no;
    this.prompt = "confirm";
    const slot = this.facts.slot!;
    const kind = this.facts.apptType === "in_home" ? "in-home" : "virtual";
    return this.reply(`Great — so that's ${slot.label}, a free ${kind} consult, about 30–45 minutes, no obligation. You'll get a confirmation${this.facts.smsConsent ? " and a text reminder" : ""}. Sound good?`);
  }

  private onConfirm(it: Intents): AgentReply {
    if (it.no && !it.yes) {
      this.prompt = "time";
      return this.reply(`No problem — what day or time works better?`);
    }
    return this.close("booked", `You're all set, ${this.lead.firstName} — nothing owed, just real numbers for your home, and you can ask the consultant anything. Thanks so much, talk soon!`);
  }

  private onCallbackWhen(it: Intents, raw: string): AgentReply {
    this.facts.callbackNote = it.time ? it.time.label : raw.slice(0, 80);
    return this.close("callback", `Perfect — I'll note ${this.facts.callbackNote || "that"} and we'll reach back then. Thanks, ${this.lead.firstName} — talk soon!`);
  }

  private onInfoEmail(it: Intents): AgentReply {
    if (it.email) this.facts.email = it.email;
    else this.facts.email = this.lead.email || null;
    return this.close("info_only", `Done — you'll have it shortly${this.facts.email ? ` at ${this.facts.email}` : ""}. And if questions come up, we're at ${this.s.callbackNumber} anytime. Thanks, ${this.lead.firstName}!`);
  }

  // ── helpers ────────────────────────────────────────────────

  /** One gentle reframe max, then a warm exit. Rule 2 of Section 5. */
  private gentleReframe(): AgentReply {
    if (this.facts.reAsks >= 1) {
      return this.close("not_interested", `No worries at all — I appreciate your time, ${this.lead.firstName}. If anything changes, we're at ${this.s.callbackNumber}. Have a great rest of your day!`);
    }
    this.facts.reAsks++;
    return this.stay(pick(this.rng, [
      `Totally understand — last thought and I'll let you go: it's free, takes two minutes to set up, and you'd at least know your real numbers. If not, no harm done. Either way is genuinely fine.`,
      `No pressure at all — the only reason I'd nudge is that rates keep climbing and the look is free. But if now's not the time, that's completely okay.`,
    ]));
  }

  private reAskLine(): string {
    switch (this.prompt) {
      case "permission": return `So — got a quick minute?`;
      case "homeowner": return `So, quick question — do you own the home, or rent?`;
      case "bill": return `So roughly, what's the electric bill run in an average month?`;
      case "area": return `And is the home in ${this.s.serviceAreasSpoken}?`;
      case "credit": return `So ballpark — think your credit's around ${this.s.creditThreshold} or above?`;
      case "booking":
      case "time": return `So — would a weekday evening or Saturday morning be easier for the free consult?`;
      default: return `Where were we — sorry about that!`;
    }
  }

  private reply(line: string): AgentReply {
    return { line, prompt: this.prompt, done: null };
  }
  private stay(line: string): AgentReply {
    return { line, prompt: this.prompt, done: null };
  }
  private close(outcome: CallOutcome, line: string): AgentReply {
    this.done = outcome;
    this.prompt = "closing";
    return { line, prompt: "closing", done: outcome };
  }
}

/** Build the Section 11 capture record from engine facts. */
export function buildCapture(
  lead: Lead,
  facts: AgentFacts,
  outcome: CallOutcome,
  settings: AppSettings,
): CaptureSchema {
  const inArea = facts.inArea ?? (settings.serviceAreas.includes(lead.state) ? true : null);
  const meets = facts.bill === null ? null : facts.bill >= settings.minMonthlyBill;
  const qualified =
    facts.homeowner === true && inArea === true && meets === true;

  const billTxt = facts.bill !== null ? `~$${facts.bill}/mo bill` : "bill not captured";
  const creditTxt =
    facts.credit === true ? `credit ${settings.creditThreshold}+`
    : facts.credit === false ? `credit below ${settings.creditThreshold}`
    : "credit not discussed";
  const summaryByOutcome: Record<CallOutcome, string> = {
    booked: `Qualified homeowner in ${lead.city || lead.state}, ${billTxt}, ${creditTxt}. Booked ${facts.apptType === "in_home" ? "in-home" : "virtual"} consult${facts.slot ? ` — ${facts.slot.label}` : ""}.`,
    not_qualified: facts.homeowner === false
      ? `Renting — not a fit until they own. Warm exit.`
      : inArea === false
        ? `Outside ${settings.serviceAreasSpoken} service area. Warm exit.`
        : `${billTxt} — below the $${settings.minMonthlyBill} minimum. Honest non-fit exit, info kept on file.`,
    not_interested: `Declined after one gentle reframe — exited warmly, door left open.`,
    callback: `Asked to be reached later${facts.callbackNote ? ` (${facts.callbackNote})` : ""}.`,
    info_only: `Requested info first${facts.email ? ` — sent to ${facts.email}` : ""}. Soft follow-up appropriate.`,
    voicemail: `No answer — left friendly voicemail with callback number.`,
    wrong_number: `Number doesn't belong to the contact — scrub from list.`,
    dnc: `Requested Do Not Call — honored immediately. Never recall.`,
    existing_customer: `Already a GNRG customer — thanked and offered support routing.`,
  };

  return {
    contact: {
      first_name: lead.firstName, last_name: lead.lastName, phone: lead.phone,
      email: facts.email || lead.email, address_line1: lead.address1,
      city: lead.city, state: lead.state, zip: lead.zip,
    },
    qualification: {
      is_homeowner: facts.homeowner,
      monthly_electric_bill: facts.bill,
      in_service_area: inArea,
      meets_bill_minimum: meets,
      credit_650_plus: facts.credit,
      qualified: facts.homeowner === null && meets === null ? null : qualified,
    },
    incentive_eligible: facts.credit === true ? true : facts.credit === false ? false : null,
    outcome,
    appointment: outcome === "booked" && facts.slot
      ? { datetime: facts.slot.date.toISOString(), type: facts.apptType, confirmed: true }
      : { datetime: "", type: "", confirmed: null },
    consent: {
      sms_consent: facts.smsConsent,
      ai_disclosure_given: facts.disclosed ? true : null,
      dnc: outcome === "dnc",
    },
    call_summary: summaryByOutcome[outcome],
  };
}
