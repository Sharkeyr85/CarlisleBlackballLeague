/* Carlisle Blackball League website.
   Nothing to edit here: all content lives in /content/*.json and is edited at /admin. */
(async () => {
const FILES = ["settings", "teams", "fixtures", "knockouts", "sponsors", "honours", "competitions", "three_man", "contact"];
const D = {};
try {
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`/content/${f}.json`, {cache: "no-cache"});
    if (!r.ok) throw new Error(f + ".json " + r.status);
    D[f] = await r.json();
  }));
} catch (e) {
  document.getElementById("loading").textContent = "Sorry, the league information could not be loaded. Please refresh the page.";
  console.error(e); return;
}

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const set = (sel, txt) => { const el = $(sel); if (el) el.textContent = txt ?? ""; };
const img = (sel, src, alt) => { const el = $(sel); if (!el) return; if (src) { el.src = src; if (alt !== undefined) el.alt = alt; } else el.hidden = true; };
const arr = x => Array.isArray(x) ? x : [];

/* ---------- settings: look and words ---------- */
const S = D.settings, C = S.colours || {};
const root = document.documentElement.style;
[["--gold", C.gold], ["--gold-t", C.gold_text], ["--cream", C.text], ["--grey", C.panel], ["--dark", C.dark_panel], ["--olive", C.footer]].forEach(([k, v]) => v && root.setProperty(k, v));
const FONTS = {"Times New Roman": '"Times New Roman",Times,serif', "Georgia": 'Georgia,"Times New Roman",serif', "Arial": "Arial,Helvetica,sans-serif", "Verdana": "Verdana,Geneva,sans-serif", "Trebuchet": '"Trebuchet MS",Arial,sans-serif'};
if (FONTS[S.font]) root.setProperty("--font", FONTS[S.font]);
if (S.header_photo) root.setProperty("--hero", `url("${encodeURI(S.header_photo)}")`);
set("#s-title", S.title); set("#s-web", S.web_address);
img("#s-logo", S.logo); $$(".s-logo2").forEach(e => S.logo && (e.src = S.logo));
img("#s-rlogo", S.header_right_logo, S.header_right_logo_alt || "");
img("#rf-logo", S.results_side_logo, "");
if (S.logo) $("link[rel=icon]").href = S.logo;
$$(".fb-link").forEach(a => { if (S.facebook_url) a.href = S.facebook_url; else a.hidden = true; });
$$(".season").forEach(e => e.textContent = S.season || "");
set("#w-head", S.welcome_heading);
$("#w-text").innerHTML = arr(S.welcome_text).map(p => `<p>${esc(p)}</p>`).join("");
set("#u-head", S.upcoming_heading);
img("#u-img", S.upcoming_poster, S.upcoming_poster_alt || "");
set("#foot", S.footer_text);
set("#upd", S.last_updated ? "Last updated " + S.last_updated : "");
const PTS = {W: +S.points_win || 0, D: +S.points_draw || 0, L: +S.points_loss || 0};
set("#t-rule", `Worked out automatically from the results. Win ${PTS.W} points, draw ${PTS.D}${PTS.L ? ", loss " + PTS.L : ""}. Level teams are split on frame difference, then frames won. P-P = postponed.`);

