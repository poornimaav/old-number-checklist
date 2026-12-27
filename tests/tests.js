"use strict";
// Every message here is made up.
const failures = [];
let checks = 0;
function same(what, got, want) {
  checks++;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) failures.push(`${what}: got ${a}, expected ${b}`);
}

// ---- What kind of message is it?
const KINDS = {
  login: [
    "123456 is your OTP for login to NetBanking.",
    "123456 is the OTP for transaction of INR 500.00 on card XX1234 at AMAZON. Valid for 5 mins.",
    "Your OTP is 4455",
    "OTP: 998877. Do not share.",
    "Your One Time Password (OTP) for registration is 445566. Valid for 10 minutes.",
    "OTP for txn of Rs 2,500.00 at Flipkart on card ending 1234 is 556677. Do not share OTP.",
    "G-558210 is your Google verification code.",
    "Your WhatsApp code: 123-456. Don't share this code",
    "Use 334455 as your login code for Demo.",
    "Use OTP 903311 to verify your mobile number.",
    "Dear Customer, 8899 is your one-time password to access your account.",
    "Your Demo verification code is 332211",
    "<#> 5566 is your Demo code. OTP valid for 5 min aB1cD2eF3gH",
    "Your Demo code is 778812",
    "Enter 667788 to verify your number on Demo",
    "Your Uber code is 4821. Never share this code.",
    "123456 is SECRET OTP for txn at DEMO SHOP. Do not share with anyone",
    "आपका ओटीपी 554433 है। किसी से साझा न करें।",
    "554433 आपका ओटीपी है",
    "OTP to link mobile with Aadhaar XXXX1234 is 112233 (valid for 10 mins) - UIDAI",
    "Your OTP for e-KYC is 009911",
    "Your Apple ID Code is: 007572. Don't share it with anyone.",
    "Truecaller code 463368",
    "Your Authorisation Code for Demo Card is: 1352, do not share with anyone.",
    "856605 OTP for eKYC document signing at Demo Bank. Valid for 15 mins.",
    "360980 is the 6-digit verification code you will need.",
    "DO NOT SHARE: 3538 is the ACCOUNT PASSWORD for your Demo account.",
    "Enter code: 642095 into Demo app",
    "আপনার ওটিপি হল 812468",
    "Your O.T.P. is 443322",
    "OTP-556677 for Demo login",
    "Dear user, 7788 is your Demo-Pay code.",
    "Hi! Your verification code for Demo App is: 90210",
    "Do not share this OTP with anyone. 445566 is your OTP.",
  ],
  account: [
    "Rs 5000 debited from a/c XX1234 on 03-12-26. Never share OTP or PIN.",
    "INR 1,20,000.00 credited to your account. Never share your OTP. Call 18001234 for help.",
    "Dear Customer, your electricity bill of Rs 1250 is due on 12-Dec.",
    "Premium for policy no 5512 is due on 5 May.",
    "Your statement for card ending 4321 is ready.",
    "Your return for PAN XXXXX12X has been processed. Check the e-filing portal.",
    "Rs.500.00 debited from A/c XX1234 on 03-12-26. Never share OTP/PIN. Avl Bal: 12000.00",
    "Paid Rs 85.0 toll for DL00ZZ0000 at Demo Toll Plaza on 12 Aug 2026.",
    "Rs 500 transferred to 9000000000 from your Demo Wallet. Updated Balance: Rs 1500.",
    "Txn Rs.649.00 On Demo Bank Card 5566 At shop@upi by UPI 1188 On 05-09",
    "Premium due on 15-May-2026 for your policy no H1234567 for Rs. 5000 shall be charged. T&C",
    "Your bill for JUL-26 is ready. Recharge offer of INR 239.00 available. Due date:15-JUL-26.",
    "Rs349 recharged! Enjoy Unlimited Calls. Validity 28 Days. Click example.com to know more.",
    "Your Demo membership will auto-renew on 12-09-2026 for Rs. 1499.",
    "Your a/c XX12 has been credited. Bank never asks for OTP. Helpline 18001234.",
    "Your EPF passbook balance is Rs 12,000. Contribution of Rs 1800 received. UAN 1001",
    "Your SIP mandate has been registered. Folio 12345.",
    "Recharge of Rs 299 successful. Your plan is valid till 10 Jan.",
  ],
  order: [
    "Hi, your order id 123-1234567, AWB 123456789012345 has been shipped. To track, click here: https://example.com",
    "Your flight 6E 431 boards at gate 14. Boarding closes 25 minutes before departure.",
    "Pickup Cancelled: Your return was cancelled. To start again, click here: https://example.com",
    "Your order has been shipped and will arrive on Friday.",
    "Share OTP 4471 with the delivery executive to receive your parcel.",
    "Your appointment is confirmed for Monday 11 am.",
    "Give PIN: 5521. OTP 5521 to your driver to start the ride.",
  ],
  advert: [
    "Flat 40% off up to Rs.100 on your first order. Order now! T&C apply.",
    "You are eligible for a higher Personal Loan! New limit: Rs. 25 lacs. Check new EMI: example.com T&C",
    "Get a loan of Rs 5,00,000 today! T&C apply",
    "Flat 50% off this weekend only!",
    "Get a personal loan credited in 10 minutes. Apply now!",
    "Pre-approved credit card with free joining fee. Click here",
    "Win big with exclusive deals on premium brands",
  ],
  other: ["Happy Diwali from all of us.", "Our new PIN code is 560001, please note.", "Beware of fraud. Never share your OTP, PIN, CVV or credit card details with anyone.", "Work on the footpath 1234 near Gate 5 starts Monday.", "Meeting code of conduct is on page 1234.", "Schools will be closed tomorrow due to heavy rain.", "We take your safety seriously. Never share your OTP with anyone."],
};
for (const [want, texts] of Object.entries(KINDS)) for (const t of texts) same(`kind of "${t}"`, kindOf(t, ""), want);
same("a code from an advert sender is still an advert", kindOf("Use code 123456 as OTP coupon", "P"), "advert");

