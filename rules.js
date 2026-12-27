// Decides who sent each text, what kind of text it is, and what belongs on the list.
"use strict";

const GROUPS = {
  money: "Banks, cards and payments",
  government: "Government",
  phone: "Email, phone and internet",
  insurance: "Insurance",
  invest: "Investments",
  health: "Health",
  home: "Electricity, gas and home",
  shopping: "Shopping and food",
  travel: "Travel",
  courier: "Couriers",
  other: "Others",
};

// Companies recognised by name inside a message, for senders that are not in senders.js.
const NAMES_IN_TEXT = [
  ["Aadhaar (UIDAI)", "government", /\bUIDAI\b/i],
  ["DigiLocker", "government", /\bdigilocker\b/i],
  ["EPFO (provident fund)", "government", /\bEPFO\b/i],
  ["Income Tax Department", "government", /\bincome tax department\b|\be-?filing\b/i],
  ["Passport Seva", "government", /\bpassport seva\b/i],
  ["UMANG", "government", /\bUMANG\b/],
  ["CoWIN", "government", /\bco-?win\b/i],
  ["GST portal", "government", /\bGSTN\b|\bGST portal\b/i],
  ["Google", "phone", /\bgoogle\b(?! pay)/i],
  ["WhatsApp", "phone", /\bwhatsapp (?:business )?(?:code|account)\b/i],
  ["Facebook", "phone", /\bfacebook\b/i],
  ["Instagram", "phone", /\binstagram\b/i],
  ["Microsoft", "phone", /\bmicrosoft\b/i],
  ["Apple", "phone", /\bapple (?:id|account)\b/i],
  ["LinkedIn", "phone", /\blinkedin\b/i],
  ["Telegram", "phone", /\btelegram\b/i],
  ["Snapchat", "phone", /\bsnapchat\b/i],
  ["Hotstar", "phone", /\b(?:jio)?hotstar\b/i],
  ["Truecaller", "phone", /\btruecaller\b/i],
  ["X (Twitter)", "phone", /\btwitter\b/i],
  ["Netflix", "phone", /\bnetflix\b/i],
  ["Amazon", "shopping", /\bamazon\b(?! pay)/i],
  ["Amazon Pay", "money", /\bamazon pay\b/i],
  ["Google Pay", "money", /(?<!dear )\bgoogle pay\b/i],
  ["PhonePe", "money", /\bphonepe\b/i],
  ["Paytm", "money", /\bpaytm\b/i],
  ["CRED", "money", /\bCRED\b/],
  ["India Post Payments Bank", "money", /\bIPPB\b|\bindia post payments bank\b/i],
  ["Groww", "invest", /\bgroww\b/i],
  ["Zerodha", "invest", /\bzerodha\b/i],
  ["Upstox", "invest", /\bupstox\b/i],
  ["LIC", "insurance", /\bLIC\b/],
  ["Star Health Insurance", "insurance", /\bstar health\b/i],
  ["Flipkart", "shopping", /\bflipkart\b/i],
  ["Myntra", "shopping", /\bmyntra\b/i],
  ["Meesho", "shopping", /\bmeesho\b/i],
  ["AJIO", "shopping", /\bajio\b/i],
  ["Nykaa", "shopping", /\bnykaa\b/i],
  ["bigbasket", "shopping", /\bbig ?basket\b/i],
  ["Swiggy", "shopping", /\bswiggy\b/i],
  ["Zomato", "shopping", /\bzomato\b/i],
  ["Zepto", "shopping", /\bzepto\b/i],
  ["Blinkit", "shopping", /\bblinkit\b/i],
  ["Uber", "travel", /\buber\b/i],
  ["Ola", "travel", /\bola (?:cabs|money|app|ride|account)\b/i],
  ["Rapido", "travel", /\brapido\b/i],
  ["IRCTC", "travel", /\bIRCTC\b/i],
  ["MakeMyTrip", "travel", /\bmakemytrip\b/i],
  ["Airbnb", "travel", /\bairbnb\b/i],
  ["Practo", "health", /\bpracto\b/i],
  ["Tata 1mg", "health", /\b1mg\b/i],
  ["PharmEasy", "health", /\bpharmeasy\b/i],
];