/* ---------- helpers ---------- */
const TEAMS = arr(D.teams.teams).filter(t => t.name);
const WEEKS = arr(D.fixtures.weeks).filter(w => w.date).sort((a, b) => a.date.localeCompare(b.date));
const slug = n => "team-" + n.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
const known = new Set(TEAMS.map(t => t.name));
const tlink = n => known.has(n) ? `<a href="#${slug(n)}">${esc(n)}</a>` : esc(n);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const FULLM = ["JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE","JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"];
const DAYS = ["SUNDAY","MONDAY","TUESDAY","WEDNESDAY","THURSDAY","FRIDAY","SATURDAY"];
const day = iso => { const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const ord = n => n + ((n % 100 > 10 && n % 100 < 14) ? "th" : ["th","st","nd","rd"][n % 10] || "th");
const longDate = w => { const d = day(w.date); return `${DAYS[d.getDay()]} ${ord(d.getDate())} ${FULLM[d.getMonth()]}${w.time ? " - " + w.time : ""}`; };
const shortDate = iso => { const d = day(iso); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`; };
const sc = s => String(s ?? "").replace(/\s/g, "").toUpperCase();
const parse = s => /^\d+-\d+$/.test(sc(s)) ? sc(s).split("-").map(Number) : null;
const isPP = s => sc(s) === "P-P";

/* ---------- league table ---------- */
const T = {};
TEAMS.forEach(t => T[t.name] = {n: t.name, c: t.captain || "", p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0, form: []});
WEEKS.forEach(w => arr(w.games).forEach(g => {
  const r = parse(g.score); if (!r || !T[g.home] || !T[g.away]) return;
  [[T[g.home], r[0], r[1]], [T[g.away], r[1], r[0]]].forEach(([x, f, ag]) => {
    const k = f > ag ? "W" : f < ag ? "L" : "D";
    x.p++; x.f += f; x.a += ag; x[k.toLowerCase()]++; x.pts += PTS[k]; x.form.push(k);
  });
}));
const ST = Object.values(T).sort((x, y) => y.pts - x.pts || (y.f - y.a) - (x.f - x.a) || y.f - x.f || x.n.localeCompare(y.n));
const posOf = n => ST.findIndex(x => x.n === n) + 1;
const diff = x => (x.f - x.a > 0 ? "+" : "") + (x.f - x.a);
const form = f => `<span class="form" aria-label="Last five: ${f.slice(-5).join(" ")}">${f.slice(-5).map(r => `<i class="${r}">${r}</i>`).join("")}</span>`;
function tableHTML(rows, full) {
  return `<caption>${full ? "Played, won, drawn, lost, frames for and against, frame difference and points" : "Top five"}</caption>
  <thead><tr><th scope="col">Pos</th><th scope="col" class="t">Team</th><th scope="col">P</th>${full ? '<th scope="col">W</th><th scope="col">D</th><th scope="col">L</th><th scope="col" class="hide-s">F</th><th scope="col" class="hide-s">A</th>' : ""}<th scope="col">+/-</th><th scope="col">Pts</th>${full ? '<th scope="col" class="hide-s">Form</th>' : ""}</tr></thead>
  <tbody>${rows.map((x, i) => `<tr class="${i === 0 ? "lead" : ""}"><td>${i + 1}</td><td class="t">${tlink(x.n)}</td><td>${x.p}</td>${full ? `<td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td class="hide-s">${x.f}</td><td class="hide-s">${x.a}</td>` : ""}<td>${diff(x)}</td><td class="pts">${x.pts}</td>${full ? `<td class="hide-s">${form(x.form)}</td>` : ""}</tr>`).join("")}</tbody>`;
}
$("#t-full").innerHTML = tableHTML(ST, true);
$("#h-table").innerHTML = tableHTML(ST.slice(0, 5), false);

/* ---------- results & fixtures ---------- */
const scoreCell = s => parse(s) ? `<span class="score">${esc(sc(s))}</span>` : isPP(s) ? `<span class="score pp" title="Postponed">P-P</span>` : `<span class="score v">v</span>`;
const gameLI = (g, link = tlink) => { const r = parse(g.score), hb = r && r[0] > r[1], ab = r && r[1] > r[0];
  return `<li><span class="h">${hb ? "<b>" : ""}${link(g.home)}${hb ? "</b>" : ""}</span>${scoreCell(g.score)}<span>${ab ? "<b>" : ""}${link(g.away)}${ab ? "</b>" : ""}</span></li>`; };
const weekBlock = w => `<p class="gw">GAME WEEK ${esc(w.week)}</p><p class="gd">${longDate(w)}</p><ul class="games">${arr(w.games).map(g => gameLI(g)).join("")}</ul>`;
const today = new Date(); today.setHours(0, 0, 0, 0);
const played = w => arr(w.games).some(g => parse(g.score) || isPP(g.score));
const last = [...WEEKS].reverse().find(played);
const next = WEEKS.find(w => day(w.date) >= today && !arr(w.games).every(g => parse(g.score))) || WEEKS[WEEKS.length - 1];
$("#h-latest").innerHTML = last ? weekBlock(last) : "<p style='text-align:center'>No results yet this season.</p>";
$("#h-next").innerHTML = next ? weekBlock(next) : "";
set("#t-lede", last ? `After game week ${last.week} of ${WEEKS.length}.` : "");

const fT = $("#f-team"), fS = $("#f-show");
fT.innerHTML += TEAMS.map(t => t.name).sort().map(n => `<option>${esc(n)}</option>`).join("");
function drawWeeks() {
  const tm = fT.value, sh = fS.value;
  $("#weeks").innerHTML = WEEKS.map(w => {
    let g = arr(w.games).filter(x => !tm || x.home === tm || x.away === tm);
    if (sh === "played") g = g.filter(x => parse(x.score) || isPP(x.score));
    if (sh === "todo") g = g.filter(x => !parse(x.score));
    if (!g.length) return "";
    const now = w === next;
    return `<div class="card wk${now ? " now" : ""}"><p class="gw">GAME WEEK ${esc(w.week)}${now ? '<span class="tag">Next up</span>' : ""}</p><p class="gd">${longDate(w)}</p><ul class="games">${g.map(x => gameLI(x)).join("")}</ul></div>`;
  }).join("") || "<p style='text-align:center'>No matches for that choice.</p>";
}
fT.addEventListener("change", drawWeeks); fS.addEventListener("change", drawWeeks); drawWeeks();

/* ---------- teams ---------- */
$("#teams").innerHTML = [...TEAMS].sort((a, b) => posOf(a.name) - posOf(b.name)).map(t => `<a class="team" href="#${slug(t.name)}"><span class="pos" aria-label="Position">${posOf(t.name)}</span><span><b>${esc(t.name)}</b><span>Captain: ${esc(t.captain)}</span></span></a>`).join("");
function teamView(n) {
  const x = T[n];
  const rows = WEEKS.flatMap(w => arr(w.games).filter(g => g.home === n || g.away === n).map(g => {
    const home = g.home === n, opp = home ? g.away : g.home, r = parse(g.score);
    let res = "", shown = isPP(g.score) ? "P-P" : "–";
    if (r) { const f = home ? r[0] : r[1], a = home ? r[1] : r[0]; res = f > a ? "W" : f < a ? "L" : "D"; shown = f + "-" + a; }
    return `<tr><td>${esc(w.week)}</td><td class="t">${shortDate(w.date)}</td><td class="t">${tlink(opp)}</td><td>${home ? "Home" : "Away"}</td><td>${shown}</td><td>${res ? `<span class="res ${res}" aria-label="${{W: "Won", D: "Drew", L: "Lost"}[res]}">${res}</span>` : ""}</td></tr>`;
  })).join("");
  $("#team-body").innerHTML = `<p><a class="back" href="#teams">← All teams</a></p><h2>${esc(n)}</h2><p class="lede">Captain: ${esc(x.c)}</p>
  <div class="stats">${[["Position", posOf(n)], ["Points", x.pts], ["Played", x.p], ["Won", x.w], ["Drawn", x.d], ["Lost", x.l], ["Frame diff.", diff(x)]].map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join("")}</div>
  <div class="scroll"><table><caption>Fixtures and results ${esc(S.season)}</caption><thead><tr><th scope="col">Wk</th><th scope="col" class="t">Date</th><th scope="col" class="t">Opponent</th><th scope="col">Venue</th><th scope="col">Score</th><th scope="col">Result</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ---------- knockouts ---------- */
const K = D.knockouts, TK = K.team_ko || {};
const plain = n => esc(n);
const cups = arr(K.cups);
$("#ko").innerHTML =
  `<div class="card" id="ko-team" style="margin-bottom:24px"><h3>${esc(TK.name || "Team KO")} <small>Holders: ${esc(TK.holder)}${TK.note ? " · " + esc(TK.note) : ""}</small></h3><div class="grid2">${arr(TK.groups).map(g => `<div><h3 class="ko-h">${esc(g.name)}</h3>${arr(g.rounds).map(r => `<p class="note" style="margin:10px 0 0">${esc(r.label)}</p><ul class="games">${arr(r.games).map(x => gameLI(x, plain)).join("")}</ul>`).join("")}</div>`).join("")}</div></div>` +
  cups.map((k, i) => `<div class="card" id="ko-${i}" style="margin-bottom:24px"><h3>${esc(k.name)} ${esc(S.season)} <small>Holder: ${esc(k.holder)}</small></h3>${arr(k.rounds).map(r => `<h3 class="ko-h" style="margin-top:18px">${esc(r.title)} <small>${esc(r.note)}</small></h3><ul class="games ko-list">${arr(r.games).map(x => gameLI(x, plain)).join("")}</ul>`).join("")}</div>`).join("");
const KO_LINKS = {"team-ko": "ko-team"};
cups.forEach((k, i) => { const s = String(k.name).toLowerCase(); if (s.includes("single")) KO_LINKS["singles-ko"] = "ko-" + i; if (s.includes("double")) KO_LINKS["doubles-ko"] = "ko-" + i; });

/* ---------- competitions, 3-man, honours, contact, sponsors ---------- */
const bars = (rows, max) => rows.map(([k, v]) => `<li><span>${esc(k)}</span><div class="bar"><i style="width:${Math.max(8, Math.min(100, (+v || 0) / max * 100))}%">${esc(v)}</i></div></li>`).join("");
const CP = D.competitions;
set("#c-head", CP.heading); set("#c-intro", CP.intro); $$(".c-note").forEach(e => e.textContent = CP.standings_note || "");
const top = Math.max(10, ...arr(CP.gold).concat(arr(CP.silver)).map(p => +p.points || 0));
$("#gold").innerHTML = bars(arr(CP.gold).map(p => [p.name, p.points]), top);
$("#silver").innerHTML = bars(arr(CP.silver).map(p => [p.name, p.points]), top);
$("#pts").innerHTML = bars(arr(CP.points).map(p => [p.place, p.points]), Math.max(1, ...arr(CP.points).map(p => +p.points || 0)));
$("#dates").innerHTML = arr(CP.dates).map(d => `<li style="grid-template-columns:7em 1fr"><b>${esc(d.event)}</b><span>${esc(d.date)}</span></li>`).join("");

const M = D.three_man;
set("#m-intro", M.intro); $("#m-next").innerHTML = `${esc(M.next_event)} <small>${esc(M.next_event_note)}</small>`; set("#m-details", M.details);
$("#m-format").innerHTML = arr(M.format).map(f => `<li>${esc(f)}</li>`).join("");
$("#tm").innerHTML = arr(M.champions).map(c => `<li style="grid-template-columns:4em 1fr"><b>${esc(c.year)}</b><span>${esc(c.players)}</span></li>`).join("");

const H = D.honours;
set("#hon-intro", H.intro); set("#prev-ch", H.previous_champions); set("#prev-note", H.previous_champions_note);
const cl = arr(H.clearances);
$("#clear").innerHTML = bars(cl.map(c => [c.season, c.total]), Math.max(1, ...cl.map(c => +c.total || 0)));
const photo = p => p ? `<img src="${esc(p)}" alt="" loading="lazy">` : "";
$("#hon").innerHTML = arr(H.current).map(h => `<div>${photo(h.photo)}<span>${esc(h.title)}</span><b>${esc(h.winner)}</b></div>`).join("");
$("#past").innerHTML = arr(H.past).map(h => `<div>${photo(h.photo)}<span><span class="pastyear">${esc(h.season)}</span>${esc(h.title)}</span><b>${esc(h.winner)}</b></div>`).join("");

const CT = D.contact;
$("#officers").innerHTML = arr(CT.officers).map(o => `<h3>${esc(o.role)}</h3><p style="font-size:22px;color:#fff">${esc(o.name)}</p>`).join("");
set("#venue", CT.venue_name); set("#addr", CT.address);
const ph = $("#phone"); ph.textContent = CT.phone || ""; ph.href = "tel:" + String(CT.phone || "").replace(/[^\d+]/g, "").replace(/^0/, "+44");

const SP = arr(D.sponsors.sponsors).filter(s => s.logo || s.name);
$("#spons").innerHTML = SP.map(s => { const im = s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.name)}" loading="lazy">` : `<span class="sbtn" style="padding:0 18px">${esc(s.name)}</span>`;
  return s.link ? `<a href="${esc(s.link)}" rel="noopener">${im}</a>` : `<span>${im}</span>`; }).join("");
