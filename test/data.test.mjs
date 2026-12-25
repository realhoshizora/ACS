import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCsv, readTournament } from "../public/data.js";

const HEAD = "STT,Tên,Hạng,Trình,,,,Bảng A,Bảng B,,Trận,Loại cặp,Điểm,Bảng 1,Tỉ số,,,Bảng 2,Điểm,Check";
const sheet = (...scores) => [HEAD, ...scores.map(([a, b, check], i) =>
  `${i + 1},P${i},S,,,1,S,P${i},Đây là ví dụ,,${i + 1},SS,0,Mạnh – Duy,${a},-,${b},Thành – Trụ,3,${check}`)].join("\r\n");

test("trận chưa đánh không ai được điểm, dù công thức trong sheet cho Bảng B 3 điểm", () => {
  const t = readTournament(sheet(["", "", "FALSE"]));
  assert.equal(t.matches[0].state, "next");
  assert.deepEqual([t.pointsA, t.pointsB], [0, 0]);
});

test("có tỉ số mà chưa tick là đang đánh, chưa cộng điểm", () => {
  const t = readTournament(sheet(["14", "11", "FALSE"], ["0", "", "FALSE"]));
  assert.deepEqual(t.matches.map((m) => m.state), ["live", "live"]);
  assert.equal(t.pointsA, 0);
});

test("tick Check thì đội thắng được 3 điểm", () => {
  const t = readTournament(sheet(["21", "18", "TRUE"], ["9", "21", "TRUE"], ["21", "3", "TRUE"]));
  assert.deepEqual([t.pointsA, t.pointsB], [6, 3]);
});

test("tick nhầm khi hòa hoặc chưa có tỉ số thì không tính là xong", () => {
  const t = readTournament(sheet(["20", "20", "TRUE"], ["", "", "TRUE"]));
  assert.deepEqual(t.matches.map((m) => m.state), ["live", "next"]);
});

test("tách cặp đấu và bỏ ghi chú khỏi đội hình", () => {
  const t = readTournament(sheet(["", "", "FALSE"]));
  assert.deepEqual(t.matches[0].a, ["Mạnh", "Duy"]);
  assert.deepEqual([t.teamA, t.teamB], [["P0"], []]);
});

test("CSV có dấu phẩy, nháy kép và xuống dòng trong ô", () => {
  assert.deepEqual(parseCsv('a,"b, ""c""\nd"\r\ne,f'), [["a", 'b, "c"\nd'], ["e", "f"]]);
});

test("sheet đổi cấu trúc hoặc bị khóa thì báo lỗi rõ", () => {
  assert.throws(() => readTournament("<html>Sign in</html>"), /thiếu cột "Tên"/);
});

test("đọc giờ bắt đầu, kết thúc; thiếu cột hoặc ô trống thì bỏ qua", () => {
  const [head, one, two] = sheet(["21", "9", "TRUE"], ["", "", "FALSE"]).split("\r\n");
  const t = readTournament([`${head},Bắt đầu,Kết thúc`, `${one},9:05,19:31:00`, `${two},,`].join("\n"));
  assert.deepEqual(t.matches.map((m) => [m.start, m.end]), [["09:05", "19:31"], [null, null]]);
  assert.equal(readTournament(sheet(["", "", "FALSE"])).matches[0].start, null);
});
