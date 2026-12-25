import { loadTournament, SCORE_URL } from "../data.js";
import { el, names, teamName } from "../ui.js";

const RETRY_MS = 3000;
const FRESH_MS = 30000;
const SCRIPT_VERSION = 2; // bản cham-diem.gs biết lưu giờ
const $ = (id) => document.getElementById(id);
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* chế độ riêng tư: chỉ giữ trong bộ nhớ */ } },
};

let pin = store.get("asahi-pin");
const device = store.get("asahi-device") ?? Math.random().toString(36).slice(2);
store.set("asahi-device", device);
// Điểm chưa gửi được, theo số trận. Lưu lại trên máy để tắt trang hay mất mạng cũng không mất điểm.
const unsent = store.get("asahi-unsent") ?? {};
// Điểm vừa gửi xong: sheet có thể trả bản cũ thêm vài giây.
const justSent = {};
let match = null; // trận đang chấm: { no, a, b, done, start, end, namesA, namesB }
let confirming = false, sending = false, problem = "", retry, oldScript = false;

function view(id) {
  for (const v of ["login", "pick", "board"]) $(v).hidden = v !== id;
}

async function post(body) {
  // text/plain để trình duyệt không gửi preflight, thứ mà Apps Script không trả lời được.
  const res = await fetch(SCORE_URL, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ pin, ...body }),
    signal: AbortSignal.timeout(20000),
  });
  const r = await res.json();
  if (r.ok) oldScript = r.version !== SCRIPT_VERSION;
  return r;
}

const ERRORS = {
  pin: "Sai mã PIN.",
  "no-pin": "Script chưa đặt mã PIN. Xem README.",
  layout: "Không thấy trận này trong sheet.",
  invalid: "Sheet không nhận điểm này.",
  server: "Google báo lỗi khi ghi.",
};

/* Đăng nhập */
$("login").querySelector("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = e.target.querySelector("button");
  pin = $("pin").value.trim();
  button.disabled = true;
  $("login-msg").textContent = "Đang kiểm tra…";
  try {
    const r = await post({});
    if (r.ok) {
      store.set("asahi-pin", pin);
      $("login-msg").textContent = "";
      problem = "";
      flush();
      await pick();
    } else $("login-msg").textContent = ERRORS[r.error] ?? ERRORS.server;
  } catch {
    $("login-msg").textContent = "Không kết nối được. Kiểm tra mạng rồi thử lại.";
  }
  button.disabled = false;
});

function login(message = "") {
  view("login");
  $("login-msg").textContent = message;
  $("pin").focus();
}

/* Chọn trận */
function latest(m) {
  const sheet = m.state === "next" ? { a: null, b: null, done: false, start: null, end: null }
    : { a: m.scoreA, b: m.scoreB, done: m.state === "done", start: m.start, end: m.end };
  const sent = justSent[m.no];
  return unsent[m.no] ?? (sent && Date.now() - sent.at < FRESH_MS ? sent : sheet);
}

async function pick() {
  match = null;
  view("pick");
  const list = $("pick").querySelector("ol");
  $("pick-msg").textContent = "Đang tải các trận…";
  try {
    const t = await loadTournament();
    const order = (s) => (s.done ? 2 : s.a === null ? 1 : 0);
    const items = t.matches.map((m) => ({ m, s: latest(m) })).sort((x, y) => order(x.s) - order(y.s) || x.m.no - y.m.no);
    list.replaceChildren(...items.map(({ m, s }) => {
      const isLive = order(s) === 0;
      const b = el("button", `choice${isLive ? " live" : ""}`, el("strong", "", String(m.no)), names(m.a), names(m.b),
        el("span", "state", s.a === null ? "Chưa đánh" : `${s.a} : ${s.b}`));
      b.addEventListener("click", () => open(m, s));
      return el("li", "", b);
    }));
    $("pick-msg").textContent = oldScript
      ? "Script trong sheet là bản cũ nên chưa lưu được giờ. Người quản lý sheet cập nhật theo README."
      : "Chọn trận bất kỳ, không cần theo thứ tự. Trận đang đánh ở trên cùng, trận đã xong ở dưới cùng.";
  } catch (err) {
    console.error(err);
    const again = el("button", "primary", "Tải lại");
    again.addEventListener("click", pick);
    list.replaceChildren();
    $("pick-msg").replaceChildren("Không đọc được sheet. ", again);
  }
}

/* Chấm điểm */
function open(m, s) {
  match = { no: m.no, a: s.a, b: s.b, done: s.done, start: s.start, end: s.end, namesA: m.a, namesB: m.b };
  confirming = false;
  view("board");
  $("board").querySelector("h1").textContent = `Chấm trận ${m.no}`;
  draw();
  keepAwake();
}

