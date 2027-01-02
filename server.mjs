import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  loadRequestState,
  requestState,
  saveRequestState,
  StateConflictError,
} from './app-state-store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DIST_DIR = path.join(__dirname, 'dist');
const COOKIE_NAME = 'ska_session';
const isHosted = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production' || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

const DEFAULT_SPREADSHEET_ID = '1yKZohOidtXI_Nr3hMT4wMSTewIi89vOSi2ETnTBF7Wc';
const DEFAULT_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit?usp=sharing`;

const SHEET_COLUMNS = [
  'Name',
  'Course',
  'Certificate ID',
  'Start Date',
  'End Date',
  'Performance Rating',
  'Grade',
  'Certificate Type',
];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, keyHex] = stored.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function createInitialDb() {
  const now = new Date().toISOString();
  return {
    secret: crypto.randomBytes(32).toString('hex'),
    users: [
      {
        id: 'user-admin-1',
        name: 'SKA Administrator',
        email: 'admin@ska.edu',
        role: 'admin',
        passwordHash: hashPassword('Admin@123'),
        createdAt: now,
      },
    ],
    settings: {
      organizationName: 'Skillauro',
      spreadsheetUrl: DEFAULT_SPREADSHEET_URL,
      spreadsheetId: DEFAULT_SPREADSHEET_ID,
      sheetName: 'Sheet1',
      gid: '0',
      webhookUrl: '',
      googleClientId: '',
      verifyBaseUrl: '',
      defaultSignatory: 'Authorized Signatory',
      defaultSignatoryTitle: 'Skillauro',
    },
    records: [
      {
        id: 'rec-sample-1',
        name: 'Aarav Sharma',
        course: 'Full Stack Web Development',
        certificateId: 'SKA-CC-0001',
        startDate: '2026-09-01',
        endDate: '2026-11-30',
        performanceRating: 'Excellent (5/5)',
        grade: 'A+',
        certificateType: 'Course Completion',
        syncStatus: 'pending',
        source: 'sample',
        lastSyncedAt: null,
        syncError: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'rec-sample-2',
        name: 'Priya Nair',
        course: 'UI/UX Product Design Internship',
        certificateId: 'SKA-IN-0001',
        startDate: '2026-10-01',
        endDate: '2026-12-15',
        performanceRating: 'Outstanding (5/5)',
        grade: 'A+',
        certificateType: 'Internship',
        syncStatus: 'pending',
        source: 'sample',
        lastSyncedAt: null,
        syncError: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'rec-sample-3',
        name: 'Rohan Verma',
        course: 'Data Science & Machine Learning',
        certificateId: 'SKA-CC-0002',
        startDate: '2026-08-15',
        endDate: '2026-11-15',
        performanceRating: 'Very Good (4/5)',
        grade: 'A',
        certificateType: 'Course Completion',
        syncStatus: 'pending',
        source: 'sample',
        lastSyncedAt: null,
        syncError: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
  };
}

function loadDb() {
  if (!fs.existsSync(DATA_DIR) && !isHosted) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    if (isHosted) throw new Error('Packaged application seed is unavailable.');
    const initial = createInitialDb();
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.secret) parsed.secret = crypto.randomBytes(32).toString('hex');
    if (!Array.isArray(parsed.users)) parsed.users = [];
    if (!Array.isArray(parsed.records)) parsed.records = [];
    if (!parsed.settings) parsed.settings = createInitialDb().settings;
    return parsed;
  } catch (err) {
    console.error('Failed to read DB seed:', err.name);
    if (isHosted) throw new Error('Packaged application seed could not be read.');
    return createInitialDb();
  }
}

let db = loadDb();

function getDb() {
  return requestState.getStore()?.state ?? db;
}

async function saveDb() {
  const context = requestState.getStore();
  if (context?.persistent) {
    await saveRequestState(context);
    return;
  }
  if (isHosted) throw new Error('Persistent application storage is unavailable.');
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  const state = getDb();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
  db = structuredClone(state);
}

function signToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getDb().secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', getDb().secret)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader) {
  const out = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx === -1) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  });
  return out;
}

function getAuthenticatedUser(req) {
  const auth = req.headers.authorization;
  let token = '';
  if (auth && auth.startsWith('Bearer ')) {
    token = auth.slice(7).trim();
  } else {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies[COOKIE_NAME] || '';
  }
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = getDb().users.find((u) => u.id === payload.sub);
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function requireAuth(req, res, next) {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  req.user = user;
  next();
}

function extractSpreadsheetId(urlOrId) {
  if (!urlOrId) return '';
  const str = String(urlOrId).trim();
  const match = str.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(str)) return str;
  return '';
}

function extractGid(url) {
  if (!url) return '0';
  const match = String(url).match(/[?&#]gid=(\d+)/);
  return match ? match[1] : '0';
}

function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell !== ''));
}

function normalizeHeader(h) {
  return String(h || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function mapCsvRowsToRecords(rows) {
  if (!rows || rows.length === 0) return { headers: SHEET_COLUMNS, records: [] };
  const headers = rows[0];
  const norm = headers.map(normalizeHeader);

  const findCol = (aliases) => {
    for (const a of aliases) {
      const idx = norm.indexOf(a);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxName = findCol(['name', 'studentname', 'fullname']);
  const idxCourse = findCol(['course', 'program', 'coursename', 'internship', 'domain']);
  const idxId = findCol(['certificateid', 'certid', 'id', 'certificateno', 'serialnumber']);
  const idxStart = findCol(['startdate', 'fromdate', 'start', 'from']);
  const idxEnd = findCol(['enddate', 'todate', 'end', 'to', 'completiondate']);
  const idxPerf = findCol(['performancerating', 'performance', 'rating']);
  const idxGrade = findCol(['grade', 'score', 'remark']);
  const idxType = findCol(['certificatetype', 'type', 'category']);

  const records = rows
    .slice(1)
    .map((cells, rowIdx) => {
      const certId = idxId >= 0 ? (cells[idxId] || '').trim() : '';
      const name = idxName >= 0 ? (cells[idxName] || '').trim() : '';
      if (!certId && !name) return null;
      return {
        rowNumber: rowIdx + 2,
        name,
        course: idxCourse >= 0 ? (cells[idxCourse] || '').trim() : '',
        certificateId: certId,
        startDate: idxStart >= 0 ? (cells[idxStart] || '').trim() : '',
        endDate: idxEnd >= 0 ? (cells[idxEnd] || '').trim() : '',
        performanceRating: idxPerf >= 0 ? (cells[idxPerf] || '').trim() : '',
        grade: idxGrade >= 0 ? (cells[idxGrade] || '').trim() : '',
        certificateType:
          idxType >= 0
            ? (cells[idxType] || '').trim()
            : certId.toUpperCase().includes('-IN-')
              ? 'Internship'
              : 'Course Completion',
      };
    })
    .filter(Boolean);

  return { headers, records };
}

let sheetCache = {
  key: '',
  fetchedAt: 0,
  data: null,
};

async function fetchLiveSheet({ spreadsheetId, gid = '0', force = false } = {}) {
  const id = spreadsheetId || getDb().settings.spreadsheetId || DEFAULT_SPREADSHEET_ID;
  const tabGid = String(gid || getDb().settings.gid || '0');
  const cacheKey = `${id}:${tabGid}`;
  if (!force && sheetCache.key === cacheKey && Date.now() - sheetCache.fetchedAt < 10_000 && sheetCache.data) {
    return sheetCache.data;
  }
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?format=csv&gid=${encodeURIComponent(tabGid)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'text/csv,text/plain,*/*',
        'User-Agent': 'SKA-Certificate-Studio/1.0',
      },
      redirect: 'follow',
    });
    if (!resp.ok) {
      throw new Error(`Google Sheet returned HTTP ${resp.status}. Make sure link sharing is set to "Anyone with the link can view".`);
    }
    const text = await resp.text();
    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
      throw new Error('Google Sheet returned HTML instead of CSV. Ensure sharing is set to "Anyone with the link can view".');
    }
    const parsedRows = parseCsv(text);
    const mapped = mapCsvRowsToRecords(parsedRows);
    const result = {
      spreadsheetId: id,
      gid: tabGid,
      headers: mapped.headers,
      records: mapped.records,
      fetchedAt: new Date().toISOString(),
    };
    sheetCache = { key: cacheKey, fetchedAt: Date.now(), data: result };
    return result;
  } finally {
    clearTimeout(timeout);
  }
}

async function pushRecordToWebhook(webhookUrl, record, sheetName) {
  const payload = {
    action: 'upsert',
    sheetName: sheetName || 'Sheet1',
    row: {
      Name: record.name,
      Course: record.course,
      'Certificate ID': record.certificateId,
      'Start Date': record.startDate,
      'End Date': record.endDate,
      'Performance Rating': record.performanceRating,
      Grade: record.grade,
      'Certificate Type': record.certificateType,
    },
    values: [
      record.name,
      record.course,
      record.certificateId,
      record.startDate,
      record.endDate,
      record.performanceRating,
      record.grade,
      record.certificateType,
    ],
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15_000);
  try {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(`Webhook returned HTTP ${resp.status}: ${text.slice(0, 200)}`);
    }
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Apps Script can occasionally return plain text on custom scripts
    }
    if (json && json.ok === false) {
      throw new Error(json.error || 'Apps Script reported failure');
    }
    return { ok: true, response: json || text.slice(0, 300) };
  } finally {
    clearTimeout(timeout);
  }
}

function normalizeCertId(id) {
  return String(id || '').trim().toUpperCase();
}

function sanitizeRecordInput(body = {}) {
  return {
    name: String(body.name || body.Name || '').trim(),
    course: String(body.course || body.Course || '').trim(),
    certificateId: String(body.certificateId || body['Certificate ID'] || '').trim().toUpperCase(),
    startDate: String(body.startDate || body['Start Date'] || '').trim(),
    endDate: String(body.endDate || body['End Date'] || '').trim(),
    performanceRating: String(body.performanceRating || body['Performance Rating'] || '').trim(),
    grade: String(body.grade || body.Grade || '').trim(),
    certificateType: String(body.certificateType || body['Certificate Type'] || 'Course Completion').trim(),
  };
}

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '5mb' }));
app.use(async (_req, res, next) => {
  try {
    const context = await loadRequestState(loadDb, isHosted);
    return requestState.run(context, () => next());
  } catch (error) {
    console.error('[api] Persistent storage unavailable:', error.name);
    return res.status(503).json({ error: 'Application storage is temporarily unavailable.' });
  }
});

// Health & Public Info
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'ska-certificate-studio',
    spreadsheetId: getDb().settings.spreadsheetId,
    webhookConfigured: Boolean(getDb().settings.webhookUrl),
    recordCount: getDb().records.length,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/public/info', (_req, res) => {
  res.json({
    organizationName: getDb().settings.organizationName || 'Skillauro',
    msmeRegNo: 'UDYAM-TN-21-0057427',
    spreadsheetId: getDb().settings.spreadsheetId,
    verifyBaseUrl: getDb().settings.verifyBaseUrl || '',
    defaultSignatory: getDb().settings.defaultSignatory || 'Authorized Signatory',
    defaultSignatoryTitle: getDb().settings.defaultSignatoryTitle || 'Skillauro',
  });
});

// Public QR Verification endpoint (NO auth required!)
app.get('/api/public/verify/:certificateId', async (req, res) => {
  const certId = normalizeCertId(req.params.certificateId);
  if (!certId) {
    return res.status(400).json({ verified: false, error: 'Certificate ID is required.' });
  }

  const localMatch = getDb().records.find((r) => normalizeCertId(r.certificateId) === certId);
  let sheetMatch = null;
  let sheetError = null;

  try {
    const live = await fetchLiveSheet({ force: req.query.fresh === '1' });
    sheetMatch = live.records.find((r) => normalizeCertId(r.certificateId) === certId) || null;
  } catch (err) {
    sheetError = err.message;
  }

  const match = sheetMatch || localMatch;
  if (!match) {
    return res.json({
      verified: false,
      certificateId: certId,
      checkedSheet: !sheetError,
      sheetError,
      verifiedAt: new Date().toISOString(),
      message: 'No matching certificate was found in the Google Sheet or issued registry.',
    });
  }

  const source = sheetMatch && localMatch ? 'both' : sheetMatch ? 'google_sheet' : 'registry';
  res.json({
    verified: true,
    source,
    checkedSheet: !sheetError,
    sheetError,
    verifiedAt: new Date().toISOString(),
    organizationName: getDb().settings.organizationName || 'SKA Academy',
    certificate: {
      name: match.name,
      course: match.course,
      certificateId: match.certificateId,
      startDate: match.startDate,
      endDate: match.endDate,
      performanceRating: match.performanceRating,
      grade: match.grade,
      certificateType: match.certificateType,
      issuedAt: localMatch?.createdAt || null,
      syncStatus: localMatch?.syncStatus || 'synced',
    },
  });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const user = getDb().users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const token = signToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  });
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`,
  );
  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
});

