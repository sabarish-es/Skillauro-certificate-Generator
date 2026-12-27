export const SHEET_COLUMNS = [
  'Name',
  'Course',
  'Certificate ID',
  'Start Date',
  'End Date',
  'Performance Rating',
  'Grade',
  'Certificate Type',
];

export const CERTIFICATE_TYPES = ['Course Completion', 'Internship'];

export const PERFORMANCE_OPTIONS = [
  'Outstanding (5/5)',
  'Excellent (5/5)',
  'Very Good (4/5)',
  'Good (3.5/5)',
  'Satisfactory (3/5)',
];

export const GRADE_OPTIONS = ['A+', 'A', 'A-', 'B+', 'B', 'C+', 'C', 'Pass'];

export const DEFAULT_SPREADSHEET_ID = '1yKZohOidtXI_Nr3hMT4wMSTewIi89vOSi2ETnTBF7Wc';
export const DEFAULT_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit?usp=sharing`;

export function formatReadableDate(value) {
  if (!value) return '—';
  const raw = String(value).trim();
  const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const dt = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return raw;
}

export function formatDateRange(start, end) {
  if (!start && !end) return '';
  if (start && end) return `${formatReadableDate(start)} – ${formatReadableDate(end)}`;
  return formatReadableDate(start || end);
}

export function suggestNextCertificateId(records, certificateType) {
  const prefix = certificateType === 'Internship' ? 'SKA-IN-' : 'SKA-CC-';
  let maxNum = 0;
  records.forEach((r) => {
    const id = String(r.certificateId || '').trim().toUpperCase();
    if (id.startsWith(prefix)) {
      const numPart = id.slice(prefix.length).replace(/[^0-9]/g, '');
      const n = parseInt(numPart, 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  });
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

export function recordsToCsv(records) {
  const escape = (v) => {
    const str = String(v ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = SHEET_COLUMNS.map(escape).join(',');
  const lines = records.map((r) =>
    [
      r.name,
      r.course,
      r.certificateId,
      r.startDate,
      r.endDate,
      r.performanceRating,
      r.grade,
      r.certificateType,
    ]
      .map(escape)
      .join(','),
  );
  return [header, ...lines].join('\r\n');
}

export function buildVerifyUrl(certificateId, customBaseUrl) {
  const base = (customBaseUrl || window.location.origin).replace(/\/+$/, '');
  const cleanId = encodeURIComponent(String(certificateId || '').trim().toUpperCase());
  return `${base}/#/verify?id=${cleanId}`;
}

export function getAppsScriptCode({ spreadsheetId = DEFAULT_SPREADSHEET_ID, sheetName = 'Sheet1' } = {}) {
  return `/**
 * SKA Certificate Studio — Google Apps Script Webhook
 * Spreadsheet ID: ${spreadsheetId}
 * Sheet Tab: ${sheetName}
 * Exact Columns: Name | Course | Certificate ID | Start Date | End Date | Performance Rating | Grade | Certificate Type
 *
 * SETUP:
 * 1. Open your Google Sheet -> Extensions -> Apps Script
 * 2. Paste this entire script and click Save (Ctrl+S)
 * 3. Click Deploy -> New deployment -> Select type: Web app
 * 4. Execute as: Me | Who has access: Anyone
 * 5. Click Deploy, authorize, and copy the Web app URL into SKA Certificate Studio!
 */

const SPREADSHEET_ID = '${spreadsheetId}';
const SHEET_NAME = '${sheetName}';
const HEADERS = [
  'Name',
  'Course',
  'Certificate ID',
  'Start Date',
  'End Date',
  'Performance Rating',
  'Grade',
  'Certificate Type',
];

function getSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }
  return sheet;
}

function jsonOut(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// GET handler — health check & optional Certificate ID lookup (?id=SKA-CC-0001)
function doGet(e) {
  try {
    const sheet = getSheet();
    const id = e && e.parameter && e.parameter.id ? String(e.parameter.id).trim().toUpperCase() : '';
    const values = sheet.getDataRange().getValues();
    if (!id) {
      return jsonOut({ ok: true, sheet: SHEET_NAME, rows: Math.max(0, values.length - 1) });
    }
    const headers = values[0] || HEADERS;
    const idCol = headers.findIndex((h) => String(h).toLowerCase().trim() === 'certificate id');
    for (let i = 1; i < values.length; i++) {
      const cellId = String(values[i][idCol >= 0 ? idCol : 2] || '').trim().toUpperCase();
      if (cellId === id) {
        const record = {};
        headers.forEach((h, idx) => { record[h] = values[i][idx]; });
        return jsonOut({ ok: true, found: true, rowNumber: i + 1, record });
      }
    }
    return jsonOut({ ok: true, found: false });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}

// POST handler — insert or update row by Certificate ID
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const sheet = getSheet();
    const rowObj = body.row || {};
    const values = Array.isArray(body.values) && body.values.length === 8
      ? body.values
      : HEADERS.map((h) => rowObj[h] || '');

    const targetId = String(values[2] || '').trim().toUpperCase();
    const data = sheet.getDataRange().getValues();

    // Update existing row if Certificate ID already exists
    if (targetId) {
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][2] || '').trim().toUpperCase() === targetId) {
          sheet.getRange(i + 1, 1, 1, 8).setValues([values]);
          return jsonOut({ ok: true, action: 'updated', rowNumber: i + 1, certificateId: targetId });
        }
      }
    }

    sheet.appendRow(values);
    return jsonOut({ ok: true, action: 'appended', rowNumber: sheet.getLastRow(), certificateId: targetId });
  } catch (err) {
    return jsonOut({ ok: false, error: err.message });
  }
}`;
}
