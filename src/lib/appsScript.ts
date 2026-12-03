// Mã Google Apps Script để dán vào Sheet (Tiện ích mở rộng → Apps Script).
// Hiển thị + cho tải về ở trang Cài đặt.
export const APPS_SCRIPT_CODE = String.raw`/**
 * KHO SỈ GIỎ QUÀ ĐÀ NẴNG - API đồng bộ Google Sheet + lưu ảnh Google Drive
 * 1. Đổi SECRET bên dưới thành mã riêng của bạn (nhập y hệt vào web).
 * 2. Chạy hàm setup() 1 lần để cấp quyền.
 * 3. Triển khai > Tùy chọn triển khai mới > Ứng dụng web
 *    (Thực thi với: Tôi · Người có quyền truy cập: Bất kỳ ai).
 */
const SECRET = 'doi-ma-bi-mat-nay';
const FOLDER_NAME = 'Kho Gio Qua - Anh san pham';

function setup() {
  getFolder_();
  SpreadsheetApp.getActive().getName();
  Logger.log('OK - đã cấp quyền xong. Giờ hãy Triển khai thành Ứng dụng web.');
}

function doGet() {
  return json_({ ok: true, msg: 'API Kho Gio Qua dang chay' });
}

function doPost(e) {
  try {
    const req = JSON.parse(e.postData.contents);
    if (req.secret !== SECRET) return json_({ ok: false, error: 'Sai mã bí mật' });
    if (req.action === 'ping') return json_({ ok: true, sheet: SpreadsheetApp.getActive().getName() });
    if (req.action === 'sync') return json_(sync_(req));
    if (req.action === 'upload') return json_(upload_(req));
    if (req.action === 'deleteFile') return json_(deleteFile_(req));
    return json_({ ok: false, error: 'Không rõ thao tác: ' + req.action });
  } catch (err) {
    return json_({ ok: false, error: String((err && err.message) || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ================= ĐỒNG BỘ ================= */
function sync_(req) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.getActive();
    const out = {};
    req.tables.forEach(function (t) { out[t.name] = syncTable_(ss, t); });
    return { ok: true, tables: out, serverTime: Date.now() };
  } finally {
    lock.releaseLock();
  }
}

function ms_(v) {
  if (v instanceof Date) return v.getTime();
  return Number(v) || 0;
}

function syncTable_(ss, t) {
  var sh = ss.getSheetByName(t.name);
  if (!sh) sh = ss.insertSheet(t.name);
  const H = t.headers, n = H.length, U = n - 1;
  const dateCols = t.dateCols || [];

  var dirty = !!t.replace || (t.upserts || []).length > 0 || (t.deletes || []).length > 0;
  const head = sh.getRange(1, 1, 1, n).getValues()[0];
  if (head.join('|') !== H.join('|')) {
    sh.getRange(1, 1, 1, n).setValues([H]).setFontWeight('bold')
      .setBackground('#a51d14').setFontColor('#fff8ef');
    sh.setFrozenRows(1);
  }

  const last = sh.getLastRow();
  var rows = [];
  if (last > 1) {
    const rg = sh.getRange(2, 1, last - 1, n);
    const vals = rg.getValues(), fs = rg.getFormulas();
    rows = vals.map(function (r, i) { return r.map(function (v, j) { return fs[i][j] ? fs[i][j] : v; }); });
    // Dòng thêm tay trên Sheet (chưa có ID) -> tự cấp ID
    rows.forEach(function (r) {
      const hasData = r.some(function (v, j) { return j > 0 && j < U && v !== '' && String(v).charAt(0) !== '='; });
      if (String(r[0]).trim() === '' && hasData) {
        r[0] = Utilities.getUuid().slice(0, 8);
        r[U] = new Date();
        dirty = true;
      }
    });
    rows = rows.filter(function (r) { return String(r[0]).trim() !== ''; });
  }
  if (t.replace) rows = [];

  const idx = {};
  rows.forEach(function (r, i) { idx[String(r[0])] = i; });
  (t.upserts || []).forEach(function (r) {
    const id = String(r[0]);
    const i = idx[id];
    if (i === undefined) { idx[id] = rows.length; rows.push(r); }
    else if (ms_(r[U]) >= ms_(rows[i][U])) rows[i] = r;
  });

  const del = {};
  (t.deletes || []).forEach(function (d) { del[String(d.id)] = d.at; });
  rows = rows.filter(function (r) {
    const id = String(r[0]);
    return !(id in del && ms_(r[U]) <= del[id]);
  });

  rows = rows.map(function (r) {
    return r.map(function (v, j) { return dateCols.indexOf(j) >= 0 && typeof v === 'number' && v > 0 ? new Date(v) : v; });
  });

  // Chỉ đọc (không có gì thay đổi) -> trả dữ liệu luôn, không ghi lại Sheet
  if (!dirty) {
    if (last < 2) return [];
    return sh.getRange(2, 1, last - 1, n).getValues()
      .filter(function (r) { return String(r[0]).trim() !== ''; })
      .map(function (r) { return r.map(function (v) { return v instanceof Date ? v.getTime() : v; }); });
  }

  if (last > 1) sh.getRange(2, 1, last - 1, n).clearContent();
  if (rows.length) {
    (t.textCols || []).forEach(function (c) { sh.getRange(2, c + 1, rows.length, 1).setNumberFormat('@'); });
    dateCols.forEach(function (c) { sh.getRange(2, c + 1, rows.length, 1).setNumberFormat('dd/MM/yyyy HH:mm'); });
    (t.moneyCols || []).forEach(function (c) { sh.getRange(2, c + 1, rows.length, 1).setNumberFormat('#,##0'); });
    sh.getRange(2, 1, rows.length, n).setValues(rows);
  }
  SpreadsheetApp.flush();
  if (!rows.length) return [];
  return sh.getRange(2, 1, rows.length, n).getValues().map(function (r) {
    return r.map(function (v) { return v instanceof Date ? v.getTime() : v; });
  });
}

/* Sửa tay trên Sheet -> tự cập nhật cột "Cập nhật" để app biết dòng mới hơn */
function onEdit(e) {
  const sh = e.range.getSheet();
  if (sh.getName().indexOf('APP_') !== 0 || e.range.getRow() < 2) return;
  const n = sh.getLastColumn();
  if (sh.getRange(1, n).getValue() !== 'Cập nhật' || e.range.getColumn() === n) return;
  const rows = e.range.getNumRows(), now = new Date(), arr = [];
  for (var i = 0; i < rows; i++) arr.push([now]);
  sh.getRange(e.range.getRow(), n, rows, 1).setValues(arr);
}

/* ================= ẢNH (Google Drive) ================= */
function getFolder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function upload_(req) {
  const blob = Utilities.newBlob(Utilities.base64Decode(req.data), req.mime || 'image/jpeg', req.name || 'anh.jpg');
  const f = getFolder_().createFile(blob);
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, id: f.getId(), url: 'https://lh3.googleusercontent.com/d/' + f.getId() };
}

function deleteFile_(req) {
  try { DriveApp.getFileById(req.id).setTrashed(true); } catch (e) {}
  return { ok: true };
}
`;