app.post('/api/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const user = getDb().users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  user.passwordHash = hashPassword(newPassword);
  await saveDb();
  res.json({ ok: true });
});

app.get('/api/auth/users', requireAuth, (_req, res) => {
  res.json({
    users: getDb().users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      createdAt: u.createdAt,
    })),
  });
});

app.post('/api/auth/users', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can add users.' });
  }
  const { name, email, password, role } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!name || !cleanEmail || !password || String(password).length < 6) {
    return res.status(400).json({ error: 'Name, valid email, and password (6+ chars) are required.' });
  }
  if (getDb().users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const newUser = {
    id: `user-${crypto.randomUUID().slice(0, 8)}`,
    name: String(name).trim(),
    email: cleanEmail,
    role: role === 'admin' ? 'admin' : 'staff',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  getDb().users.push(newUser);
  await saveDb();
  res.status(201).json({
    user: {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      createdAt: newUser.createdAt,
    },
  });
});

app.delete('/api/auth/users/:id', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can remove users.' });
  }
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own active account.' });
  }
  const before = getDb().users.length;
  getDb().users = getDb().users.filter((u) => u.id !== req.params.id);
  if (getDb().users.length === before) return res.status(404).json({ error: 'User not found.' });
  await saveDb();
  res.json({ ok: true });
});

