// Nhận điểm từ trang trọng tài và ghi vào sheet. Cách cài: xem README.md.
const SHEET_GID = 1480354640;
const VERSION = 2;

function doPost(e) {
  let result;
  try {
    result = save(JSON.parse(e.postData.contents));
  } catch (err) {
    console.error(err);
    result = { ok: false, error: "server" };
  }
  return ContentService.createTextOutput(JSON.stringify({ ...result, version: VERSION })).setMimeType(ContentService.MimeType.JSON);
}

function save(req) {
  const pin = PropertiesService.getScriptProperties().getProperty("PIN");
  if (!pin) return { ok: false, error: "no-pin" };
  if (String(req.pin) !== pin) {
    Utilities.sleep(1500); // làm chậm việc dò mã
    return { ok: false, error: "pin" };
  }
  if (req.no === undefined) return { ok: true }; // chỉ kiểm tra PIN

  const { no, a, b, done, device, at, start, end } = req;
  const point = (n) => Number.isInteger(n) && n >= 0 && n <= 99;
  const time = (t) => t === undefined || t === null || /^\d{2}:\d{2}$/.test(t);
  const cleared = a === null && b === null && !done;
  if (!Number.isInteger(no) || !(cleared || (point(a) && point(b))) || (done && a === b) || !time(start) || !time(end)) return { ok: false, error: "invalid" };

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    // Mạng chậm có thể đưa gói cũ tới sau gói mới của cùng một máy: bỏ gói cũ.
    const cache = CacheService.getScriptCache();
    const key = `${no}:${device}`;
    if (Number(cache.get(key)) >= at) return { ok: true };

    const sheet = SpreadsheetApp.getActive().getSheets().find((s) => s.getSheetId() === SHEET_GID);
    const rows = sheet.getDataRange().getValues();
    const col = (name) => rows[0].findIndex((h) => String(h).trim() === name);
    const cNo = col("Trận"), cScore = col("Tỉ số"), cCheck = col("Check");
    const row = rows.findIndex((r, i) => i > 0 && Number(r[cNo]) === no);
    if (cNo < 0 || cScore < 0 || cCheck < 0 || row < 0) return { ok: false, error: "layout" };

    sheet.getRange(row + 1, cScore + 1).setValue(a ?? "");
    sheet.getRange(row + 1, cScore + 3).setValue(b ?? "");
    sheet.getRange(row + 1, cCheck + 1).setValue(Boolean(done));
    // Giờ là chữ "19:05" theo đồng hồ máy trọng tài, để múi giờ của sheet không làm lệch.
    for (const [name, value] of [["Bắt đầu", start], ["Kết thúc", end]]) {
      if (value === undefined) continue;
      let c = col(name);
      if (c < 0) {
        c = rows[0].push(name) - 1;
        sheet.getRange(1, c + 1).setValue(name);
      }
      sheet.getRange(row + 1, c + 1).setNumberFormat("@").setValue(value ?? "");
    }
    SpreadsheetApp.flush();
    cache.put(key, String(at), 21600);
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
