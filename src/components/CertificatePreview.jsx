import React, { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon, Printer, ShieldCheck, Loader2, ExternalLink } from 'lucide-react';
import {
  renderCertificateToCanvas,
  downloadCertificatePdf,
  downloadCertificatePng,
  printCertificate,
} from '../lib/certificateRenderer';
import { buildVerifyUrl } from '../lib/sheetSchema';

export function CertificatePreview({
  template,
  record,
  verifyBaseUrl = '',
  showActions = true,
  compact = false,
  onNotify,
}) {
  const canvasRef = useRef(null);
  const [rendering, setRendering] = useState(false);
  const [busyAction, setBusyAction] = useState('');

  const isPortrait = (template?.height || 1131) > (template?.width || 1600);

  useEffect(() => {
    let cancelled = false;
    if (!canvasRef.current || !template) return;
    setRendering(true);
    renderCertificateToCanvas(canvasRef.current, template, record, {
      verifyBaseUrl,
      scale: compact ? 0.65 : 0.9,
    })
      .catch((err) => console.error(err))
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
    };
  }, [template, record, verifyBaseUrl, compact]);

  const handleAction = async (type) => {
    if (!template) return;
    setBusyAction(type);
    try {
      if (type === 'pdf') {
        await downloadCertificatePdf(template, record, verifyBaseUrl);
        onNotify?.(`PDF certificate downloaded (${isPortrait ? 'Portrait' : 'Landscape'}).`, 'success');
      } else if (type === 'png') {
        await downloadCertificatePng(template, record, verifyBaseUrl);
        onNotify?.(`PNG certificate downloaded (${isPortrait ? 'Portrait' : 'Landscape'}).`, 'success');
      } else if (type === 'print') {
        await printCertificate(template, record, verifyBaseUrl);
      }
    } catch (err) {
      onNotify?.(err.message || 'Export failed.', 'error');
    } finally {
      setBusyAction('');
    }
  };

  const verifyUrl = buildVerifyUrl(record.certificateId || 'SKA-CC-0000', verifyBaseUrl);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100/90 shadow-inner p-2 sm:p-3 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          className={`rounded-lg shadow-md bg-white block ${
            isPortrait ? 'max-h-[700px] w-auto max-w-full' : 'w-full h-auto'
          }`}
          style={{ aspectRatio: `${template?.width || 1600} / ${template?.height || 1131}` }}
        />
        <span className="absolute top-4 right-4 px-2 py-0.5 rounded-full bg-navy-900/80 text-white text-[10px] font-semibold tracking-wider uppercase backdrop-blur-sm">
          {isPortrait ? 'A4 Portrait' : 'A4 Landscape'}
        </span>
        {rendering && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[1px] flex items-center justify-center">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-navy-900/90 text-white text-xs font-medium shadow">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Rendering preview…
            </div>
          </div>
        )}
      </div>

      {showActions && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleAction('pdf')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-medium hover:bg-navy-800 transition shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {busyAction === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4 text-gold-400" />
            )}
            Download PDF
          </button>

          <button
            type="button"
            onClick={() => handleAction('png')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition disabled:opacity-60 cursor-pointer"
          >
            {busyAction === 'png' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImageIcon className="w-4 h-4 text-navy-700" />
            )}
            Download PNG
          </button>

          <button
            type="button"
            onClick={() => handleAction('print')}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 transition disabled:opacity-60 cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            Print
          </button>

          {record.certificateId && (
            <a
              href={verifyUrl}
              target="_blank"
              rel="noreferrer"
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition"
            >
              <ShieldCheck className="w-4 h-4" />
              Test QR Verify
              <ExternalLink className="w-3 h-3 opacity-70" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