// Settings routes
app.get('/api/settings', requireAuth, (_req, res) => {
  res.json({ settings: getDb().settings });
});

app.put('/api/settings', requireAuth, async (req, res) => {
  const input = req.body || {};
  const nextUrl = input.spreadsheetUrl !== undefined ? String(input.spreadsheetUrl).trim() : getDb().settings.spreadsheetUrl;
  const extractedId = extractSpreadsheetId(input.spreadsheetId || nextUrl) || getDb().settings.spreadsheetId;
  const extractedGid = input.gid !== undefined ? String(input.gid).trim() : extractGid(nextUrl);

  getDb().settings = {
    ...getDb().settings,
    organizationName:
      input.organizationName !== undefined ? String(input.organizationName).trim() : getDb().settings.organizationName,
    spreadsheetUrl: nextUrl,
    spreadsheetId: extractedId,
    sheetName: input.sheetName !== undefined ? String(input.sheetName).trim() || 'Sheet1' : getDb().settings.sheetName,
    gid: extractedGid || '0',
    webhookUrl: input.webhookUrl !== undefined ? String(input.webhookUrl).trim() : getDb().settings.webhookUrl,
    googleClientId: input.googleClientId !== undefined ? String(input.googleClientId).trim() : getDb().settings.googleClientId,
    verifyBaseUrl: input.verifyBaseUrl !== undefined ? String(input.verifyBaseUrl).trim().replace(/\/+$/, '') : getDb().settings.verifyBaseUrl,
    defaultSignatory:
      input.defaultSignatory !== undefined ? String(input.defaultSignatory).trim() : getDb().settings.defaultSignatory,
    defaultSignatoryTitle:
      input.defaultSignatoryTitle !== undefined
        ? String(input.defaultSignatoryTitle).trim()
        : getDb().settings.defaultSignatoryTitle,
  };
  sheetCache = { key: '', fetchedAt: 0, data: null };
  await saveDb();
  res.json({ settings: getDb().settings });
});

