import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileSpreadsheet,
  Palette,
  QrCode,
  Settings,
  LogOut,
  Award,
  Menu,
  X,
  Loader2,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { api } from './lib/api';
import { listTemplates } from './lib/templateStore';
import {
  clearGoogleToken,
  connectGoogleAccount,
  fetchGoogleUserEmail,
  upsertRecordsViaSheetsApi,
} from './lib/googleOAuth';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { IssueFormView } from './components/IssueFormView';
import { SheetTableView } from './components/SheetTableView';
import { TemplateStudioView } from './components/TemplateStudioView';
import { VerifyPortalView } from './components/VerifyPortalView';
import { SettingsView } from './components/SettingsView';
import { ToastStack } from './components/Toast';

function parseHashRoute() {
  const hash = window.location.hash || '';
  const path = window.location.pathname || '';
  if (hash.startsWith('#/verify') || path.startsWith('/verify')) {
    const queryStr = hash.includes('?') ? hash.split('?')[1] : window.location.search.slice(1);
    const params = new URLSearchParams(queryStr);
    return { isVerify: true, id: params.get('id') || '' };
  }
  return { isVerify: false, id: '' };
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'form', label: 'Issue & Form', icon: FilePlus2 },
  { id: 'sheet', label: 'Sheet Records', icon: FileSpreadsheet },
  { id: 'templates', label: 'Templates Studio', icon: Palette },
  { id: 'verify', label: 'Verify Portal', icon: QrCode },
  { id: 'settings', label: 'Integrations & Settings', icon: Settings },
];

