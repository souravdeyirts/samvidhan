/* Governments since 1947: timeline, Union governments, people, States, "on a date".
   Data: data/govt.js (window.COI_GOVT). Views are registered with app.js through window.COI_ROUTES. */
(function () {
  "use strict";
  const G = window.COI_GOVT;
  if (!G) return;
  const U = G.union, STATES = G.states, P = G.parties, PEOPLE = G.people;
  const MS = U.ministries;
  const msById = new Map(MS.map(m => [m.id, m]));
  const stById = new Map(STATES.map(s => [s.id, s]));
  const TODAY = (t => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`)(new Date()); // local date

  // ------------------------------------------------------------ dates
  const d0 = s => s ? (s.length === 7 ? s + "-01" : s.length === 4 ? s + "-01-01" : s) : TODAY;
  const toT = s => Date.parse(d0(s) + "T00:00:00Z");
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  function fmtD(s) {
    if (!s) return "present";
    const [y, m, d] = s.split("-");
    return (d ? +d + " " : "") + (m ? MON[+m - 1] + " " : "") + y;
  }
  function dur(a, b) {
    const days = Math.round((toT(b) - toT(a)) / 864e5);
    if (days < 60) return days + " day" + (days === 1 ? "" : "s");
    const mo = Math.round(days / 30.44), y = Math.floor(mo / 12), r = mo % 12;
    return (y ? y + " yr" + (y > 1 ? "s" : "") : "") + (r ? (y ? " " : "") + r + " mo" : "");
  }
  const yearOf = s => +d0(s).slice(0, 4) + (toT(s) - Date.parse(d0(s).slice(0, 4) + "-01-01T00:00:00Z")) / 31557600000;
  const on = (r, iso) => d0(r.from) <= iso && (!r.to || iso <= d0(r.to));
  const atDate = (list, iso) => (list || []).filter(r => on(r, iso)).sort((a, b) => d0(b.from).localeCompare(d0(a.from)))[0] || null;

  // ------------------------------------------------------------ people, parties
  const pp = id => P[id] || { n: id || "Unknown", s: (id || "?").toUpperCase(), c: "#9aa0b4" };
  const who = pid => PEOPLE[pid] || { n: pid };
  const offices = new Map(); // pid -> [{what, href, from, to, party}]
  const addOff = (pid, o) => { if (!pid) return; if (!offices.has(pid)) offices.set(pid, []); offices.get(pid).push(o); };
  (U.governorsGeneral || []).forEach(r => addOff(r.p, { what: "Governor-General of India", from: r.from, to: r.to, acting: r.acting }));
  (U.presidents || []).forEach(r => addOff(r.p, { what: "President of India", from: r.from, to: r.to, acting: r.acting }));
  (U.vicePresidents || []).forEach(r => addOff(r.p, { what: "Vice President of India", from: r.from, to: r.to, acting: r.acting }));
  (U.deputyPMs || []).forEach(r => addOff(r.p, { what: "Deputy Prime Minister", from: r.from, to: r.to }));
  MS.forEach(m => {
    addOff(m.pm, { what: "Prime Minister", href: "#/govt/ministry/" + m.id, sub: m.name, from: m.from, to: m.to, party: m.party, acting: m.acting });
    (m.cabinet || []).forEach(c => addOff(c.p, { what: "Union Minister: " + c.ports.join(", "), href: "#/govt/ministry/" + m.id, sub: m.name, from: c.from || m.from, to: c.to || m.to, party: c.party }));
  });
  (U.lokSabhas || []).forEach(l => (l.speakers || []).forEach(s => addOff(s.p, { what: "Speaker of the Lok Sabha", from: s.from, to: s.to })));
  STATES.forEach(s => {
    (s.cms || []).forEach(c => addOff(c.p, { what: "Chief Minister of " + (c.unit || s.name), href: "#/govt/state/" + s.id, from: c.from, to: c.to, party: c.party, acting: c.acting }));
    (s.governors || []).forEach(g => addOff(g.p, { what: (g.title || "Governor") + " of " + (g.unit || s.name), href: "#/govt/state/" + s.id, from: g.from, to: g.to, acting: g.acting }));
  });
  offices.forEach(l => l.sort((a, b) => d0(a.from).localeCompare(d0(b.from))));
  const prBy = new Map();
  (U.presidentsRule || []).forEach(r => { if (!prBy.has(r.state)) prBy.set(r.state, []); prBy.get(r.state).push(r); });

  // search entries (picked up by app.js)
  window.COI_SEARCH_EXTRA = [].concat(
    MS.map(m => ({ type: "Government · " + d0(m.from).slice(0, 4), title: m.name, sub: `${who(m.pm).n}, ${fmtD(m.from)} – ${fmtD(m.to)}`, href: "#/govt/ministry/" + m.id, ttl: (m.name + " " + who(m.pm).n).toLowerCase(), text: (m.formed + " " + (m.events || []).join(" ")).toLowerCase() })),
    STATES.map(s => ({ type: "State · governments", title: s.name + ": Chief Ministers and Governors", sub: s.formedText || "", href: "#/govt/state/" + s.id, ttl: (s.name + " " + s.id.replace(/-/g, " ") + " chief minister governor").toLowerCase(), text: "" })),
    [...offices.keys()].map(pid => { const l = offices.get(pid); return { type: "Office holder", title: who(pid).n, sub: [...new Set(l.map(o => o.what.replace(/: .*/, "")))].slice(0, 3).join(" · "), href: "#/govt/person/" + pid, ttl: who(pid).n.toLowerCase(), text: l.map(o => o.what).join(" ").toLowerCase(), low: true }; })
  );

  // ------------------------------------------------------------ small renderers
  let A; // app helpers, set per call
  const e = s => A.esc(s);
  const chip = id => { const x = pp(id); return `<span class="pchip" style="--pc:${x.c}" title="${e(x.n)}">${e(x.s)}</span>`; };
  const plink = pid => pid ? `<a href="#/govt/person/${encodeURIComponent(pid)}">${e(who(pid).n)}</a>` : "";
  const range = (a, b) => `${fmtD(a)} – ${fmtD(b)}`;
  const srcCard = list => (list || []).length ? `<div class="card"><h3>Sources</h3><ul>${list.filter(s => /^https?:/.test(s.u)).map(s => `<li><a href="${e(s.u)}" target="_blank" rel="noopener noreferrer">${e(s.t || s.u)}</a></li>`).join("")}</ul></div>` : "";
  const crumbs = (...xs) => `<div class="crumbs"><a href="#/">Home</a><span class="sep">/</span>${xs.map((x, i) => i < xs.length - 1 ? `<a href="${x[1]}">${e(x[0])}</a>` : e(x[0])).join('<span class="sep">/</span>')}</div>`;
  const EMERG = { from: "1975-06-25", to: "1977-03-21" };

  // seat bar for an election
  function seatBar(el) {
    if (!el || !(el.results || []).length) return "";
    const tot = el.seats || el.results.reduce((a, r) => a + r.seats, 0);
    const shown = el.results.reduce((a, r) => a + r.seats, 0), rest = Math.max(0, tot - shown);
    return `<div class="gv-seats" role="img" aria-label="Seats won in the ${e(el.name)}">
      ${el.results.map(r => `<span style="--pc:${pp(r.party).c};flex:${r.seats}" title="${e(pp(r.party).n)}: ${r.seats}"></span>`).join("")}${rest ? `<span class="rest" style="flex:${rest}" title="Others: ${rest}"></span>` : ""}
      <i style="left:${(Math.floor(tot / 2) + 1) / tot * 100}%" title="Majority: ${Math.floor(tot / 2) + 1}"></i></div>
      <div class="gv-seatkey">${el.results.map(r => `<span>${chip(r.party)} ${r.seats}</span>`).join("")}${rest ? `<span class="muted">Others ${rest}</span>` : ""} <span class="muted">· majority ${Math.floor(tot / 2) + 1} of ${tot}</span></div>`;
  }
  const electionFor = m => (U.elections || []).filter(x => d0(x.to || x.from) <= d0(m.from)).slice(-1)[0];

  // ------------------------------------------------------------ the timeline (SVG)
  const T0 = 1947.5, T1 = yearOf(TODAY) + 0.4;
  let ppy = 0; // pixels per year, set from container width
  function timeline(opts) {
    const W = Math.round((T1 - T0) * ppy), x = y => Math.round((y - T0) * ppy);
    const rows = [];
    const lane = (label, items, kind) => rows.push({ label, items, kind });
    lane("President", (U.governorsGeneral || []).map(r => ({ r, t: "Governor-General " + who(r.p).n, c: "var(--gv-gg)", lab: who(r.p).n.split(" ").slice(-1)[0], href: "#/govt/person/" + r.p }))
      .concat((U.presidents || []).map((r, i) => ({ r, t: "President " + who(r.p).n + (r.acting ? " (acting)" : ""), c: i % 2 ? "var(--gv-p1)" : "var(--gv-p2)", lab: who(r.p).n.split(" ").slice(-1)[0], href: "#/govt/person/" + r.p }))));
    lane("Prime Minister", MS.map(m => ({ r: m, t: `${who(m.pm).n}: ${m.name} (${pp(m.party).n}${(m.partners || []).length ? " + partners" : ""})`, c: pp(m.party).c, lab: who(m.pm).n.split(" ").slice(-1)[0], href: "#/govt/ministry/" + m.id, coal: (m.partners || []).length })));
    lane("Lok Sabha", (U.lokSabhas || []).map((l, i) => ({ r: l, t: `${A.ordinal(l.n)} Lok Sabha`, c: i % 2 ? "var(--gv-p1)" : "var(--gv-p2)", lab: String(l.n) })));
    const sRows = opts.states ? STATES.filter(s => (s.cms || []).length).map(s => ({ label: s.name, href: "#/govt/state/" + s.id, items: (s.cms || []).map(c => ({ r: c, t: `${s.name}: ${who(c.p).n} (${pp(c.party).n})${c.unit ? " — " + c.unit : ""}`, c: pp(c.party).c, href: "#/govt/person/" + c.p }))
      .concat((prBy.get(s.id) || []).map(r => ({ r, t: `${s.name}: President's Rule${r.reason ? " — " + r.reason : ""}`, pr: true, href: "#/govt/state/" + s.id }))) })) : [];
    const H = 18, GAP = 6, AX = 26;
    const top = AX, laneH = rows.length * (H + GAP) + 18, sTop = top + laneH + (sRows.length ? 22 : 0);
    const total = sTop + sRows.length * (H - 4 + 3) + AX;
    const seg = (it, y, h) => {
      const a = x(yearOf(it.r.from)), b = Math.max(a + 2, x(yearOf(it.r.to || TODAY)));
      const fill = it.pr ? "url(#gvHatch)" : it.c;
      const lab = it.lab && b - a > Math.max(26, it.lab.length * 6.4) ? `<text x="${a + 4}" y="${y + h / 2 + 4}" class="gv-tl-lab">${e(it.lab)}</text>` : "";
      const body = `<rect x="${a}" y="${y}" width="${b - a}" height="${h}" rx="2" fill="${fill}"${it.coal ? ' class="coal"' : ""}><title>${e(it.t)}\n${range(it.r.from, it.r.to)}</title></rect>${lab}`;
      return it.href ? `<a href="${it.href}">${body}</a>` : body;
    };
    let svg = `<defs><pattern id="gvHatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--surface-2)"/><line x1="0" y1="0" x2="0" y2="5" stroke="var(--muted)" stroke-width="2"/></pattern></defs>`;
    // decade grid + axis
    for (let yr = 1950; yr <= T1; yr += (ppy >= 40 ? 1 : ppy >= 18 ? 5 : 10)) {
      const xx = x(yr), major = yr % 10 === 0;
      svg += `<line x1="${xx}" y1="${AX - 6}" x2="${xx}" y2="${total - AX + 6}" class="gv-grid${major ? " major" : ""}"/><text x="${xx}" y="${AX - 10}" class="gv-ax" text-anchor="middle">${yr}</text><text x="${xx}" y="${total - 6}" class="gv-ax" text-anchor="middle">${yr}</text>`;
    }
    svg += `<rect x="${x(yearOf(EMERG.from))}" y="${AX - 4}" width="${x(yearOf(EMERG.to)) - x(yearOf(EMERG.from))}" height="${total - 2 * AX + 8}" class="gv-emerg"><title>National Emergency, 25 Jun 1975 – 21 Mar 1977</title></rect>`;
    rows.forEach((r, i) => { const y = top + i * (H + GAP); r.items.forEach(it => { svg += seg(it, y, H); }); });
    // elections and events markers
    const ey = top + rows.length * (H + GAP) + 2;
    (U.elections || []).forEach(el => { const xx = x(yearOf(el.to || el.from)); svg += `<g class="gv-mk"><path d="M${xx - 5} ${ey + 10} L${xx} ${ey} L${xx + 5} ${ey + 10} Z" fill="var(--accent)"/><title>${e(el.name)}</title></g>`; });
    (U.events || []).forEach(ev => { const xx = x(yearOf(ev.date)); svg += `<a href="#/govt/date?d=${ev.date}"><circle cx="${xx}" cy="${ey + 5}" r="3.2" class="gv-ev"><title>${fmtD(ev.date)}: ${e(ev.title)}</title></circle></a>`; });
    sRows.forEach((r, i) => { const y = sTop + i * (H - 1); r.items.forEach(it => { svg += seg(it, y, H - 4); }); });
    svg += `<line id="gvCursor" x1="-10" x2="-10" y1="${AX - 6}" y2="${total - AX + 6}" class="gv-cursor"/>`;
    const labels = rows.map((r, i) => `<div style="top:${top + i * (H + GAP)}px;height:${H}px">${e(r.label)}</div>`).join("")
      + `<div class="gv-tl-mk" style="top:${ey - 2}px">Elections ▲ · events ●</div>`
      + (sRows.length ? `<div class="gv-tl-sh" style="top:${sTop - 20}px">Chief Ministers</div>` : "")
      + sRows.map((r, i) => `<div class="st" style="top:${sTop + i * (H - 1)}px;height:${H - 4}px"><a href="${r.href}">${e(r.label)}</a></div>`).join("");
    return `<div class="gv-tl" style="height:${total}px"><div class="gv-tl-labels">${labels}</div>
      <div class="gv-tl-scroll" id="gvScroll"><svg width="${W}" height="${total}" viewBox="0 0 ${W} ${total}" id="gvSvg" role="group" aria-label="Timeline of offices since 1947">${svg}</svg><div class="gv-tip" id="gvTip" hidden></div></div></div>`;
  }
  function bindTimeline(root, redraw) {
    const sc = root.querySelector("#gvScroll"), svg = root.querySelector("#gvSvg"), tip = root.querySelector("#gvTip"), cur = root.querySelector("#gvCursor");
    if (!svg) return;
    const dateAt = ev => {
      const r = svg.getBoundingClientRect(), yr = T0 + (ev.clientX - r.left) / ppy;
      const y = Math.floor(yr), dt = new Date(Date.UTC(y, 0, 1) + (yr - y) * 31557600000);
      return dt.toISOString().slice(0, 10);
    };
    svg.addEventListener("mousemove", ev => {
      const iso = dateAt(ev), r = svg.getBoundingClientRect(), xx = ev.clientX - r.left;
      cur.setAttribute("x1", xx); cur.setAttribute("x2", xx);
      tip.hidden = false; tip.textContent = fmtD(iso) + " · click for this date";
      tip.style.left = Math.min(xx + 10, svg.width.baseVal.value - 160) + "px"; tip.style.top = "2px";
    });
    svg.addEventListener("mouseleave", () => { tip.hidden = true; cur.setAttribute("x1", -10); cur.setAttribute("x2", -10); });
    svg.addEventListener("click", ev => { if (ev.target.closest("a")) return; location.hash = "#/govt/date?d=" + dateAt(ev); });
    root.querySelectorAll("[data-zoom]").forEach(b => !b.dataset.bound && (b.dataset.bound = 1) && b.addEventListener("click", () => {
      const mid = (sc.scrollLeft + sc.clientWidth / 2) / ppy;
      ppy = Math.max(fitPpy(sc), Math.min(160, b.dataset.zoom === "in" ? ppy * 1.6 : b.dataset.zoom === "out" ? ppy / 1.6 : fitPpy(sc)));
      redraw();
      const sc2 = root.querySelector("#gvScroll"); sc2.scrollLeft = mid * ppy - sc2.clientWidth / 2;
    }));
  }
  const labelW = () => matchMedia("(max-width: 760px)").matches ? 96 : 150;
  const fitPpy = sc => Math.max(6, (sc.clientWidth - 4) / (T1 - T0));

  // ------------------------------------------------------------ views
  function viewOverview(params) {
    const prNow = new Set((U.presidentsRule || []).filter(r => on(r, TODAY)).map(r => r.state));
    const pres = atDate(U.presidents, TODAY), pm = atDate(MS, TODAY);
    const parties = [...new Set(MS.map(m => m.party).concat(STATES.flatMap(s => (s.cms || []).map(c => c.party))))]
      .map(id => ({ id, n: MS.filter(m => m.party === id).length * 10 + STATES.reduce((a, s) => a + (s.cms || []).filter(c => c.party === id).length, 0) }))
      .sort((a, b) => b.n - a.n).slice(0, 16);
    A.render(`
      ${crumbs(["Governments"])}
      <h1>Governments since 1947</h1>
      <p class="lede">Who has governed India and its States since independence: every Union government with its Cabinet, every general election, every President and Chief Minister, and each period of President's Rule. Click anywhere on the timeline to see who held office on that day.</p>
      <form class="gv-date card" id="gvDateForm">
        <label for="gvDate"><b>On a date</b> <span class="muted small">see the President, Prime Minister, Cabinet and every State's government</span></label>
        <div class="hr-row"><input type="date" id="gvDate" min="1947-08-15" max="${TODAY}" value="1975-06-25"><button type="submit">Show</button></div>
        <div class="gv-quick">${[["1947-08-15", "Independence"], ["1950-01-26", "Republic Day 1950"], ["1975-06-25", "Emergency declared"], ["1977-03-24", "First non-Congress government"], ["1991-06-21", "1991"], ["2004-05-22", "2004"], ["2014-05-26", "2014"], [TODAY, "Today"]]
          .map(([d, l]) => `<a class="startchip" href="#/govt/date?d=${d}">${e(l)}</a>`).join("")}</div>
      </form>
      <div class="card gv-tl-card">
        <div class="gv-tl-head"><h2>Timeline</h2><span class="gv-zoom"><button data-zoom="out" aria-label="Zoom out">−</button><button data-zoom="fit">Fit</button><button data-zoom="in" aria-label="Zoom in">+</button></span></div>
        <div id="gvTlBox"></div>
        <div class="gv-legend">${parties.map(x => `<span>${chip(x.id)} ${e(pp(x.id).n)}</span>`).join("")}<span><span class="pchip pr">PR</span> President's Rule</span><span><span class="pchip emerg"> </span> Emergency 1975–77</span></div>
      </div>
      <h2 class="og-h">Union governments</h2>
      <div class="gv-mlist">${MS.slice().reverse().map(m => `<a class="gv-mrow" href="#/govt/ministry/${m.id}" style="--pc:${pp(m.party).c}">
        <span class="gv-my">${d0(m.from).slice(0, 4)}</span><span class="gv-mm"><b>${e(who(m.pm).n)}</b> <span class="muted">· ${e(m.name)}</span><span class="small muted">${range(m.from, m.to)} · ${dur(m.from, m.to)}${m.kind ? " · " + e(m.kind) : ""}</span></span>
        <span class="gv-mp">${chip(m.party)}${(m.partners || []).length ? `<span class="small muted">+${m.partners.length}</span>` : ""}</span></a>`).join("")}</div>
      <h2 class="og-h">General elections</h2>
      <div class="gv-elist">${(U.elections || []).slice().reverse().map(el => `<div class="gv-erow"><div class="gv-eh"><b>${e(el.name)}</b> <span class="small muted">${el.turnout ? `turnout ${el.turnout}%` : ""}</span></div>${seatBar(el)}${el.note ? `<div class="small muted">${e(el.note)}</div>` : ""}</div>`).join("")}</div>
      <h2 class="og-h">States and Union territories</h2>
      <div class="gv-tiles">${STATES.map(s => { const c = atDate(s.cms, TODAY), pr = prNow.has(s.id); return `<a class="gv-tile" href="#/govt/state/${s.id}" style="--pc:${pr ? "var(--muted)" : c ? pp(c.party).c : "var(--line)"}"><b>${e(s.name)}</b><span>${pr ? "President's Rule" : c ? e(who(c.p).n) + " " + chip(c.party) : (s.type === "ut" ? "Union territory" : "")}</span></a>`; }).join("")}</div>
      <div class="gv-two">
        <section><h2 class="og-h">Presidents</h2><ol class="gv-ol">${(U.presidents || []).filter(r => !r.acting).map(r => `<li>${plink(r.p)} <span class="small muted">${range(r.from, r.to)}</span></li>`).join("")}</ol></section>
        <section><h2 class="og-h">Vice Presidents</h2><ol class="gv-ol">${(U.vicePresidents || []).filter(r => !r.acting).map(r => `<li>${plink(r.p)} <span class="small muted">${range(r.from, r.to)}</span></li>`).join("")}</ol></section>
      </div>
      <p class="small muted" style="margin-top:18px;max-width:80ch">Compiled for this site from official records (Lok Sabha Secretariat, Election Commission, Rashtrapati Bhavan, State governments) and Wikidata, checked ${e(G.checked || "")}. Cabinets list Cabinet-rank ministers only. Party labels follow the party a person represented at the time.</p>`, "govt");
    const box = A.$("#gvTlBox");
    const draw = () => { box.innerHTML = timeline({ states: true }); bindTimeline(A.view, draw); };
    ppy = Math.max(6, (box.clientWidth - labelW() - 4) / (T1 - T0));
    draw();
    A.$("#gvScroll").scrollLeft = 1e6; // start at the present on narrow screens
    A.$("#gvDateForm").addEventListener("submit", ev => { ev.preventDefault(); const v = A.$("#gvDate").value; if (v) location.hash = "#/govt/date?d=" + v; });
  }

  // a State's name as it was on a date (renamings; earlier units are handled through `unit`)
  const OLD_NAMES = { kerala: [["2026-08-25", "Kerala"]], odisha: [["2011-11-01", "Orissa"]], uttarakhand: [["2007-01-01", "Uttaranchal"]], karnataka: [["1973-11-01", "Mysore"]], "tamil-nadu": [["1969-01-14", "Madras"]] };
  const nameAt = (s, iso) => { const o = (OLD_NAMES[s.id] || []).find(([d]) => iso < d); return o ? o[1] : s.name; };
  const PORT_ORDER = ["Home Affairs", "Finance", "Defence", "External Affairs"];
  // portfolios held on a given day: drops "X (to 5 February 1973)" after that date, "Y (from 2 January 1975)" before it
  const isoOf = t => { const v = Date.parse(t + " UTC"); return isNaN(v) ? null : new Date(v).toISOString().slice(0, 10); };
  function portsOn(ports, iso) {
    return (ports || []).filter(p => {
      const m = p.match(/\(([^)]*)\)\s*$/); if (!m) return true;
      const segs = m[1].split(/\s+and\s+/).map(x => x.match(/^(to|from|until)\s+(.+)$/)).filter(Boolean);
      if (!segs.length) return true;
      return segs.some(([, k, d]) => { const x = isoOf(d); return !x || (k === "from" ? iso >= x : iso <= x); });
    }).map(p => p.replace(/\s*\((?:to|from|until) [^)]*\)\s*$/, ""));
  }
  const portRank = c => { const i = PORT_ORDER.findIndex(p => (c.ports || []).some(x => x.startsWith(p))); return i < 0 ? 9 : i; };
  function viewMinistry(id) {
    const m = msById.get(id);
    if (!m) return A.notFound();
    const i = MS.indexOf(m), prev = MS[i - 1], next = MS[i + 1];
    const el = electionFor(m);
    const inRange = s => s && d0(m.from) <= s && s <= d0(m.to);
    const amIso = am => { const t = Date.parse(am.date); return isNaN(t) ? String(am.year) + "-06-30" : new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
    const ams = A.AMENDS.filter(am => inRange(amIso(am)));
    const cs = A.CASES.filter(c => inRange(String(c.year) + "-07-01"));
    const keyLaws = A.LKEY.filter(k => inRange(String(k.year) + "-07-01"));
    const pres = (U.presidents || []).filter(r => d0(r.from) <= d0(m.to) && (!r.to || d0(r.to) >= d0(m.from)) && !r.acting);
    const cab = (m.cabinet || []).slice().sort((a, b) => (b.p === m.pm) - (a.p === m.pm) || portRank(a) - portRank(b) || who(a.p).n.localeCompare(who(b.p).n));
    const partial = c => (c.from && c.from !== m.from) || (c.to && c.to !== m.to);
    A.render(`
      ${crumbs(["Governments", "#/govt"], [m.name])}
      <div class="rc-k" style="margin-bottom:4px">Union government · ${range(m.from, m.to)}</div>
      <h1>${e(m.name)}</h1>
      <div class="article-layout">
        <div class="prose">
          <dl class="kv card" style="box-shadow:none">
            <dt>Prime Minister</dt><dd>${plink(m.pm)}</dd>
            <dt>In office</dt><dd>${range(m.from, m.to)} (${dur(m.from, m.to)})</dd>
            <dt>Party</dt><dd>${chip(m.party)} ${e(pp(m.party).n)}${(m.partners || []).length ? `<div class="small" style="margin-top:4px">${m.alliance ? `<b>${e(m.alliance)}</b> · ` : ""}with ${m.partners.map(chip).join(" ")}</div>` : ""}</dd>
            ${m.kind ? `<dt>Type</dt><dd>${e(m.kind)}</dd>` : ""}
            ${m.ls ? `<dt>Lok Sabha</dt><dd>${A.ordinal(m.ls)} Lok Sabha</dd>` : ""}
            ${pres.length ? `<dt>President${pres.length > 1 ? "s" : ""}</dt><dd>${pres.map(r => plink(r.p)).join(", ")}</dd>` : ""}
          </dl>
          <h2>How it came to power</h2><p>${e(m.formed)}</p>
          ${el && electionFor(m) && (!prev || electionFor(prev) !== el) ? `<div class="card gv-elcard"><h3>${e(el.name)}</h3>${seatBar(el)}</div>` : ""}
          <h2>The Cabinet</h2>
          <p class="small muted">Cabinet-rank ministers, most senior portfolios first. Dates are shown for ministers who did not serve the government's whole term.</p>
          <table class="gv-cab"><thead><tr><th>Minister</th><th>Portfolio</th><th>Party</th></tr></thead><tbody>
            ${cab.map(c => `<tr${c.p === m.pm ? ' class="pm"' : ""}><td>${plink(c.p)}${partial(c) ? `<div class="small muted">${range(c.from || m.from, c.to || m.to)}</div>` : ""}${c.note ? `<div class="small muted">${e(c.note)}</div>` : ""}</td><td>${(c.ports || []).map(e).join("; ")}</td><td>${chip(c.party)}</td></tr>`).join("")}
          </tbody></table>
          ${(m.events || []).length ? `<h2>During this government</h2><ul>${m.events.map(x => `<li>${e(x)}</li>`).join("")}</ul>` : ""}
          <h2>How it ended</h2><p>${e(m.ended || (m.to ? "" : "In office."))}</p>
          <div class="prevnext">
            ${prev ? `<a href="#/govt/ministry/${prev.id}">← ${e(prev.name)}</a>` : "<span></span>"}
            ${next ? `<a class="next" href="#/govt/ministry/${next.id}">${e(next.name)} →</a>` : "<span></span>"}
          </div>
        </div>
        <aside class="side">
          <div class="card"><h3>On a date</h3><a href="#/govt/date?d=${d0(m.from)}">The whole picture on ${fmtD(m.from)} →</a></div>
          ${ams.length ? `<div class="card"><h3>Constitutional amendments</h3><ul>${ams.map(am => `<li><a href="#/amendment/${am.n}">${A.ordinal(am.n)}</a> <span class="small muted">${e(am.title)}</span></li>`).join("")}</ul></div>` : ""}
          ${keyLaws.length ? `<div class="card"><h3>Key laws enacted</h3><ul>${keyLaws.map(k => `<li><a href="#/law/${k.id}">${e(k.short)}</a> <span class="small muted">(${k.year})</span></li>`).join("")}</ul></div>` : ""}
          ${cs.length ? `<div class="card"><h3>Landmark judgments</h3><ul>${cs.map(c => `<li><a href="#/case/${c.id}">${e(c.short || c.name)}</a> <span class="small muted">(${c.year})</span></li>`).join("")}</ul></div>` : ""}
          ${srcCard(m.sources)}
        </aside>
      </div>`, "govt");
  }

  function viewPerson(pid) {
    const l = offices.get(pid);
    if (!l) return A.notFound();
    const p = who(pid);
    const parties = [...new Set(l.map(o => o.party).filter(Boolean))];
    A.render(`
      ${crumbs(["Governments", "#/govt"], [p.n])}
      <h1>${e(p.n)}</h1>
      ${parties.length ? `<p>${parties.map(x => `${chip(x)} ${e(pp(x).n)}`).join(" · ")}</p>` : ""}
      <h2>Offices held</h2>
      <ol class="og-timeline gv-offs">${l.map(o => `<li><time>${d0(o.from).slice(0, 4)}${o.to ? "–" + d0(o.to).slice(0, 4) : "–"}</time><div><b>${o.href ? `<a href="${o.href}">${e(o.what)}</a>` : e(o.what)}</b>${o.acting ? ' <span class="tag">acting</span>' : ""}${o.party ? " " + chip(o.party) : ""}<p>${range(o.from, o.to)} · ${dur(o.from, o.to)}${o.sub ? ` · ${e(o.sub)}` : ""}</p></div></li>`).join("")}</ol>
      ${p.wd ? `<p class="small muted" style="margin-top:16px">More about ${e(p.n)}: <a href="https://www.wikidata.org/wiki/${e(p.wd)}" target="_blank" rel="noopener noreferrer">Wikidata</a></p>` : ""}`, "govt");
  }

  function viewState(id) {
    const s = stById.get(id);
    if (!s) return A.notFound();
    const prs = prBy.get(s.id) || [];
    const law = s.act ? A.LACTS.find(x => x.t.toLowerCase().replace(/^the /, "") === s.act.toLowerCase().replace(/^the /, "")) : null;
    const lawLink = law ? (law.k ? `<a href="#/law/${law.k}">${e(s.act)}</a>` : `<a href="${A.indiaCode(law.u)}" target="_blank" rel="noopener noreferrer">${e(s.act)}</a>`) : e(s.act || "");
    const first = (s.cms || [])[0], t0 = first ? yearOf(first.from) : 1950;
    const strip = (() => {
      const items = (s.cms || []).map(c => ({ r: c, c: pp(c.party).c, t: `${who(c.p).n} (${pp(c.party).n})`, href: "#/govt/person/" + c.p })).concat(prs.map(r => ({ r, pr: true, t: "President's Rule" + (r.reason ? ": " + r.reason : "") })));
      const span = yearOf(TODAY) - t0, X = y => ((y - t0) / span * 100).toFixed(2);
      return `<div class="gv-strip">${items.map(it => { const a = X(yearOf(it.r.from)), w = Math.max(0.25, X(yearOf(it.r.to || TODAY)) - a); const st = `left:${a}%;width:${w}%;${it.pr ? "" : "background:" + it.c}`; const tt = `${e(it.t)} — ${range(it.r.from, it.r.to)}`; return it.href ? `<a class="${it.pr ? "pr" : ""}" style="${st}" href="${it.href}" title="${tt}"></a>` : `<span class="pr" style="${st}" title="${tt}"></span>`; }).join("")}</div>
        <div class="gv-strip-ax"><span>${Math.floor(t0)}</span><span>${TODAY.slice(0, 4)}</span></div>`;
    })();
    A.render(`
      ${crumbs(["Governments", "#/govt"], [s.name])}
      <div class="rc-k" style="margin-bottom:4px">${s.type === "state" ? "State" : "Union territory"}</div>
      <h1>${e(s.name)}</h1>
      <div class="article-layout">
        <div class="prose">
          ${s.formedText ? `<p class="lede" style="font-size:17px">${e(s.formedText)}</p>` : ""}
          <dl class="kv card" style="box-shadow:none">
            ${s.formed ? `<dt>Formed</dt><dd>${fmtD(s.formed)}${s.act ? ` · ${lawLink}` : ""}</dd>` : ""}
            ${(s.predecessors || []).length ? `<dt>Before that</dt><dd>${s.predecessors.map(x => `${e(x.name)} <span class="small muted">(${range(x.from, x.to)})</span>`).join("<br>")}</dd>` : ""}
            ${s.capital ? `<dt>Capital</dt><dd>${e(s.capital)}</dd>` : ""}
            ${s.seats ? `<dt>Seats</dt><dd>${s.seats.assembly ? s.seats.assembly + " in the Assembly" : ""}${s.seats.assembly && s.seats.lokSabha ? " · " : ""}${s.seats.lokSabha ? s.seats.lokSabha + " in the Lok Sabha" : ""}</dd>` : ""}
          </dl>
          ${(s.cms || []).length ? `<h2>Chief Ministers</h2>${strip}
          <table class="gv-cab"><thead><tr><th>#</th><th>Chief Minister</th><th>Party</th><th>In office</th></tr></thead><tbody>
            ${s.cms.map((c, i) => `<tr><td class="muted">${i + 1}</td><td>${plink(c.p)}${c.acting ? ' <span class="tag">acting</span>' : ""}${c.unit ? `<div class="small muted">${e(c.unit)}</div>` : ""}${c.note ? `<div class="small muted">${e(c.note)}</div>` : ""}</td><td>${chip(c.party)}</td><td class="small">${range(c.from, c.to)}<div class="muted">${dur(c.from, c.to)}</div></td></tr>`).join("")}
          </tbody></table>` : ""}
          ${prs.length ? `<h2>President's Rule</h2><p class="small muted">Periods when the State was governed by the Union under <a href="#/article/356">Article 356</a>${prs.some(r => r.kind === "jk-governor") ? " or, in Jammu and Kashmir before 2019, Governor's rule under the State's own constitution" : ""}.</p>
            <table class="gv-cab"><thead><tr><th>Period</th><th>Why</th></tr></thead><tbody>${prs.map(r => `<tr><td class="small">${range(r.from, r.to)}<div class="muted">${dur(r.from, r.to)}</div></td><td>${e(r.reason || "")}${r.unit ? ` <span class="small muted">(${e(r.unit)})</span>` : ""}${r.basis ? `<div class="small muted">Under ${e(r.basis)}</div>` : r.kind === "jk-governor" ? `<div class="small muted">Governor's rule under the Jammu and Kashmir Constitution</div>` : ""}</td></tr>`).join("")}</tbody></table>` : ""}
          ${(s.governors || []).length ? `<h2>${s.type === "state" ? "Governors" : "Governors and Lieutenant Governors"}</h2>
            <details class="gv-gov"><summary>${s.governors.length} office holders</summary><table class="gv-cab"><tbody>${s.governors.map(g => `<tr><td>${plink(g.p)}${g.acting ? ' <span class="tag">acting</span>' : ""}${g.title && g.title !== "Governor" ? `<div class="small muted">${e(g.title)}</div>` : ""}</td><td class="small">${range(g.from, g.to)}</td></tr>`).join("")}</tbody></table></details>` : ""}
        </div>
        <aside class="side">
          <div class="card"><h3>Now</h3>${(() => { const c = atDate(s.cms, TODAY), g = atDate(s.governors, TODAY), pr = prs.find(r => on(r, TODAY)); return `${pr ? "<p><b>Under President's Rule</b></p>" : c ? `<p>Chief Minister: ${plink(c.p)} ${chip(c.party)}</p>` : ""}${g ? `<p>${e(g.title || "Governor")}: ${plink(g.p)}</p>` : ""}`; })()}</div>
          <div class="card"><h3>Related</h3><ul><li><a href="#/article/356">Article 356: President's Rule</a></li><li><a href="#/article/164">Article 164: Chief Minister and ministers</a></li><li><a href="#/article/155">Article 155: appointment of Governor</a></li>${s.type === "state" ? `<li><a href="#/article/3">Article 3: forming new States</a></li>` : `<li><a href="#/article/239A">Article 239A: UT legislatures</a></li>`}</ul></div>
          ${srcCard(s.sources)}
        </aside>
      </div>`, "govt");
  }

  function viewDate(params) {
    let iso = (params.get("d") || TODAY).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) iso = TODAY;
    if (iso < "1947-08-15") iso = "1947-08-15";
    if (iso > TODAY) iso = TODAY;
    const gg = atDate(U.governorsGeneral, iso), pres = atDate(U.presidents, iso), vp = atDate(U.vicePresidents, iso);
    const m = atDate(MS, iso), ls = atDate((U.lokSabhas || []).map(l => Object.assign({}, l)), iso), sp = ls ? atDate(ls.speakers, iso) : null;
    const dpm = atDate(U.deputyPMs, iso);
    const cab = m ? (m.cabinet || []).filter(c => on({ from: c.from || m.from, to: c.to || m.to }, iso)).map(c => Object.assign({}, c, { ports: portsOn(c.ports, iso) })).filter(c => c.ports.length).sort((a, b) => (b.p === m.pm) - (a.p === m.pm) || portRank(a) - portRank(b)) : [];
    const emerg = on(EMERG, iso);
    const near = (U.events || []).filter(ev => Math.abs(toT(ev.date) - toT(iso)) < 400 * 864e5);
    const step = days => new Date(toT(iso) + days * 864e5).toISOString().slice(0, 10);
    const tiles = STATES.map(s => {
      const formed = !s.formed || s.formed <= iso || (s.predecessors || []).some(p => on(p, iso));
      const pr = (prBy.get(s.id) || []).find(r => on(r, iso)), c = atDate(s.cms, iso);
      if (!formed && !c) return `<div class="gv-tile off"><b>${e(nameAt(s, iso))}</b><span>Not yet formed</span></div>`;
      return `<a class="gv-tile" href="#/govt/state/${s.id}" style="--pc:${pr ? "var(--muted)" : c ? pp(c.party).c : "var(--line)"}"><b>${e(nameAt(s, iso))}</b>${c && c.unit && c.unit !== nameAt(s, iso) ? `<small class="muted">${e(c.unit)}</small>` : ""}<span>${pr ? "President's Rule" : c ? e(who(c.p).n) + " " + chip(c.party) : "No Chief Minister"}</span></a>`;
    }).join("");
    A.render(`
      ${crumbs(["Governments", "#/govt"], ["On " + fmtD(iso)])}
      <h1>India on ${fmtD(iso)}</h1>
      <form class="gv-date-inline" id="gvDf"><button type="button" data-step="-365" title="One year earlier">−1 yr</button><button type="button" data-step="-30">−1 mo</button>
        <input type="date" id="gvD" value="${iso}" min="1947-08-15" max="${TODAY}" aria-label="Date"><button type="button" data-step="30">+1 mo</button><button type="button" data-step="365">+1 yr</button>
        <a class="small" href="#/timemachine?date=${iso < "1950-01-26" ? "1950-01-26" : iso}">The Constitution on this date →</a></form>
      ${emerg ? `<div class="notice"><b>National Emergency in force</b> (25 June 1975 – 21 March 1977) under <a href="#/article/352">Article 352</a>.</div>` : ""}
      <div class="gv-now">
        ${gg ? `<div class="card"><div class="rc-k">Governor-General</div><b>${plink(gg.p)}</b></div>` : ""}
        ${pres ? `<div class="card"><div class="rc-k">President</div><b>${plink(pres.p)}</b>${pres.acting ? ' <span class="tag">acting</span>' : ""}<div class="small muted">since ${fmtD(pres.from)}</div></div>` : ""}
        ${vp ? `<div class="card"><div class="rc-k">Vice President</div><b>${plink(vp.p)}</b></div>` : ""}
        ${m ? `<div class="card" style="border-top:4px solid ${pp(m.party).c}"><div class="rc-k">Prime Minister</div><b>${plink(m.pm)}</b> ${chip(m.party)}<div class="small"><a href="#/govt/ministry/${m.id}">${e(m.name)}</a></div>${dpm ? `<div class="small muted">Deputy PM: ${plink(dpm.p)}</div>` : ""}</div>` : ""}
        ${ls ? `<div class="card"><div class="rc-k">Parliament</div><b>${A.ordinal(ls.n)} Lok Sabha</b>${sp ? `<div class="small">Speaker: ${plink(sp.p)}</div>` : ""}</div>` : (iso < "1952-04-17" ? `<div class="card"><div class="rc-k">Parliament</div><b>${iso < "1950-01-26" ? "Constituent Assembly (Legislative)" : "Provisional Parliament"}</b></div>` : "")}
      </div>
      ${cab.length ? `<h2>The Cabinet that day</h2><div class="gv-cabgrid">${cab.map(c => `<div><span class="small muted">${(c.ports || []).map(e).join("; ")}</span><br>${plink(c.p)} ${chip(c.party)}</div>`).join("")}</div>` : ""}
      <h2>The States</h2>
      <div class="gv-tiles">${tiles}</div>
      ${near.length ? `<h2>Around this time</h2><ul class="gv-events">${near.map(ev => `<li><a href="#/govt/date?d=${ev.date}">${fmtD(ev.date)}</a>: <b>${e(ev.title)}</b> ${e(ev.text || "")}</li>`).join("")}</ul>` : ""}`, "govt");
    A.$("#gvD").addEventListener("change", ev => { if (ev.target.value) location.hash = "#/govt/date?d=" + ev.target.value; });
    A.view.querySelectorAll("[data-step]").forEach(b => b.addEventListener("click", () => { location.hash = "#/govt/date?d=" + step(+b.dataset.step); }));
  }

  window.COI_ROUTES = window.COI_ROUTES || {};
  window.COI_ROUTES.govt = (app, seg, params) => {
    A = app;
    switch (seg[1]) {
      case undefined: return viewOverview(params);
      case "ministry": return viewMinistry(seg[2]);
      case "person": return viewPerson(decodeURIComponent(seg[2] || ""));
      case "state": return viewState(seg[2]);
      case "date": return viewDate(params);
      default: return app.notFound();
    }
  };
})();