// Records routes
app.get('/api/records', requireAuth, (_req, res) => {
  res.json({
    columns: SHEET_COLUMNS,
    records: getDb().records,
  });
});

app.post('/api/records', requireAuth, async (req, res) => {
  const cleaned = sanitizeRecordInput(req.body);
  if (!cleaned.name || !cleaned.course || !cleaned.certificateId) {
    return res.status(400).json({ error: 'Name, Course, and Certificate ID are required.' });
  }
  const now = new Date().toISOString();
  const existingIdx = getDb().records.findIndex(
    (r) => normalizeCertId(r.certificateId) === normalizeCertId(cleaned.certificateId),
  );

  let record;
  if (existingIdx >= 0) {
    record = {
      ...getDb().records[existingIdx],
      ...cleaned,
      syncStatus: req.body.syncStatus || 'pending',
      source: getDb().records[existingIdx].source === 'sample' ? 'app' : getDb().records[existingIdx].source,
      updatedAt: now,
    };
    getDb().records[existingIdx] = record;
  } else {
    record = {
      id: `rec-${crypto.randomUUID().slice(0, 8)}`,
      ...cleaned,
      syncStatus: req.body.syncStatus || 'pending',
      source: 'app',
      lastSyncedAt: req.body.syncStatus === 'synced' ? now : null,
      syncError: null,
      createdAt: now,
      updatedAt: now,
    };
    getDb().records.unshift(record);
  }

  let webhookResult = null;
  if (req.body.syncNow && getDb().settings.webhookUrl && req.body.syncStatus !== 'synced') {
    try {
      await pushRecordToWebhook(getDb().settings.webhookUrl, record, getDb().settings.sheetName);
      record.syncStatus = 'synced';
      record.lastSyncedAt = new Date().toISOString();
      record.syncError = null;
      webhookResult = { ok: true };
    } catch (err) {
      record.syncStatus = 'error';
      record.syncError = err.message;
      webhookResult = { ok: false, error: err.message };
    }
  }

  await saveDb();
  res.status(existingIdx >= 0 ? 200 : 201).json({ record, webhookResult });
});

