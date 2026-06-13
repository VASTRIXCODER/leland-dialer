/** Lightweight intent + entity extraction for prospect utterances. */

export interface Intents {
  yes: boolean;
  no: boolean;
  dnc: boolean;
  busy: boolean;
  notInterested: boolean;
  rent: boolean;
  own: boolean;
  bill: number | null;
  inAreaState: string | null;   // recognized state code mentioned
  creditYes: boolean;
  creditNo: boolean;
  creditUnsure: boolean;
  infoOnly: boolean;
  spouse: boolean;
  moving: boolean;
  cost: boolean;
  scam: boolean;
  quotes: boolean;
  robot: boolean;
  human: boolean;
  wrongNumber: boolean;
  existingCustomer: boolean;
  email: string | null;
  time: ParsedTime | null;
  inHome: boolean;
}

export interface ParsedTime {
  date: Date;
  label: string;
}

const WORD_NUM: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60,
  seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};
const ONES: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
};

function parseBill(t: string): number | null {
  // "$220", "220 bucks", "around 180 a month", "two hundred", "two fifty", "sixty"
  const digit = t.match(/\$?\s*(\d{2,4})(?:\.\d+)?\s*(?:bucks|dollars|a month|per month|monthly|ish|or so)?/);
  if (digit) {
    const n = parseInt(digit[1], 10);
    if (n >= 20 && n <= 3000) return n;
  }
  const hundred = t.match(/\b(one|two|three|four|five|six|seven|eight|nine)\s*hundred(?:\s*(?:and\s*)?(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety))?\b/);
  if (hundred) {
    return ONES[hundred[1]] * 100 + (hundred[2] ? WORD_NUM[hundred[2]] : 0);
  }
  const twoFifty = t.match(/\b(one|two|three|four|five)\s+(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\b/);
  if (twoFifty) return ONES[twoFifty[1]] * 100 + WORD_NUM[twoFifty[2]];
  const tens = t.match(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s](one|two|three|four|five|six|seven|eight|nine))?\b/);
  if (tens) return WORD_NUM[tens[1]] + (tens[2] ? ONES[tens[2]] : 0);
  return null;
}

const STATE_WORDS: Record<string, string> = {
  texas: "TX", tx: "TX", california: "CA", ca: "CA", cali: "CA",
  nevada: "NV", arizona: "AZ", oklahoma: "OK", florida: "FL", "new mexico": "NM",
  louisiana: "LA", "las vegas": "NV", phoenix: "AZ", dallas: "TX", houston: "TX",
  austin: "TX", "san antonio": "TX", "fort worth": "TX", "los angeles": "CA",
  fresno: "CA", sacramento: "CA", "san diego": "CA", bakersfield: "CA", riverside: "CA",
};

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function parseTime(t: string): ParsedTime | null {
  const lower = t.toLowerCase();
  let dayOffset: number | null = null;
  let dayLabel = "";

  if (/\btomorrow\b/.test(lower)) { dayOffset = 1; dayLabel = "tomorrow"; }
  else if (/\btonight\b|\bthis evening\b/.test(lower)) { dayOffset = 0; dayLabel = "tonight"; }
  else if (/\btoday\b/.test(lower)) { dayOffset = 0; dayLabel = "today"; }
  else {
    for (let i = 0; i < DAYS.length; i++) {
      if (lower.includes(DAYS[i])) {
        const now = new Date().getDay();
        dayOffset = (i - now + 7) % 7 || 7;
        dayLabel = DAYS[i][0].toUpperCase() + DAYS[i].slice(1);
        break;
      }
    }
  }

  let hour: number | null = null;
  let minute = 0;
  const hm = lower.match(/\b(?:at\s*)?([1-9]|1[0-2])(?::([0-5]\d))?\s*(am|pm|a\.m\.|p\.m\.)?\b/);
  if (hm && (hm[2] || hm[3] || /\bat\s/.test(lower))) {
    hour = parseInt(hm[1], 10);
    minute = hm[2] ? parseInt(hm[2], 10) : 0;
    const mer = hm[3]?.replace(/\./g, "");
    if (mer === "pm" && hour < 12) hour += 12;
    if (mer === "am" && hour === 12) hour = 0;
    if (!mer && hour < 8) hour += 12; // bare "at 6" on a consult call ⇒ evening
  }
  if (/\bnoon\b/.test(lower)) hour = 12;

  const period = /\bmorning\b/.test(lower) ? "morning"
    : /\bafternoon\b/.test(lower) ? "afternoon"
    : /\bevening\b|\bafter (?:work|six|6)\b|\btonight\b/.test(lower) ? "evening"
    : null;

  if (dayOffset === null && hour === null && !period) return null;
  if (dayOffset === null) {
    // a period or hour with no day ⇒ next business day
    dayOffset = 1;
    dayLabel = "tomorrow";
  }
  if (hour === null) hour = period === "morning" ? 10 : period === "afternoon" ? 14 : 18;

  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, minute, 0, 0);
  if (dayOffset === 0 && d.getTime() < Date.now()) d.setDate(d.getDate() + 1);

  const label = `${dayLabel === "tomorrow" || dayLabel === "today" || dayLabel === "tonight"
    ? dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1)
    : dayLabel} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: minute ? "2-digit" : undefined })}`;
  return { date: d, label };
}

