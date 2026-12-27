// Optional Google Account (OAuth2 via Google Identity Services) direct Sheets API v4 helper.
// Works in the browser when the user enters their own Google Cloud OAuth 2.0 Web Client ID.

const SCOPES = 'https://www.googleapis.com/auth/spreadsheets';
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

let cachedAccessToken = null;
let cachedTokenExpiry = 0;

export function isGoogleScriptLoaded() {
  return Boolean(window.google && window.google.accounts && window.google.accounts.oauth2);
}

export function hasActiveGoogleToken() {
  return Boolean(cachedAccessToken && Date.now() < cachedTokenExpiry - 30_000);
}

export function clearGoogleToken() {
  if (cachedAccessToken && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(cachedAccessToken, () => {});
    } catch {
      // ignore
    }
  }
  cachedAccessToken = null;
  cachedTokenExpiry = 0;
}

export function connectGoogleAccount(clientId) {
  return new Promise((resolve, reject) => {
    if (!clientId) {
      reject(new Error('Please enter your Google OAuth Client ID first.'));
      return;
    }
    if (!isGoogleScriptLoaded()) {
      reject(new Error('Google Identity Services script is still loading or blocked offline.'));
      return;
    }
    try {
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: SCOPES,
        callback: (response) => {
          if (response.error) {
            reject(new Error(response.error_description || response.error));
            return;
          }
          cachedAccessToken = response.access_token;
          cachedTokenExpiry = Date.now() + (response.expires_in || 3500) * 1000;
          resolve({
            accessToken: cachedAccessToken,
            expiresAt: cachedTokenExpiry,
          });
        },
        error_callback: (err) => {
          reject(new Error(err?.message || 'Google sign-in popup was closed or blocked.'));
        },
      });
      tokenClient.requestAccessToken({ prompt: hasActiveGoogleToken() ? '' : 'consent' });
    } catch (err) {
      reject(err);
    }
  });
}

async function ensureToken(clientId) {
  if (hasActiveGoogleToken()) return cachedAccessToken;
  const res = await connectGoogleAccount(clientId);
  return res.accessToken;
}

export async function fetchGoogleUserEmail(accessToken) {
  try {
    const resp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data.email || null;
  } catch {
    return null;
  }
}

export async function upsertRecordsViaSheetsApi({ clientId, spreadsheetId, sheetName = 'Sheet1', records }) {
  const token = await ensureToken(clientId);
  const range = `${sheetName}!A:H`;
  const getResp = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!getResp.ok) {
    const errText = await getResp.text();
    throw new Error(`Sheets API read failed (${getResp.status}): ${errText.slice(0, 200)}`);
  }
  const sheetData = await getResp.json();
  const rows = sheetData.values || [];

  // Ensure header row exists
  if (rows.length === 0) {
    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${sheetName}!A1:H1`)}?valueInputOption=USER_ENTERED`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: [HEADERS] }),
      },
    );
    rows.push(HEADERS);
  }

  const idRowMap = new Map();
  for (let i = 1; i < rows.length; i++) {
    const existingId = String(rows[i][2] || '').trim().toUpperCase();
    if (existingId) idRowMap.set(existingId, i + 1);
  }

  const updates = [];
  const appends = [];

  for (const r of records) {
    const vals = [
      r.name || '',
      r.course || '',
      r.certificateId || '',
      r.startDate || '',
      r.endDate || '',
      r.performanceRating || '',
      r.grade || '',
      r.certificateType || '',
    ];
    const key = String(r.certificateId || '').trim().toUpperCase();
    if (key && idRowMap.has(key)) {
      const rowNum = idRowMap.get(key);
      updates.push({
        range: `${sheetName}!A${rowNum}:H${rowNum}`,
        values: [vals],
      });
    } else {
      appends.push(vals);
    }
  }

  if (updates.length > 0) {
    const batchResp = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: updates,
        }),
      },
    );
    if (!batchResp.ok) {
      throw new Error(`Sheets API update failed (${batchResp.status}).`);
    }
  }

  if (appends.length > 0) {
    const appResp = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${sheetName}!A:H`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: appends }),
      },
    );
    if (!appResp.ok) {
      throw new Error(`Sheets API append failed (${appResp.status}).`);
    }
  }

  return { updated: updates.length, appended: appends.length };
}
