import { Appointment, CallRecord, CaptureSchema, CallOutcome, Lead, Turn } from "./types";

function daysAgo(days: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysAhead(days: number, hour: number, minute = 0): string {
  return daysAgo(-days, hour, minute);
}

interface LeadSpec {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address1: string;
  city: string;
  state: string;
  zip: string;
  status: Lead["status"];
  monthlyBill?: number | null;
  isHomeowner?: boolean | null;
  credit650?: boolean | "unknown" | null;
  notes?: string;
  createdDaysAgo: number;
  lastCalledDaysAgo?: number;
  callCount?: number;
}

function lead(s: LeadSpec): Lead {
  return {
    id: s.id,
    firstName: s.firstName,
    lastName: s.lastName,
    phone: s.phone,
    email: s.email,
    address1: s.address1,
    city: s.city,
    state: s.state,
    zip: s.zip,
    status: s.status,
    monthlyBill: s.monthlyBill ?? null,
    isHomeowner: s.isHomeowner ?? null,
    credit650: s.credit650 ?? null,
    notes: s.notes ?? "",
    createdAt: daysAgo(s.createdDaysAgo, 9, 15),
    lastCalledAt: s.lastCalledDaysAgo === undefined ? null : daysAgo(s.lastCalledDaysAgo, 11 + (s.createdDaysAgo % 7), 10),
    callCount: s.callCount ?? (s.lastCalledDaysAgo === undefined ? 0 : 1),
  };
}

export const SEED_LEADS: Lead[] = [
  // ── fresh queue ──────────────────────────────────────────────
  lead({ id: "L-1001", firstName: "Marcus", lastName: "Whitfield", phone: "(214) 555-0184", email: "marcus.whitfield@gmail.com", address1: "4312 Bluffview Dr", city: "Dallas", state: "TX", zip: "75220", status: "queued", createdDaysAgo: 0 }),
  lead({ id: "L-1002", firstName: "Elena", lastName: "Vasquez", phone: "(469) 555-0117", email: "elenav82@yahoo.com", address1: "918 Sagebrush Ln", city: "Plano", state: "TX", zip: "75024", status: "queued", createdDaysAgo: 0 }),
  lead({ id: "L-1003", firstName: "Darnell", lastName: "Hayes", phone: "(817) 555-0162", email: "dhayes.tx@outlook.com", address1: "2207 Crestline Ave", city: "Fort Worth", state: "TX", zip: "76107", status: "queued", createdDaysAgo: 1 }),
  lead({ id: "L-1004", firstName: "Priya", lastName: "Raman", phone: "(972) 555-0149", email: "priya.raman@gmail.com", address1: "6640 Coit Meadow Ct", city: "Richardson", state: "TX", zip: "75080", status: "queued", createdDaysAgo: 1 }),
  lead({ id: "L-1005", firstName: "Tom", lastName: "Becker", phone: "(559) 555-0173", email: "tbecker559@gmail.com", address1: "1483 E Pico Ave", city: "Fresno", state: "CA", zip: "93710", status: "queued", createdDaysAgo: 1 }),
  lead({ id: "L-1006", firstName: "Angela", lastName: "Okafor", phone: "(281) 555-0138", email: "angela.okafor@gmail.com", address1: "12911 Cypress Mill Dr", city: "Katy", state: "TX", zip: "77494", status: "new", createdDaysAgo: 2 }),
  lead({ id: "L-1007", firstName: "Russ", lastName: "Calloway", phone: "(661) 555-0190", email: "russcalloway@aol.com", address1: "7805 Stockdale Hwy", city: "Bakersfield", state: "CA", zip: "93309", status: "new", createdDaysAgo: 2 }),
  lead({ id: "L-1008", firstName: "Mei", lastName: "Tanaka", phone: "(512) 555-0125", email: "mei.tanaka@icloud.com", address1: "3104 Garden Villa Ln", city: "Austin", state: "TX", zip: "78704", status: "new", createdDaysAgo: 3 }),
  lead({ id: "L-1009", firstName: "Hector", lastName: "Morales", phone: "(210) 555-0156", email: "hmorales.sa@gmail.com", address1: "534 Rosewood Ave", city: "San Antonio", state: "TX", zip: "78212", status: "new", createdDaysAgo: 3 }),
  lead({ id: "L-1010", firstName: "Dana", lastName: "Lindqvist", phone: "(916) 555-0147", email: "dana.lindqvist@gmail.com", address1: "8821 La Riviera Dr", city: "Sacramento", state: "CA", zip: "95826", status: "new", createdDaysAgo: 4 }),

  // ── booked ──────────────────────────────────────────────────
  lead({ id: "L-1011", firstName: "Maria", lastName: "Delgado", phone: "(972) 555-0111", email: "maria.delgado@gmail.com", address1: "2218 Heather Glen Dr", city: "Garland", state: "TX", zip: "75040", status: "booked", monthlyBill: 220, isHomeowner: true, credit650: true, createdDaysAgo: 6, lastCalledDaysAgo: 0, callCount: 1, notes: "Wants Thursday evening. Interested in net metering credits." }),
  lead({ id: "L-1012", firstName: "James", lastName: "Pruitt", phone: "(214) 555-0193", email: "jpruitt@pruitthomes.com", address1: "5505 Mercedes Ave", city: "Dallas", state: "TX", zip: "75206", status: "booked", monthlyBill: 310, isHomeowner: true, credit650: true, createdDaysAgo: 8, lastCalledDaysAgo: 1, callCount: 2, notes: "Two-story, pool pump runs daily. Wife joining the consult." }),
  lead({ id: "L-1013", firstName: "Keisha", lastName: "Brown", phone: "(469) 555-0171", email: "keisha.brown@outlook.com", address1: "1410 Windhaven Pkwy", city: "Lewisville", state: "TX", zip: "75056", status: "booked", monthlyBill: 185, isHomeowner: true, credit650: "unknown", createdDaysAgo: 9, lastCalledDaysAgo: 2, notes: "Prefers virtual. Asked about panel warranty." }),
  lead({ id: "L-1014", firstName: "Victor", lastName: "Nguyen", phone: "(951) 555-0128", email: "victor.nguyen@gmail.com", address1: "22640 Box Springs Rd", city: "Riverside", state: "CA", zip: "92507", status: "booked", monthlyBill: 265, isHomeowner: true, credit650: true, createdDaysAgo: 12, lastCalledDaysAgo: 5, notes: "Completed consult — reviewing proposal." }),
  lead({ id: "L-1015", firstName: "Sandra", lastName: "Eubanks", phone: "(682) 555-0119", email: "sandra.eubanks@gmail.com", address1: "913 Trailridge Dr", city: "Arlington", state: "TX", zip: "76013", status: "booked", monthlyBill: 240, isHomeowner: true, credit650: true, createdDaysAgo: 13, lastCalledDaysAgo: 7, notes: "Consult completed. Strong fit, south-facing roof." }),

  // ── callbacks / info ────────────────────────────────────────
  lead({ id: "L-1016", firstName: "Aaron", lastName: "Fitzgerald", phone: "(940) 555-0182", email: "afitz.denton@gmail.com", address1: "2305 Emery St", city: "Denton", state: "TX", zip: "76201", status: "callback", monthlyBill: 175, isHomeowner: true, createdDaysAgo: 4, lastCalledDaysAgo: 1, notes: "Was driving — asked for a call back Saturday morning." }),
  lead({ id: "L-1017", firstName: "Gloria", lastName: "Mendes", phone: "(818) 555-0136", email: "gloria.mendes@yahoo.com", address1: "10331 Woodman Ave", city: "Mission Hills", state: "CA", zip: "91345", status: "callback", monthlyBill: 195, isHomeowner: true, credit650: true, createdDaysAgo: 5, lastCalledDaysAgo: 2, notes: "Wants husband on the line — evenings after 6 PM." }),
  lead({ id: "L-1018", firstName: "Wes", lastName: "Tolliver", phone: "(903) 555-0154", email: "wtolliver@gmail.com", address1: "1808 Lakeshore Dr", city: "Tyler", state: "TX", zip: "75701", status: "info_only", monthlyBill: 150, isHomeowner: true, createdDaysAgo: 6, lastCalledDaysAgo: 3, notes: "Emailed solar overview + net metering one-pager." }),
  lead({ id: "L-1019", firstName: "Patrice", lastName: "Hammond", phone: "(415) 555-0168", email: "patrice.h@gmail.com", address1: "228 Brighton Ave", city: "Daly City", state: "CA", zip: "94015", status: "info_only", monthlyBill: 210, isHomeowner: true, credit650: "unknown", createdDaysAgo: 7, lastCalledDaysAgo: 4, notes: "Texted info packet. Soft follow-up penciled for next week." }),

  // ── not qualified / not interested ──────────────────────────
  lead({ id: "L-1020", firstName: "Carl", lastName: "Jensen", phone: "(806) 555-0177", email: "carljensen@gmail.com", address1: "4502 Olton Rd", city: "Plainview", state: "TX", zip: "79072", status: "not_qualified", monthlyBill: 60, isHomeowner: true, createdDaysAgo: 5, lastCalledDaysAgo: 2, notes: "Bill ~$60 — honest exit, keep on file if usage climbs." }),
  lead({ id: "L-1021", firstName: "Tasha", lastName: "Reed", phone: "(713) 555-0141", email: "tasha.reed91@gmail.com", address1: "7710 Corporate Dr Apt 224", city: "Houston", state: "TX", zip: "77036", status: "not_qualified", isHomeowner: false, createdDaysAgo: 6, lastCalledDaysAgo: 3, notes: "Renting — invited to reach out if she buys." }),
  lead({ id: "L-1022", firstName: "Gene", lastName: "Albright", phone: "(702) 555-0163", email: "gene.albright@cox.net", address1: "4180 Pecos McLeod", city: "Las Vegas", state: "NV", zip: "89121", status: "not_qualified", monthlyBill: 230, isHomeowner: true, createdDaysAgo: 8, lastCalledDaysAgo: 5, notes: "Outside TX/CA service area." }),
  lead({ id: "L-1023", firstName: "Roberta", lastName: "Klein", phone: "(972) 555-0102", email: "rklein@verizon.net", address1: "3360 Spring Valley Rd", city: "Addison", state: "TX", zip: "75001", status: "not_interested", monthlyBill: 160, isHomeowner: true, createdDaysAgo: 7, lastCalledDaysAgo: 4, notes: "Polite pass — door left open." }),
  lead({ id: "L-1024", firstName: "Felix", lastName: "Ortega", phone: "(626) 555-0129", email: "felix.ortega@gmail.com", address1: "1245 N Garfield Ave", city: "Alhambra", state: "CA", zip: "91801", status: "not_interested", createdDaysAgo: 9, lastCalledDaysAgo: 6, notes: "Moving out of state within the year." }),

  // ── voicemail / wrong number / customer / dnc ───────────────
  lead({ id: "L-1025", firstName: "Brianna", lastName: "Cole", phone: "(214) 555-0186", email: "brianna.cole@gmail.com", address1: "9212 Church Rd", city: "Dallas", state: "TX", zip: "75231", status: "voicemail", createdDaysAgo: 2, lastCalledDaysAgo: 0, notes: "Left VM with callback number." }),
  lead({ id: "L-1026", firstName: "Sam", lastName: "Mercer", phone: "(830) 555-0148", email: "smercer@gmail.com", address1: "118 Oak Park Dr", city: "New Braunfels", state: "TX", zip: "78130", status: "voicemail", createdDaysAgo: 3, lastCalledDaysAgo: 1, notes: "Second attempt — VM again. Try evening window." }),
  lead({ id: "L-1027", firstName: "Jordan", lastName: "Pike", phone: "(469) 555-0107", email: "", address1: "—", city: "Frisco", state: "TX", zip: "75034", status: "wrong_number", createdDaysAgo: 4, lastCalledDaysAgo: 2, notes: "Number belongs to someone else — scrub from list." }),
  lead({ id: "L-1028", firstName: "Denise", lastName: "Carver", phone: "(817) 555-0195", email: "denise.carver@gmail.com", address1: "6710 Meadowbrook Dr", city: "Fort Worth", state: "TX", zip: "76112", status: "existing_customer", createdDaysAgo: 10, lastCalledDaysAgo: 6, notes: "Already a GNRG customer (2024 install) — routed to support." }),
  lead({ id: "L-1029", firstName: "Walt", lastName: "Brandt", phone: "(325) 555-0170", email: "wbrandt@gmail.com", address1: "2902 Sayles Blvd", city: "Abilene", state: "TX", zip: "79605", status: "dnc", createdDaysAgo: 8, lastCalledDaysAgo: 5, notes: "Requested removal — DNC honored immediately." }),
];

// ─── call records ─────────────────────────────────────────────

function cap(l: Lead, over: Partial<CaptureSchema> & { outcome: CallOutcome; summary: string }): CaptureSchema {
  const inArea = ["TX", "CA"].includes(l.state);
  const meets = l.monthlyBill === null ? null : l.monthlyBill >= 100;
  return {
    contact: {
      first_name: l.firstName, last_name: l.lastName, phone: l.phone, email: l.email,
      address_line1: l.address1, city: l.city, state: l.state, zip: l.zip,
    },
    qualification: {
      is_homeowner: l.isHomeowner, monthly_electric_bill: l.monthlyBill,
      in_service_area: inArea, meets_bill_minimum: meets,
      credit_650_plus: l.credit650,
      qualified: l.isHomeowner === true && inArea && meets === true,
    },
    incentive_eligible: l.credit650 === true ? true : l.credit650 === "unknown" ? null : l.credit650,
    outcome: over.outcome,
    appointment: over.appointment ?? { datetime: "", type: "", confirmed: null },
    consent: over.consent ?? { sms_consent: over.outcome === "booked" ? true : null, ai_disclosure_given: true, dnc: over.outcome === "dnc" },
    call_summary: over.summary,
  };
}

function turns(startIso: string, lines: [Turn["speaker"], string][]): Turn[] {
  const t0 = new Date(startIso).getTime();
  return lines.map(([speaker, text], i) => ({ speaker, text, at: new Date(t0 + i * 14000).toISOString() }));
}

function findLead(id: string): Lead {
  return SEED_LEADS.find((l) => l.id === id)!;
}

function call(
  id: string, leadId: string, startedAt: string, durationSec: number, outcome: CallOutcome,
  summary: string, lines: [Turn["speaker"], string][],
  appointment?: CaptureSchema["appointment"],
): CallRecord {
  const l = findLead(leadId);
  return {
    id, leadId, leadName: `${l.firstName} ${l.lastName}`, startedAt, durationSec, outcome,
    transcript: turns(startedAt, lines),
    capture: cap(l, { outcome, summary, appointment }),
    engine: "scripted",
  };
}

export function buildSeedCalls(): CallRecord[] {
  const mariaAppt = daysAhead(1, 18, 0);
  const jamesAppt = daysAhead(2, 10, 30);
  const keishaAppt = daysAhead(4, 17, 30);

  return [
    call("C-9001", "L-1011", daysAgo(0, 10, 12), 318, "booked",
      "Homeowner in Garland, ~$220/mo bill, credit 650+. Booked free consult — interested in net metering credits.",
      [
        ["agent", "Hi, is this Maria? … Hey Maria, this is Riley with GNRG — that's G-N-R-G. We help homeowners around Texas lower their electric bill with solar. Did I catch you at an okay time for a quick minute?"],
        ["prospect", "I guess, what's this about?"],
        ["agent", "Totally fair — rates keep climbing, and a lot of folks in your area are switching to solar to lock in costs and even earn credits back. Quick question, do you own the home or rent?"],
        ["prospect", "We own it."],
        ["agent", "Nice. And roughly what's your electric bill in an average month? Ballpark's fine."],
        ["prospect", "Probably around 220."],
        ["agent", "Okay, a bill around $220 is right where solar makes the most sense. With net metering, the power your panels make during the day earns you credits — we had a customer actually get a $500 check back from their utility. One quick thing: GNRG has special incentives that open up if your credit's around 650 or above — think you're in that range?"],
        ["prospect", "Yeah, mine's good."],
        ["agent", "Perfect — you'd likely qualify for those then. The next step's just a free, no-obligation consult, about 30–45 minutes. Would a weekday evening or a Saturday morning be easier?"],
        ["prospect", "Thursday evening works."],
        ["agent", "Great — Thursday at 6. Free consult, no obligation. I'll send the confirmation to your email and text a reminder too. Thanks, Maria — talk soon!"],
      ],
      { datetime: mariaAppt, type: "virtual", confirmed: true }),

    call("C-9002", "L-1025", daysAgo(0, 9, 40), 38, "voicemail",
      "No answer — left friendly voicemail with callback number.",
      [
        ["system", "Call connected to voicemail."],
        ["agent", "Hi Brianna, this is Riley with GNRG — we help homeowners in Texas and California lower their electric bill with solar. No pressure, just wanted to see if it's a fit. Give us a call back at (833) 464-4674 whenever's good. Thanks!"],
      ]),

    call("C-9003", "L-1023", daysAgo(0, 8, 55), 95, "not_interested",
      "Polite decline after value frame. One gentle reframe, second no — exited warmly.",
      [
        ["agent", "Hi, is this Roberta? This is Riley with GNRG — that's G-N-R-G. Did I catch you at an okay time for a quick minute?"],
        ["prospect", "We're not interested in solar, thanks."],
        ["agent", "No worries at all — can I just leave you with one thought? With rates climbing, a quick free look at your numbers can be worth it even if you sit tight for now."],
        ["prospect", "No, we're good. Thanks though."],
        ["agent", "Totally understand — I appreciate your time, Roberta. If anything changes, we're at (833) 464-4674. Have a great rest of your day."],
      ]),

    call("C-9004", "L-1012", daysAgo(1, 17, 20), 401, "booked",
      "Second touch after VM. ~$310/mo bill, pool pump load. Booked in-home consult with spouse present.",
      [
        ["agent", "Hey James, Riley with GNRG — we spoke briefly through your voicemail. Got a quick minute?"],
        ["prospect", "Oh yeah, the solar folks. Sure."],
        ["agent", "Appreciate it. Do you own the home on Mercedes Avenue?"],
        ["prospect", "Yep, fifteen years now."],
        ["agent", "Nice. Roughly what's the electric bill run in an average month?"],
        ["prospect", "Ugh, like three hundred. The pool pump kills us."],
        ["agent", "Yeah, a bill around $310 is exactly where solar tends to make the most sense — daytime pool loads pair really well with panel production. Want me to set up the free consult so you can see your actual numbers?"],
        ["prospect", "My wife would want to be there too."],
        ["agent", "Of course — it's a big home decision, you should both be in on it. Would a weekday evening or a Saturday morning work for the two of you?"],
        ["prospect", "Saturday morning."],
        ["agent", "Done — Saturday at 10:30, in-home, free and no obligation. I'll email the confirmation and text a reminder. Thanks, James!"],
      ],
      { datetime: jamesAppt, type: "in_home", confirmed: true }),

    call("C-9005", "L-1020", daysAgo(2, 13, 5), 142, "not_qualified",
      "Bill ~$60/mo — below minimum. Honest non-fit exit, info kept on file.",
      [
        ["agent", "…and roughly what's your electric bill run in an average month?"],
        ["prospect", "Eh, maybe 60 bucks."],
        ["agent", "Honestly, Carl — at around $60 a month, solar probably wouldn't save you enough to be worth it right now, and I'd rather tell you that straight than waste your time. If your usage climbs down the road, we'd be glad to help. Want me to keep your info on file?"],
        ["prospect", "Sure, that's fair."],
        ["agent", "Appreciate you, Carl. We're at (833) 464-4674 if anything changes. Have a great one!"],
      ]),

    call("C-9006", "L-1016", daysAgo(1, 12, 30), 58, "callback",
      "Caught him driving — requested Saturday morning callback.",
      [
        ["agent", "Hi Aaron, this is Riley with GNRG — that's G-N-R-G. Did I catch you at an okay time?"],
        ["prospect", "I'm actually driving right now."],
        ["agent", "Totally understand — when's a better time to reach you?"],
        ["prospect", "Saturday morning's usually free."],
        ["agent", "Perfect, I'll note Saturday morning. Drive safe, Aaron — talk then!"],
      ]),

    call("C-9007", "L-1021", daysAgo(3, 15, 45), 84, "not_qualified",
      "Renting an apartment — honest exit, invited to reach out if she buys.",
      [
        ["agent", "Quick question, Tasha — do you own the home, or are you renting?"],
        ["prospect", "Renting. It's an apartment."],
        ["agent", "Ah, got it — solar needs you to own the home, so it wouldn't be the right fit right now. I won't take up more of your time, but if you ever buy, we'd love to help. Thanks so much!"],
        ["prospect", "Okay, no problem."],
      ]),

    call("C-9008", "L-1013", daysAgo(2, 18, 10), 367, "booked",
      "$185/mo bill, credit unknown — no pressure on it. Booked virtual consult; asked about warranty.",
      [
        ["agent", "Hi Keisha, Riley with GNRG — we help homeowners around Texas cut their electric bill with solar. Okay time for a quick minute?"],
        ["prospect", "Sure, I've actually been curious about solar."],
        ["agent", "Love that. Do you own the home in Lewisville?"],
        ["prospect", "Yes."],
        ["agent", "And ballpark, what's the electric bill in an average month?"],
        ["prospect", "Around 185, more in summer."],
        ["agent", "That's right in the zone where solar makes sense. GNRG also has special incentives if your credit's around 650 or above — think you're in that range?"],
        ["prospect", "Honestly not sure."],
        ["agent", "No problem at all — there are still options either way, and it doesn't affect getting your free quote. Want me to set up the free virtual consult?"],
        ["prospect", "Yeah, let's do it. What about panel warranties?"],
        ["agent", "Great question — the consultant will walk you through the exact warranty terms for your setup. You're set for Tuesday at 5:30, virtual, no obligation. Confirmation's headed to your email!"],
      ],
      { datetime: keishaAppt, type: "virtual", confirmed: true }),

    call("C-9009", "L-1029", daysAgo(5, 11, 25), 31, "dnc",
      "Requested removal — confirmed and honored immediately. Never recall.",
      [
        ["agent", "Hi, is this Walt? This is Riley with GNRG —"],
        ["prospect", "Take me off your list."],
        ["agent", "Absolutely — I'll take care of that right now, and you won't hear from us again. Sorry for the interruption, and have a good one."],
      ]),

    call("C-9010", "L-1018", daysAgo(3, 14, 50), 176, "info_only",
      "Wanted info first — emailed overview, soft follow-up penciled.",
      [
        ["agent", "Would something later this week be worth setting up, or would you rather I send you some info first?"],
        ["prospect", "Just send me information for now."],
        ["agent", "Happy to — what's the best email to send it to?"],
        ["prospect", "wtolliver@gmail.com."],
        ["agent", "Done, you'll have it shortly. And if you'd like, I can pencil in a quick follow-up so it doesn't get lost?"],
        ["prospect", "Maybe next week."],
        ["agent", "Perfect, I'll note that. Thanks, Wes!"],
      ]),

    call("C-9011", "L-1022", daysAgo(5, 10, 5), 74, "not_qualified",
      "Outside TX/CA service area (Nevada) — warm exit.",
      [
        ["agent", "And just to confirm, is the home in Texas or California?"],
        ["prospect", "No, we're in Las Vegas."],
        ["agent", "Ah — we don't serve Nevada quite yet, so I won't take more of your time. If we expand your way, you'd be a great fit. Thanks so much, Gene!"],
      ]),

    call("C-9012", "L-1024", daysAgo(6, 16, 35), 88, "not_interested",
      "Moving out of state within the year — solar wouldn't pay off for him. Honest exit.",
      [
        ["agent", "…roughly what's the bill run in an average month?"],
        ["prospect", "Look, we're moving to Arizona in the spring."],
        ["agent", "Makes sense — solar's a longer-term home investment, so if you're leaving within a year it may not pay off for you. I'll let you focus on the move. Appreciate your time, Felix!"],
      ]),

    call("C-9013", "L-1017", daysAgo(2, 17, 5), 117, "callback",
      "$195/mo, credit fine — wants husband on the line. Callback set for evening.",
      [
        ["agent", "…a bill around $195 is right where solar makes sense. Want me to set up the free consult?"],
        ["prospect", "I'd want my husband on the call, he handles the bills."],
        ["agent", "Of course — it's a big home decision, you should both be in on it. When are you usually both free?"],
        ["prospect", "Evenings after six, usually."],
        ["agent", "Perfect, I'll reach back during the evening window so you can hear it together. Thanks, Gloria!"],
      ]),

    call("C-9014", "L-1028", daysAgo(6, 13, 15), 102, "existing_customer",
      "Already a GNRG customer — thanked her and routed to support.",
      [
        ["agent", "Hi Denise, this is Riley with GNRG —"],
        ["prospect", "Y'all already did my panels last year!"],
        ["agent", "Oh, you're already part of the GNRG family — thank you! Is there anything you need help with, or should I connect you with support?"],
        ["prospect", "No, everything's working great actually."],
        ["agent", "Love to hear it. Enjoy those sunny days, Denise!"],
      ]),

    call("C-9015", "L-1027", daysAgo(2, 11, 45), 22, "wrong_number",
      "Reached a different person — apologized, scrubbed number.",
      [
        ["agent", "Hi, is this Jordan?"],
        ["prospect", "No, you've got the wrong number."],
        ["agent", "Apologies for the mix-up — have a great day."],
      ]),

    call("C-9016", "L-1026", daysAgo(1, 10, 20), 35, "voicemail",
      "Second attempt — voicemail again. Suggest evening window next try.",
      [
        ["system", "Call connected to voicemail."],
        ["agent", "Hi Sam, Riley with GNRG again — just trying to catch you. We help homeowners lower their electric bill with solar. Call us anytime at (833) 464-4674. Thanks!"],
      ]),

    call("C-9017", "L-1014", daysAgo(5, 18, 40), 352, "booked",
      "Riverside homeowner, ~$265/mo, credit 650+. Booked — consult since completed.",
      [
        ["agent", "Hi Victor, Riley with GNRG — we help homeowners around California lower their electric bill with solar. Quick minute?"],
        ["prospect", "Sure. We've been thinking about it since the last rate hike."],
        ["agent", "You're not alone. Do you own the home?"],
        ["prospect", "Yes — and the bill's like 260, 270 a month."],
        ["agent", "That's exactly where solar tends to shine. Credit around 650 or above? It unlocks some special incentives."],
        ["prospect", "Yeah, we're well above that."],
        ["agent", "Perfect — you'd likely qualify for those. Let's get you real numbers: weekday evening or weekend for the free consult?"],
        ["prospect", "Wednesday evening."],
        ["agent", "Booked — Wednesday at 6:30, virtual. No obligation, just your actual numbers. Thanks, Victor!"],
      ],
      { datetime: daysAgo(2, 18, 30), type: "virtual", confirmed: true }),

    call("C-9018", "L-1015", daysAgo(7, 12, 0), 298, "booked",
      "Arlington homeowner, $240/mo, strong fit. Booked — consult completed.",
      [
        ["agent", "…a bill around $240 a month is exactly where solar makes the most sense, Sandra. The free consult just shows you what the numbers look like for your roof."],
        ["prospect", "Alright, I can do a weekday evening."],
        ["agent", "Perfect — Thursday at 5:30 it is. Free, no obligation. Confirmation's on its way!"],
      ],
      { datetime: daysAgo(4, 17, 30), type: "in_home", confirmed: true }),

    call("C-9019", "L-1019", daysAgo(4, 15, 30), 163, "info_only",
      "Engaged but wants to read first — texted packet, follow-up next week.",
      [
        ["agent", "Would later this week work for the free consult, or would you rather I send info first?"],
        ["prospect", "Text me the info first, I like to read up."],
        ["agent", "Smart approach. I'll text the overview to this number — and I'll check back next week in case questions come up. Sound good?"],
        ["prospect", "Sounds good."],
      ]),

    call("C-9020", "L-1012", daysAgo(3, 10, 10), 30, "voicemail",
      "First attempt — voicemail, left intro message.",
      [
        ["system", "Call connected to voicemail."],
        ["agent", "Hi James, this is Riley with GNRG — we help homeowners in Texas lower their electric bill with solar. No pressure, just seeing if it's a fit. Call us back at (833) 464-4674. Thanks!"],
      ]),
  ];
}

export function buildSeedAppointments(): Appointment[] {
  return [
    { id: "A-7001", leadId: "L-1011", leadName: "Maria Delgado", city: "Garland", state: "TX", datetime: daysAhead(1, 18, 0), type: "virtual", confirmed: true, status: "scheduled", createdAt: daysAgo(0, 10, 18), incentiveEligible: true, monthlyBill: 220 },
    { id: "A-7002", leadId: "L-1012", leadName: "James Pruitt", city: "Dallas", state: "TX", datetime: daysAhead(2, 10, 30), type: "in_home", confirmed: true, status: "scheduled", createdAt: daysAgo(1, 17, 28), incentiveEligible: true, monthlyBill: 310 },
    { id: "A-7003", leadId: "L-1013", leadName: "Keisha Brown", city: "Lewisville", state: "TX", datetime: daysAhead(4, 17, 30), type: "virtual", confirmed: false, status: "scheduled", createdAt: daysAgo(2, 18, 16), incentiveEligible: null, monthlyBill: 185 },
    { id: "A-7004", leadId: "L-1014", leadName: "Victor Nguyen", city: "Riverside", state: "CA", datetime: daysAgo(2, 18, 30), type: "virtual", confirmed: true, status: "completed", createdAt: daysAgo(5, 18, 46), incentiveEligible: true, monthlyBill: 265 },
    { id: "A-7005", leadId: "L-1015", leadName: "Sandra Eubanks", city: "Arlington", state: "TX", datetime: daysAgo(4, 17, 30), type: "in_home", confirmed: true, status: "completed", createdAt: daysAgo(7, 12, 5), incentiveEligible: true, monthlyBill: 240 },
  ];
}
