import { loadTournament } from "./data.js";
import { el, names, teamName } from "./ui.js";

const REFRESH_MS = 10000;
const RIBBON_PX_PER_S = 75;
const SAVED = "asahi-last";
const $ = (id) => document.getElementById(id);

const vs = (m) => `${m.a.join(" – ")} gặp ${m.b.join(" – ")}`;

let shown = "";
const lastScore = {};
function digits(key, value) {
  const changed = key in lastScore && lastScore[key] !== value;
  lastScore[key] = value;
  return el("strong", changed ? "redraw" : "", String(value));
}

function render(t) {
  const live = t.matches.filter((m) => m.state === "live");
  const next = t.matches.filter((m) => m.state === "next");
  // Trận có thể đánh không theo thứ tự trong sheet, nên xếp kết quả theo giờ kết thúc.
  const done = t.matches.filter((m) => m.state === "done").sort((x, y) => (x.end ?? "").localeCompare(y.end ?? "") || x.no - y.no);
  const over = t.matches.length > 0 && done.length === t.matches.length;
  const leader = t.pointsA === t.pointsB ? null : t.pointsA > t.pointsB ? "a" : "b";
  const onCourt = live.length ? live : next.slice(0, 1);
  const waiting = next.filter((m) => !onCourt.includes(m));

  for (const s of ["a", "b"]) {
    const points = digits(`total-${s}`, s === "a" ? t.pointsA : t.pointsB);
    points.id = `points-${s}`;
    $(points.id).replaceWith(points);
    $(`wins-${s}`).textContent = `${done.filter((m) => m.winner === s).length} trận thắng`;
  }

  $("courts").replaceChildren(...(over ? [champion(leader, t)] : onCourt.map(court)));

  ribbon($("top-ribbon"), [
    ["next", "Asahi Championship"],
    ...live.map((m) => ["live", `Trận ${m.no} đang đánh: ${m.a.join(" – ")} ${m.scoreA} : ${m.scoreB} ${m.b.join(" – ")}`]),
    ...(over ? [[leader ?? "live", leader ? `${teamName[leader]} vô địch` : "Hai đội hòa nhau"]] : []),
    ["a", `Bảng A ${t.pointsA} điểm`],
    ["b", `Bảng B ${t.pointsB} điểm`],
  ]);
  const upNext = live.length ? next : waiting;
  const low = [
    ...upNext.slice(0, 2).map((m, i) => ["next", `${i || !live.length ? "Sau đó" : "Dự kiến tiếp theo"}, trận ${m.no}: ${vs(m)}`]),
    ...done.slice(-3).reverse().map((m) => [m.winner, `Trận ${m.no}: ${teamName[m.winner]} thắng ${m.scoreA} : ${m.scoreB}`]),
  ];
  $("low").hidden = !low.length;
  ribbon($("low-ribbon"), low);

  fillList("upcoming", waiting);
  fillList("results", done.toReversed());
  roster(t);
}

function court(m) {
  const isLive = m.state === "live";
  const side = (list, key, score) => el("div", "side", names(list), ...(isLive ? [digits(key, score)] : []));
  return el("section", isLive ? "live" : "",
    el("div", "match-head",
      el("div", "", el("h2", "", `Trận ${m.no}, cặp ${m.type}`), ...(isLive && m.start ? [el("p", "", `Bắt đầu ${m.start}`)] : [])),
      el("span", "tag", isLive ? "Đang đánh" : "Dự kiến tiếp theo")),
    el("div", "court", side(m.a, `${m.no}a`, m.scoreA), side(m.b, `${m.no}b`, m.scoreB)));
}

function champion(leader, t) {
  return el("section", `final ${leader ?? "draw"}`, ...(leader ? [el("span", "", teamName[leader]), " ", el("span", "", "Vô địch")] : [`Hòa ${t.pointsA} – ${t.pointsB}`]));
}

function fillList(id, matches) {
  $(id).hidden = !matches.length;
  $(id).querySelector("ol").replaceChildren(...matches.map((m) => {
    const half = (side, list, score) => {
      const won = m.winner === side;
      const h = el("div", `half ${side}${won ? " won" : ""}`, names(list));
      if (m.winner) h.append(el("strong", "", String(score)));
      if (won) h.append(el("span", "sr-only", "thắng"));
      return h;
    };
    const no = el("span", "no", String(m.no));
    no.prepend(el("span", "sr-only", "Trận "));
    return el("li", "row", no, half("a", m.a, m.scoreA), half("b", m.b, m.scoreB), ...(m.winner && (m.start || m.end) ? [times(m)] : []));
  }));
}