app.put('/api/records/:id', requireAuth, async (req, res) => {
  const idx = getDb().records.findIndex(
    (r) => r.id === req.params.id || normalizeCertId(r.certificateId) === normalizeCertId(req.params.id),
  );
  if (idx === -1) return res.status(404).json({ error: 'Record not found.' });
  const cleaned = sanitizeRecordInput({ ...getDb().records[idx], ...req.body });
  getDb().records[idx] = {
    ...getDb().records[idx],
    ...cleaned,
    syncStatus: req.body.syncStatus || 'pending',
    lastSyncedAt: req.body.syncStatus === 'synced' ? new Date().toISOString() : getDb().records[idx].lastSyncedAt,
    syncError: req.body.syncStatus === 'synced' ? null : getDb().records[idx].syncError,
    updatedAt: new Date().toISOString(),
  };
  await saveDb();
  res.json({ record: getDb().records[idx] });
});

app.delete('/api/records/:id', requireAuth, async (req, res) => {
  const before = getDb().records.length;
  getDb().records = getDb().records.filter(
    (r) => r.id !== req.params.id && normalizeCertId(r.certificateId) !== normalizeCertId(req.params.id),
  );
  if (getDb().records.length === before) return res.status(404).json({ error: 'Record not found.' });
  await saveDb();
  res.json({ ok: true });
});

app.post('/api/records/bulk-import', requireAuth, async (req, res) => {
  const incoming = Array.isArray(req.body?.records) ? req.body.records : [];
  const now = new Date().toISOString();
  let added = 0;
  let updated = 0;

  incoming.forEach((item) => {
    const cleaned = sanitizeRecordInput(item);
    if (!cleaned.certificateId && !cleaned.name) return;
    const idx = getDb().records.findIndex(
      (r) => cleaned.certificateId && normalizeCertId(r.certificateId) === normalizeCertId(cleaned.certificateId),
    );
    if (idx >= 0) {
      getDb().records[idx] = {
        ...getDb().records[idx],
        ...cleaned,
        syncStatus: 'synced',
        source: 'google_sheet',
        lastSyncedAt: now,
        syncError: null,
        updatedAt: now,
      };
      updated++;
    } else {
      getDb().records.unshift({
        id: `rec-${crypto.randomUUID().slice(0, 8)}`,
        ...cleaned,
        syncStatus: 'synced',
        source: 'google_sheet',
        lastSyncedAt: now,
        syncError: null,
        createdAt: now,
        updatedAt: now,
      });
      added++;
    }
  });

  await saveDb();
  res.json({ added, updated, total: getDb().records.length, records: getDb().records });
});