function draw() {
  const started = match.a !== null;
  for (const side of ["a", "b"]) {
    const plus = document.querySelector(`.plus[data-side=${side}]`);
    const list = side === "a" ? match.namesA : match.namesB;
    plus.replaceChildren(
      el("span", "", list.join(" – ")),
      ...(started ? [el("strong", "", String(match[side]))] : []));
    plus.setAttribute("aria-label", started
      ? `${teamName[side]}, ${list.join(" và ")}: ${match[side]} điểm. Chạm để cộng 1`
      : `${teamName[side]}, ${list.join(" và ")}. Trận chưa bắt đầu`);
    plus.disabled = match.done || !started;
    document.querySelector(`.minus[data-side=${side}]`).disabled = match.done || !match[side];
  }
  const { a, b, done } = match;
  const finish = $("finish");
  finish.disabled = started && !done && a === b && a > 0;
  $("board").classList.toggle("ready", !started);
  finish.textContent = done ? "Mở lại trận" : !started ? `Bắt đầu trận ${match.no}` : a === 0 && b === 0 ? "Hủy bắt đầu" : confirming ? `Chốt ${a} – ${b}?` : "Kết thúc";
  status();
}

const clock = () => new Date().toTimeString().slice(0, 5);

function status() {
  if (!match) return;
  const waiting = Object.keys(unsent).length > 0;
  $("sync").className = problem ? "bad" : "";
  const time = !match.start ? "" : match.done && match.end ? `${match.start} – ${match.end}` : `Bắt đầu ${match.start}`;
  const saved = problem || (waiting ? "Đang lưu…" : match.a === null ? "Chưa bắt đầu" : "Đã lưu");
  $("sync").replaceChildren(...[time, saved].filter(Boolean).map((line) => el("span", "", line)));
}

function change(patch) {
  Object.assign(match, patch);
  confirming = false;
  unsent[match.no] = { a: match.a, b: match.b, done: match.done, start: match.start, end: match.end, at: Date.now() };
  store.set("asahi-unsent", unsent);
  draw();
  flush();
}

for (const plus of document.querySelectorAll(".plus")) plus.addEventListener("click", () => {
  const side = plus.dataset.side;
  if (match[side] < 99) change({ [side]: match[side] + 1 });
});
for (const minus of document.querySelectorAll(".minus")) minus.addEventListener("click", () => {
  const side = minus.dataset.side;
  if (match[side] > 0) change({ [side]: match[side] - 1 });
});
$("finish").addEventListener("click", () => {
  if (match.a === null) change({ a: 0, b: 0, start: clock() });
  // Mở lại để sửa điểm thì giữ giờ kết thúc cũ, khỏi phải nhớ lại.
  else if (match.done) change({ done: false });
  else if (match.a === 0 && match.b === 0) change({ a: null, b: null, start: null, end: null });
  else if (!confirming) { confirming = true; draw(); }
  else change({ done: true, end: match.end ?? clock() });
});
$("back").addEventListener("click", pick);

// Mỗi lúc chỉ gửi một gói, luôn là điểm mới nhất của trận; bấm nhanh thì các lần bấm gộp lại.
async function flush() {
  if (sending || !pin) return;
  clearTimeout(retry);
  // Trận đang chấm đi trước, để một trận cũ bị lỗi không chặn nó.
  const no = match && unsent[match.no] ? String(match.no) : Object.keys(unsent)[0];
  if (no === undefined) return status();
  sending = true;
  status();
  const state = unsent[no];
  let next = 0;
  try {
    const r = await post({ no: Number(no), device, ...state });
    if (r.ok) {
      problem = "";
      justSent[no] = { ...state, at: Date.now() };
      if (unsent[no] === state) delete unsent[no];
      store.set("asahi-unsent", unsent);
    } else if (r.error === "pin") {
      pin = null;
      store.set("asahi-pin", null);
      login("Mã PIN đã đổi. Nhập lại để gửi nốt điểm đang giữ trên máy.");
    } else {
      problem = `${ERRORS[r.error] ?? ERRORS.server} Đang thử lại.`;
      next = RETRY_MS;
    }
  } catch {
    problem = "Mất mạng, điểm giữ trên máy.";
    next = RETRY_MS;
  }
  sending = false;
  status();
  if (Object.keys(unsent).length) retry = setTimeout(flush, next);
}
addEventListener("online", flush);

// Giữ màn hình sáng trong lúc chấm; máy không hỗ trợ thì thôi.
async function keepAwake() {
  try { await navigator.wakeLock?.request("screen"); } catch { /* pin yếu hoặc trang đang ẩn */ }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && match) keepAwake(); });

if (!SCORE_URL) {
  login("Trang này chưa nối với sheet. Làm theo mục Trang trọng tài trong README.");
  $("login").querySelector("button").disabled = true;
} else if (pin) { flush(); pick(); }
else login();
