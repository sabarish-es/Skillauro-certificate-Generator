import React, { useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Download,
  Trash2,
  Eye,
  Pencil,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileArchive,
  FileText,
  UploadCloud,
  QrCode,
  Loader2,
} from 'lucide-react';
import { SHEET_COLUMNS, recordsToCsv, formatReadableDate } from '../lib/sheetSchema';
import { downloadBatchPdf, downloadBatchZipPng } from '../lib/certificateRenderer';
import { pickTemplateForRecord } from '../lib/templateStore';

export function SheetTableView({
  records,
  templates,
  settings,
  syncing,
  onRefreshFromSheet,
  onSyncPending,
  onSyncSelectedViaGoogle,
  googleAccountConnected,
  onEditRecord,
  onDeleteRecord,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [syncFilter, setSyncFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState([]);
  const [batchProgress, setBatchProgress] = useState(null);

  const uniqueTypes = useMemo(() => {
    const set = new Set(records.map((r) => r.certificateType).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [records]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (typeFilter !== 'ALL' && r.certificateType !== typeFilter) return false;
      if (syncFilter === 'SYNCED' && r.syncStatus !== 'synced') return false;
      if (syncFilter === 'PENDING' && r.syncStatus === 'synced') return false;
      if (!q) return true;
      return [r.name, r.course, r.certificateId, r.grade, r.performanceRating, r.certificateType]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [records, search, typeFilter, syncFilter]);

  const pendingCount = records.filter((r) => r.syncStatus !== 'synced').length;

  const toggleAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((r) => r.id));
    }
  };

  const toggleOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExportCsv = () => {
    const csv = recordsToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SKA_Sheet1_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Exported ${filtered.length} rows as CSV matching Sheet1 format.`, 'success');
  };

  const getSelectedRecords = () => {
    if (selectedIds.length > 0) {
      return records.filter((r) => selectedIds.includes(r.id));
    }
    return filtered;
  };

  const handleBatchPdf = async () => {
    const targets = getSelectedRecords();
    if (!targets.length) return;
    setBatchProgress({ label: 'Generating PDF', done: 0, total: targets.length });
    try {
      await downloadBatchPdf(
        targets,
        (rec) => pickTemplateForRecord(templates, rec.certificateType),
        settings.verifyBaseUrl,
        (done, total) => setBatchProgress({ label: 'Generating PDF', done, total }),
      );
      onNotify(`Downloaded combined PDF with ${targets.length} certificate(s).`, 'success');
    } catch (err) {
      onNotify(err.message || 'Batch PDF export failed.', 'error');
    } finally {
      setBatchProgress(null);
    }
  };

  const handleBatchZip = async () => {
    const targets = getSelectedRecords();
    if (!targets.length) return;
    setBatchProgress({ label: 'Packaging PNG ZIP', done: 0, total: targets.length });
    try {
      await downloadBatchZipPng(
        targets,
        (rec) => pickTemplateForRecord(templates, rec.certificateType),
        settings.verifyBaseUrl,
        (done, total) => setBatchProgress({ label: 'Packaging PNG ZIP', done, total }),
      );
      onNotify(`Downloaded ZIP with ${targets.length} PNG certificate(s).`, 'success');
    } catch (err) {
      onNotify(err.message || 'Batch ZIP export failed.', 'error');
    } finally {
      setBatchProgress(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Name, Course, Certificate ID…"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white text-slate-700"
            >
              {uniqueTypes.map((t) => (
                <option key={t} value={t}>
                  {t === 'ALL' ? 'All Types' : t}
                </option>
              ))}
            </select>

            <select
              value={syncFilter}
              onChange={(e) => setSyncFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium bg-white text-slate-700"
            >
              <option value="ALL">All Sync States</option>
              <option value="SYNCED">Synced Only</option>
              <option value="PENDING">Pending Sync ({pendingCount})</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshFromSheet}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Pull from Sheet
            </button>

            {pendingCount > 0 && (
              <button
                type="button"
                onClick={onSyncPending}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition cursor-pointer disabled:opacity-60"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Sync Pending ({pendingCount})
              </button>
            )}

            {googleAccountConnected && selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => onSyncSelectedViaGoogle(getSelectedRecords())}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition cursor-pointer disabled:opacity-60"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Push Selected via Google
              </button>
            )}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <a
              href={settings.spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              Open Sheet <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Batch export bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
          <div className="text-slate-600">
            Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of{' '}
            {records.length} rows
            {selectedIds.length > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-navy-900 text-white font-medium">
                {selectedIds.length} selected
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {batchProgress ? (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-900 text-white font-medium">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                {batchProgress.label}: {batchProgress.done}/{batchProgress.total}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleBatchPdf}
                  disabled={!filtered.length}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 transition cursor-pointer disabled:opacity-50"
                >
                  <FileText className="w-3.5 h-3.5 text-gold-400" />
                  {selectedIds.length > 0 ? `Export ${selectedIds.length} PDF` : 'Batch PDF'}
                </button>
                <button
                  type="button"
                  onClick={handleBatchZip}
                  disabled={!filtered.length}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
                >
                  <FileArchive className="w-3.5 h-3.5" />
                  {selectedIds.length > 0 ? `Export ${selectedIds.length} PNG ZIP` : 'Batch PNG ZIP'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Exact Sheet Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-navy-900 text-white text-left text-[11px] font-semibold uppercase tracking-wider">
                <th className="px-3.5 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleAll}
                    className="rounded border-white/40"
                    aria-label="Select all rows"
                  />
                </th>
                <th className="px-2 py-3 text-slate-300 w-10">#</th>
                {SHEET_COLUMNS.map((col) => (
                  <th key={col} className="px-3.5 py-3 whitespace-nowrap border-l border-white/10">
                    {col}
                  </th>
                ))}
                <th className="px-3.5 py-3 whitespace-nowrap border-l border-white/10">Sync</th>
                <th className="px-3.5 py-3 whitespace-nowrap border-l border-white/10 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-6 py-12 text-center text-slate-500 text-sm">
                    No matching certificate records found. Try clearing filters or pulling from your Google Sheet.
                  </td>
                </tr>
              ) : (
                filtered.map((r, idx) => (
                  <tr
                    key={r.id || r.certificateId}
                    className={`hover:bg-amber-50/40 transition ${
                      selectedIds.includes(r.id) ? 'bg-amber-50/60' : ''
                    }`}
                  >
                    <td className="px-3.5 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(r.id)}
                        onChange={() => toggleOne(r.id)}
                        className="rounded border-slate-300 text-navy-900"
                        aria-label={`Select ${r.certificateId}`}
                      />
                    </td>
                    <td className="px-2 py-2.5 font-mono text-[11px] text-slate-400">{idx + 2}</td>
                    <td className="px-3.5 py-2.5 font-medium text-slate-900 whitespace-nowrap border-l border-slate-100">
                      {r.name}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700 max-w-[210px] truncate border-l border-slate-100">
                      {r.course}
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-xs font-semibold text-navy-900 whitespace-nowrap border-l border-slate-100">
                      {r.certificateId}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600 whitespace-nowrap border-l border-slate-100">
                      {formatReadableDate(r.startDate)}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600 whitespace-nowrap border-l border-slate-100">
                      {formatReadableDate(r.endDate)}
                    </td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-700 whitespace-nowrap border-l border-slate-100">
                      {r.performanceRating || '—'}
                    </td>
                    <td className="px-3.5 py-2.5 font-semibold text-xs text-amber-800 whitespace-nowrap border-l border-slate-100">
                      {r.grade || '—'}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap border-l border-slate-100">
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
                    <td className="px-3.5 py-2.5 whitespace-nowrap border-l border-slate-100">
                      {r.syncStatus === 'synced' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Synced
                        </span>
                      ) : r.syncStatus === 'error' ? (
                        <span
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700"
                          title={r.syncError || 'Sync failed'}
                        >
                          <AlertCircle className="w-3.5 h-3.5" /> Error
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 whitespace-nowrap border-l border-slate-100 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditRecord(r)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-navy-900 hover:text-white transition cursor-pointer"
                          title="Generate / Preview certificate"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditRecord(r)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-amber-100 hover:text-amber-900 transition cursor-pointer"
                          title="Edit record"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={`#/verify?id=${encodeURIComponent(r.certificateId)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-100 transition"
                          title="Open Public QR Verification Page"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(r)}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          title="Delete record"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
