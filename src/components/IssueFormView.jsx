import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Sparkles,
  Save,
  RefreshCw,
  CheckCircle2,
  Loader2,
  RotateCcw,
  FileSpreadsheet,
  Palette,
  AlertCircle,
} from 'lucide-react';
import {
  CERTIFICATE_TYPES,
  GRADE_OPTIONS,
  PERFORMANCE_OPTIONS,
  suggestNextCertificateId,
} from '../lib/sheetSchema';
import { pickTemplateForRecord } from '../lib/templateStore';
import { api } from '../lib/api';
import { CertificatePreview } from './CertificatePreview';

const EMPTY_FORM = {
  name: '',
  course: '',
  certificateId: '',
  startDate: '',
  endDate: '',
  performanceRating: 'Excellent (5/5)',
  grade: 'A+',
  certificateType: 'Course Completion',
};

export function IssueFormView({
  records,
  templates,
  settings,
  initialRecord,
  onClearInitial,
  onRecordSaved,
  onNotify,
  onOpenTemplates,
  googleAccountConnected,
  onPushSingleViaGoogle,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [syncNow, setSyncNow] = useState(Boolean(settings.webhookUrl));
  const [saving, setSaving] = useState(false);
  const [fetchingId, setFetchingId] = useState(false);
  const [lookupBanner, setLookupBanner] = useState(null);

  useEffect(() => {
    if (initialRecord) {
      setForm({
        name: initialRecord.name || '',
        course: initialRecord.course || '',
        certificateId: initialRecord.certificateId || '',
        startDate: initialRecord.startDate || '',
        endDate: initialRecord.endDate || '',
        performanceRating: initialRecord.performanceRating || 'Excellent (5/5)',
        grade: initialRecord.grade || 'A+',
        certificateType: initialRecord.certificateType || 'Course Completion',
      });
      setLookupBanner({
        type: 'info',
        text: `Loaded ${initialRecord.certificateId || initialRecord.name} for editing & generation.`,
      });
      onClearInitial?.();
    }
  }, [initialRecord, onClearInitial]);

  useEffect(() => {
    setSyncNow(Boolean(settings.webhookUrl));
  }, [settings.webhookUrl]);

  const activeTemplate = useMemo(
    () => pickTemplateForRecord(templates, form.certificateType, selectedTemplateId),
    [templates, form.certificateType, selectedTemplateId],
  );

  const previewRecord = useMemo(
    () => ({
      name: form.name || 'Student Name',
      course: form.course || 'Course / Program Name',
      certificateId: form.certificateId || (form.certificateType === 'Internship' ? 'SKA-IN-0000' : 'SKA-CC-0000'),
      startDate: form.startDate || '2026-09-01',
      endDate: form.endDate || '2026-11-30',
      performanceRating: form.performanceRating || 'Excellent (5/5)',
      grade: form.grade || 'A+',
      certificateType: form.certificateType || 'Course Completion',
    }),
    [form],
  );

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFetchById = async () => {
    const id = form.certificateId.trim().toUpperCase();
    if (!id) {
      onNotify('Type a Certificate ID (e.g., SKA-CC-0001) to fetch from Google Sheet.', 'error');
      return;
    }
    setFetchingId(true);
    setLookupBanner(null);
    try {
      const res = await api.lookupInSheet(id);
      if (res.found && res.record) {
        const r = res.record;
        setForm({
          name: r.name || '',
          course: r.course || '',
          certificateId: r.certificateId || id,
          startDate: r.startDate || '',
          endDate: r.endDate || '',
          performanceRating: r.performanceRating || '',
          grade: r.grade || '',
          certificateType: r.certificateType || (id.includes('-IN-') ? 'Internship' : 'Course Completion'),
        });
        setLookupBanner({
          type: 'success',
          text:
            res.source === 'google_sheet'
              ? `Fetched "${r.name}" directly from Google Sheet!`
              : `Found "${r.name}" in local app registry${res.sheetError ? ' (live sheet check unavailable)' : ''}.`,
        });
        onNotify(`Loaded ${r.certificateId} — ${r.name}`, 'success');
      } else {
        setLookupBanner({
          type: 'warn',
          text: res.sheetError
            ? `Not found locally. Sheet lookup warning: ${res.sheetError}`
            : `No existing row found for "${id}". Fill the form below to create it!`,
        });
      }
    } catch (err) {
      setLookupBanner({ type: 'warn', text: err.message || 'Lookup failed.' });
    } finally {
      setFetchingId(false);
    }
  };

  const handleSuggestId = () => {
    const suggested = suggestNextCertificateId(records, form.certificateType);
    updateField('certificateId', suggested);
    setLookupBanner({ type: 'info', text: `Suggested next ID: ${suggested}` });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.course.trim() || !form.certificateId.trim()) {
      onNotify('Please enter Student Name, Course, and Certificate ID.', 'error');
      return;
    }
    setSaving(true);
    try {
      let syncStatus = 'pending';
      if (googleAccountConnected && syncNow && !settings.webhookUrl) {
        // Push via Google Account OAuth2 Sheets API
        try {
          await onPushSingleViaGoogle(form);
          syncStatus = 'synced';
        } catch (oauthErr) {
          onNotify(`Saved locally, Google Sheets API sync failed: ${oauthErr.message}`, 'error');
        }
      }

      const res = await api.saveRecord({
        ...form,
        certificateId: form.certificateId.trim().toUpperCase(),
        syncStatus,
        syncNow: Boolean(syncNow && settings.webhookUrl),
      });

      await onRecordSaved(res.record);

      if (res.webhookResult?.ok) {
        onNotify(`Saved & synced ${res.record.certificateId} to Google Sheet!`, 'success');
      } else if (res.webhookResult && !res.webhookResult.ok) {
        onNotify(`Saved locally, webhook error: ${res.webhookResult.error}`, 'error');
      } else if (syncStatus === 'synced') {
        onNotify(`Saved & synced ${res.record.certificateId} via Google Account!`, 'success');
      } else {
        onNotify(`Saved ${res.record.certificateId} locally (queued for Sheet sync).`, 'success');
      }
    } catch (err) {
      onNotify(err.message || 'Failed to save certificate record.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setForm(EMPTY_FORM);
    setLookupBanner(null);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left: Form */}
      <form
        onSubmit={handleSave}
        className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden"
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              Student Entry Form
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Matches all 8 columns of <code className="font-mono">{settings.sheetName || 'Sheet1'}</code>
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-500 hover:text-slate-800 inline-flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Clear
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Certificate ID with Fetch from Sheet */}
          <div className="p-4 rounded-xl bg-navy-900/[0.03] border border-navy-900/10 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-navy-900">
                Certificate ID *
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    updateField('certificateType', 'Course Completion');
                    if (!form.certificateId || form.certificateId.startsWith('SKA-IN-')) {
                      updateField('certificateId', 'SKA-CC-');
                    }
                  }}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-navy-700 text-slate-700 cursor-pointer"
                >
                  SKA-CC-
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateField('certificateType', 'Internship');
                    if (!form.certificateId || form.certificateId.startsWith('SKA-CC-')) {
                      updateField('certificateId', 'SKA-IN-');
                    }
                  }}
                  className="text-[11px] font-mono px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-emerald-700 text-slate-700 cursor-pointer"
                >
                  SKA-IN-
                </button>
                <button
                  type="button"
                  onClick={handleSuggestId}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-gold-100 border border-gold-400/50 text-amber-900 hover:bg-amber-200/70 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" /> Next
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                required
                value={form.certificateId}
                onChange={(e) => updateField('certificateId', e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleFetchById();
                  }
                }}
                placeholder="SKA-CC-0001"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono text-sm font-semibold tracking-wide focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
              <button
                type="button"
                onClick={handleFetchById}
                disabled={fetchingId}
                className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition cursor-pointer disabled:opacity-60"
                title="Fetch details from Google Sheet by Certificate ID"
              >
                {fetchingId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5 text-gold-400" />
                )}
                Fetch
              </button>
            </div>

            {lookupBanner && (
              <div
                className={`text-xs px-3 py-2 rounded-lg flex items-start gap-2 ${
                  lookupBanner.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : lookupBanner.type === 'warn'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-blue-50 text-blue-800 border border-blue-200'
                }`}
              >
                {lookupBanner.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                )}
                <span>{lookupBanner.text}</span>
              </div>
            )}
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              placeholder="e.g., Aarav Sharma"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
            />
          </div>

          {/* Course */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Course *
            </label>
            <input
              type="text"
              required
              value={form.course}
              onChange={(e) => updateField('course', e.target.value)}
              placeholder="e.g., Full Stack Web Development"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
            />
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => updateField('startDate', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                End Date
              </label>
              <input
                type="date"
                value={form.endDate}
                onChange={(e) => updateField('endDate', e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
            </div>
          </div>

          {/* Performance & Grade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Performance Rating
              </label>
              <input
                list="perf-options"
                value={form.performanceRating}
                onChange={(e) => updateField('performanceRating', e.target.value)}
                placeholder="Excellent (5/5)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
              <datalist id="perf-options">
                {PERFORMANCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Grade
              </label>
              <input
                list="grade-options"
                value={form.grade}
                onChange={(e) => updateField('grade', e.target.value)}
                placeholder="A+"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
              <datalist id="grade-options">
                {GRADE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Certificate Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Certificate Type
            </label>
            <input
              list="cert-type-options"
              value={form.certificateType}
              onChange={(e) => updateField('certificateType', e.target.value)}
              placeholder="Course Completion"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
            />
            <datalist id="cert-type-options">
              {CERTIFICATE_TYPES.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          {/* Sync option */}
          <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={syncNow}
              onChange={(e) => setSyncNow(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-navy-900 focus:ring-gold-500"
            />
            <div className="text-xs leading-snug">
              <div className="font-semibold text-slate-800">Auto-sync to Google Sheet on save</div>
              <div className="text-slate-500 mt-0.5">
                {settings.webhookUrl
                  ? 'Will write directly via Apps Script Webhook.'
                  : googleAccountConnected
                    ? 'Will write directly via connected Google Account.'
                    : 'Not connected yet — will save in app so you can sync later.'}
              </div>
            </div>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition shadow-md cursor-pointer disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-gold-400" />
                Save to Sheet Registry
              </>
            )}
          </button>
        </div>
      </form>

      {/* Right: Live Certificate Preview */}
      <div className="xl:col-span-7 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-semibold text-slate-900">Live Certificate Preview</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Updates live with scannable QR code linked to verification page
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedTemplateId || activeTemplate?.id || ''}
                onChange={(e) => setSelectedTemplateId(e.target.value)}
                className="text-xs px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-gold-500/40"
              >
                {templates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} {t.isBuiltIn ? '' : '(Custom)'}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition cursor-pointer"
                title="Upload or customize template"
              >
                <Palette className="w-3.5 h-3.5" /> Edit
              </button>
            </div>
          </div>

          <CertificatePreview
            template={activeTemplate}
            record={previewRecord}
            verifyBaseUrl={settings.verifyBaseUrl}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
}