function times({ start, end }) {
  const minutes = (hm) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
  return el("p", "times",
    ...(start ? [el("span", "", `Bắt đầu ${start}`)] : []),
    ...(end ? [el("span", "", `Kết thúc ${end}`)] : []),
    ...(start && end ? [el("span", "", `${(minutes(end) - minutes(start) + 1440) % 1440} phút`)] : []));
}

function roster(t) {
  const inTeam = t.players.filter((p) => t.teamA.includes(p.name) || t.teamB.includes(p.name));
  const tiers = [...new Set(inTeam.map((p) => p.tier))];
  const list = (tier, team) => el("ul", "", ...inTeam.filter((p) => p.tier === tier && team.includes(p.name)).map((p) => el("li", "", p.name)));
  $("roster").hidden = !inTeam.length;
  $("roster").querySelector(".tiers").replaceChildren(
    el("div", "team-names", el("span", "a", "Bảng A"), el("span", "b", "Bảng B")),
    ...tiers.map((tier) => {
      const label = t.players.find((p) => p.tier === tier && p.label)?.label;
      return el("div", "tier", el("h3", "", tier), list(tier, t.teamA), list(tier, t.teamB), ...(label ? [el("p", "", label)] : []));
    }));
  const free = t.players.filter((p) => !inTeam.includes(p)).map((p) => p.name);
  $("unassigned").hidden = !free.length;
  $("unassigned").textContent = `Chưa xếp đội: ${free.join(", ")}`;
}

// Lặp nội dung cho đủ rộng, rồi nhân đôi để chạy vòng không thấy chỗ nối.
function ribbon(track, panels) {
  const make = () => panels.map(([cls, text]) => el("span", cls, text));
  track.replaceChildren(...make());
  if (!panels.length) return;
  const copies = Math.ceil(innerWidth / track.scrollWidth) || 1;
  for (let i = 1; i < copies * 2; i++) track.append(...make());
  track.style.setProperty("--time", `${track.scrollWidth / 2 / RIBBON_PX_PER_S}s`);
}

function show(t, time) {
  const json = JSON.stringify(t);
  if (json !== shown) render(t);
  shown = json;
  $("updated").textContent = `Tỉ số lấy từ Google Sheet, cập nhật lúc ${new Date(time).toLocaleTimeString("vi-VN")}`;
}

function readSaved() {
  try { return JSON.parse(localStorage.getItem(SAVED)); } catch { return null; }
}

let timer, saved = readSaved();
async function refresh() {
  clearTimeout(timer);
  try {
    const t = await loadTournament();
    saved = { t, time: Date.now() };
    show(t, saved.time);
    $("notice").hidden = true;
    try { localStorage.setItem(SAVED, JSON.stringify(saved)); } catch { /* chế độ riêng tư: bỏ qua bản lưu */ }
  } catch (err) {
    console.error(err);
    if (saved) show(saved.t, saved.time);
    else $("courts").replaceChildren(el("p", "loading", "Chưa có tỉ số để hiện."));
    $("notice").textContent = saved
      ? `Không đọc được sheet, đang hiện tỉ số lúc ${new Date(saved.time).toLocaleTimeString("vi-VN")}. Web sẽ tự thử lại.`
      : "Không đọc được sheet. Kiểm tra mạng, web sẽ tự thử lại.";
    $("notice").hidden = false;
  }
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(refresh, REFRESH_MS);
}

$("pause").addEventListener("click", () => {
  const paused = document.body.classList.toggle("paused");
  $("pause").setAttribute("aria-label", paused ? "Cho chữ chạy tiếp" : "Dừng chữ chạy");
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
let width = innerWidth;
addEventListener("resize", () => {
  if (innerWidth === width || !shown) return;
  width = innerWidth;
  render(JSON.parse(shown));
});

// Đợi font LED trước khi đo độ dài dải chữ.
await Promise.race([document.fonts.load("800 40px Handjet", "Aế0"), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
refresh();
