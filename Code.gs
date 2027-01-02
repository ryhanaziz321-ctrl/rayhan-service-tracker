/**
 * Rayhan Service Tracker — Google Apps Script Web App API
 *
 * PENTING: Ubah ADMIN_PASSWORD di bawah ini sebelum melakukan Deploy!
 *
 * Cara deploy:
 * 1. Buat Google Sheet baru di Google Drive.
 * 2. Buka menu Extensions → Apps Script.
 * 3. Hapus kode bawaan, tempel seluruh isi file Code.gs ini, ubah ADMIN_PASSWORD, lalu simpan (Ctrl+S).
 * 4. Klik Deploy → New deployment → pilih jenis "Web app".
 * 5. Execute as: "Me" | Who has access: "Anyone".
 * 6. Klik Deploy, izinkan akses akun Google Anda.
 * 7. Salin URL Web App (berakhiran /exec) ke menu "Pengaturan Usaha" di Rayhan Service Tracker.
 */

const ADMIN_PASSWORD = 'rayhan123';
const SHEET_NAME = 'Servis';

const HEADERS = [
  'id',
  'notaCode',
  'customerName',
  'whatsapp',
  'deviceType',
  'customDevice',
  'brandModel',
  'issue',
  'estimatedCost',
  'finalCost',
  'techNote',
  'dateIn',
  'status',
  'completedAt',
  'createdAt',
  'updatedAt',
  'isSample'
];

/**
 * Mengambil atau membuat sheet "Servis" beserta baris header otomatis.
 */
function getOrCreateSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#191426');
    headerRange.setFontColor('#f1ecff');
    sheet.setFrozenRows(1);

    // Format kolom teks agar angka 0 di depan nomor WA & tanggal tidak hilang
    const textCols = ['whatsapp', 'dateIn', 'completedAt', 'notaCode', 'id'];
    textCols.forEach((colName) => {
      const colIdx = HEADERS.indexOf(colName) + 1;
      if (colIdx > 0) {
        sheet.getRange(2, colIdx, 999, 1).setNumberFormat('@');
      }
    });
  }

  return sheet;
}

/**
 * Membuat respons JSON standar.
 */
function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Ekstrak angka urutan dari kode nota, mis. "RST-012" -> 12.
 */
function extractSeq_(notaCode) {
  const match = String(notaCode || '').match(/(\d+)$/);
  return match ? parseInt(match[1], 10) : 0;
}

/**
 * Ubah satu baris sheet menjadi objek record lengkap (khusus Mode Pemilik).
 */
function rowToRecord_(row) {
  const obj = {};
  HEADERS.forEach((key, idx) => {
    let val = row[idx];
    if (key === 'estimatedCost') {
      obj[key] = (val === '' || val === null || val === undefined) ? 0 : Number(val) || 0;
    } else if (key === 'finalCost') {
      obj[key] = (val === '' || val === null || val === undefined) ? null : Number(val);
    } else if (key === 'isSample') {
      obj[key] = val === true || String(val).toLowerCase() === 'true';
    } else if (key === 'completedAt') {
      obj[key] = val ? String(val).slice(0, 10) : null;
    } else if (key === 'dateIn') {
      obj[key] = val ? String(val).slice(0, 10) : '';
    } else {
      obj[key] = (val === null || val === undefined) ? '' : String(val);
    }
  });
  return obj;
}

/**
 * Ubah record lengkap menjadi versi publik aman untuk Mode Pengunjung.
 * Membuang field sensitif: id, notaCode, customerName, whatsapp, biaya, techNote, tanggal.
 */
function toPublicRecord_(record) {
  return {
    deviceType: record.deviceType || 'Lainnya',
    customDevice: record.customDevice || '',
    brandModel: record.brandModel || '',
    issue: record.issue || '',
    status: record.status || 'Selesai'
  };
}

/**
 * Ubah objek record menjadi array baris sesuai urutan HEADERS.
 */
function recordToRow_(record) {
  return HEADERS.map((key) => {
    const val = record ? record[key] : '';
    if (key === 'estimatedCost') {
      return (val === '' || val === null || val === undefined) ? 0 : Number(val) || 0;
    }
    if (key === 'finalCost') {
      return (val === '' || val === null || val === undefined) ? '' : Number(val);
    }
    if (key === 'isSample') {
      return Boolean(val);
    }
    if (key === 'completedAt') {
      return val ? String(val).slice(0, 10) : '';
    }
    if (key === 'dateIn') {
      return val ? String(val).slice(0, 10) : '';
    }
    return (val === null || val === undefined) ? '' : String(val);
  });
}

/**
 * Baca seluruh record dari sheet.
 */
function readAllRecords_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return { records: [], nextSeq: 1 };
  }

  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  const records = [];
  let maxSeq = 0;

  for (let i = 0; i < values.length; i++) {
    const id = values[i][0];
    if (!id) continue;
    const rec = rowToRecord_(values[i]);
    records.push(rec);
    const seq = extractSeq_(rec.notaCode);
    if (seq > maxSeq) maxSeq = seq;
  }

  return {
    records: records,
    nextSeq: maxSeq + 1
  };
}

/**
 * Cari nomor baris (1-indexed) berdasarkan id record. Mengembalikan -1 jika tidak ditemukan.
 */
function findRowById_(sheet, id) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1 || !id) return -1;
  const target = String(id);
  const idValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let i = 0; i < idValues.length; i++) {
    if (String(idValues[i][0]) === target) {
      return i + 2;
    }
  }
  return -1;
}

