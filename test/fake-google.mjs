// Google giả, đủ để chạy cham-diem.gs trong node trên một bảng rows nằm trong bộ nhớ.
import vm from "node:vm";
import { readFileSync } from "node:fs";

export function fakeGoogle(rows, pin = "bimat1") {
  const cache = new Map();
  const sheet = {
    getSheetId: () => 1480354640,
    getDataRange: () => ({ getValues: () => rows.map((r) => [...r]) }),
    getRange: (r, c) => ({
      setNumberFormat() { return this; },
      setValue: (v) => { rows[r - 1][c - 1] = v; },
    }),
  };
  const ctx = vm.createContext({
    console: { error() {} },
    Utilities: { sleep() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => pin }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: { getScriptCache: () => ({ get: (k) => cache.get(k) ?? null, put: (k, v) => cache.set(k, v) }) },
    SpreadsheetApp: { getActive: () => ({ getSheets: () => [sheet] }), flush() {} },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ setMimeType: () => text }) },
  });
  vm.runInContext(readFileSync(new URL("../google-apps-script/cham-diem.gs", import.meta.url), "utf8"), ctx);
  return (body) => JSON.parse(ctx.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }));
}
