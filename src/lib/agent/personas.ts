import { Lead } from "../types";
import { PromptKind, mulberry32 } from "./engine";

/**
 * Prospect personas for simulation mode. Given what Riley just asked
 * (the PromptKind), a persona emits the homeowner's reply.
 */
export interface Persona {
  id: string;
  label: string;
  /** true ⇒ the call goes to voicemail, no live prospect */
  voicemail?: boolean;
  reply: (prompt: PromptKind, turn: number, rng: () => number, lead: Lead) => string;
}

function pick(rng: () => number, arr: string[]): string {
  return arr[Math.floor(rng() * arr.length)];
}

const STATE_NAME: Record<string, string> = {
  TX: "Texas", CA: "California", NV: "Nevada", AZ: "Arizona", OK: "Oklahoma",
  NM: "New Mexico", FL: "Florida", LA: "Louisiana",
};
function homeState(lead: Lead): string {
  return STATE_NAME[lead.state] || lead.state;
}

function billAmount(rng: () => number, lo: number, hi: number): number {
  return Math.round((lo + rng() * (hi - lo)) / 5) * 5;
}

const eager: Persona = {
  id: "eager", label: "Warm & qualified",
  reply: (p, _t, rng, lead) => {
    switch (p) {
      case "permission": return pick(rng, ["I guess, what's this about?", "Sure, I've got a minute.", "Okay, go ahead — what is it?"]);
      case "homeowner": return pick(rng, ["We own it.", "Yeah, I own the house.", "Own it — almost paid off, actually."]);
      case "bill": return pick(rng, [`Probably around ${billAmount(rng, 180, 320)}.`, `Like $${billAmount(rng, 170, 300)} a month, more in summer.`, `Ugh, ${billAmount(rng, 200, 340)} bucks last month.`]);
      case "area": return `Yes, we're in ${homeState(lead)}.`;
      case "credit": return pick(rng, ["Yeah, mine's good.", "We're well above that.", "Should be, yeah."]);
      case "booking": return pick(rng, ["Thursday evening works.", "Could we do Saturday morning?", "Yeah okay — maybe Tuesday at 6?"]);
      case "time": return pick(rng, ["Thursday at 6.", "Saturday morning.", "Tomorrow evening?"]);
      case "email": return pick(rng, ["Yep, that email's right. And texting is fine.", "That works, and yes you can text me."]);
      case "confirm": return pick(rng, ["Sounds good.", "Perfect, thank you.", "Yep, see you then."]);
      default: return "Okay.";
    }
  },
};

const hesitant: Persona = {
  id: "hesitant", label: "Curious but cautious",
  reply: (p, t, rng, lead) => {
    switch (p) {
      case "permission": return pick(rng, ["I've only got a second — what is it?", "Depends... who's this again?"]);
      case "homeowner": return pick(rng, ["Yeah, we own the place.", "It's ours, yes."]);
      case "bill": return `Honestly? Around ${billAmount(rng, 140, 240)} a month.`;
      case "area": return `We're in ${homeState(lead)}, yeah.`;
      case "credit": return pick(rng, ["Honestly not sure.", "I'd rather not say.", "No idea off the top of my head."]);
      case "booking":
        if (t < 12) return pick(rng, ["How much does this usually cost though?", "Honestly, solar always sounded like a scam to me.", "Wait — am I talking to a robot?"]);
        return pick(rng, ["Okay... I guess a quick look can't hurt. Maybe Saturday morning?", "Fine — what about Wednesday evening?"]);
      case "time": return pick(rng, ["Saturday morning I suppose.", "Wednesday at 5:30 maybe."]);
      case "email": return "Yeah that email works. Texts are fine.";
      case "confirm": return pick(rng, ["Alright, sounds fair.", "Okay, sounds good."]);
      default: return "Hm, okay.";
    }
  },
};

const spouseChecker: Persona = {
  id: "spouse", label: "Needs partner present",
  reply: (p, t, rng, lead) => {
    switch (p) {
      case "permission": return "Sure, what's going on?";
      case "homeowner": return "We own it, my wife and I.";
      case "bill": return `Around ${billAmount(rng, 160, 280)}, she handles the bills though.`;
      case "area": return `Yep, ${homeState(lead)}.`;
      case "credit": return "Yeah, our credit's solid.";
      case "booking":
        if (t < 12) return "I'd need my wife in on this — she'd want to hear it too.";
        return "Evenings work for both of us. Maybe Thursday at 7?";
      case "time": return "Thursday at 7 works for us.";
      case "email": return "That email's right, and texting is fine.";
      case "confirm": return "Sounds good, we'll both be there.";
      default: return "Okay.";
    }
  },
};