// ---- Who sent it?
const SENDERS_READ = {
  "VM-HDFCBK": ["HDFCBK", "code", ""], "VM-HDFCBK-S": ["HDFCBK", "code", "S"], "vk-hdfcbk-t": ["HDFCBK", "code", "T"],
  "HDFCBK": ["HDFCBK", "code", ""], "VMHDFCBK": ["HDFCBK", "code", ""], "VMFTALRT": ["FTALRT", "code", ""], "VX-ViCARE": ["VICARE", "code", ""], "AD-650025-P": ["650025", "code", "P"],
  "+91 00000 00001": ["+0000000001", "phone", ""], "00000000001": ["+0000000001", "phone", ""], "57575": ["57575", "short", ""], "121": ["121", "short", ""],
};
for (const [address, want] of Object.entries(SENDERS_READ)) { const s = readSender(address); same(`sender ${address}`, [s.code, s.type, s.suffix], want); }

// ---- Reading the file
const attr = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const sms = (address, body, o = {}) => `<sms protocol="0" address="${attr(address)}" date="${o.date ?? 1760000000000}" type="${o.type ?? 1}" subject="null" body="${attr(body)}" toa="null" read="1" status="-1" sub_id="${o.sim ?? 1}" readable_date="x" contact_name="${o.name ?? "(Unknown)"}" />`;
const wrap = (...rows) => `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?>\n<!--File Created By SMS Backup & Restore-->\n<smses count="${rows.length}">\n  ${rows.join("\n  ")}\n</smses>`;
function read(xml, step = xml.length || 1) {
  const messages = [], tally = new Tally();
  const reader = new BackupReader((m) => { messages.push(m); tally.add(m); });
  for (let i = 0; i < xml.length; i += step) reader.push(xml.slice(i, i + step));
  reader.end();
  return { reader, messages, tally, list: tally.list() };
}