// Live Google Sheet read-only CSV fetch (server-side proxy avoids CORS!)
app.post('/api/sheet/fetch', requireAuth, async (req, res) => {
  try {
    const spreadsheetId = extractSpreadsheetId(req.body?.spreadsheetUrl || req.body?.spreadsheetId) || getDb().settings.spreadsheetId;
    const gid = req.body?.gid !== undefined ? String(req.body.gid) : getDb().settings.gid || '0';
    const data = await fetchLiveSheet({ spreadsheetId, gid, force: true });
    res.json({ ok: true, ...data });
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message });
  }
});

// Lookup a single Certificate ID across live Google Sheet + local registry
app.get('/api/sheet/lookup/:certificateId', requireAuth, async (req, res) => {
  const certId = normalizeCertId(req.params.certificateId);
  if (!certId) return res.status(400).json({ error: 'Certificate ID is required.' });
  let sheetRecord = null;
  let sheetError = null;
  try {
    const live = await fetchLiveSheet({ force: true });
    sheetRecord = live.records.find((r) => normalizeCertId(r.certificateId) === certId) || null;
  } catch (err) {
    sheetError = err.message;
  }
  const localRecord = getDb().records.find((r) => normalizeCertId(r.certificateId) === certId) || null;
  if (!sheetRecord && !localRecord) {
    return res.json({
      found: false,
      certificateId: certId,
      sheetError,
    });
  }
  res.json({
    found: true,
    source: sheetRecord ? 'google_sheet' : 'local',
    record: sheetRecord || localRecord,
    sheetError,
  });
});

// Push one or all pending records to Apps Script Webhook
app.post('/api/sheet/push', requireAuth, async (req, res) => {
  const webhookUrl = String(req.body?.webhookUrl || getDb().settings.webhookUrl || '').trim();
  if (!webhookUrl) {
    return res.status(400).json({
      ok: false,
      error: 'No Apps Script Webhook URL configured. Add it in Integrations & Settings.',
    });
  }
  const ids = Array.isArray(req.body?.recordIds) ? req.body.recordIds : null;
  const targets = ids
    ? getDb().records.filter((r) => ids.includes(r.id) || ids.includes(r.certificateId))
    : getDb().records.filter((r) => r.syncStatus !== 'synced');

  if (targets.length === 0) {
    return res.json({ ok: true, pushed: 0, failed: 0, results: [], records: getDb().records });
  }

  let pushed = 0;
  let failed = 0;
  const results = [];

  for (const record of targets) {
    try {
      await pushRecordToWebhook(webhookUrl, record, getDb().settings.sheetName);
      record.syncStatus = 'synced';
      record.lastSyncedAt = new Date().toISOString();
      record.syncError = null;
      pushed++;
      results.push({ id: record.id, certificateId: record.certificateId, ok: true });
    } catch (err) {
      record.syncStatus = 'error';
      record.syncError = err.message;
      failed++;
      results.push({ id: record.id, certificateId: record.certificateId, ok: false, error: err.message });
    }
  }

  await saveDb();
  res.json({ ok: failed === 0, pushed, failed, results, records: getDb().records });
});

app.post('/api/sheet/test-webhook', requireAuth, async (req, res) => {
  const webhookUrl = String(req.body?.webhookUrl || getDb().settings.webhookUrl || '').trim();
  if (!webhookUrl) {
    return res.status(400).json({ ok: false, error: 'Please enter a Google Apps Script Webhook URL.' });
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const resp = await fetch(webhookUrl, { method: 'GET', redirect: 'follow', signal: controller.signal });
    const text = await resp.text();
    res.json({
      ok: resp.ok,
      status: resp.status,
      preview: text.slice(0, 300),
    });
  } catch (err) {
    res.status(502).json({ ok: false, error: err.message });
  } finally {
    clearTimeout(timeout);
  }
});

// Serve static production build when present
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    if (req.method !== 'GET') return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof StateConflictError) {
    return res.status(409).json({ error: error.message });
  }
  console.error('[api] Request failed:', error.name);
  return res.status(500).json({ error: 'The request could not be completed.' });
});

export { app };

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  app.listen(PORT, () => {
    console.log(`SKA Certificate Studio server running at http://localhost:${PORT}`);
    console.log(`Data store: ${DB_FILE}`);
  });
}