const lowBill: Persona = {
  id: "low_bill", label: "Bill under minimum",
  reply: (p, _t, rng) => {
    switch (p) {
      case "permission": return "Yeah, alright.";
      case "homeowner": return "I own it.";
      case "bill": return pick(rng, [`Eh, maybe ${billAmount(rng, 45, 85)} bucks.`, `It's small — like $${billAmount(rng, 50, 90)}.`]);
      default: return "Alright, fair enough.";
    }
  },
};

const renter: Persona = {
  id: "renter", label: "Renting",
  reply: (p) => {
    switch (p) {
      case "permission": return "Um, sure?";
      case "homeowner": return "We're renting, it's an apartment.";
      default: return "Okay, no problem.";
    }
  },
};

const busy: Persona = {
  id: "busy", label: "Busy — callback",
  reply: (p, _t, rng) => {
    switch (p) {
      case "permission": return pick(rng, ["I'm actually driving right now.", "I'm at work, can't really talk."]);
      case "callback_when": return pick(rng, ["Try Saturday morning.", "Evenings after six are better.", "Tomorrow evening maybe."]);
      default: return "Thanks.";
    }
  },
};

const coldNo: Persona = {
  id: "cold", label: "Not interested",
  reply: (p, t, rng) => {
    if (p === "permission" && t < 4) return pick(rng, ["We're not interested in solar, thanks.", "Not interested."]);
    return pick(rng, ["No, we're good. Thanks though.", "Really, no thanks. Take care."]);
  },
};

const dncRequest: Persona = {
  id: "dnc", label: "Do-not-call request",
  reply: () => "Take me off your list, please.",
};

const infoFirst: Persona = {
  id: "info", label: "Wants info first",
  reply: (p, _t, rng, lead) => {
    switch (p) {
      case "permission": return "Okay, quickly.";
      case "homeowner": return "Yes, homeowner.";
      case "bill": return `Maybe ${billAmount(rng, 150, 260)} a month.`;
      case "area": return `${homeState(lead)}, correct.`;
      case "credit": return "Probably fine, why?";
      case "booking": return "Just send me information for now.";
      case "info_email": return lead.email ? `${lead.email} works.` : "I'll give you my email later.";
      default: return "Sounds good.";
    }
  },
};

const wrongNum: Persona = {
  id: "wrong", label: "Wrong number",
  reply: () => "I think you've got the wrong number — there's no one here by that name.",
};

const existing: Persona = {
  id: "existing", label: "Existing customer",
  reply: () => "Y'all already installed my panels last year!",
};

const vmPersona: Persona = {
  id: "voicemail", label: "No answer — voicemail",
  voicemail: true,
  reply: () => "",
};

export const PERSONAS: Persona[] = [
  eager, hesitant, spouseChecker, lowBill, renter, busy, coldNo, dncRequest, infoFirst, wrongNum, existing, vmPersona,
];

/** Weighted, deterministic per lead + attempt so demos replay nicely. */
const WEIGHTS: [Persona, number][] = [
  [eager, 22], [hesitant, 16], [spouseChecker, 8], [infoFirst, 10],
  [lowBill, 8], [renter, 7], [busy, 8], [coldNo, 9],
  [vmPersona, 7], [dncRequest, 2], [wrongNum, 2], [existing, 1],
];

export function pickPersona(lead: Lead, override?: string): Persona {
  if (override && override !== "auto") {
    const found = PERSONAS.find((p) => p.id === override);
    if (found) return found;
  }
  // out-of-area leads should exercise the area gate honestly
  const rng = mulberry32(`${lead.id}:${lead.callCount}:persona`);
  if (!["TX", "CA"].includes(lead.state) && rng() < 0.8) return eager;
  const total = WEIGHTS.reduce((s, [, w]) => s + w, 0);
  let roll = rng() * total;
  for (const [p, w] of WEIGHTS) {
    roll -= w;
    if (roll <= 0) return p;
  }
  return eager;
}