const mms = `<mms date="1" msg_box="1" address="+910000000009"><parts><part ct="image/jpeg" data="${"QUJD".repeat(5000)}" /><part ct="text/plain" text="&lt;sms address=&quot;X&quot; body=&quot;no&quot; /&gt; hi" /></parts><addrs><addr address="+910000000009" type="137" /></addrs></mms>`;
const tricky = wrap(
  sms("VM-HDFCBK-S", "a > b & c < d \"quoted\" it's /> <sms address=\"FAKE\" body=\"x\" />"),
  mms,
  `<sms address='AD-QUOTES' date='5' type='1' body='He said "hi" &#10;line two &#55357;&#56832; &#x20B9;5' />`,
  sms("JD-SBIINB", "OTP is 1234"),
);
const whole = read(tricky);
same("messages in the tricky file", whole.messages.length, 3);
same("text survives escaping", whole.messages[0].body, "a > b & c < d \"quoted\" it's /> <sms address=\"FAKE\" body=\"x\" />");
same("single quotes, line breaks, emoji", whole.messages[1].body, "He said \"hi\" \nline two 😀 ₹5");
same("picture messages counted", whole.reader.unread, 1);
same("end of file seen", [whole.reader.closed, whole.reader.damaged, whole.reader.problem()], [true, 0, ""]);
for (const step of [1, 2, 3, 7, 64, 1000]) {
  const r = read(tricky, step);
  same(`same result in pieces of ${step}`, [r.messages, r.reader.unread, r.reader.closed, r.reader.damaged], [whole.messages, 1, true, 0]);
}

const full = wrap(sms("VM-HDFCBK", "OTP is 1234"), sms("JD-SBIINB", "OTP is 5678"));
const cut = read(full.slice(0, full.indexOf("5678")));
same("a cut-off file is noticed", [cut.messages.length, cut.reader.closed, cut.reader.damaged], [1, false, 1]);
const broken = read(wrap(`<sms address="BAD" body="never closed />`, sms("JD-SBIINB", "OTP is 5678"), sms("VM-HDFCBK", "OTP is 1234")));
same("a damaged message is counted", broken.reader.damaged >= 1, true);
same("messages after a damaged one are still read", broken.messages.some((m) => m.address === "VM-HDFCBK"), true);

const wrong = (s) => read(s).reader.problem();
same("zip", /zip/.test(wrong("PK\u0003\u0004abc")), true);
same("calls backup", /calls/.test(wrong("<?xml version='1.0'?><calls count='1'><call number='1'/></calls>")), true);
same("empty backup", /no text messages/.test(wrong("<?xml version='1.0'?><smses count='0'></smses>")), true);
same("some other file", /isn’t a backup/.test(wrong("hello")), true);
same("empty file", /isn’t a backup/.test(wrong("")), true);