export function parseIntents(text: string): Intents {
  const t = " " + text.toLowerCase().replace(/[!?.,]/g, " ").replace(/\s+/g, " ") + " ";
  const has = (re: RegExp) => re.test(t);

  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

  let inAreaState: string | null = null;
  for (const [w, code] of Object.entries(STATE_WORDS)) {
    if (t.includes(` ${w} `) || t.includes(` ${w}`)) { inAreaState = code; break; }
  }

  return {
    yes: has(/\b(yes|yeah|yep|yup|sure|ok(ay)?|sounds good|go ahead|i guess|alright|fine|absolutely|of course|works|let'?s do it|that works|perfect|why not)\b/),
    no: has(/\b(no|nope|nah|not really|don'?t think so|i'?m good|we'?re good|pass|rather not)\b/),
    dnc: has(/\b(take me off|remove (me|my number)|stop calling|do not call|don'?t call|off your list|unsubscribe)\b/),
    busy: has(/\b(busy|driving|at work|in a meeting|can'?t talk|bad time|not a good time|call (me )?(back|later)|another time|in the middle)\b/),
    notInterested: has(/\b(not interested|no interest|don'?t want|stop with the solar|we'?ll pass|not for us|no thank(s| you))\b/),
    rent: has(/\b(rent|renting|renter|lease|leasing|landlord|apartment|my landlord)\b/),
    own: has(/\b(own|owner|we own|i own|own it|bought|paid off|our house|homeowner)\b/),
    bill: parseBill(t),
    inAreaState,
    creditYes: has(/\b(credit'?s? (is )?(good|great|fine|solid|excellent)|above (that|650)|over (650|seven)|in that range|should be|definitely|mine'?s good|we'?re (well )?above)\b/),
    creditNo: has(/\b(credit'?s? (is )?(bad|poor|low|rough|shot|not great|not good)|below (that|650)|under 650|probably not)\b/),
    creditUnsure: has(/\b(not sure|no idea|don'?t know|couldn'?t tell you|rather not say|none of your|why do you need)\b/),
    infoOnly: has(/\b(send (me )?(some |the )?(info|information|details|something)|email (me|it)|text (me|it)|mail (me|it)|read up|look it over|brochure)\b/),
    spouse: has(/\b(wife|husband|spouse|partner|my better half|talk to my|check with my|both of us)\b/),
    moving: has(/\b(moving|we move|relocat|selling the (house|home)|listing the house)\b/),
    cost: has(/\b(how much|cost|price|expensive|afford|what'?s? it run|money down|out of pocket)\b/),
    scam: has(/\b(scam|sketchy|rip ?off|don'?t trust|too good to be true|heard bad things|pushy salesman)\b/),
    quotes: has(/\b(already (got|have|had) (a )?quote|other (quotes|companies|bids)|shopping around|talked to (another|other))\b/),
    robot: has(/\b(robot|a real person|are you human|is this a recording|ai|automated|computer)\b/) && has(/\b(are you|is this|am i talking|sound like)\b/),
    human: has(/\b(real person|speak to (a|someone)|talk to (a|an) (person|human|agent|rep)|get me (a|someone))\b/),
    wrongNumber: has(/\b(wrong number|no one (here )?by that name|there'?s no \w+ here|who are you trying)\b/),
    existingCustomer: has(/\b(already (a customer|installed|have (solar|panels|your))|you (guys |all |y'?all )?(already )?(did|installed)|i'?m a customer)\b/),
    email: emailMatch ? emailMatch[0] : null,
    time: parseTime(text),
    inHome: has(/\b(come (out|by|over)|in person|at the house|in[- ]home|swing by)\b/),
  };
}
