import React, { useEffect, useState } from 'react';
import {
  Save,
  Copy,
  Check,
  FileSpreadsheet,
  Webhook,
  Shield,
  Users,
  Trash2,
  UserPlus,
  Loader2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Link2,
  LogOut,
  QrCode,
} from 'lucide-react';
import { getAppsScriptCode } from '../lib/sheetSchema';
import { api } from '../lib/api';

export function SettingsView({
  settings,
  user,
  onSaveSettings,
  onNotify,
  googleAccount,
  onConnectGoogle,
  onDisconnectGoogle,
  onSyncPending,
  pendingCount,
}) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookStatus, setWebhookStatus] = useState(null);
  const [copiedScript, setCopiedScript] = useState(false);
  const [showScript, setShowScript] = useState(false);

  // Security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  // Team
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'staff' });
  const [addingUser, setAddingUser] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    api
      .listUsers()
      .then((res) => setUsers(res.users || []))
      .catch(() => {});
  }, []);

  const scriptCode = getAppsScriptCode({
    spreadsheetId: form.spreadsheetId,
    sheetName: form.sheetName || 'Sheet1',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings(form);
      onNotify('Settings saved successfully.', 'success');
    } catch (err) {
      onNotify(err.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!form.webhookUrl.trim()) {
      onNotify('Paste your deployed Apps Script Web App URL first.', 'error');
      return;
    }
    setTestingWebhook(true);
    setWebhookStatus(null);
    try {
      const res = await api.testWebhook(form.webhookUrl.trim());
      setWebhookStatus({
        ok: res.ok,
        text: res.ok
          ? `Connected! Response: ${res.preview || 'OK'}`
          : `Returned status ${res.status}: ${res.preview || 'Check deployment access is set to Anyone.'}`,
      });
    } catch (err) {
      setWebhookStatus({ ok: false, text: err.message || 'Could not reach webhook URL.' });
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(scriptCode);
      setCopiedScript(true);
      onNotify('Apps Script code copied to clipboard!', 'success');
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      onNotify('Select the code box and press Ctrl+C to copy.', 'info');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password updated successfully.', 'success');
    } catch (err) {
      onNotify(err.message || 'Failed to update password.', 'error');
    } finally {
      setChangingPw(false);
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setAddingUser(true);
    try {
      const res = await api.createUser(newUser);
      setUsers((prev) => [...prev, res.user]);
      setNewUser({ name: '', email: '', password: '', role: 'staff' });
      onNotify(`Added account for ${res.user.email}.`, 'success');
    } catch (err) {
      onNotify(err.message || 'Could not add user.', 'error');
    } finally {
      setAddingUser(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (!window.confirm(`Remove user ${u.email}?`)) return;
    try {
      await api.deleteUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      onNotify(`Removed ${u.email}.`, 'info');
    } catch (err) {
      onNotify(err.message || 'Failed to remove user.', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* General & Sheet Target */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Google Sheet & QR Verification Settings
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure your linked spreadsheet and public URL encoded inside certificate QR codes
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5 text-gold-400" />}
            Save Settings
          </button>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Organization Name
            </label>
            <input
              type="text"
              value={form.organizationName || ''}
              onChange={(e) => setForm((p) => ({ ...p, organizationName: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Sheet Tab Name
            </label>
            <input
              type="text"
              value={form.sheetName || 'Sheet1'}
              onChange={(e) => setForm((p) => ({ ...p, sheetName: e.target.value }))}
              placeholder="Sheet1"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Google Sheet URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={form.spreadsheetUrl || ''}
                onChange={(e) => setForm((p) => ({ ...p, spreadsheetUrl: e.target.value }))}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
              />
              <a
                href={form.spreadsheetUrl}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Detected Spreadsheet ID:{' '}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{form.spreadsheetId}</code>
            </p>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
              Public Verification Base URL (for QR codes)
            </label>
            <input
              type="text"
              value={form.verifyBaseUrl || ''}
              onChange={(e) => setForm((p) => ({ ...p, verifyBaseUrl: e.target.value }))}
              placeholder={window.location.origin}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Leave blank to use current address (<code className="font-mono">{window.location.origin}</code>). When deployed online, enter your public URL so phones scanning the QR code open it anywhere.
            </p>
          </div>
        </div>
      </form>

      {/* Sync Option 1: Apps Script Webhook */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Webhook className="w-4 h-4 text-gold-600" />
              Method 1: Apps Script Webhook (Easiest Automatic Write)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              No Google Cloud billing or OAuth setup needed — runs directly inside your Sheet
            </p>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
              settings.webhookUrl
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            {settings.webhookUrl ? 'Configured' : 'Not configured'}
          </span>
        </div>

        <div className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={form.webhookUrl || ''}
              onChange={(e) => setForm((p) => ({ ...p, webhookUrl: e.target.value }))}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
            <button
              type="button"
              onClick={handleTestWebhook}
              disabled={testingWebhook}
              className="shrink-0 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 cursor-pointer disabled:opacity-60"
            >
              {testingWebhook ? 'Testing…' : 'Test URL'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
            >
              Save Webhook
            </button>
          </div>

          {webhookStatus && (
            <div
              className={`rounded-xl px-4 py-2.5 text-xs flex items-start gap-2 border ${
                webhookStatus.ok
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {webhookStatus.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="break-all">{webhookStatus.text}</span>
            </div>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-800">
                4-Step Setup (takes ~2 minutes)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowScript((v) => !v)}
                  className="text-xs font-semibold text-navy-800 hover:underline cursor-pointer"
                >
                  {showScript ? 'Hide Code' : 'View Code.gs'}
                </button>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedScript ? 'Copied!' : 'Copy Code.gs'}
                </button>
              </div>
            </div>
            <ol className="text-xs text-slate-600 list-decimal list-inside space-y-1">
              <li>Open your Google Sheet → click <strong>Extensions → Apps Script</strong>.</li>
              <li>Replace existing code with the copied <code>Code.gs</code> script and click <strong>Save</strong>.</li>
              <li>Click <strong>Deploy → New deployment → Select type: Web app</strong>.</li>
              <li>Set <strong>Execute as: Me</strong> and <strong>Who has access: Anyone</strong>, click Deploy, and paste the <code>/exec</code> URL above.</li>
            </ol>
            {showScript && (
              <pre className="mt-2 p-3.5 rounded-xl bg-navy-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-72 leading-relaxed">
                {scriptCode}
              </pre>
            )}
          </div>
        </div>
      </div>

      {/* Sync Option 2: Google Account OAuth2 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-blue-600" />
              Method 2: Connect Google Account (OAuth2 Sheets API v4)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sign in directly with Google using your own Google Cloud OAuth 2.0 Web Client ID
            </p>
          </div>
          {googleAccount?.connected && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
              Connected {googleAccount.email ? `· ${googleAccount.email}` : ''}
            </span>
          )}
        </div>

        <div className="p-6 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={form.googleClientId || ''}
              onChange={(e) => setForm((p) => ({ ...p, googleClientId: e.target.value }))}
              placeholder="123456789-abc.apps.googleusercontent.com"
              className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
            {googleAccount?.connected ? (
              <button
                type="button"
                onClick={onDisconnectGoogle}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" /> Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onConnectGoogle(form.googleClientId)}
                className="shrink-0 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition cursor-pointer"
              >
                Connect Google Account
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Add <code className="font-mono bg-slate-100 px-1 rounded">{window.location.origin}</code> to Authorized JavaScript origins in Google Cloud Console.
            </span>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={onSyncPending}
                className="text-navy-800 font-semibold underline cursor-pointer"
              >
                Sync {pendingCount} pending record(s) now
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Security & Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4"
        >
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-navy-800" /> Account Security
          </h3>
          <div className="text-xs text-slate-500">
            Signed in as <strong className="text-slate-800">{user?.email}</strong> ({user?.role})
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">New Password (6+ chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={changingPw}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
          >
            {changingPw ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Update Password
          </button>
        </form>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-4">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Users className="w-4 h-4 text-navy-800" /> Authorized Team Accounts
          </h3>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">{u.name}</div>
                  <div className="text-slate-500">
                    {u.email} · {u.role}
                  </div>
                </div>
                {user?.role === 'admin' && u.id !== user.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(u)}
                    className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                    title="Remove user"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {user?.role === 'admin' && (
            <form onSubmit={handleAddUser} className="pt-3 border-t border-slate-100 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Full name"
                  value={newUser.name}
                  onChange={(e) => setNewUser((p) => ({ ...p, name: e.target.value }))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Temp password"
                  value={newUser.password}
                  onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                  className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
                <button
                  type="submit"
                  disabled={addingUser}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