// ---- Building the list
const L = read(wrap(
  sms("VM-HDFCBK-S", "OTP is 1234", { date: 1760000000000 }), sms("AD-HDFCBA-T", "Rs 5 debited from a/c XX1234", { date: 1750000000000 }),
  sms("VK-ABCDEF", "123456 is your Swiggy OTP"), sms("VK-GHIJKL", "Rs 90 credited to a/c XX1"), sms("VK-MNOPQR-G", "Your application was received"),
  sms("VK-TWOTWO", "OTP is 445566 for Swiggy order on Zomato"), sms("AD-BIGSAL-P", "Flat 50% off"), sms("VK-SHPSHP", "Your order has shipped"),
  sms("+910000000001", "Dinner?"), sms("+910000000002", "OTP is 5555", { type: 2 }), sms("00000000002", "your code is 5555"),
  sms("+14155550100", "Your Telegram code is 55443"), sms("+910000000003", "OTP is 9090", { name: "Asha" }),
  sms("VK-OLDONE", "OTP is 7777", { date: 1600000000000 }), sms("VM-DRAFTS", "OTP is 1", { type: 3 }),
)).list;
const find = (list, name) => list.find((i) => i.name === name);
same("one bank, two codes, one line", find(L.update, "HDFC Bank").codes, ["HDFCBA", "HDFCBK"]);
same("bank counts", [find(L.update, "HDFC Bank").kinds.login, find(L.update, "HDFC Bank").kinds.account, find(L.update, "HDFC Bank").sure], [1, 1, true]);
same("newest date kept", find(L.update, "HDFC Bank").last, 1760000000000);
same("a name from the text is only a guess", [find(L.update, "Swiggy").guess, find(L.update, "Swiggy").sure], [true, false]);
same("unknown sender with money texts goes under banks", find(L.update, "GHIJKL").group, "money");
same("government suffix", find(L.maybe, "MNOPQR").group, "government");
same("two companies named: show the code instead", !!find([...L.update, ...L.maybe], "TWOTWO"), true);
same("adverts kept apart", L.adverts.map((i) => i.name), ["BIGSAL"]);
same("orders are only a maybe", !!find(L.maybe, "SHPSHP"), true);
same("a code from an unknown foreign number is listed", !!find(L.update, "Telegram"), true);
same("people are left out: friend, someone you texted, saved contact", L.people, 3);
same("old sender marked", find(L.update, "OLDONE").old, true);
same("recent sender not marked", find(L.update, "HDFC Bank").old, false);
same("drafts ignored", [...L.update, ...L.maybe].some((i) => i.name === "DRAFTS"), false);
same("digits hidden in samples", /\d{2,}/.test(L.update.map((i) => i.sample).join(" ")), false);
same("banks come first", L.update[0].group, "money");

const N = read(wrap(
  sms("VK-UNKBNK", "OTP is 123456 for txn of INR 999.00 at Amazon on your bank card ending 4321."), sms("VK-UNKBNK", "Rs 90 debited from a/c XX1 to shop@paytm"),
  sms("VK-QRXYZW", "Rs 10 spent on your card XX22 at SWIGGY. - Federal Bank"), sms("VK-AMZXYZ", "Paytm: Rs 5 paid to Demo Shop"),
  sms("VM-AMAZON", "Your order has been shipped."), sms("VK-DELHIV", "Your parcel is out for delivery"), sms("VK-DELHIV", "Rs 500 paid for your parcel"),
  sms("VM-IRCTCI", "PNR:9988776655, TRN:12801"), sms("VK-UIDAID", "Your request is under process"), sms("VM-AIRTEL", "Network work tonight in your area"),
)).list;
same("a shop named in a bank's payment text is not the sender", [find(N.update, "UNKBNK")?.guess, find(N.update, "UNKBNK")?.group], [false, "money"]);
same("signed at the end", find(N.update, "Federal Bank")?.guess, true);
same("named at the start", find(N.update, "Paytm")?.guess, true);
same("a known shop with only orders is on the list", !!find(N.update, "Amazon") && !!find(N.update, "IRCTC"), true);
same("couriers are only a maybe", !!find(N.maybe, "Delhivery"), true);
same("government with no account wording is on the list", !!find(N.update, "Aadhaar (UIDAI)"), true);
same("a phone network's general notice is only a maybe", !!find(N.maybe, "Airtel"), true);

const G = read(wrap(
  sms("57575022", "Amazon: Your code is 292717."), sms("57575022", "Your Apple ID Code is: 254608."), sms("50250111", "Your Apple ID Code is: 461645."),
)).list;
same("a number shared by two companies gives two lines", G.update.map((i) => [i.name, i.codes]).sort(), [["Amazon", ["57575022"]], ["Apple", ["50250111", "57575022"]]]);