const CODE_LOOKUP = new Map();
for (const [name, group, codes] of SENDERS) {
  for (const code of codes.split(" ")) CODE_LOOKUP.set(code, { name, group });
}

// A text about a payment names the shop or app that was paid, not the sender. There, only a name
// at the very start ("Paytm: ...") or signed at the end ("... - SBI Card") counts.
const PAYMENT = /\b(?:debited|credited|txn|transaction|spent|a\/c|UPI|VPA|card|paid|sent (?:rs|inr))\b/i;
const SIGN_OFFS = SENDERS.map(([name, group]) => [name, group, name.replace(/ \(.*/, "").toLowerCase()]);

function namesIn(body) {
  const names = new Map();
  const signed = /(?:^|[\s.])[-–~]\s*(?:team )?([^-–~]{2,40})$/i.exec(body.trim());
  const end = signed ? signed[1].replace(/[.\s]+$/, "") : "";
  const own = SIGN_OFFS.find(([, , name]) => name === end.toLowerCase());
  if (own) names.set(own[0], own[1]);
  const start = /^[^:.]{2,30}:/.exec(body);
  const where = PAYMENT.test(body) ? `${start ? start[0] : ""}\n${end}` : body;
  for (const [name, group, pattern] of NAMES_IN_TEXT) if (pattern.test(where)) names.set(name, group);
  return names;
}

const WORD = "[A-Z][\\w&'’]*(?:\\.[a-z]{2,4})?";
const CODE_FOR = [
  new RegExp(`\\b[Yy]our (${WORD}(?: ${WORD}){0,2}) (?:verification|login|log-in|sign-in|account verification|OTP|code)\\b`),
  new RegExp(`^(?:<#> )?(${WORD}(?: ${WORD})?): `),
];
const NOT_A_NAME = /^(?:dear|hi|hello|hey|your|you|the|this|otp|one|login|log|sign|unique|mobile|email|e-?mail|sms|phone|account|secret|do|don|alert|update|important|notice|reminder|use|please|new|customer|user|member|delivery|service|order|offers?|hospital|bank|school|info|information|welcome|thank|thanks|verification|transaction|payment|india|delivered|delayed|note)\b/i;

// "Your RagVim verification code is ..." says who the code is for.
function codeFor(body) {
  for (const pattern of CODE_FOR) {
    const match = pattern.exec(body);
    if (match && !NOT_A_NAME.test(match[1])) return match[1];
  }
  return "";
}

// How many letters of the code appear, in order, in the name: TWCOFE fits "Third Wave Coffee".
function lettersInOrder(code, name) {
  let row = new Array(name.length + 1).fill(0);
  for (const c of code) {
    const next = [0];
    for (let i = 0; i < name.length; i++) next.push(c === name[i] ? row[i] + 1 : Math.max(row[i + 1], next[i]));
    row = next;
  }
  return row[name.length];
}

// A name in the message that fits the sender code. One missing letter is allowed only for a single word.
function nameFittingCode(code, body) {
  if (!/^[A-Z]{5,}$/.test(code)) return "";
  const words = body.match(/[A-Za-z][\w&'’]*(?:\.[a-z]{2,4}\b)?/g) || [];
  let best = "", bestScore = 0;
  for (let i = 0; i < words.length; i++) {
    if (words[i][0].toUpperCase() !== code[0]) continue;
    for (let n = 1; n <= 3 && i + n <= words.length; n++) {
      const part = words.slice(i, i + n), name = part.join(" ");
      if (name === code || new Set(part).size < n || NOT_A_NAME.test(name) || name.length > 28 || !part.every((w) => /^[A-Z]/.test(w) || w.includes("."))) continue;
      const missing = code.length - lettersInOrder(code, name.toUpperCase());
      if (missing > (n === 1 ? 1 : 0)) continue;
      const score = 100 - missing * 30 - name.length;
      if (score > bestScore) { best = name; bestScore = score; }
    }
  }
  return best;
}

// "VM-HDFCBK-S" -> code HDFCBK, suffix S. The two letters in front only name the phone network.
function readSender(address) {
  const plain = address.replace(/[\s()]/g, "");
  if (/^\+?[\d-]+$/.test(plain)) {
    const digits = plain.replace(/\D/g, "");
    if (digits.length >= 10) return { code: "+" + digits.slice(-10), type: "phone", suffix: "" };
    return { code: digits, type: "short", suffix: "" };
  }
  const match = /^([A-Z0-9]{2})-([A-Z0-9]{3,11})(?:-([PSTG]))?$/i.exec(plain);
  if (match) return { code: match[2].toUpperCase(), type: "code", suffix: (match[3] || "").toUpperCase() };
  const code = address.trim().toUpperCase();
  // Some older phones leave out the dash: VMHDFCBK. Indian sender codes have six letters.
  if (/^[A-Z]{2}[A-Z0-9]{6}$/i.test(plain)) return { code: code.slice(2), type: "code", suffix: "" };
  return { code, type: "code", suffix: "" };
}

const CODE_WORD = "(?<![a-z])(?:otp|o\\.t\\.p|one[- ]?time[- ](?:password|passcode|pin|code)|(?:verification|security|auth|authori[sz]ation|secret|log-?in|sign-?in|sign-?up|authentication|access|confirmation|activation|registration|whatsapp(?: business)?) (?:code|pin)|passcode|ओटीपी|ओ\\.टी\\.पी|ওটিপি|ઓટીપી|ఓటీపీ|ஓடிபி|ಒಟಿಪಿ|ഒടിപി|ਓਟੀਪੀ)(?![a-z])";
const DIGITS = "(?:[A-Z]-)?(?:\\d{4,8}|\\d{3}[- ]\\d{3})(?!\\d|[.,]\\d)";
const BEFORE = "(?:^|[^\\d.,₹])"; // so part of a longer number or an amount isn't taken for a code
const LOGIN = [
  `${BEFORE}${DIGITS}\\s*(?:is|as|:|-|–|है)\\s*(?:[\\w’'-]+\\s+){0,5}?${CODE_WORD}`,
  `${BEFORE}${DIGITS}\\s+(?:[\\w-]+\\s+){0,2}?otp\\b`,
  `${BEFORE}${DIGITS}\\s+is\\s+your\\s+(?:[\\w’'.+-]+\\s+){0,4}?code\\b`,
  `${BEFORE}${DIGITS}\\s+is\\s+(?:the|your)\\s+(?:[\\w-]+\\s+){0,2}?password\\b`,
  `${BEFORE}${DIGITS}\\s+(?:[\\u0900-\\u0D7F]+\\s+){0,3}?${CODE_WORD}`,
  `${CODE_WORD}[^\\d.!?]{0,40}?${DIGITS}`,
  `${CODE_WORD}[^!?]{0,160}?\\b(?:is|:|=)\\s*${DIGITS}`,
  `\\b(?:use|enter)\\s+(?:this\\s+)?(?:code\\s*:?\\s*)?${DIGITS}\\s+(?:to|as|for|into)\\s+(?:your\\s+)?(?:verif|log|sign|confirm|authenticat|regist|complete|[A-Z])`,
  `\\b(?:use|enter)\\s+code\\s*:?\\s*${DIGITS}\\b(?!.{0,40}(?:off|discount|cashback))`,
  `\\blog-?in password\\s*(?:is|:)+\\s*${DIGITS}`,
  `\\byour\\s+(?:[\\w’'-]+\\s+){0,5}?(?<!\\b(?:pin|zip|postal|area|std|coupon|promo|branch|client) )code\\s*(?:is|:)[\\s:]*${DIGITS}`,
  `^[\\w+ ]{2,20} (?<!\\b(?:pin|zip|postal|area|std|coupon|promo|branch|client) )code\\s*(?:is|:)?[\\s:]*${DIGITS}`,
].map((pattern) => new RegExp(pattern, "iu"));
const HANDOVER = /\b(?:deliver(?:y|ed|ing)?|courier|parcel|package|shipment|pick-?up|ride|driver|captain|rider|technician)\b/i;
const MASKED = /[x*•]{2,}\s?-?\d{2,6}\b|\bending (?:with |in )?\d{3,4}\b/i;
// Signs of a real payment, bill or renewal. These count even if the text also has an advert's wording.
const DEFINITE = /\b(?:debited|credit(?:ed)? (?:to|with|by)|is due|your [\w ]{0,30}(?:credit|debit) card (?:ending )?\d{4}|withdrawn|txn|spent|avl|transferred to|traded value|trade confirmation|mandate|NACH|(?:due|renews?|renewal|expir(?:es|ing|y)) ?(?:on|by|date)?\s*:?\s*\d|(?:sent|paid|recharged|payment of|total due|amt due|premium of)\W{0,4}(?:rs|inr|₹)|(?:rs|inr|₹)\.? ?[\d,.]+ (?:paid|recharged|debited|credited))/i;
const PERSONAL = /\b(?:a\/c|acct|account ?(?:no|number)|due (?:on|date|by)|overdue|dues|bill|e-?statement|statement|policy|premium|folio|UAN|PAN|KYC|auto-?(?:pay|renew)|refund|EMI|installment|passbook|contribution|recharged?|credit limit|(?:credit|debit) card|payment|paid|balance|subscription|membership|claim|redemption|CIBIL|loan|your (?:[\w-]+ ){0,3}(?:account|card|policy|plan|aadhaar|connection|nominee))\b/i;
const TAX = /\b(?:PAN|ITR|income tax|tax return)\b/i;
const THIS_ORDER = /\b(?:AWB|PNR|out for delivery|order (?:id|no)|(?:order|return|parcel|package|shipment|booking|flight|ticket|appointment|pick-?up)\b[^.!?]{0,30}\b(?:has been|is|was|will be|confirmed|cancelled))\b/i;
const ORDER = /\b(?:order|deliver(?:y|ed)?|shipped|dispatched|shipment|courier|parcel|package|booking|booked|ticket|appointment|ride|invoice|reservation|flight|boarding|check-?in|train|itinerary|journey|token number|picked)\b/i;
const ADVERT = /\b(?:offers?|sale|discount|flat (?:rs|₹|\d)|\d+ ?% ?(?:off|cashback)|cashback up ?to|get (?:rs|inr|₹|\d)|get a|apply now|pre-?approved|eligible|hurry|shop now|buy (?:now|\d)|limited (?:time|period)|voucher|coupon|win|won|deals?|exclusive|lucky|jackpot|instant loan)\b/i;
const ADVERT_HINT = /\b(?:click|up ?to (?:rs|₹|\d)|free|T&C)\b/i;

// Safety notices mention cards and codes without being about your account.
const WARNING = /\b(?:never share|(?:do not|don['’]t) (?:share|click|respond|provide|call)|beware|be cautious|fraudsters?|fraudulent)\b/i;

// login: a code was sent. account: about something you hold. order: a purchase or visit.
function kindOf(body, suffix) {
  if (suffix === "P") return "advert";
  if (LOGIN.some((r) => r.test(body))) return HANDOVER.test(body) ? "order" : "login";
  if (MASKED.test(body) || DEFINITE.test(body)) return "account";
  if (WARNING.test(body)) return "other";
  if (ADVERT.test(body)) return "advert";
  if (TAX.test(body)) return "account"; // "your return" here is a tax return
  if (THIS_ORDER.test(body)) return "order";
  if (ADVERT_HINT.test(body)) return "advert";
  if (PERSONAL.test(body)) return "account";
  return ORDER.test(body) ? "order" : "other";
}

const MONEY_TEXT = /\b(?:debited|credited|a\/c|withdrawn|UPI|NEFT|IMPS|EMI|bank)\b/i;
const hideDigits = (text) => text.replace(/\d{2,}/g, (d) => "•".repeat(d.length));

class Tally {
  constructor() {
    this.rows = new Map();   // one per SIM and sender
    this.written = new Set(); // numbers you have texted: people, not services
    this.sims = new Map();
    this.seen = new Set();
    this.newest = 0;
    this.repeats = 0;
  }

  add(message) {
    const id = `${message.address}|${message.date}|${message.received}|${message.body.length}|${message.body.slice(0, 40)}`;
    if (this.seen.has(id)) { this.repeats++; return; }
    this.seen.add(id);
    const sender = readSender(message.address);
    if (message.sent && sender.type === "phone") this.written.add(sender.code);
    if (!message.received || !message.body.trim()) return;
    this.newest = Math.max(this.newest, message.date);
    this.sims.set(message.sim, (this.sims.get(message.sim) || 0) + 1);

    const kind = kindOf(message.body, sender.suffix);
    const names = namesIn(message.body);
    // Several companies can share one number, so numbers are split by the company named in the text.
    if (!names.size && !CODE_LOOKUP.has(sender.code)) {
      const name = nameFittingCode(sender.code, message.body) || (kind === "login" ? codeFor(message.body) : "");
      if (name) names.set(name, "");
    }
    const shared = sender.type !== "code" && names.size === 1 ? [...names.keys()][0] : "";
    const key = message.sim + "|" + sender.code + "|" + shared;
    let row = this.rows.get(key);
    if (!row) {
      row = { sim: message.sim, code: sender.code, shared, type: sender.type, saved: false, last: 0, texts: 0,
        kinds: { login: 0, account: 0, order: 0, other: 0, advert: 0 }, named: new Map(), money: 0, government: false, samples: {} };
      this.rows.set(key, row);
    }
    row.texts++;
    row.saved ||= message.saved;
    row.last = Math.max(row.last, message.date);
    row.kinds[kind]++;
    row.government ||= sender.suffix === "G";
    if (kind !== "advert" && MONEY_TEXT.test(message.body)) row.money++;
    for (const [name, group] of names) {
      row.named.set(name, { group, texts: (row.named.get(name)?.texts || 0) + 1 });
    }
    const sample = row.samples[kind];
    if (!sample || message.date >= sample.date) row.samples[kind] = { date: message.date, text: message.body };
  }

  // sim: a SIM id, or null for all of them.
  list(sim = null) {
    const senders = new Map();
    for (const row of this.rows.values()) {
      if (sim !== null && row.sim !== sim) continue;
      const id = row.code + "|" + row.shared;
      const old = senders.get(id);
      senders.set(id, old ? mergeRows(old, row) : row);
    }
    const items = new Map();
    const people = new Set();
    for (const row of senders.values()) {
      if (row.type === "phone") {
        // An ordinary number is only listed if it sent a login code and isn't someone you know.
        if (row.saved || this.written.has(row.code) || !row.kinds.login) { people.add(row.code); continue; }
      }
      const who = identify(row);
      const key = who.sure ? "name:" + who.name : row.shared ? "guess:" + who.name : "code:" + row.code;
      const item = items.get(key);
      if (item) {
        if (!item.codes.includes(row.code)) item.codes.push(row.code);
        item.row = mergeRows(item.row, row);
      } else {
        items.set(key, { key, ...who, codes: [row.code], row });
      }
    }
    const result = { update: [], maybe: [], adverts: [], people: people.size };
    for (const { row, ...item } of items.values()) {
      const kind = ["login", "account", "order", "other", "advert"].find((k) => row.kinds[k]);
      Object.assign(item, { kinds: row.kinds, last: row.last, texts: row.texts, sample: hideDigits(row.samples[kind].text) });
      item.codes.sort();
      item.old = this.newest - row.last > 2 * 365 * 864e5;
      result[placeOf(item, kind)].push(item);
    }
    const order = Object.keys(GROUPS);
    const unnamed = (i) => (i.sure || i.guess ? 0 : 1);
    const sort = (a, b) => order.indexOf(a.group) - order.indexOf(b.group) || unnamed(a) - unnamed(b) || b.last - a.last || a.name.localeCompare(b.name);
    result.update.sort(sort);
    result.maybe.sort(sort);
    result.adverts.sort((a, b) => a.name.localeCompare(b.name));
    return result;
  }
}

const HOLDS_ACCOUNTS = new Set(["money", "government", "insurance", "invest"]);
const NETWORKS = new Set(["Airtel", "Jio", "Vi (Vodafone Idea)", "BSNL"]);

// kind is the strongest kind of text this sender sent.
function placeOf(item, kind) {
  if (kind === "advert") return "adverts";
  if (kind === "login") return "update";
  if (item.group === "courier") return "maybe"; // they only have the number for one parcel
  if (kind === "account") return "update";
  if ((item.sure || item.guess) && HOLDS_ACCOUNTS.has(item.group)) return "update";
  if (item.sure && kind === "order") return "update"; // a shop or airline you have ordered from
  return "maybe";
}

function mergeRows(a, b) {
  const row = { ...a, saved: a.saved || b.saved, last: Math.max(a.last, b.last), texts: a.texts + b.texts, money: a.money + b.money,
    government: a.government || b.government, kinds: {}, named: new Map(a.named), samples: { ...a.samples } };
  for (const k in a.kinds) row.kinds[k] = a.kinds[k] + b.kinds[k];
  for (const [name, n] of b.named) row.named.set(name, { group: n.group, texts: (row.named.get(name)?.texts || 0) + n.texts });
  for (const k in b.samples) if (!row.samples[k] || b.samples[k].date > row.samples[k].date) row.samples[k] = b.samples[k];
  return row;
}

// sure: the code is in senders.js. guess: one company is named in most of its texts. Otherwise show the code.
function identify(row) {
  const known = row.type === "code" && CODE_LOOKUP.get(row.code);
  if (known) return { ...known, sure: true, guess: false };
  const group = row.government ? "government" : row.money > row.texts / 2 ? "money" : "other";
  const ranked = [...row.named].map(([name, n]) => ({ name, ...n })).sort((a, b) => b.texts - a.texts);
  const [top, second] = ranked;
  if (top && (!second || second.texts < top.texts)) {
    // A company from the list must be in most texts. A name that fits the code needs only one.
    const fits = !top.group && nameFittingCode(row.code, top.name) !== "";
    if (fits || top.texts >= row.texts * 0.6) return { name: top.name, group: top.group || group, sure: false, guess: true };
  }
  return { name: row.code, group, sure: false, guess: false };
}

// One line per company, safe to open in a spreadsheet.
function toCsv(items, done) {
  const cell = (v) => {
    let s = String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [["Done", "Who", "Sure of the name?", "Group", "Sender code", "Login codes", "Account texts", "Last text"]];
  for (const i of items) {
    rows.push([done.has(i.key) ? "yes" : "", i.name, i.sure ? "yes" : i.guess ? "guess" : "no", GROUPS[i.group], i.codes.join(" "),
      i.kinds.login, i.kinds.account, i.last ? new Date(i.last).toISOString().slice(0, 10) : ""]);
  }
  return "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
