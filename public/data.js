// Đọc Google Sheet của giải và tính điểm.
const SHEET = "https://docs.google.com/spreadsheets/d/18qJdLs-Ssc1MXX0cp9gTB_RwtdJBOoiv8APOJBSgb4U";
const GID = "1480354640";
const WIN_POINTS = 3;

// Địa chỉ Apps Script để trang trọng tài ghi điểm (dạng https://script.google.com/macros/s/.../exec). Cách lấy: README.md.
export const SCORE_URL = "https://script.google.com/macros/s/AKfycbyaxNu13BD6mUp0l1r2SXylgV5GxH8kE7wt9vSGgTp1KUxsppCv1Im7uGzx_7-RgM_T/exec";

export async function loadTournament() {
  const res = await fetch(`${SHEET}/export?format=csv&gid=${GID}`, {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Sheet trả về lỗi ${res.status}`);
  return readTournament(await res.text());
}

export function parseCsv(text) {
  const rows = [[]];
  let cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "," || c === "\n") {
      rows.at(-1).push(cell.trim());
      cell = "";
      if (c === "\n") rows.push([]);
    } else cell += c;
  }
  rows.at(-1).push(cell.trim());
  return rows;
}

const score = (s) => (/^\d+$/.test(s) ? Number(s) : null);
// Nhận cả "9:05" gõ tay lẫn "19:05:00" khi Google Sheet tự định dạng.
const time = (s) => /^(\d{1,2}:\d{2})(:\d{2})?$/.exec(s ?? "")?.[1].padStart(5, "0") ?? null;
const pair = (s) => s.split(/\s+[–—-]\s+/).filter(Boolean);

export function readTournament(csv) {
  const [head, ...rows] = parseCsv(csv);
  const col = (name) => {
    const i = head.indexOf(name);
    if (i < 0) throw new Error(`Sheet thiếu cột "${name}"`);
    return i;
  };
  const c = {
    name: col("Tên"), tier: col("Hạng"), label: col("Trình"),
    teamA: col("Bảng A"), teamB: col("Bảng B"),
    no: col("Trận"), type: col("Loại cặp"), pairA: col("Bảng 1"), score: col("Tỉ số"), pairB: col("Bảng 2"), check: col("Check"),
  };

  // Hai cột này do script thêm vào, nên sheet chưa có cũng không sao.
  const cStart = head.indexOf("Bắt đầu"), cEnd = head.indexOf("Kết thúc");

  const players = rows.filter((r) => r[c.name]).map((r) => ({ name: r[c.name], tier: r[c.tier], label: r[c.label] }));
  const known = new Set(players.map((p) => p.name));
  // Cột Bảng A/B còn chứa ghi chú như "Đây là ví dụ", nên chỉ nhận tên có trong danh sách người chơi.
  const team = (i) => rows.map((r) => r[i]).filter((n) => known.has(n));

  const matches = rows.filter((r) => /^\d+$/.test(r[c.no]) && r[c.pairA] && r[c.pairB]).map((r) => {
    // "Tỉ số" là ba ô gộp: điểm A, dấu gạch, điểm B.
    const a = score(r[c.score]), b = score(r[c.score + 2]);
    const decided = r[c.check].toUpperCase() === "TRUE" && a !== null && b !== null && a !== b;
    return {
      no: Number(r[c.no]), type: r[c.type], a: pair(r[c.pairA]), b: pair(r[c.pairB]),
      scoreA: a ?? 0, scoreB: b ?? 0,
      state: decided ? "done" : a !== null || b !== null ? "live" : "next",
      start: time(r[cStart]), end: time(r[cEnd]),
      winner: decided ? (a > b ? "a" : "b") : null,
    };
  });

  const points = (side) => matches.filter((m) => m.winner === side).length * WIN_POINTS;
  return { players, teamA: team(c.teamA), teamB: team(c.teamB), matches, pointsA: points("a"), pointsB: points("b") };
}