const FITS = {
  "TWCOFE|9922 is the OTP to verify your number with Third Wave Coffee. Do not share.": "Third Wave Coffee",
  "RAGVIM|1234 is the OTP to verify your signup on RagVim People.": "RagVim",
  "LICOUS|Thank you for choosing Licious. Your order is on the way.": "Licious",
  "UNKBNK|OTP is 1234 for txn at Under Kitchen Books": "",
  "OFFERS|Offers for you. Order today": "",
  "DEMOBK|Rs 5 spent at Decathlon": "",
  "AWFISS|1234 is your code for AWFIS.- AWFIS": "AWFIS",
  "MERUCB|Go to example.com/MERUCB now": "",
};
for (const [k, want] of Object.entries(FITS)) { const [code, body] = k.split("|"); same(`name for ${code}`, nameFittingCode(code, body), want); }
same("the code says who it is for", codeFor("Your OpenAI verification code is: 123456"), "OpenAI");
same("a greeting is not a name", codeFor("Dear Customer: your login code is 1234"), "");

const twice = read(wrap(sms("VM-HDFCBK", "OTP is 1234"), sms("VM-HDFCBK", "OTP is 1234")));
same("the same message twice counts once", find(twice.list.update, "HDFC Bank").kinds.login, 1);

const sims = read(wrap(sms("VM-HDFCBK", "OTP is 1234", { sim: 1 }), sms("VM-SBIINB", "OTP is 1234", { sim: 2 }), sms("VM-HDFCBK", "OTP is 9999", { sim: 2 }))).tally;
same("one SIM", sims.list("1").update.map((i) => i.name), ["HDFC Bank"]);
same("other SIM", sims.list("2").update.length, 2);
same("all SIMs add up", find(sims.list().update, "HDFC Bank").kinds.login, 2);

// ---- Spreadsheet file
const csv = toCsv([{ key: "k", name: '=HYPERLINK("x")', group: "other", sure: false, guess: false, codes: ["+0000000001"], kinds: { login: 1, account: 0 }, last: 0 }], new Set(["k"]));
same("formulas are disarmed", csv.includes(`"'=HYPERLINK(""x"")"`) && csv.includes(`"'+0000000001"`) && csv.includes('"yes"'), true);

// ---- The sender list itself
const codes = SENDERS.flatMap(([, , c]) => c.split(" "));
same("no code belongs to two companies", new Set(codes).size, codes.length);
same("every group is known", SENDERS.every(([, g]) => g in GROUPS) && NAMES_IN_TEXT.every(([, g]) => g in GROUPS), true);

// ---- The made-up backup
const S = read(sampleBackup()).list;
same("sample: places to update", S.update.length, 10);

// ---- Size: 100,000 messages with pictures between them
{
  const row = (i) => sms(`VM-S${String(i % 900).padStart(5, "0")}`, `${100000 + i} is your OTP. ${"padding ".repeat(12)}`, { date: 1.7e12 + i }) + (i % 100 ? "" : mms);
  const tally = new Tally(), reader = new BackupReader((m) => tally.add(m));
  const t0 = performance.now();
  let piece = "<smses>", size = 0;
  for (let i = 0; i < 100000; i++) {
    piece += row(i);
    if (piece.length > 65536) { size += piece.length; reader.push(piece); piece = ""; }
  }
  reader.push(piece + "</smses>"); reader.end();
  const n = tally.list().update.length, ms = Math.round(performance.now() - t0);
  same("big backup read in full", [reader.texts, reader.unread, n], [100000, 1000, 900]);
  same(`big backup is quick (${ms} ms for ${Math.round(size / 1e6)} MB)`, ms < 15000, true);
  document.body.dataset.big = `${ms} ms, ${Math.round(size / 1e6)} MB`;
}

document.getElementById("summary").textContent = failures.length ? `${failures.length} of ${checks} checks failed` : `All ${checks} checks passed`;
document.getElementById("out").append(...failures.map((f) => Object.assign(document.createElement("li"), { textContent: f })));
