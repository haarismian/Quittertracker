(() => {
  "use strict";

  const KEY = "vapefree.v1";
  const $ = (id) => document.getElementById(id);

  // ---------- state ----------
  const blank = () => ({ start: null, costPerWeek: null, slips: [], cravings: [] });

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && typeof s === "object") return Object.assign(blank(), s);
    } catch (_) {}
    return blank();
  }
  let state = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  // Slips that count: on or after the quit date, sorted ascending.
  const slips = () =>
    state.slips
      .filter((s) => s.at >= state.start)
      .sort((a, b) => a.at - b.at);

  function streakStart(now = Date.now()) {
    const past = slips().filter((s) => s.at <= now);
    return past.length ? Math.max(state.start, past[past.length - 1].at) : state.start;
  }

  // ---------- date helpers ----------
  const pad = (n) => String(n).padStart(2, "0");
  const toLocalInput = (ms) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };
  const fromLocalInput = (v) => (v ? new Date(v).getTime() : NaN);
  const dayKey = (ms) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
  const startOfDay = (ms) => {
    const d = new Date(ms);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  };
  const addDays = (ms, n) => {
    const d = new Date(ms);
    d.setDate(d.getDate() + n);
    return d.getTime();
  };
  const fmtDate = (ms, opts = {}) =>
    new Date(ms).toLocaleString(undefined, { month: "short", day: "numeric", ...opts });
  const fmtDateTime = (ms) =>
    new Date(ms).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  function fmtDur(ms) {
    if (ms < 0) ms = 0;
    const d = Math.floor(ms / DAY);
    const h = Math.floor((ms % DAY) / HR);
    const m = Math.floor((ms % HR) / MIN);
    if (d >= 1) return h ? `${d}d ${h}h` : `${d}d`;
    if (h >= 1) return m ? `${h}h ${m}m` : `${h}h`;
    return `${Math.max(m, 1)}m`;
  }
  const fmtMilestone = (t) => {
    if (t < HR) return `${t / MIN} min`;
    if (t < DAY) return `${t / HR} hours`;
    if (t === 365 * DAY) return "1 year";
    if (t === 730 * DAY) return "2 years";
    if (t >= 30 * DAY && t % (30 * DAY) === 0) return `${t / (30 * DAY)} month${t > 30 * DAY ? "s" : ""}`;
    if (t >= 7 * DAY && t % (7 * DAY) === 0) return `${t / (7 * DAY)} week${t > 7 * DAY ? "s" : ""}`;
    return `${t / DAY} day${t > DAY ? "s" : ""}`;
  };
  // Ticking money: enough decimals that the last digit visibly moves every second,
  // with the digits past the cents drawn smaller.
  function moneyTicker(n) {
    const perSec = state.costPerWeek / (7 * DAY / 1000);
    const dec = Math.min(6, Math.max(2, Math.ceil(-Math.log10(perSec))));
    const parts = new Intl.NumberFormat(undefined, {
      style: "currency", currency: guessCurrency(), minimumFractionDigits: dec, maximumFractionDigits: dec,
    }).formatToParts(n);
    return parts.map((p) => p.type === "fraction"
      ? `${esc(p.value.slice(0, 2))}<small class="cents-tail">${esc(p.value.slice(2))}</small>`
      : esc(p.value)).join("");
  }
  function guessCurrency() {
    const loc = (navigator.language || "en-US").toUpperCase();
    if (loc.endsWith("-CA")) return "CAD";
    if (loc.endsWith("-GB")) return "GBP";
    if (loc.endsWith("-AU")) return "AUD";
    if (/-(DE|FR|ES|IT|NL|IE|PT|AT|BE|FI)$/.test(loc)) return "EUR";
    return "USD";
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- stats ----------
  function stats(now = Date.now()) {
    const ss = slips().filter((s) => s.at <= now);
    const slipDays = new Set(ss.map((s) => dayKey(s.at)));
    let total = 0, clean = 0, cleanMs = 0;
    for (let d = startOfDay(state.start); d <= now; d = addDays(d, 1)) {
      total++;
      if (slipDays.has(dayKey(d))) continue;
      clean++;
      // vape-free time actually lived on this day (partial for the quit day and today)
      cleanMs += Math.max(0, Math.min(now, addDays(d, 1)) - Math.max(state.start, d));
    }
    // completed days only for "vape-free days": don't count today until it's over
    const todayClean = !slipDays.has(dayKey(now));
    const cleanDone = clean - (todayClean ? 1 : 0);

    let longest = 0, prev = state.start;
    for (const s of ss) { longest = Math.max(longest, s.at - prev); prev = s.at; }
    longest = Math.max(longest, now - prev);

    // Money accrues continuously over vape-free time; days with a slip earn nothing.
    const saved = state.costPerWeek > 0 ? (state.costPerWeek / (7 * DAY)) * cleanMs : null;
    return { total, clean, cleanDone, longest, slipDays, saved, slipCount: ss.length };
  }

  // ---------- navigation ----------
  let current = "home";
  function go(view) {
    current = view;
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== `view-${view}`));
    document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.go === view));
    window.scrollTo(0, 0);
    render();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t) go(t.dataset.go);
  });

  // ---------- render ----------
  function render() {
    if (!state.start) {
      $("tabs").hidden = true;
      document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== "view-setup"));
      if (!$("setup-start").value) $("setup-start").value = toLocalInput(Date.now());
      return;
    }
    $("tabs").hidden = false;
    document.querySelectorAll(".view").forEach((v) => (v.hidden = v.id !== `view-${current}`));
    if (current === "home") renderHome();
    if (current === "milestones") renderMilestones();
    if (current === "guide") renderGuide();
    if (current === "history") renderHistory();
    if (current === "settings") renderSettings();
  }

  function currentPhase(elapsed) {
    return PHASES.find((p) => elapsed >= p.from && elapsed < p.to) || PHASES[PHASES.length - 1];
  }

  function renderHome() {
    const now = Date.now();
    const st = streakStart(now);
    const el = Math.max(0, now - st);
    const days = Math.floor(el / DAY);
    $("h-days").textContent = days;
    $("h-days-label").textContent = days === 1 ? "day" : "days";
    const h = Math.floor((el % DAY) / HR), m = Math.floor((el % HR) / MIN), s = Math.floor((el % MIN) / 1000);
    $("h-clock").textContent = `${h}h ${m}m ${s}s`;
    const lastSlip = slips().filter((x) => x.at <= now).pop();
    $("h-since").textContent = lastSlip
      ? `since your last slip · ${fmtDateTime(st)}`
      : `since ${fmtDateTime(st)}`;

    const next = MILESTONES.find((x) => x.t > el);
    if (next) {
      const prevT = [...MILESTONES].reverse().find((x) => x.t <= el)?.t || 0;
      $("h-next-title").textContent = `${fmtMilestone(next.t)}: ${next.title}`;
      $("h-next-body").textContent = next.body.split(". ")[0].replace(/\.$/, "") + ".";
      $("h-next-in").textContent = `in ${fmtDur(next.t - el)}`;
      $("h-next-bar").style.width = `${Math.min(100, ((el - prevT) / (next.t - prevT)) * 100)}%`;
    } else {
      $("h-next-title").textContent = "Every milestone reached 🎉";
      $("h-next-body").textContent = "You're a non-vaper. Keep going.";
      $("h-next-in").textContent = "";
      $("h-next-bar").style.width = "100%";
    }

    const ph = currentPhase(el);
    $("h-phase-label").textContent = `Where you are · ${ph.label}`;
    $("h-phase-title").textContent = ph.title;
    $("h-phase-list").innerHTML = ph.hard.slice(0, 2).map((x) => `<li>${esc(x)}</li>`).join("");

    const sx = stats(now);
    $("s-clean").textContent = `${sx.cleanDone}`;
    $("s-longest").textContent = fmtDur(sx.longest);
    $("s-cravings").textContent = state.cravings.length;
    if (sx.saved != null) {
      $("s-money").innerHTML = moneyTicker(sx.saved);
      $("s-money-label").textContent = "money saved";
    } else {
      $("s-money").textContent = `${sx.slipCount}`;
      $("s-money-label").textContent = sx.slipCount === 1 ? "slip logged" : "slips logged";
    }
  }

  function renderMilestones() {
    const now = Date.now();
    const st = streakStart(now);
    const el = now - st;
    let nextShown = false;
    $("m-list").innerHTML = MILESTONES.map((m) => {
      const done = el >= m.t;
      let cls = done ? "done" : "";
      let status;
      if (done) status = `✓ Reached ${fmtDate(st + m.t, { hour: "numeric", minute: "2-digit" })}`;
      else if (!nextShown) { nextShown = true; cls = "next"; status = `In ${fmtDur(m.t - el)} · ${fmtDate(st + m.t)}`; }
      else status = `In ${fmtDur(m.t - el)}`;
      const seen = new Set();
      const src = m.src.filter((k) => { const n = SOURCES[k].name.split(":")[0]; return !seen.has(n) && seen.add(n); })
        .map((k) => `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${esc(SOURCES[k].name.split(":")[0])}</a>`).join(" · ");
      const pct = cls === "next" ? Math.min(100, (el / m.t) * 100) : 0;
      return `<li class="${cls}">
        <div class="tl-dot"></div>
        <div class="tl-body">
          <div class="row between"><b class="tl-when">${fmtMilestone(m.t)}</b><span class="small muted">${status}</span></div>
          <h4>${esc(m.title)}</h4>
          <p class="small">${esc(m.body)}</p>
          ${cls === "next" ? `<div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>` : ""}
          ${src ? `<p class="tiny muted">Source: ${src}</p>` : ""}
        </div>
      </li>`;
    }).join("");
  }

  function renderGuide() {
    const el = Date.now() - streakStart();
    const cur = currentPhase(el);
    $("g-phases").innerHTML = PHASES.map((p) => `
      <details class="card phase-card ${p === cur ? "current" : ""}" ${p === cur ? "open" : ""}>
        <summary>
          <span class="eyebrow">${esc(p.label)}${p === cur ? " · you are here" : ""}</span>
          <h3>${esc(p.title)}</h3>
        </summary>
        <p class="label-hard">What's hard</p>
        <ul class="tight">${p.hard.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p class="label-help">What helps</p>
        <ul class="tight">${p.helps.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </details>`).join("");
    $("g-sources").innerHTML = Object.values(SOURCES)
      .map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join("");
  }

  let calMonth = null; // ms of first day of shown month
  function renderHistory() {
    const now = Date.now();
    if (calMonth == null) { const d = new Date(now); calMonth = new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
    const sx = stats(now);
    const first = new Date(calMonth);
    $("cal-month").textContent = first.toLocaleString(undefined, { month: "long", year: "numeric" });
    const startDay = startOfDay(state.start), today = startOfDay(now);
    const cells = [];
    for (let i = 0; i < first.getDay(); i++) cells.push(`<span></span>`);
    const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    for (let d = 1; d <= daysIn; d++) {
      const ms = new Date(first.getFullYear(), first.getMonth(), d).getTime();
      let cls = "";
      if (ms >= startDay && ms <= today) cls = sx.slipDays.has(dayKey(ms)) ? "slip" : "clean";
      if (ms === today) cls += " today";
      cells.push(`<span class="${cls}">${d}</span>`);
    }
    $("cal-grid").innerHTML = cells.join("");

    const ss = slips().reverse();
    $("slip-list").innerHTML = ss.length
      ? ss.map((s) => `<li>
          <div><b>${fmtDateTime(s.at)}</b>
          <div class="small muted">${esc(s.trigger || "No trigger noted")}${s.note ? " · " + esc(s.note) : ""}</div></div>
          <button class="icon-btn del" data-del="${s.id}" aria-label="Delete slip">✕</button>
        </li>`).join("")
      : `<li class="empty muted">No slips logged. 💚</li>`;

    const counts = {};
    ss.forEach((s) => { if (s.trigger) counts[s.trigger] = (counts[s.trigger] || 0) + 1; });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    $("trig-card").hidden = !entries.length;
    const max = entries.length ? entries[0][1] : 1;
    $("trig-list").innerHTML = entries.map(([k, v]) => `
      <div class="trig"><span>${esc(k)}</span><div class="bar"><div class="bar-fill warn" style="width:${(v / max) * 100}%"></div></div><b>${v}</b></div>`).join("");
  }
  $("cal-prev").onclick = () => { const d = new Date(calMonth); calMonth = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(); renderHistory(); };
  $("cal-next").onclick = () => { const d = new Date(calMonth); calMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(); renderHistory(); };
  $("slip-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-del]");
    if (!b) return;
    if (!confirm("Delete this slip? Your streak will be recalculated.")) return;
    state.slips = state.slips.filter((s) => s.id !== b.dataset.del);
    save(); renderHistory();
    toast("Slip removed");
  });

  function renderSettings() {
    if (document.activeElement?.tagName !== "INPUT") {
      $("set-start").value = toLocalInput(state.start);
      $("set-cost").value = state.costPerWeek ?? "";
    }
  }

  // ---------- setup ----------
  $("setup-go").onclick = () => {
    const start = fromLocalInput($("setup-start").value);
    if (!Number.isFinite(start)) return toast("Pick a date and time");
    if (start > Date.now() + MIN) return toast("Quit time can't be in the future");
    const cost = parseFloat($("setup-cost").value);
    state.start = start;
    state.costPerWeek = cost > 0 ? cost : null;
    save();
    go("home");
  };

  // ---------- settings ----------
  $("set-save").onclick = () => {
    const start = fromLocalInput($("set-start").value);
    if (!Number.isFinite(start)) return toast("Pick a date and time");
    if (start > Date.now() + MIN) return toast("Quit time can't be in the future");
    const cost = parseFloat($("set-cost").value);
    state.start = start;
    state.costPerWeek = cost > 0 ? cost : null;
    save();
    toast("Saved");
  };
  $("set-reset").onclick = () => {
    if (!confirm("Erase your quit date, slips and cravings? This can't be undone.")) return;
    state = blank(); save(); calMonth = null; current = "home"; render();
  };
  $("set-export").onclick = async () => {
    const json = JSON.stringify(state, null, 2);
    const file = new File([json], `vape-free-backup-${dayKey(Date.now())}.json`, { type: "application/json" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Vape Free backup" });
        return;
      }
    } catch (e) { if (e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(json); toast("Backup copied to clipboard"); }
    catch (_) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    }
  };
  $("set-import").onclick = () => $("set-import-file").click();
  $("set-import-file").onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      if (!Number.isFinite(data.start) || !Array.isArray(data.slips)) throw new Error("bad");
      if (!confirm("Replace your current data with this backup?")) return;
      state = Object.assign(blank(), data); save(); toast("Backup restored"); render();
    } catch (_) { toast("That file isn't a Vape Free backup"); }
    e.target.value = "";
  };

  // ---------- slip ----------
  let chosenTrigger = null;
  $("slip-triggers").innerHTML = TRIGGERS.map((t) => `<button type="button" class="chip" data-t="${esc(t)}">${esc(t)}</button>`).join("");
  $("slip-triggers").onclick = (e) => {
    const c = e.target.closest(".chip");
    if (!c) return;
    chosenTrigger = chosenTrigger === c.dataset.t ? null : c.dataset.t;
    document.querySelectorAll("#slip-triggers .chip").forEach((x) => x.classList.toggle("on", x.dataset.t === chosenTrigger));
  };
  $("btn-slip").onclick = () => {
    chosenTrigger = null;
    document.querySelectorAll("#slip-triggers .chip").forEach((x) => x.classList.remove("on"));
    $("slip-at").value = toLocalInput(Date.now());
    $("slip-note").value = "";
    $("slip-sheet").hidden = false;
  };
  $("slip-cancel").onclick = () => ($("slip-sheet").hidden = true);
  $("slip-save").onclick = () => {
    const at = fromLocalInput($("slip-at").value);
    if (!Number.isFinite(at)) return toast("Pick when it happened");
    if (at > Date.now() + MIN) return toast("That's in the future");
    if (at < state.start) return toast("That's before your quit date");
    const before = Date.now() - streakStart();
    state.slips.push({ id: Math.random().toString(36).slice(2, 10), at, trigger: chosenTrigger, note: $("slip-note").value.trim() });
    save();
    $("slip-sheet").hidden = true;
    const sx = stats();
    showMsg("A slip isn't a relapse", `
      <p>You were vape-free for <b>${fmtDur(before)}</b>, and that still counts. Your body has been recovering the whole time, and you've had <b>${sx.cleanDone}</b> vape-free ${sx.cleanDone === 1 ? "day" : "days"} since you started.</p>
      <p>Right now:</p>
      <ul class="tight">
        <li>Get rid of what you vaped from.</li>
        <li>${chosenTrigger ? `Next time <b>${esc(chosenTrigger.toLowerCase())}</b> hits, what will you do instead?` : "Think about what triggered it and plan a different response."}</li>
        <li>Your new streak has already started.</li>
      </ul>`);
    render();
  };

  // ---------- craving ----------
  let craveTimer = null, craveEnd = 0, breathTimer = null;
  const CRAVE_MS = 5 * MIN;
  const tips = [
    "Cravings usually pass in 3–5 minutes.",
    "Drink a glass of water slowly.",
    "Get up and move. Change rooms or step outside.",
    "Text someone. Tell them you're riding out a craving.",
    "This feeling is your brain healing, not a need.",
    "You've beaten every craving so far that you didn't give in to.",
  ];
  function breathCycle() {
    // NHS 4-5-6 breathing: in 4s, hold 5s, out 6s
    const b = $("breath"), t = $("breath-text");
    const steps = [["Breathe in", "in", 4000], ["Hold", "hold", 5000], ["Breathe out", "out", 6000]];
    let i = 0;
    const step = () => {
      const [label, cls, ms] = steps[i % 3];
      t.textContent = label;
      b.className = `breath ${cls}`;
      b.style.transitionDuration = `${ms}ms`;
      i++;
      breathTimer = setTimeout(step, ms);
    };
    step();
  }
  $("btn-craving").onclick = () => {
    craveEnd = Date.now() + CRAVE_MS;
    $("craving").hidden = false;
    let tipI = 0;
    $("crave-tip").textContent = tips[0];
    const tick = () => {
      const left = Math.max(0, craveEnd - Date.now());
      $("crave-timer").textContent = `${Math.floor(left / MIN)}:${pad(Math.floor((left % MIN) / 1000))}`;
      const ti = Math.min(tips.length - 1, Math.floor((CRAVE_MS - left) / 45000));
      if (ti !== tipI) { tipI = ti; $("crave-tip").textContent = tips[ti]; }
      if (left === 0) { $("crave-timer").textContent = "Done"; $("crave-tip").textContent = "Still here? Run it again, or go for a walk."; clearInterval(craveTimer); }
    };
    tick();
    craveTimer = setInterval(tick, 250);
    breathCycle();
  };
  function closeCraving() {
    clearInterval(craveTimer); clearTimeout(breathTimer);
    $("craving").hidden = true;
  }
  $("crave-close").onclick = closeCraving;
  $("crave-done").onclick = () => {
    state.cravings.push(Date.now()); save();
    closeCraving();
    render();
    toast(`Craving beaten 💪 That's ${state.cravings.length}.`);
  };

  // ---------- ui bits ----------
  function showMsg(title, html) {
    $("msg-title").textContent = title;
    $("msg-body").innerHTML = html;
    $("msg").hidden = false;
  }
  $("msg-ok").onclick = () => ($("msg").hidden = true);
  let toastT;
  function toast(text) {
    const t = $("toast");
    t.textContent = text; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2400);
  }
  document.querySelectorAll(".sheet-backdrop").forEach((b) =>
    b.addEventListener("click", (e) => { if (e.target === b) b.hidden = true; }));

  // Live clock on the home screen; refresh other views once a minute.
  setInterval(() => { if (state.start && current === "home") renderHome(); }, 1000);
  setInterval(() => { if (state.start && current === "milestones") render(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) render(); });

  render();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
