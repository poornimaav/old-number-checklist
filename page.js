"use strict";

const $ = (id) => document.getElementById(id);
const MEMORY = "old-number-checklist";
const count = (n, one, many) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const dayText = (ms) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

let tally = null;
let list = null;
let sim = null;
let notes = [];
let done = new Set();
let remember = false;
let ownTicks = null; // your ticks, kept aside while the made-up list is open
let run = 0; // so an older, slower read can't replace a newer one

// Text always goes in as text, never as HTML, because messages can contain anything.
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in node) node[k] = v; else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c !== null && c !== ""));
  return node;
}

function loadTicks() {
  try {
    const saved = JSON.parse(localStorage.getItem(MEMORY));
    if (Array.isArray(saved)) { done = new Set(saved); remember = true; }
  } catch { /* storage is blocked or empty: ticks last until the page is closed */ }
}

function saveTicks() {
  try {
    if (remember) localStorage.setItem(MEMORY, JSON.stringify([...(ownTicks ?? done)]));
    else localStorage.removeItem(MEMORY);
    return true;
  } catch { return false; }
}

async function readFiles(files, madeUp = false) {
  const mine = ++run;
  const result = new Tally();
  const problems = [];
  const total = files.reduce((n, f) => n + f.size, 0);
  let before = 0;
  $("results").hidden = true;
  $("start").hidden = false;
  $("again").hidden = true;
  for (const file of files) {
    const reader = new BackupReader((m) => result.add(m));
    const label = files.length > 1 ? `${file.name}: ` : "";
    try {
      const stream = file.stream().pipeThrough(new TextDecoderStream()).getReader();
      let size = 0;
      for (;;) {
        const { value, done: finished } = await stream.read();
        if (mine !== run) { stream.cancel(); return; }
        if (finished) break;
        reader.push(value);
        size += value.length;
        const percent = Math.min(99, Math.floor(((before + size) / total) * 100));
        $("status").textContent = `Reading your messages… ${percent}%`;
      }
      reader.end();
    } catch {
      problems.push(label + "The file couldn’t be read. If it’s in cloud storage, download it first.");
      continue;
    } finally {
      before += file.size;
    }
    const problem = reader.problem();
    if (problem) { problems.push(label + problem); continue; }
    if (!reader.closed) problems.push(label + "This backup stops before its end, so some messages are missing. Make a new backup if you can.");
    if (reader.damaged) problems.push(label + `${count(reader.damaged, "message was", "messages were")} damaged and skipped.`);
    if (reader.unread) problems.push(label + `${count(reader.unread, "picture, group or chat message was", "picture, group or chat messages were")} not read. Some companies now send chat messages instead of texts, so check those in your messages app.`);
  }
  if (!result.rows.size) {
    $("status").textContent = "";
    $("status").append(...(problems.length ? problems : ["No received messages were found in this backup."]).map((p) => el("span", { className: "problem" }, p)));
    return;
  }
  if (madeUp) { ownTicks ??= done; done = new Set(); }
  else if (ownTicks) { done = ownTicks; ownTicks = null; }
  tally = result;
  notes = madeUp ? ["These are made-up messages, so you can see how the list works."] : problems;
  sim = null;
  view = "update";
  group = "all";
  query = "";
  hideDone = false;
  $("status").textContent = "";
  render();
  $("results").focus({ preventScroll: true });
  scrollTo(0, 0);
}

// What the list is showing at the moment.
let view = "update";
let group = "all";
let query = "";
let hideDone = false;

const VIEWS = {
  update: ["To update", "These sent you codes, or messages about an account or an order."],
  maybe: ["To check", "Orders, bookings and other messages. Some may have your number on an account, others only used it once."],
  adverts: ["Adverts only", "These only sent you promotions. There’s usually nothing to update."],
};

function reason(item) {
  const k = item.kinds;
  const parts = [];
  if (k.login) parts.push(count(k.login, "login code", "login codes"));
  if (k.account) parts.push(count(k.account, "account message", "account messages"));
  if (k.order && !k.login && !k.account) parts.push(count(k.order, "order or booking", "orders or bookings"));
  if (!parts.length) parts.push(count(item.texts, "message", "messages"));
  return parts.join(", ") + (item.last ? `. Last on ${dayText(item.last)}.` : ".");
}