export default function App() {
  const [route, setRoute] = useState(parseHashRoute);
  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [settings, setSettings] = useState({
    organizationName: 'Skillauro',
    spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/1yKZohOidtXI_Nr3hMT4wMSTewIi89vOSi2ETnTBF7Wc/edit?usp=sharing',
    spreadsheetId: '1yKZohOidtXI_Nr3hMT4wMSTewIi89vOSi2ETnTBF7Wc',
    sheetName: 'Sheet1',
    webhookUrl: '',
    googleClientId: '',
    verifyBaseUrl: '',
  });
  const [records, setRecords] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [recordToEdit, setRecordToEdit] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [googleAccount, setGoogleAccount] = useState({ connected: false, email: null });
  const [toasts, setToasts] = useState([]);

  const notify = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  useEffect(() => {
    const onHash = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHash);
    window.addEventListener('popstate', onHash);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('popstate', onHash);
    };
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    const [settingsRes, recordsRes, tplList] = await Promise.all([
      api.getSettings(),
      api.getRecords(),
      listTemplates(),
    ]);
    if (settingsRes?.settings) setSettings(settingsRes.settings);
    if (Array.isArray(recordsRes?.records)) setRecords(recordsRes.records);
    setTemplates(tplList);
  }, []);

  useEffect(() => {
    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        await loadWorkspaceData();
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [loadWorkspaceData]);

  const reloadTemplates = useCallback(async () => {
    const tplList = await listTemplates();
    setTemplates(tplList);
  }, []);

  const handleLogin = async (email, password) => {
    const res = await api.login(email, password);
    setUser(res.user);
    await loadWorkspaceData();
    notify(`Signed in as ${res.user.name}.`, 'success');
  };

  const handleLogout = async () => {
    await api.logout();
    clearGoogleToken();
    setGoogleAccount({ connected: false, email: null });
    setUser(null);
    setActiveTab('dashboard');
    notify('Signed out.', 'info');
  };

  const handleSaveSettings = async (next) => {
    const res = await api.saveSettings(next);
    setSettings(res.settings);
  };

  const handleRefreshFromSheet = async () => {
    setSyncing(true);
    try {
      const sheetRes = await api.fetchSheet({
        spreadsheetUrl: settings.spreadsheetUrl,
        spreadsheetId: settings.spreadsheetId,
      });
      if (sheetRes.records && sheetRes.records.length > 0) {
        const imported = await api.bulkImport(sheetRes.records);
        setRecords(imported.records);
        notify(
          `Pulled ${sheetRes.records.length} row(s) from Google Sheet (${imported.added} new, ${imported.updated} updated).`,
          'success',
        );
      } else {
        notify('Google Sheet is reachable — currently contains headers only (0 student rows yet).', 'info');
      }
    } catch (err) {
      notify(err.message || 'Could not fetch Google Sheet.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleConnectGoogle = async (clientIdOverride) => {
    const clientId = (clientIdOverride || settings.googleClientId || '').trim();
    try {
      if (clientIdOverride && clientIdOverride !== settings.googleClientId) {
        await handleSaveSettings({ ...settings, googleClientId: clientId });
      }
      const { accessToken } = await connectGoogleAccount(clientId);
      const email = await fetchGoogleUserEmail(accessToken);
      setGoogleAccount({ connected: true, email });
      notify(`Connected Google Account${email ? ` (${email})` : ''}!`, 'success');
    } catch (err) {
      notify(err.message || 'Google sign-in failed.', 'error');
    }
  };

  const handleDisconnectGoogle = () => {
    clearGoogleToken();
    setGoogleAccount({ connected: false, email: null });
    notify('Disconnected Google Account.', 'info');
  };

  const handlePushViaGoogle = async (targets) => {
    if (!targets.length) return;
    setSyncing(true);
    try {
      const result = await upsertRecordsViaSheetsApi({
        clientId: settings.googleClientId,
        spreadsheetId: settings.spreadsheetId,
        sheetName: settings.sheetName || 'Sheet1',
        records: targets,
      });
      for (const r of targets) {
        if (r.id) {
          await api.updateRecord(r.id, { syncStatus: 'synced' });
        }
      }
      const updated = await api.getRecords();
      setRecords(updated.records || []);
      notify(`Google Sheets API synced (${result.appended} added, ${result.updated} updated).`, 'success');
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncPending = async () => {
    const pending = records.filter((r) => r.syncStatus !== 'synced');
    if (!pending.length) {
      notify('All records are already synced!', 'info');
      return;
    }
    if (settings.webhookUrl) {
      setSyncing(true);
      try {
        const res = await api.pushToWebhook({ webhookUrl: settings.webhookUrl });
        setRecords(res.records || records);
        if (res.failed === 0) {
          notify(`Synced ${res.pushed} record(s) to Google Sheet!`, 'success');
        } else {
          notify(`Synced ${res.pushed}, failed ${res.failed}. Check Settings → Webhook.`, 'error');
        }
      } catch (err) {
        notify(err.message || 'Webhook sync failed.', 'error');
      } finally {
        setSyncing(false);
      }
    } else if (googleAccount.connected) {
      try {
        await handlePushViaGoogle(pending);
      } catch (err) {
        notify(err.message || 'Google Sheets sync failed.', 'error');
      }
    } else {
      setActiveTab('settings');
      notify('Connect an Apps Script Webhook or Google Account in Settings to push pending rows.', 'info');
    }
  };

  const handleRecordSaved = async () => {
    const res = await api.getRecords();
    setRecords(res.records || []);
  };

  const handleDeleteRecord = async (r) => {
    if (!window.confirm(`Delete ${r.certificateId} (${r.name}) from the local app registry?`)) return;
    try {
      await api.deleteRecord(r.id);
      setRecords((prev) => prev.filter((x) => x.id !== r.id));
      notify(`Deleted ${r.certificateId}.`, 'info');
    } catch (err) {
      notify(err.message || 'Failed to delete record.', 'error');
    }
  };

  const navigate = (tab) => {
    setSidebarOpen(false);
    if (tab === 'verify') {
      window.location.hash = '#/verify';
      return;
    }
    if (route.isVerify) {
      window.location.hash = '';
    }
    setActiveTab(tab);
  };

  // PUBLIC QR VERIFICATION PAGE — always accessible WITHOUT signing in!
  if (route.isVerify) {
    return (
      <>
        <VerifyPortalView
          initialId={route.id}
          isAuthenticated={Boolean(user)}
          onBackToApp={() => {
            window.location.hash = '';
            if (window.location.pathname.startsWith('/verify')) {
              window.history.pushState({}, '', '/');
            }
            setRoute({ isVerify: false, id: '' });
          }}
        />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-navy-900 font-medium text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-gold-600" />
          Loading SKA Certificate Studio…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginView
          onLoginSuccess={handleLogin}
          onOpenVerify={() => {
            window.location.hash = '#/verify';
          }}
        />
        <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  const pendingCount = records.filter((r) => r.syncStatus !== 'synced').length;
  const activeMeta = NAV_ITEMS.find((i) => i.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-navy-950/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 text-slate-100 flex flex-col transition-transform duration-200 shrink-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow">
              <img src="/assets/skillauro-icon.png" alt="Skillauro" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="font-bold text-white text-base leading-none tracking-wide">
                Skill<span className="text-orange-400">auro</span>
              </div>
              <div className="text-[10px] text-sky-200/90 mt-1 tracking-wider uppercase">
                Certificate Studio
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-gold-500/20 to-transparent text-gold-300 border border-gold-500/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-gold-400' : 'text-slate-400'}`} />
                <span className="flex-1 text-left">{item.label}</span>
                {item.id === 'sheet' && pendingCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-xl bg-white/5 border border-white/10 p-3 text-xs">
            <div className="font-semibold text-white truncate">{user.name}</div>
            <div className="text-slate-400 truncate text-[11px]">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 text-xs font-semibold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/85 backdrop-blur border-b border-slate-200 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-bold text-slate-900 truncate">{activeMeta.label}</h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {settings.webhookUrl || googleAccount.connected ? (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {settings.webhookUrl ? 'Webhook Ready' : 'Google Connected'}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold hover:bg-amber-100 transition cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                Sync Later Mode
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              records={records}
              templates={templates}
              settings={settings}
              syncing={syncing}
              onNavigate={navigate}
              onSyncPending={handleSyncPending}
              onRefreshFromSheet={handleRefreshFromSheet}
              onSelectRecordToGenerate={(rec) => {
                setRecordToEdit(rec);
                setActiveTab('form');
              }}
            />
          )}

          {activeTab === 'form' && (
            <IssueFormView
              records={records}
              templates={templates}
              settings={settings}
              initialRecord={recordToEdit}
              onClearInitial={() => setRecordToEdit(null)}
              onRecordSaved={handleRecordSaved}
              onNotify={notify}
              onOpenTemplates={() => setActiveTab('templates')}
              googleAccountConnected={googleAccount.connected}
              onPushSingleViaGoogle={(rec) => handlePushViaGoogle([rec])}
            />
          )}

          {activeTab === 'sheet' && (
            <SheetTableView
              records={records}
              templates={templates}
              settings={settings}
              syncing={syncing}
              onRefreshFromSheet={handleRefreshFromSheet}
              onSyncPending={handleSyncPending}
              onSyncSelectedViaGoogle={handlePushViaGoogle}
              googleAccountConnected={googleAccount.connected}
              onEditRecord={(rec) => {
                setRecordToEdit(rec);
                setActiveTab('form');
              }}
              onDeleteRecord={handleDeleteRecord}
              onNotify={notify}
            />
          )}

          {activeTab === 'templates' && (
            <TemplateStudioView
              templates={templates}
              settings={settings}
              onTemplatesChanged={reloadTemplates}
              onNotify={notify}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              user={user}
              onSaveSettings={handleSaveSettings}
              onNotify={notify}
              googleAccount={googleAccount}
              onConnectGoogle={handleConnectGoogle}
              onDisconnectGoogle={handleDisconnectGoogle}
              onSyncPending={handleSyncPending}
              pendingCount={pendingCount}
            />
          )}
        </main>
      </div>

      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