$("#spons-band").hidden = !SP.length;

/* ---------- pages (routing) ---------- */
const NAV = [["home", "Home"], ["table", "League Table"], ["fixtures", "Fixtures & Results"], ["teams", "Teams & Stats"], ["knockouts", "Knockouts"], ["competitions", "Qzone Gold/Silver Event"], ["three-man", "CBL 3-Man Comp"], ["honours", "CBL Roll Of Honour"], ["contact", "Contact Us"]];
$("#nav").innerHTML = NAV.map(([h, t]) => `<li><a href="#${h}">${esc(t)}</a></li>`).join("");
$("#loading").hidden = true;
function route() {
  let h = location.hash.slice(1) || "home", view = h;
  const team = TEAMS.find(t => slug(t.name) === h);
  if (team) { teamView(team.name); view = "team"; }
  const jump = KO_LINKS[h]; if (jump) view = "knockouts";
  if (!document.getElementById("v-" + view)) view = "home";
  $$(".view").forEach(v => v.hidden = v.id !== "v-" + view);
  const navKey = view === "team" ? "teams" : view;
  $$("#nav a").forEach(a => a.getAttribute("href") === "#" + navKey ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const cur = $("#nav a[aria-current]"); if (cur) cur.scrollIntoView({block: "nearest", inline: "nearest"});
  document.title = (view === "home" ? "" : (team ? team.name : NAV.find(n => n[0] === view)[1]) + " · ") + "Carlisle Blackball League";
  if (jump) document.getElementById(jump)?.scrollIntoView(); else if (view === "home") window.scrollTo(0, 0); else $("#main").scrollIntoView();
  if (location.hash) $("#main").focus({preventScroll: true});
}
addEventListener("hashchange", route);
route();
})();
