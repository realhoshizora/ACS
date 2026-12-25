import { test } from "node:test";
import assert from "node:assert/strict";
import { fakeGoogle } from "./fake-google.mjs";

const setup = (pin) => {
  const rows = [["Trận", "Tỉ số", "", "", "Check"], [1, "", "-", "", false], [2, 5, "-", 6, false]];
  return { rows, post: fakeGoogle(rows, pin) };
};
const req = (o) => ({ pin: "bimat1", device: "d1", at: 1, done: false, ...o });

test("ghi đúng ô điểm của đúng trận, giữ nguyên trận khác", () => {
  const { rows, post } = setup();
  assert.deepEqual(post(req({ no: 1, a: 21, b: 0, done: true })), { ok: true });
  assert.deepEqual(rows[1], [1, 21, "-", 0, true]);
  assert.deepEqual(rows[2], [2, 5, "-", 6, false]);
});

test("sai PIN hoặc chưa đặt PIN thì không ghi", () => {
  const { rows, post } = setup();
  assert.equal(post(req({ pin: "sai", no: 1, a: 1, b: 0 })).error, "pin");
  assert.equal(rows[1][1], "");
  assert.equal(setup(null).post(req({ pin: null, no: 1, a: 1, b: 0 })).error, "no-pin");
});

test("từ chối điểm không hợp lệ và kết thúc khi hòa", () => {
  const { rows, post } = setup();
  for (const bad of [{ a: -1, b: 0 }, { a: 1.5, b: 0 }, { a: "=1", b: 0 }, { a: 100, b: 0 }, { a: null, b: 3 }, { a: 20, b: 20, done: true }])
    assert.equal(post(req({ no: 1, ...bad })).error, "invalid");
  assert.equal(post(req({ no: 99, a: 1, b: 0 })).error, "layout");
  assert.equal(post("không phải json").error, "server");
  assert.equal(rows[1][1], "");
});

test("gói cũ tới trễ không ghi đè điểm mới", () => {
  const { rows, post } = setup();
  post(req({ no: 1, a: 3, b: 0, at: 20 }));
  assert.equal(post(req({ no: 1, a: 2, b: 0, at: 10 })).ok, true);
  assert.equal(rows[1][1], 3);
});

test("hủy bắt đầu thì xóa điểm", () => {
  const { rows, post } = setup();
  post(req({ no: 2, a: null, b: null }));
  assert.deepEqual(rows[2], [2, "", "-", "", false]);
});