/**
 * Handler GET:
 * - Jika parameter `key` cocok dengan ADMIN_PASSWORD -> kembalikan semua data lengkap.
 * - Jika tidak ada `key` atau `key` salah -> hanya kembalikan data Selesai / Sudah Diambil
 *   tanpa field sensitif (namaPelanggan, noWa, biaya, noNota, catatan teknisi).
 */
function doGet(e) {
  try {
    const key = (e && e.parameter && e.parameter.key) ? String(e.parameter.key) : '';
    const verifyOnly = (e && e.parameter && e.parameter.verify === '1');
    const isAdmin = key !== '' && key === ADMIN_PASSWORD;

    if (verifyOnly && !isAdmin) {
      return jsonResponse_({
        ok: false,
        isAdmin: false,
        error: 'Password / PIN pemilik salah.'
      });
    }

    const sheet = getOrCreateSheet_();
    const data = readAllRecords_(sheet);

    if (isAdmin) {
      return jsonResponse_({
        ok: true,
        isAdmin: true,
        action: 'getAll',
        records: data.records,
        nextSeq: data.nextSeq,
        serverTime: new Date().toISOString()
      });
    }

    const publicRecords = data.records
      .filter((r) => r.status === 'Selesai' || r.status === 'Sudah Diambil')
      .map(toPublicRecord_);

    return jsonResponse_({
      ok: true,
      isAdmin: false,
      action: 'getPublic',
      records: publicRecords,
      serverTime: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}

/**
 * Handler POST — Wajib memvalidasi `key === ADMIN_PASSWORD` sebelum mengizinkan
 * tambah, edit, ubah status, hapus, atau sinkronisasi massal.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(rawBody);
    const key = String(body.key || '');

    if (key !== ADMIN_PASSWORD) {
      return jsonResponse_({
        ok: false,
        unauthorized: true,
        error: 'Unauthorized: Password / PIN pemilik tidak valid.'
      });
    }

    const action = String(body.action || '').trim();
    const sheet = getOrCreateSheet_();

    if (action === 'add') {
      const rec = body.record;
      if (!rec || !rec.id) {
        return jsonResponse_({ ok: false, error: 'Record tidak valid atau id kosong.' });
      }
      const existingRow = findRowById_(sheet, rec.id);
      const rowData = recordToRow_(rec);
      if (existingRow !== -1) {
        sheet.getRange(existingRow, 1, 1, HEADERS.length).setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
      const latest = readAllRecords_(sheet);
      return jsonResponse_({
        ok: true,
        action: 'add',
        id: rec.id,
        nextSeq: latest.nextSeq,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'update') {
      const rec = body.record;
      if (!rec || !rec.id) {
        return jsonResponse_({ ok: false, error: 'Record tidak valid atau id kosong.' });
      }
      const rowNum = findRowById_(sheet, rec.id);
      const rowData = recordToRow_(rec);
      if (rowNum !== -1) {
        sheet.getRange(rowNum, 1, 1, HEADERS.length).setValues([rowData]);
      } else {
        sheet.appendRow(rowData);
      }
      return jsonResponse_({
        ok: true,
        action: 'update',
        id: rec.id,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'updateStatus') {
      const id = String(body.id || '');
      const status = String(body.status || '');
      const completedAt = body.completedAt ? String(body.completedAt).slice(0, 10) : '';
      const updatedAt = body.updatedAt || new Date().toISOString();

      const rowNum = findRowById_(sheet, id);
      if (rowNum === -1) {
        return jsonResponse_({ ok: false, error: 'Data dengan ID tersebut tidak ditemukan.' });
      }

      sheet.getRange(rowNum, HEADERS.indexOf('status') + 1).setValue(status);
      sheet.getRange(rowNum, HEADERS.indexOf('completedAt') + 1).setValue(completedAt);
      sheet.getRange(rowNum, HEADERS.indexOf('updatedAt') + 1).setValue(updatedAt);

      return jsonResponse_({
        ok: true,
        action: 'updateStatus',
        id: id,
        status: status,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'delete') {
      const id = String(body.id || '');
      const rowNum = findRowById_(sheet, id);
      if (rowNum !== -1) {
        sheet.deleteRow(rowNum);
      }
      return jsonResponse_({
        ok: true,
        action: 'delete',
        id: id,
        serverTime: new Date().toISOString()
      });
    }

    if (action === 'replaceAll' || action === 'syncAll') {
      const records = Array.isArray(body.records) ? body.records : [];
      const lastRow = sheet.getLastRow();
      if (lastRow > 1) {
        sheet.getRange(2, 1, lastRow - 1, HEADERS.length).clearContent();
      }
      if (records.length > 0) {
        const rows = records.map(recordToRow_);
        const range = sheet.getRange(2, 1, rows.length, HEADERS.length);
        const textCols = ['whatsapp', 'dateIn', 'completedAt', 'notaCode', 'id'];
        textCols.forEach((colName) => {
          const colIdx = HEADERS.indexOf(colName) + 1;
          if (colIdx > 0) {
            sheet.getRange(2, colIdx, rows.length, 1).setNumberFormat('@');
          }
        });
        range.setValues(rows);
      }
      const latest = readAllRecords_(sheet);
      return jsonResponse_({
        ok: true,
        action: action,
        count: latest.records.length,
        nextSeq: latest.nextSeq,
        serverTime: new Date().toISOString()
      });
    }

    return jsonResponse_({
      ok: false,
      error: 'Aksi tidak dikenali: ' + action
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  } finally {
    lock.releaseLock();
  }
}
