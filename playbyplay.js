// Full play-by-play for a game, shared by every sport page.
// A page calls PBP.block(game, summary) while drawing its game panel and sets PBP.redraw to its panel
// redraw function. The page names its sport on the script tag: data-kind="football|hockey|basketball".
(() => {
  const KIND = (document.currentScript && document.currentScript.dataset.kind) || "basketball";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const views = {};   // per game: { open, period, scoring }

  // every play in order, with the drive it belongs to (football only)
  function collect(sum) {
    if (!sum) return null;
    if (sum.drives) {
      const drives = [...(sum.drives.previous || []), ...(sum.drives.current ? [sum.drives.current] : [])].filter((d) => d && d.plays && d.plays.length);
      if (drives.length) return { drives, plays: drives.flatMap((d) => d.plays.map((p) => ({ p, d }))) };
    }
    if (Array.isArray(sum.plays) && sum.plays.length) return { drives: null, plays: sum.plays.map((p) => ({ p, d: null })) };
    return null;
  }
  const num = (p) => (p.period && Number(p.period.number)) || 1;
  function label(p) {
    const n = num(p), dv = (p.period && p.period.displayValue) || "";
    if (/shootout/i.test(dv)) return "SO";
    if (/\bOT\b|overtime/i.test(dv)) { const m = dv.match(/(\d)\s*OT/i); return m ? m[1] + "OT" : "OT"; }
    if (/quarter/i.test(dv)) return "Q" + n;
    if (/half/i.test(dv)) return n + "H";
    if (KIND === "hockey") return n <= 3 ? "P" + n : n === 4 ? "OT" : "SO";
    if (KIND === "football") return n <= 4 ? "Q" + n : n === 5 ? "OT" : (n - 4) + "OT";
    return n <= 4 ? "Q" + n : n === 5 ? "OT" : (n - 4) + "OT";
  }
  function teamOf(g, p, d) {
    const id = String((d && d.team && d.team.id) || (p.team && p.team.id) || (p.start && p.start.team && p.start.team.id) || "");
    const abbr = (d && d.team && d.team.abbreviation) || "";
    return [g.away, g.home].find((t) => t.id === id) || [g.away, g.home].find((t) => abbr && t.abbr === abbr) || null;
  }

  function plays(g, sum, v) {
    const head = `<div class="sh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg><span>Play-by-play</span></div>`;
    if (sum === null) return head + `<div class="sub">Loading plays\u2026</div>`;
    const data = collect(sum);
    if (!data) return sum === false ? "" : head + `<div class="sub">Play-by-play isn't available for this game yet.</div>`;
    const periods = [...new Set(data.plays.map(({ p }) => num(p)))].sort((a, b) => a - b);
    const names = Object.fromEntries(data.plays.map(({ p }) => [num(p), label(p)]));
    if (v.period !== 0 && !periods.includes(v.period)) v.period = g.state === "in" ? periods[periods.length - 1] : periods[0];
    const total = data.plays.length;
    if (!v.open) return head + `<button class="pb-open" data-pbp="open" data-g="${esc(g.id)}">Show all ${total} plays</button>`;

    const tabs = `<div class="pb-tabs">${periods.map((n) => `<button data-pbp="period" data-g="${esc(g.id)}" data-v="${n}" class="${v.period === n ? "on" : ""}">${esc(names[n])}</button>`).join("")}<button data-pbp="period" data-g="${esc(g.id)}" data-v="0" class="${v.period === 0 ? "on" : ""}">All</button></div>`;
    const opts = `<div class="pb-opts"><label><input type="checkbox" data-pbp="scoring" data-g="${esc(g.id)}"${v.scoring ? " checked" : ""}> Scoring plays only</label><button data-pbp="close" data-g="${esc(g.id)}">Hide</button></div>`;
    const keep = ({ p }) => (v.period === 0 || num(p) === v.period) && (!v.scoring || p.scoringPlay);
    let html = "", lastDrive = null, lastPeriod = null;
    for (const item of data.plays.filter(keep)) {
      const { p, d } = item;
      const t = teamOf(g, p, d);
      const color = t ? t.color : "#778";
      if (v.period === 0 && num(p) !== lastPeriod) { html += `<div class="pb-per">${esc(names[num(p)])}</div>`; lastPeriod = num(p); lastDrive = null; }
      if (d && d !== lastDrive) {
        html += `<div class="pb-d" style="--c:${color}"><b>${esc(t ? t.abbr : (d.team && d.team.abbreviation) || "")}</b><span>${esc(d.displayResult || d.result || "")}</span><em>${esc(d.description || "")}</em></div>`;
        lastDrive = d;
      }
      const dd = d && p.start && p.start.downDistanceText ? `<small>${esc(p.start.downDistanceText)}</small>` : "";
      const score = p.scoringPlay && p.awayScore != null ? `<strong>${esc(g.away.abbr)} ${esc(p.awayScore)} \u2013 ${esc(p.homeScore)} ${esc(g.home.abbr)}</strong>` : "";
      const chip = !d && t ? `<i class="pb-tm" style="--c:${color}">${esc(t.abbr)}</i>` : "";
      html += `<div class="pb-p${p.scoringPlay ? " pbs" : ""}" style="--c:${color}"><span class="pb-c">${esc((p.clock && p.clock.displayValue) || "")}</span><div class="pb-x">${chip}<span>${dd}${esc(p.text || (p.type && p.type.text) || "")}</span>${score}</div></div>`;
    }
    if (!html) html = `<div class="sub">${v.scoring ? "No scoring plays in this period." : "No plays in this period."}</div>`;
    return head + `<div class="pb">${tabs}${opts}<div class="pb-list">${html}</div></div>`;
  }

  // highlight clips that ESPN attaches to the game: a thumbnail list, tap to play right in the panel
  const clock = (n) => { n = Number(n) || 0; return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0"); };
  const srcOf = (c) => { const s = c.links && c.links.source; return (s && ((s.HD && s.HD.href) || s.href)) || ""; };
  function highlights(g, sum, v) {
    const clips = ((sum && sum.videos) || []).filter((c) => c && c.headline && (srcOf(c) || (c.links && c.links.web))).slice();
    if (!clips.length) return "";
    // full-game recaps first, then ESPN's order
    clips.sort((a, b) => (/highlights|recap/i.test(b.headline) ? 1 : 0) - (/highlights|recap/i.test(a.headline) ? 1 : 0));
    const shown = v.hlAll ? clips : clips.slice(0, 4);
    const head = `<div class="sh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3l14 9-14 9z"/></svg><span>Highlights</span><em>${clips.length}</em></div>`;
    const rows = shown.map((c) => {
      const src = srcOf(c), id = String(c.id);
      if (src && v.playing === id) return `<div class="hl on"><video src="${esc(src)}" poster="${esc(c.thumbnail || "")}" controls autoplay playsinline preload="auto"></video><div class="hl-t"><b>${esc(c.headline)}</b></div></div>`;
      const web = c.links && c.links.web && c.links.web.href;
      const tag = src ? `button data-pbp="play" data-g="${esc(g.id)}" data-v="${esc(id)}"` : `a href="${esc(web || "#")}" target="_blank" rel="noopener"`;
      const end = src ? "button" : "a";
      return `<${tag} class="hl"><span class="hl-i">${c.thumbnail ? `<img src="${esc(c.thumbnail)}" alt="" loading="lazy">` : ""}<i>\u25B6</i><u>${clock(c.duration)}</u></span><span class="hl-t"><b>${esc(c.headline)}</b></span></${end}>`;
    }).join("");
    const more = !v.hlAll && clips.length > 4 ? `<button class="pb-open" data-pbp="hlmore" data-g="${esc(g.id)}">Show all ${clips.length} clips</button>` : "";
    return head + `<div class="hl-list">${rows}</div>` + more;
  }

  function block(g, sum) {
    if (g.state === "pre") return "";
    const v = views[g.id] || (views[g.id] = { open: false, period: null, scoring: false });
    return highlights(g, sum, v) + plays(g, sum, v);
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pbp]"); if (!b || b.type === "checkbox") return;
    const v = views[b.dataset.g]; if (!v) return;
    const a = b.dataset.pbp;
    if (a === "open") v.open = true; else if (a === "close") v.open = false; else if (a === "period") v.period = Number(b.dataset.v);
    else if (a === "play") v.playing = b.dataset.v; else if (a === "hlmore") v.hlAll = true;
    if (window.PBP && PBP.redraw) PBP.redraw();
  });
  document.addEventListener("change", (e) => {
    const b = e.target.closest && e.target.closest("[data-pbp=scoring]"); if (!b) return;
    const v = views[b.dataset.g]; if (!v) return;
    v.scoring = b.checked;
    if (window.PBP && PBP.redraw) PBP.redraw();
  });
  window.PBP = { block, redraw: null };
})();
