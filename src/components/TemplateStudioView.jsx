import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Trash2,
  Save,
  RotateCcw,
  QrCode,
  Type,
  Move,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Plus,
  Image as ImageIcon,
  PenTool,
} from 'lucide-react';
import {
  ASSET_METADATA,
  FIELD_METADATA,
  FONT_OPTIONS,
  SKILLAURO_LOGO_URL,
  SKILLAURO_SIGNATURE_URL,
  createCourseLandscapeFields,
  createInternshipPortraitFields,
  deleteTemplate,
  saveTemplate,
} from '../lib/templateStore';
import { renderCertificateToCanvas, rasterizePdfFirstPage } from '../lib/certificateRenderer';

const SAMPLE_PREVIEW_RECORD = {
  name: 'Aarav Sharma',
  course: 'Full Stack Web Development',
  certificateId: 'SKA-CC-0001',
  startDate: '2026-09-01',
  endDate: '2026-11-30',
  performanceRating: 'Excellent (5/5)',
  grade: 'A+',
  certificateType: 'Course Completion',
};

export function TemplateStudioView({ templates, settings, onTemplatesChanged, onNotify }) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id || '');
  const [draft, setDraft] = useState(templates[0] || null);
  const [activeFieldKey, setActiveFieldKey] = useState('name');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draggingKey, setDraggingKey] = useState(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const fileInputRef = useRef(null);
  const assetInputRef = useRef(null);

  useEffect(() => {
    const found = templates.find((t) => t.id === selectedId) || templates[0];
    if (found) {
      setSelectedId(found.id);
      setDraft(JSON.parse(JSON.stringify(found)));
    }
  }, [selectedId, templates]);

  const isPortraitDraft = (draft?.height || 1131) > (draft?.width || 1600);

  useEffect(() => {
    if (!canvasRef.current || !draft) return;
    const isIntern = draft.certificateType === 'Internship';
    renderCertificateToCanvas(
      canvasRef.current,
      draft,
      {
        ...SAMPLE_PREVIEW_RECORD,
        name: isIntern ? 'Priya Nair' : 'Aarav Sharma',
        course: isIntern ? 'UI/UX Product Design Internship' : 'Full Stack Web Development',
        certificateType: isIntern ? 'Internship' : 'Course Completion',
        certificateId: isIntern ? 'SKA-IN-0001' : 'SKA-CC-0001',
        performanceRating: isIntern ? 'Outstanding (5/5)' : 'Excellent (5/5)',
      },
      { verifyBaseUrl: settings.verifyBaseUrl, scale: 0.72, showGuides: true },
    ).catch((err) => console.error(err));
  }, [draft, settings.verifyBaseUrl]);

  const handleUploadFile = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      let dataUrl = '';
      let width = 1600;
      let height = 1131;

      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const pdfRes = await rasterizePdfFirstPage(file);
        dataUrl = pdfRes.dataUrl;
        width = pdfRes.width;
        height = pdfRes.height;
      } else if (file.type.startsWith('image/')) {
        dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Could not read uploaded image.'));
          reader.readAsDataURL(file);
        });
        const dims = await new Promise((resolve) => {
          const img = new Image();
          img.onload = () =>
            resolve({ width: img.naturalWidth || 1600, height: img.naturalHeight || 1131 });
          img.onerror = () => resolve({ width: 1600, height: 1131 });
          img.src = dataUrl;
        });
        width = dims.width;
        height = dims.height;
      } else {
        throw new Error('Please upload a PNG, JPG, WebP, SVG, or PDF certificate template.');
      }

      const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      const isIntern = cleanName.toLowerCase().includes('intern');
      const uploadedPortrait = height > width;
      const baseFields = uploadedPortrait
        ? createInternshipPortraitFields()
        : createCourseLandscapeFields();

      const newTemplate = {
        id: `custom-${Date.now()}`,
        name: cleanName || 'My Custom Template',
        certificateType: isIntern || uploadedPortrait ? 'Internship' : 'Course Completion',
        orientation: uploadedPortrait ? 'portrait' : 'landscape',
        isBuiltIn: false,
        width,
        height,
        imageDataUrl: dataUrl,
        fields: baseFields,
      };

      const saved = await saveTemplate(newTemplate);
      await onTemplatesChanged();
      setSelectedId(saved.id);
      setDraft(saved);
      onNotify(
        `Uploaded "${saved.name}" (${uploadedPortrait ? 'Portrait' : 'Landscape'})! Drag logo, signature, text & QR code to match.`,
        'success',
      );
    } catch (err) {
      onNotify(err.message || 'Template upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleReplaceAsset = async (file) => {
    if (!file || (activeFieldKey !== 'logo' && activeFieldKey !== 'signature')) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Please select a PNG, JPG, WebP, or SVG image.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateFieldCfg(activeFieldKey, { src: reader.result, visible: true });
      onNotify(`Updated ${activeFieldKey} image — click Save Template to keep changes.`, 'success');
    };
    reader.readAsDataURL(file);
    if (assetInputRef.current) assetInputRef.current.value = '';
  };

  const handleSaveLayout = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await saveTemplate(draft);
      await onTemplatesChanged();
      onNotify(`Saved template "${draft.name}".`, 'success');
    } catch (err) {
      onNotify(err.message || 'Failed to save template.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetLayout = () => {
    if (!draft) return;
    const isPort = (draft.height || 1131) > (draft.width || 1600);
    setDraft((prev) => ({
      ...prev,
      fields: isPort ? createInternshipPortraitFields() : createCourseLandscapeFields(),
    }));
  };

  const handleDelete = async (tpl) => {
    if (tpl.isBuiltIn) return;
    if (!window.confirm(`Delete custom template "${tpl.name}"?`)) return;
    try {
      await deleteTemplate(tpl.id);
      await onTemplatesChanged();
      setSelectedId(templates.find((t) => t.id !== tpl.id)?.id || '');
      onNotify(`Deleted "${tpl.name}".`, 'info');
    } catch (err) {
      onNotify(err.message || 'Failed to delete template.', 'error');
    }
  };

  const updateFieldCfg = (key, patch) => {
    setDraft((prev) => ({
      ...prev,
      fields: {
        ...prev.fields,
        [key]: { ...prev.fields[key], ...patch },
      },
    }));
  };

  const handlePointerMove = (e) => {
    if (!draggingKey || !overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const xPct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(2, Math.min(98, ((e.clientY - rect.top) / rect.height) * 100));
    const snappedX = Math.abs(xPct - 50) < 1.2 ? 50 : Number(xPct.toFixed(1));
    updateFieldCfg(draggingKey, { x: snappedX, y: Number(yPct.toFixed(1)) });
  };

  const activeCfg = draft?.fields?.[activeFieldKey];
  const isQr = activeFieldKey === 'qr';
  const isAsset = activeFieldKey === 'logo' || activeFieldKey === 'signature';

  return (
    <div className="space-y-5">
      {/* Top template strip + upload button */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="font-semibold text-slate-900">Skillauro & Custom Certificate Templates</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Course Completion is <strong>Landscape (1600×1131)</strong> · Internship is{' '}
              <strong>Portrait (1131×1600)</strong> — both include your logo, signature & QR code
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => handleUploadFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition shadow-sm cursor-pointer disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 text-gold-400" />
              )}
              Upload Certificate Template
            </button>
          </div>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1 items-stretch">
          {templates.map((tpl) => {
            const active = tpl.id === draft?.id;
            const tplPortrait = (tpl.height || 1131) > (tpl.width || 1600);
            return (
              <div
                key={tpl.id}
                onClick={() => setSelectedId(tpl.id)}
                className={`group shrink-0 w-52 rounded-xl border-2 p-2 cursor-pointer transition relative flex flex-col ${
                  active
                    ? 'border-gold-500 bg-amber-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="h-32 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center relative">
                  <img
                    src={tpl.imageDataUrl}
                    alt={tpl.name}
                    className={tplPortrait ? 'h-full w-auto object-contain shadow-sm' : 'w-full h-full object-cover'}
                  />
                  <span
                    className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                      tplPortrait
                        ? 'bg-orange-600 text-white'
                        : 'bg-blue-700 text-white'
                    }`}
                  >
                    {tplPortrait ? 'Portrait' : 'Landscape'}
                  </span>
                </div>
                <div className="mt-2 px-0.5">
                  <div className="text-xs font-semibold text-slate-900 truncate">{tpl.name}</div>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-[10px] font-medium text-slate-500">
                      {tpl.certificateType}
                    </span>
                    {!tpl.isBuiltIn && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(tpl);
                        }}
                        className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                        title="Delete custom template"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="shrink-0 w-44 rounded-xl border-2 border-dashed border-slate-300 hover:border-gold-500 hover:bg-amber-50/30 transition flex flex-col items-center justify-center gap-2 p-4 text-slate-500 hover:text-amber-800 cursor-pointer"
          >
            <Plus className="w-6 h-6" />
            <span className="text-xs font-semibold text-center">Add PNG / JPG / PDF Template</span>
          </button>
        </div>
      </div>

      {/* Editor workspace */}
      {draft && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Canvas with draggable overlay handles */}
          <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Move className="w-4 h-4 text-blue-600" />
                <span>
                  Drag any pin to reposition <strong>Logo</strong>, <strong>Signature</strong>, text,
                  or <strong>QR Code</strong> ({isPortraitDraft ? 'Portrait A4' : 'Landscape A4'})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetLayout}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset Layout
                </button>
                <button
                  type="button"
                  onClick={handleSaveLayout}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 transition cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 text-gold-400" />
                  )}
                  Save Template
                </button>
              </div>
            </div>

            <div className="flex justify-center bg-slate-100 rounded-xl p-2 sm:p-3 border border-slate-200">
              <div
                ref={overlayRef}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDraggingKey(null)}
                onPointerLeave={() => setDraggingKey(null)}
                className={`relative rounded-lg overflow-hidden border border-slate-300 select-none bg-white shadow-md ${
                  isPortraitDraft ? 'h-[720px] max-w-full' : 'w-full'
                }`}
                style={{ aspectRatio: `${draft.width || 1600} / ${draft.height || 1131}` }}
              >
                <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />

                {Object.entries(draft.fields || {}).map(([key, cfg]) => {
                  if (!cfg?.visible) return null;
                  const isSelected = activeFieldKey === key;
                  const label =
                    key === 'qr'
                      ? '⊞ QR'
                      : key === 'logo'
                        ? '◆ Logo'
                        : key === 'signature'
                          ? '✎ Signature'
                          : FIELD_METADATA.find((f) => f.key === key)?.label || key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        setActiveFieldKey(key);
                        setDraggingKey(key);
                      }}
                      style={{
                        left: `${cfg.x}%`,
                        top: `${cfg.y}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap cursor-grab active:cursor-grabbing shadow-md transition-colors ${
                        isSelected
                          ? 'bg-orange-500 text-white ring-2 ring-navy-900 z-20'
                          : key === 'logo' || key === 'signature'
                            ? 'bg-blue-700/80 text-white hover:bg-blue-700 z-10'
                            : 'bg-navy-900/70 text-white hover:bg-navy-900 z-10'
                      }`}
                      title={`Drag to move ${label}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Inspector panel */}
          <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Template Name
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-sm bg-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Assign to Certificate Type
                </label>
                <select
                  value={draft.certificateType}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, certificateType: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium bg-white"
                >
                  <option value="Course Completion">Course Completion (SKA-CC · Landscape)</option>
                  <option value="Internship">Internship (SKA-IN · Portrait)</option>
                  <option value="All">All Certificate Types</option>
                </select>
              </div>
            </div>

            {/* Field toggle list */}
            <div className="p-4 border-b border-slate-100">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Branding, Fields & QR Overlay
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[...ASSET_METADATA, ...FIELD_METADATA, { key: 'qr', label: 'QR Code' }].map(
                  (item) => {
                    const cfg = draft.fields?.[item.key];
                    const active = activeFieldKey === item.key;
                    const Icon =
                      item.key === 'qr'
                        ? QrCode
                        : item.key === 'logo'
                          ? ImageIcon
                          : item.key === 'signature'
                            ? PenTool
                            : Type;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setActiveFieldKey(item.key)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                          active
                            ? 'bg-navy-900 text-white border-navy-900'
                            : cfg?.visible
                              ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        {item.label.split(' (')[0]}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            {/* Selected field controls */}
            {activeCfg && (
              <div className="p-4 space-y-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 text-sm">
                    {isQr
                      ? 'QR Verification Code'
                      : activeFieldKey === 'logo'
                        ? 'Skillauro Logo'
                        : activeFieldKey === 'signature'
                          ? 'Authorized Signatory'
                          : FIELD_METADATA.find((f) => f.key === activeFieldKey)?.label}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateFieldCfg(activeFieldKey, { visible: !activeCfg.visible })
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      activeCfg.visible
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {activeCfg.visible ? (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Visible
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Hidden
                      </>
                    )}
                  </button>
                </div>

                {/* X / Y position */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-600 font-medium">
                      X Position ({activeCfg.x}%)
                    </label>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      step="0.2"
                      value={activeCfg.x}
                      onChange={(e) =>
                        updateFieldCfg(activeFieldKey, { x: Number(e.target.value) })
                      }
                      className="w-full accent-navy-900"
                    />
                  </div>
                  <div>
                    <label className="text-slate-600 font-medium">
                      Y Position ({activeCfg.y}%)
                    </label>
                    <input
                      type="range"
                      min="2"
                      max="98"
                      step="0.2"
                      value={activeCfg.y}
                      onChange={(e) =>
                        updateFieldCfg(activeFieldKey, { y: Number(e.target.value) })
                      }
                      className="w-full accent-navy-900"
                    />
                  </div>
                </div>

                {isAsset ? (
                  <div className="space-y-3">
                    <div>
                      <label className="text-slate-600 font-medium">
                        Width ({activeCfg.width || 200}px)
                      </label>
                      <input
                        type="range"
                        min="80"
                        max="380"
                        value={activeCfg.width || 200}
                        onChange={(e) =>
                          updateFieldCfg(activeFieldKey, { width: Number(e.target.value) })
                        }
                        className="w-full accent-navy-900"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center">
                      <img
                        src={activeCfg.src}
                        alt={activeFieldKey}
                        className="max-h-20 w-auto object-contain"
                      />
                    </div>
                    <input
                      ref={assetInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleReplaceAsset(e.target.files?.[0])}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => assetInputRef.current?.click()}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-navy-900 text-white font-semibold hover:bg-navy-800 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-gold-400" />
                        Replace {activeFieldKey === 'logo' ? 'Logo' : 'Signature'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateFieldCfg(activeFieldKey, {
                            src:
                              activeFieldKey === 'logo'
                                ? SKILLAURO_LOGO_URL
                                : SKILLAURO_SIGNATURE_URL,
                          })
                        }
                        className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 cursor-pointer"
                      >
                        Default
                      </button>
                    </div>
                  </div>
                ) : isQr ? (
                  <>
                    <div>
                      <label className="text-slate-600 font-medium">
                        QR Size ({activeCfg.size}px)
                      </label>
                      <input
                        type="range"
                        min="70"
                        max="240"
                        value={activeCfg.size || 132}
                        onChange={(e) => updateFieldCfg('qr', { size: Number(e.target.value) })}
                        className="w-full accent-navy-900"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">QR Color</label>
                        <input
                          type="color"
                          value={activeCfg.color || '#061A3E'}
                          onChange={(e) => updateFieldCfg('qr', { color: e.target.value })}
                          className="w-full h-9 rounded border border-slate-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Background</label>
                        <input
                          type="color"
                          value={activeCfg.bgColor || '#FFFFFF'}
                          onChange={(e) => updateFieldCfg('qr', { bgColor: e.target.value })}
                          className="w-full h-9 rounded border border-slate-300 cursor-pointer"
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={activeCfg.label || 'Scan to Verify'}
                        onChange={(e) => updateFieldCfg('qr', { label: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300"
                        placeholder="Caption below QR"
                      />
                      <label className="inline-flex items-center gap-1.5 text-slate-700">
                        <input
                          type="checkbox"
                          checked={Boolean(activeCfg.showLabel)}
                          onChange={(e) => updateFieldCfg('qr', { showLabel: e.target.checked })}
                        />
                        Label
                      </label>
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] text-emerald-800 flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Each generated certificate automatically encodes its unique verification
                        link (<code className="font-mono">/#/verify?id=...</code>).
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Font Family</label>
                        <select
                          value={activeCfg.fontFamily || 'Inter'}
                          onChange={(e) =>
                            updateFieldCfg(activeFieldKey, { fontFamily: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                        >
                          {FONT_OPTIONS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">
                          Size ({activeCfg.fontSize}px)
                        </label>
                        <input
                          type="number"
                          min="10"
                          max="120"
                          value={activeCfg.fontSize || 24}
                          onChange={(e) =>
                            updateFieldCfg(activeFieldKey, { fontSize: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Color</label>
                        <input
                          type="color"
                          value={activeCfg.color || '#061A3E'}
                          onChange={(e) =>
                            updateFieldCfg(activeFieldKey, { color: e.target.value })
                          }
                          className="w-full h-8 rounded border border-slate-300 cursor-pointer"
                        />
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Weight</label>
                        <select
                          value={activeCfg.fontWeight || '600'}
                          onChange={(e) =>
                            updateFieldCfg(activeFieldKey, { fontWeight: e.target.value })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="400">Regular</option>
                          <option value="600">SemiBold</option>
                          <option value="700">Bold</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-slate-600 font-medium mb-1">Align</label>
                        <select
                          value={activeCfg.align || 'center'}
                          onChange={(e) =>
                            updateFieldCfg(activeFieldKey, { align: e.target.value })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                    </div>

                    <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(activeCfg.uppercase)}
                        onChange={(e) =>
                          updateFieldCfg(activeFieldKey, { uppercase: e.target.checked })
                        }
                      />
                      Uppercase text
                    </label>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
