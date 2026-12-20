// Player stat and bio page, shared by every sport page.
// Any element with data-pid="(ESPN athlete id)" opens it. The page names its sport on the script tag,
// for example data-sport="football/nfl".
(function () {
  "use strict";
  const SPORT = (document.currentScript && document.currentScript.dataset.sport) || "football/nfl";
  const BASES = ["https://site.web.api.espn.com/apis/common/v3/sports/", "https://site.api.espn.com/apis/common/v3/sports/"];
  const cache = {};            // id -> { at, bio, ov, log }
  let token = 0, shown = null, pushed = false;

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hex = (c) => (c && /^[0-9a-f]{6}$/i.test(c) ? "#" + c : null);

  async function get(path) {
    let last;
    for (const base of BASES) {
      try {
        // give up on a slow answer so the page never sits on "Loading" for good
        const ctl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctl && setTimeout(() => ctl.abort(), 15000);
        const res = await fetch(base + SPORT + "/athletes/" + path, ctl ? { signal: ctl.signal } : undefined).finally(() => clearTimeout(timer));
        if (res.ok) return await res.json();
        last = new Error("HTTP " + res.status);
      } catch (e) { last = e; }
    }
    throw last;
  }
  async function load(id) {
    const c = cache[id];
    if (c && Date.now() - c.at < 10 * 60e3) return c;
    const enc = encodeURIComponent(id);
    const [bio, ov, log] = await Promise.all([get(enc), get(enc + "/overview").catch(() => null), get(enc + "/gamelog").catch(() => null)]);
    return (cache[id] = { at: Date.now(), bio, ov, log });
  }

  // ---------- building the page ----------
  function initials(n) { return String(n || "").replace(/[^A-Za-z. ]/g, "").split(/[ .]+/).filter(Boolean).slice(-2).map((x) => x[0]).join("").toUpperCase(); }
  function hero(a, hint) {
    const name = a.displayName || a.fullName || hint.name || "";
    const team = a.team || {};
    const logo = team.logo || (team.logos && team.logos[0] && team.logos[0].href) || "";
    const img = (a.headshot && a.headshot.href) || hint.img || "";
    const bits = [a.displayJersey || (a.jersey ? "#" + a.jersey : ""), a.position && (a.position.displayName || a.position.name)].filter(Boolean).join(" \u00B7 ");
    const inj = (a.injuries || [])[0];
    const injTxt = inj && [inj.status || (inj.type && inj.type.description), inj.details && inj.details.type].filter(Boolean).join(": ");
    return `<div class="pp-hero"><div class="pp-av">${img ? `<img src="${esc(img)}" alt="">` : esc(initials(name))}</div>
      <div style="min-width:0"><h2>${esc(name)}</h2>
        <div class="pp-team">${logo ? `<img src="${esc(logo)}" alt="">` : ""}<span>${esc([team.displayName || team.name, bits].filter(Boolean).join(" \u00B7 "))}</span></div>
        ${injTxt ? `<span class="pp-inj">${esc(injTxt)}</span>` : ""}</div></div>`;
  }
  function born(a) {
    let d = "";
    if (a.dateOfBirth) {
      const t = new Date(a.dateOfBirth);
      if (!isNaN(t)) d = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(t);
    }
    if (!d) d = a.displayDOB || "";
    return [d, a.displayBirthPlace || (a.birthPlace && [a.birthPlace.city, a.birthPlace.state || a.birthPlace.country].filter(Boolean).join(", "))].filter(Boolean).join(" \u00B7 ");
  }
  function bio(a) {
    const facts = [
      ["Age", a.age],
      ["Height", a.displayHeight],
      ["Weight", a.displayWeight],
      ["Born", born(a)],
      [a.hand && /hockey/.test(SPORT) ? "Shoots" : "Hand", a.hand && (a.hand.displayValue || a.hand.abbreviation)],
      ["College", (a.college && (a.college.name || a.college.shortName)) || ""],
      [/college/.test(SPORT) ? "Class" : "Experience", a.displayExperience || (a.experience && a.experience.years != null ? a.experience.years + " yrs" : "")],
      ["Draft", a.displayDraft || ""],
      ["Status", a.status && a.status.name && !/^active$/i.test(a.status.name) ? a.status.name : ""],
    ].filter(([, v]) => v != null && v !== "");
    if (!facts.length) return "";
    return `<h3>Bio</h3><div class="pp-bio">${facts.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join("")}</div>`;
  }
  function highlights(a) {
    const s = a.statsSummary; const list = (s && s.statistics) || [];
    if (!list.length) return "";
    const title = (s.displayName || "This season").replace(/^./, (c) => c.toUpperCase());
    return `<h3>${esc(title)}</h3><div class="pp-hl">${list.map((x) =>
      `<div><b>${esc(x.displayValue)}</b><small>${esc(x.displayName || x.shortDisplayName || x.abbreviation)}</small>${x.rankDisplayValue ? `<em>${esc(x.rankDisplayValue)}</em>` : ""}</div>`).join("")}</div>`;
  }
  // a row of category names over the stat columns, when the columns come from more than one (passing + rushing...)
  function groupRow(cats, n, lead) {
    const c = (cats || []).filter((x) => x && x.count);
    if (c.length < 2 || c.reduce((s, x) => s + x.count, 0) !== n) return "";
    return `<tr class="grp"><th class="l"></th>${lead ? `<th colspan="${lead}"></th>` : ""}${c.map((x) => `<th colspan="${x.count}">${esc(x.displayName || x.name)}</th>`).join("")}</tr>`;
  }
  function seasonTable(ov) {
    const raw = ov && ov.statistics;
    const blocks = Array.isArray(raw) ? raw : raw ? [raw] : [];
    let html = "";
    for (const st of blocks) {
      const labels = st.labels || [];
      const rows = (st.splits || []).filter((s) => s.stats && s.stats.length && !/project/i.test(s.displayName || ""));
      if (!labels.length || !rows.length) continue;
      const tips = st.displayNames || [];
      html += `<h3>${esc(st.displayName || "Stats")}</h3><div class="pp-wrap"><table class="pp-t"><thead>${groupRow(st.categories, labels.length, 0)}
        <tr><th class="l"></th>${labels.map((l, i) => `<th title="${esc(tips[i] || "")}">${esc(l)}</th>`).join("")}</tr></thead>
        <tbody>${rows.map((r) => `<tr><td class="l">${esc(r.displayName)}</td>${labels.map((_, i) => `<td>${esc(r.stats[i] ?? "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    }
    return html;
  }
  // recent games, newest first
  function gameLog(log, teamId) {
    if (!log) return "";
    const labels = log.labels || [];
    const meta = log.events || {};
    const rows = [], seen = new Set();
    const take = (e) => { const id = String(e.eventId || e.id || ""); if (!id || seen.has(id) || !e.stats) return; seen.add(id); rows.push({ id, stats: e.stats, m: meta[id] || {} }); };
    for (const t of log.seasonTypes || []) for (const c of t.categories || []) if (!c.type || c.type === "event") for (const e of c.events || []) take(e);
    for (const c of log.categories || []) for (const e of c.events || []) take(e);
    if (!rows.length || !labels.length) return "";
    rows.sort((a, b) => new Date(b.m.gameDate || 0) - new Date(a.m.gameDate || 0));
    const day = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const tips = log.displayNames || [];
    const body = rows.slice(0, 10).map(({ stats, m }) => {
      const opp = m.opponent || {};
      const mine = String((m.team && m.team.id) || teamId || "");
      const home = mine && String(m.homeTeamId) === mine;
      const own = home ? m.homeTeamScore : m.awayTeamScore, oth = home ? m.awayTeamScore : m.homeTeamScore;
      const score = own != null && oth != null && own !== "" ? `${own}-${oth}` : m.score || "";
      const res = m.gameResult || "";
      const d = m.gameDate ? new Date(m.gameDate) : null;
      return `<tr><td class="l">${esc(m.atVs || "")}${opp.logo ? `<img src="${esc(opp.logo)}" alt="">` : " "}${esc(opp.abbreviation || opp.displayName || "")}<small>${d && !isNaN(d) ? esc(day.format(d)) : ""}</small></td>
        <td class="r"><span class="${res === "W" ? "w" : res === "L" ? "lo" : ""}">${esc(res)}</span> ${esc(score)}</td>${labels.map((_, i) => `<td>${esc(stats[i] ?? "")}</td>`).join("")}</tr>`;
    }).join("");
    return `<h3>Recent games</h3><div class="pp-wrap"><table class="pp-t"><thead>${groupRow(log.categories, labels.length, 1)}
      <tr><th class="l">Game</th><th style="text-align:left">Result</th>${labels.map((l, i) => `<th title="${esc(tips[i] || "")}">${esc(l)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  // ---------- open / close ----------
  // a fresh element each time, so iPhone Safari never shows a stale or blank page
  // (a closed page is taken out entirely, so nothing invisible is left lying over the scores to catch taps)
  function freshSheet(isOpen) {
    document.querySelectorAll(".pp").forEach((x) => x.remove());
    const el = document.createElement("div");
    el.id = "pp"; el.className = isOpen ? "pp open" : "pp"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    document.body.appendChild(el);
    return el;
  }
  function paint(el, html, hint) {
    el.innerHTML = `<div class="pp-in"><button class="pp-back" type="button">\u2039 ${esc(hint.back || "Back")}</button>${html}</div>`;
    el.querySelector(".pp-back").onclick = close;
  }
  async function open(id, hint) {
    hint = hint || {};
    const my = ++token;
    shown = id;
    const el = freshSheet(false);
    paint(el, `<div class="pp-hero" style="--tc:var(--accent)"><div class="pp-av">${hint.img ? `<img src="${esc(hint.img)}" alt="">` : esc(initials(hint.name))}</div><div><h2>${esc(hint.name || "")}</h2></div></div><div class="pp-load">Loading player\u2026</div>`, hint);
    void el.offsetHeight;
    el.classList.add("open");
    if (!pushed) { try { history.pushState({ pp: id }, ""); pushed = true; } catch (_) {} }
    try {
      const d = await load(id);
      if (my !== token || shown !== id) return;
      const a = (d.bio && d.bio.athlete) || {};
      const tc = hex(a.team && a.team.color) || hint.color || "var(--accent)";
      const html = hero(a, hint) + highlights(a) + bio(a) + seasonTable(d.ov) + gameLog(d.log, a.team && a.team.id);
      const fresh = freshSheet(true);
      paint(fresh, html || `<div class="pp-note">No details for this player yet.</div>`, hint);
      fresh.style.setProperty("--tc", tc);
      fresh.querySelector(".pp-hero").style.setProperty("--tc", tc);
      if (!d.ov && !d.log) fresh.querySelector(".pp-in").insertAdjacentHTML("beforeend", `<div class="pp-note">Season stats and the game log aren't available right now.</div>`);
    } catch (err) {
      if (my !== token) return;
      const fresh = freshSheet(true);
      paint(fresh, `<div class="pp-note">Couldn't load this player right now. Check your connection and try again.<br><small>(${esc(err && err.name === "AbortError" ? "timed out" : (err && err.message) || "unknown error")})</small></div><button class="pp-back pp-retry" type="button">Try again</button>`, hint);
      fresh.querySelector(".pp-retry").onclick = () => open(id, hint);
    }
  }
  function hide() {
    token++; shown = null;
    document.querySelectorAll(".pp").forEach((el) => {
      el.classList.remove("open");
      el.style.pointerEvents = "none";
      setTimeout(() => { if (!el.classList.contains("open")) el.remove(); }, 300);   // after the slide-down
    });
  }
  function close() {
    if (pushed) { pushed = false; history.back(); }   // the popstate below hides it
    hide();
  }
  window.addEventListener("popstate", () => { if (shown) { pushed = false; hide(); } });

  // capture phase, so tapping a name doesn't also open the game behind it
  window.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest("[data-pid]");
    if (!t || !t.dataset.pid) return;
    e.preventDefault(); e.stopPropagation();
    const nameEl = t.querySelector("strong") || t.querySelector("b") || t.querySelector("span");
    const img = t.querySelector("img");
    const panel = t.closest("aside, #detail");
    open(t.dataset.pid, { name: nameEl ? nameEl.textContent.trim() : "", img: img ? img.src : "", back: panel ? "Game" : "Back" });
  }, true);
  // iPhone Safari only turns a tap into a click on things that look clickable to it: a listener on the
  // window alone doesn't count, so every player name also gets its own (empty) tap handler
  const noop = () => {};
  const mark = (n) => {
    if (n.nodeType !== 1) return;
    if (n.matches("[data-pid]")) n.onclick = noop;
    n.querySelectorAll("[data-pid]").forEach((x) => { if (!x.onclick) x.onclick = noop; });
  };
  mark(document.body);
  new MutationObserver((list) => { for (const m of list) m.addedNodes.forEach(mark); }).observe(document.body, { childList: true, subtree: true });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && shown) { e.stopImmediatePropagation(); close(); }
  }, true);

  window.openPlayer = open;
})();