function card(item) {
  const known = item.sure || item.guess;
  const box = el("input", { type: "checkbox", checked: done.has(item.key), ariaLabel: `${item.name} updated` });
  const letter = known ? [...item.name.replace(/[^\p{L}\p{N}]/gu, "")][0]?.toUpperCase() ?? "?" : "?";
  const extra = [];
  if (item.old) extra.push("Quiet for over two years, so you may not use it any more.");
  if (NETWORKS.has(item.name)) extra.push("If this was the old SIM’s own network, you may have nothing to update.");
  const node = el("li", { className: "item" },
    el("label", {},
      el("span", { className: known ? "badge" : "badge unknown", ariaHidden: "true" }, letter),
      el("span", { className: "who" },
        el("strong", {}, item.name), item.guess ? el("span", { className: "guess" }, " probably") : null,
        el("span", { className: "why" }, [reason(item), ...extra].join(" "))),
      box),
    el("details", { open: !known },
      el("summary", {}, known ? "See a message" : "We couldn’t name this sender. One of its messages:"),
      el("blockquote", {}, item.sample),
      el("p", { className: "codes" }, `From ${item.codes.slice(0, 6).join(", ")}${item.codes.length > 6 ? ` and ${item.codes.length - 6} more` : ""}. Numbers are hidden.`)));
  box.addEventListener("change", () => {
    if (box.checked) done.add(item.key); else done.delete(item.key);
    saveTicks();
    progress();
    if (hideDone) renderList();
  });
  return node;
}

function shown() {
  const words = query.trim().toLowerCase();
  return list[view].filter((i) => (group === "all" || i.group === group) && !(hideDone && done.has(i.key))
    && (!words || `${i.name} ${i.codes.join(" ")}`.toLowerCase().includes(words)));
}

function renderList() {
  const items = shown();
  const nodes = [];
  for (const [id, title] of Object.entries(GROUPS)) {
    const some = items.filter((i) => i.group === id);
    if (some.length) nodes.push(el("h3", {}, title), el("ul", { className: "items" }, ...some.map(card)));
  }
  if (!nodes.length) {
    nodes.push(el("p", { className: "empty" }, !list[view].length ? "Nothing here."
      : query ? `Nothing matches “${query.trim()}”.` : "Everything here is ticked off."));
  }
  $("about").textContent = VIEWS[view][1];
  $("list").replaceChildren(...nodes);
  for (const b of $("views").children) b.setAttribute("aria-pressed", b.dataset.view === view);
}

function renderGroups() {
  const some = Object.keys(GROUPS).filter((g) => list[view].some((i) => i.group === g));
  if (group !== "all" && !some.includes(group)) group = "all";
  $("groups").hidden = some.length < 2;
  $("groups").replaceChildren(...["all", ...some].map((g) =>
    el("option", { value: g, selected: g === group }, g === "all" ? "All types" : GROUPS[g])));
}

function progress() {
  const total = list.update.length;
  const ticked = list.update.filter((i) => done.has(i.key)).length;
  const left = total - ticked;
  $("headline").textContent = !total ? "Nothing to update" : left ? `${count(left, "place", "places")} to update` : "All done";
  $("progress").textContent = !total ? "No login codes or account messages were found."
    : !ticked ? "Tick each one when you’ve changed your number there."
      : left ? `${ticked} of ${total} done.` : "Keep the old SIM a little longer, in case something was missed.";
  $("bar").replaceChildren(...list.update.map((_, i) => el("i", { className: i < ticked ? "on" : "" })));
}

