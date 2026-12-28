const $ = (id) => document.getElementById(id);
const M = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
let days = {},
  col = null;
const pad = (n) => String(n).padStart(2, "0");
let picked = false;
function today() {
  const t = new Date(),
    d = `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
  return d < "2027-01-01" ? "2027-01-01" : d > "2036-12-31" ? "2036-12-31" : d;
}
$("date").value = today();
M.forEach((m, i) => $("month").add(new Option(m, i)));
for (let y = 2027; y <= 2036; y++) $("year").add(new Option(y, y));
function show(date) {
  $("year").value = date.slice(0, 4);
  $("month").value = +date.slice(5, 7) - 1;
}
show($("date").value);
const cells = [];
for (let n = 1; n <= 365; n++) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = n;
  b.onclick = () => {
    $("num").value = n;
    say(`₹${n} selected. Press Save.`);
    $("f").scrollIntoView({ block: "center" });
  };
  $("grid").append(b);
  cells.push(b);
}
function say(s, bad) {
  $("msg").textContent = s;
  $("msg").className = bad ? "bad" : "";
}
function dateOf(n, y) {
  return Object.keys(days).find((d) => d.startsWith(y) && days[d] === n);
}
const nice = (d) => `${+d.slice(8)} ${M[+d.slice(5, 7) - 1]}`;
function render() {
  const y = $("year").value,
    v = Object.keys(days)
      .filter((d) => d.startsWith(y))
      .map((d) => days[d]),
    sum = v.reduce((a, b) => a + b, 0);
  $("total").textContent = "₹" + sum.toLocaleString("en-IN");
  $("sub").textContent =
    `${v.length} of 365 days · ₹${(66795 - sum).toLocaleString("en-IN")} to go`;
  $("bar").value = sum;
  const used = new Set(v);
  cells.forEach((b, i) => {
    const u = used.has(i + 1);
    b.disabled = u;
    b.className = u ? "done" : "";
    b.title = u ? "Saved on " + nice(dateOf(i + 1, y)) : "";
  });
  const m = +$("month").value,
    c = $("cal");
  c.textContent = "";
  const add = (cls, text, amt) => {
    const d = document.createElement("div");
    d.className = cls;
    d.textContent = text;
    if (amt) {
      const b = document.createElement("b");
      b.textContent = "₹" + amt;
      d.append(b);
    }
    c.append(d);
  };
  ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].forEach((d) => add("h", d));
  for (let i = new Date(+y, m, 1).getDay(); i > 0; i--) add("x", "");
  for (let d = 1, L = new Date(+y, m + 1, 0).getDate(); d <= L; d++)
    add("", d, days[`${y}-${pad(m + 1)}-${pad(d)}`]);
  $("del").hidden = !days[$("date").value];
}
function load(k) {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch {
    return {};
  }
}
function keep() {
  try {
    localStorage.setItem("s365", JSON.stringify(days));
    localStorage.setItem("s365p", JSON.stringify(pending));
  } catch {}
}
let pending = load("s365p");
async function sync(date) {
  if (!col || !(date in pending)) return;
  const n = pending[date];
  try {
    n ? await col.doc(date).set({ n }) : await col.doc(date).delete();
    if (pending[date] === n) {
      delete pending[date];
      keep();
    }
  } catch {
    say("Saved on this device. It has not reached your account yet.", true);
  }
}
function write(date, n) {
  if (n) days[date] = n;
  else delete days[date];
  pending[date] = n;
  keep();
  render();
  say(n ? `Saved ₹${n} for ${nice(date)}.` : `Removed ${nice(date)}.`);
  sync(date);
}
function add() {
  const date = $("date").value,
    raw = $("num").value,
    n = Number(raw),
    used = dateOf(n, date.slice(0, 4));
  if (!date) return say("Choose a date.", true);
  if (n < 1 || n > 365) return say("Type a whole number from 1 to 365.", true);
  if (days[date])
    return say(
      `${nice(date)} already has ₹${days[date]}. Remove it first to change it.`,
      true,
    );
  if (used)
    return say(`₹${n} was already used on ${nice(used)}. Pick another number.`, true);
  show(date);
  $("num").value = "";
  write(date, n);
}
$("num").oninput = () => {
  $("num").value = $("num").value.replace(/\D/g, "");
};
$("num").onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    add();
  }
};
$("save").onclick = add;
$("f").onsubmit = (e) => e.preventDefault();
$("del").onclick = () => write($("date").value, 0);
$("date").onchange = () => {
  picked = !!$("date").value && $("date").value !== today();
  if ($("date").value) show($("date").value);
  render();
};
function refresh() {
  if (picked || $("date").value === today()) return;
  $("date").value = today();
  show(today());
  render();
}
document.addEventListener("visibilitychange", refresh);
setInterval(refresh, 30000);
$("month").onchange = render;
$("year").onchange = () => {
  const y = $("year").value,
    t = today();
  $("date").value = t.startsWith(y) ? t : y + "-01-01";
  picked = $("date").value !== t;
  show($("date").value);
  render();
};
const tell = (s) => ($("bmsg").textContent = s);
$("backup").onclick = async () => {
  const n = Object.keys(days).length;
  if (!n) return tell("Nothing to back up yet.");
  const c = $("code");
  c.value = JSON.stringify(days);
  try {
    await navigator.clipboard.writeText(c.value);
    tell(`Copied ${n} days. Paste it somewhere safe.`);
  } catch {
    c.select();
    tell(
      document.execCommand("copy")
        ? `Copied ${n} days. Paste it somewhere safe.`
        : "Press and hold the code, then choose Select all and Copy.",
    );
  }
};
$("restore").onclick = () => {
  let data;
  try {
    data = JSON.parse($("code").value.trim());
  } catch {}
  if (!data || typeof data !== "object" || Array.isArray(data))
    return tell(
      "That is not a complete backup code. Paste the whole code and try again.",
    );
  let added = 0,
    skipped = 0;
  for (const [d, n] of Object.entries(data)) {
    if (days[d] === n) continue;
    const real =
      /^20(2[7-9]|3[0-6])-\d\d-\d\d$/.test(d) &&
      new Date(d + "T00:00:00Z").toJSON()?.startsWith(d);
    if (
      !real ||
      !Number.isInteger(n) ||
      n < 1 ||
      n > 365 ||
      days[d] ||
      dateOf(n, d.slice(0, 4))
    ) {
      skipped++;
      continue;
    }
    write(d, n);
    added++;
  }
  tell(
    `Restored ${added} days.` +
      (skipped
        ? ` Skipped ${skipped} that clash with current entries or are invalid.`
        : ""),
  );
};
days = load("s365");
say("Ready. Enter the amount you saved.");
render();
