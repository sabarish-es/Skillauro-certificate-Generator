import React from 'react';
import {
  FileSpreadsheet,
  Award,
  Clock,
  CheckCircle2,
  Palette,
  RefreshCw,
  ArrowUpRight,
  ExternalLink,
  Plus,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { formatDateRange } from '../lib/sheetSchema';

export function DashboardView({
  records,
  templates,
  settings,
  onNavigate,
  onSyncPending,
  onRefreshFromSheet,
  syncing,
  onSelectRecordToGenerate,
}) {
  const total = records.length;
  const synced = records.filter((r) => r.syncStatus === 'synced').length;
  const pending = records.filter((r) => r.syncStatus !== 'synced').length;
  const customTemplates = templates.filter((t) => !t.isBuiltIn).length;

  const stats = [
    {
      label: 'Total Certificates',
      value: total,
      sub: `${records.filter((r) => r.certificateType === 'Internship').length} Internship · ${records.filter((r) => r.certificateType !== 'Internship').length} Course`,
      icon: Award,
      color: 'text-navy-900 bg-navy-900/5 border-navy-900/10',
    },
    {
      label: 'Synced to Sheet',
      value: synced,
      sub: settings.webhookUrl ? 'Webhook active' : 'Read-only live fetch ready',
      icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    },
    {
      label: 'Pending Sync',
      value: pending,
      sub: pending > 0 ? 'Saved locally — sync anytime' : 'All records synced',
      icon: Clock,
      color: pending > 0 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-slate-600 bg-slate-100 border-slate-200',
    },
    {
      label: 'Templates Ready',
      value: templates.length,
      sub: customTemplates > 0 ? `${customTemplates} custom uploaded` : '2 built-in · upload yours anytime',
      icon: Palette,
      color: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    },
  ];

  const recent = records.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 text-white p-6 sm:p-8 shadow-lg relative overflow-hidden">
        <div
          className="absolute right-0 top-0 bottom-0 w-1/2 opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle at 80% 30%, #dfb75c 0%, transparent 60%)' }}
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-gold-400/30 text-gold-300 text-xs font-medium mb-3">
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Sheet Connected: {settings.sheetName || 'Sheet1'} (8 exact columns)
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold">
              Welcome to {settings.organizationName || 'Skillauro'} Studio
            </h1>
            <p className="text-slate-300 text-sm mt-2 max-w-xl">
              Fill the student form, fetch existing records by Certificate ID, upload your custom
              certificate templates, and issue QR-verified PDF & PNG certificates.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('form')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gold-500 text-navy-950 text-sm font-semibold hover:bg-gold-400 transition shadow cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Issue Certificate
            </button>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-medium hover:bg-white/20 transition cursor-pointer"
            >
              <Palette className="w-4 h-4" /> Upload Template
            </button>
          </div>
        </div>
      </div>

      {/* Pending Sync Callout */}
      {pending > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-amber-950">
                {pending} certificate{pending === 1 ? '' : 's'} saved locally and waiting to sync
              </div>
              <div className="text-xs text-amber-800 mt-0.5">
                {settings.webhookUrl
                  ? 'Push them directly to your Google Sheet using your Apps Script webhook.'
                  : 'Connect your Apps Script Webhook or Google Account in Settings to push directly to Google Sheets.'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {settings.webhookUrl ? (
              <button
                type="button"
                onClick={onSyncPending}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Sync All Now
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('settings')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition cursor-pointer"
              >
                Connect Sheet Write <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.label}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {s.label}
                </span>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${s.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 text-3xl font-bold text-slate-900">{s.value}</div>
              <div className="mt-1 text-xs text-slate-500">{s.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Bottom 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent records */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Recent Certificates</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click any row to open preview & export PDF/PNG</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sheet')}
              className="text-xs font-semibold text-navy-800 hover:text-gold-600 inline-flex items-center gap-1 cursor-pointer"
            >
              View Sheet Table <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recent.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No certificates yet. Issue your first certificate or pull rows from your Google Sheet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Certificate ID</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Course</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Sync</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.map((r) => (
                    <tr
                      key={r.id || r.certificateId}
                      onClick={() => onSelectRecordToGenerate(r)}
                      className="hover:bg-amber-50/40 cursor-pointer transition"
                    >
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap">
                        {r.certificateId}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{r.name}</td>
                      <td className="px-4 py-3 text-slate-600 max-w-[200px] truncate">{r.course}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            r.certificateType === 'Internship'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-blue-50 text-blue-700 border border-blue-200'
                          }`}
                        >
                          {r.certificateType}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                            r.syncStatus === 'synced'
                              ? 'bg-emerald-50 text-emerald-700'
                              : r.syncStatus === 'error'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {r.syncStatus === 'synced' ? 'Synced' : r.syncStatus === 'error' ? 'Error' : 'Pending'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right quick panel */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Google Sheet Link
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-3">
              Spreadsheet ID:{' '}
              <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 break-all">
                {settings.spreadsheetId}
              </code>
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onRefreshFromSheet}
                disabled={syncing}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                Pull Latest Rows from Sheet
              </button>
              <a
                href={settings.spreadsheetUrl}
                target="_blank"
                rel="noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
              >
                Open Google Sheet <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-semibold text-slate-900 mb-2 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Public QR Verification
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed mb-3">
              Every generated certificate includes a scannable QR code linking to your public
              verification page — anyone can verify authenticity without signing in.
            </p>
            <a
              href={`#/verify?id=${encodeURIComponent(recent[0]?.certificateId || 'SKA-CC-0001')}`}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              <QrCode className="w-3.5 h-3.5" /> Preview Verification Page
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