function download() {
  const url = URL.createObjectURL(new Blob([toCsv([...list.update, ...list.maybe], done)], { type: "text/csv" }));
  const link = el("a", { href: url, download: "old-number-checklist.csv" });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function simPicker() {
  const sims = [...tally.sims].sort((a, b) => b[1] - a[1]);
  if (sims.length < 2) return "";
  const select = el("select", { id: "sim" }, el("option", { value: "all" }, "All SIMs"),
    ...sims.map(([id, n], i) => el("option", { value: "s" + i, selected: sim === id },
      `${id ? `SIM with ID ${id}` : "SIM not recorded"} (${count(n, "message", "messages")})`)));
  select.addEventListener("change", () => {
    sim = select.value === "all" ? null : sims[Number(select.value.slice(1))][0];
    render();
    $("sim").focus();
  });
  return el("div", { className: "sims" }, el("label", { htmlFor: "sim" }, "This phone used more than one SIM"), select,
    el("p", { className: "small" }, "The backup doesn’t say which number each SIM had. Pick one and see if the banks look right."));
}

function button(text, className, action) {
  const node = el("button", { type: "button", className }, text);
  node.addEventListener("click", action);
  return node;
}

function render() {
  list = tally.list(sim);
  if (!list[view].length) view = Object.keys(VIEWS).find((v) => list[v].length) ?? "update";
  const keep = el("input", { type: "checkbox", checked: remember });
  const keepNote = el("p", { className: "small" }, "Saves company names and sender codes, not messages.");
  keep.addEventListener("change", () => {
    remember = keep.checked;
    keepNote.textContent = saveTicks() ? "Saves company names and sender codes, not messages." : "This browser doesn’t allow it. Download the list instead.";
  });
  const hide = el("input", { type: "checkbox", checked: hideDone });
  hide.addEventListener("change", () => { hideDone = hide.checked; renderList(); });
  const search = el("input", { type: "search", id: "search", placeholder: "Search", ariaLabel: "Search the list", value: query });
  search.addEventListener("input", () => { query = search.value; renderList(); });
  const type = el("select", { id: "groups", ariaLabel: "Type of service" });
  type.addEventListener("change", () => { group = type.value; renderList(); });
  const views = Object.entries(VIEWS).map(([id, [title]]) => {
    const b = button(`${title} `, "", () => { view = id; renderGroups(); renderList(); });
    b.append(el("span", {}, list[id].length));
    b.dataset.view = id;
    return b;
  });

  $("results").replaceChildren(
    el("div", { className: "score" },
      el("h2", { id: "headline" }), el("p", { id: "progress", role: "status" }), el("div", { id: "bar", ariaHidden: "true" })),
    ...notes.map((n) => el("p", { className: "problem" }, n)),
    simPicker(),
    el("div", { id: "views", className: "views", role: "group", ariaLabel: "Lists" }, ...views),
    el("div", { className: "find" }, search, type, el("label", { className: "check" }, hide, "Hide done")),
    el("p", { id: "about", className: "small" }),
    el("div", { id: "list" }),
    list.people ? el("p", { className: "small" }, `${count(list.people, "ordinary phone number was", "ordinary phone numbers were")} left out. Remember to tell your contacts.`) : "",
    el("div", { className: "after" },
      el("aside", {}, el("h3", {}, "Before the old SIM stops working"),
        el("ul", {},
          el("li", {}, "Keep it active until this list is done. Many services send a code to the old number before they let you change it."),
          el("li", {}, "In WhatsApp, use Settings, Account, Change number. Its texts may be missing here."),
          el("li", {}, "Open each app or website yourself. Don’t use links or phone numbers from old messages."))),
      el("div", { className: "save" }, el("h3", {}, "Keep this list"),
        el("div", { className: "row" }, button("Download", "button", download), button("Print", "link", () => window.print())),
        el("label", { className: "check" }, keep, "Remember my ticks in this browser"), keepNote)),
  );
  $("results").hidden = false;
  $("start").hidden = true;
  $("again").hidden = false;
  renderGroups();
  renderList();
  progress();
}

$("again").addEventListener("click", () => {
  run++; // stops a backup that is still being read
  $("results").hidden = true;
  $("start").hidden = false;
  $("again").hidden = true;
  $("status").textContent = "";
  scrollTo(0, 0);
  $("pick").focus();
});

$("results").tabIndex = -1;
$("pick").addEventListener("change", () => {
  const files = [...$("pick").files];
  $("pick").value = ""; // so choosing the same file again works
  if (files.length) readFiles(files);
});
$("try").addEventListener("click", () => readFiles([new File([sampleBackup()], "sms-sample.xml")], true));
for (const type of ["dragover", "drop"]) {
  document.addEventListener(type, (e) => {
    e.preventDefault();
    if (type === "drop" && e.dataTransfer.files.length) readFiles([...e.dataTransfer.files]);
  });
}
loadTicks();
