import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Award,
  Calendar,
  Star,
  CheckCircle2,
  Printer,
  ArrowLeft,
  Camera,
  Upload,
  Loader2,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import jsQR from 'jsqr';
import { api } from '../lib/api';
import { formatDateRange } from '../lib/sheetSchema';

function extractCertIdFromScan(rawText) {
  if (!rawText) return '';
  try {
    // Handle URL like https://example.com/#/verify?id=SKA-CC-0001
    const match = rawText.match(/[?&#]id=([^&#]+)/i);
    if (match) return decodeURIComponent(match[1]).trim().toUpperCase();
  } catch {
    // fallback
  }
  return rawText.trim().toUpperCase();
}

export function VerifyPortalView({ initialId = '', onBackToApp, isAuthenticated }) {
  const [inputId, setInputId] = useState(initialId || '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [orgName, setOrgName] = useState('Skillauro');
  const [scanError, setScanError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    api
      .publicInfo()
      .then((info) => {
        if (info?.organizationName) setOrgName(info.organizationName);
      })
      .catch(() => {});
  }, []);

  const runVerify = async (certId, fresh = false) => {
    const clean = String(certId || '').trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setScanError('');
    try {
      const data = await api.verifyCertificate(clean, fresh);
      setResult(data);
    } catch (err) {
      setResult({
        verified: false,
        certificateId: clean,
        message: err.message || 'Unable to reach verification server.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      setInputId(initialId.toUpperCase());
      runVerify(initialId);
    }
  }, [initialId]);

  const stopCamera = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => () => stopCamera(), []);

  const startCameraScanner = async () => {
    setScanError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setScanError('Camera access is not supported in this browser. Try uploading a QR image instead.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
          scanVideoLoop();
        }
      });
    } catch (err) {
      setScanError('Could not open camera. Allow camera permission or upload a QR image.');
    }
  };

  const scanVideoLoop = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imageData.data, imageData.width, imageData.height);
      if (decoded?.data) {
        const extracted = extractCertIdFromScan(decoded.data);
        stopCamera();
        setInputId(extracted);
        runVerify(extracted, true);
        return;
      }
    }
    rafRef.current = requestAnimationFrame(scanVideoLoop);
  };

  const handleQrImageUpload = async (file) => {
    if (!file) return;
    setScanError('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (decoded?.data) {
          const extracted = extractCertIdFromScan(decoded.data);
          setInputId(extracted);
          runVerify(extracted, true);
        } else {
          setScanError('No readable QR code detected in that image. Try a clearer crop of the QR code.');
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    if (fileRef.current) fileRef.current.value = '';
  };

  const cert = result?.certificate;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-100 via-slate-50 to-white">
      {/* Public top bar */}
      <header className="bg-navy-900 text-white border-b border-gold-500/30 no-print">
        <div className="max-w-4xl mx-auto px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow">
              <img src="/assets/skillauro-icon.png" alt="Skillauro" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="font-bold tracking-wide text-white text-base leading-none">
                {orgName === 'SKA Academy' ? 'Skillauro' : orgName}
              </div>
              <div className="text-[11px] text-sky-200 mt-1">
                Learn · Innovate · Succeed — Verification Portal
              </div>
            </div>
          </div>

          {onBackToApp && (
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {isAuthenticated ? 'Back to Studio' : 'Admin Sign In'}
            </button>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-5 py-10 sm:py-14 space-y-8">
        {/* Heading + Search */}
        <div className="text-center no-print">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold mb-4">
            <ShieldCheck className="w-3.5 h-3.5" /> Public Credential Verification
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
            Verify a Student Certificate
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-lg mx-auto">
            Enter the Certificate ID (e.g., <code className="font-mono font-semibold text-navy-900">SKA-CC-0001</code>)
            or scan the QR code printed on the certificate.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runVerify(inputId, true);
            }}
            className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-xl mx-auto"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputId}
                onChange={(e) => setInputId(e.target.value.toUpperCase())}
                placeholder="Enter Certificate ID (SKA-CC-0001)"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 bg-white font-mono text-sm font-semibold shadow-xs focus:outline-none focus:ring-2 focus:ring-gold-500/40 focus:border-gold-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !inputId.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition shadow-md cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 text-gold-400" />}
              Verify
            </button>
          </form>

          {/* QR Scan buttons */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={startCameraScanner}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 text-navy-800" /> Scan QR with Camera
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleQrImageUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-navy-800" /> Upload QR / Certificate Image
            </button>
          </div>

          {scanError && (
            <div className="mt-3 max-w-md mx-auto text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
              {scanError}
            </div>
          )}
        </div>

        {/* Camera modal */}
        {cameraOpen && (
          <div className="bg-navy-950 rounded-2xl p-4 text-white shadow-2xl max-w-md mx-auto no-print">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gold-400">
                Point camera at certificate QR code
              </span>
              <button
                type="button"
                onClick={stopCamera}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <video ref={videoRef} className="w-full rounded-xl bg-black aspect-square object-cover" />
          </div>
        )}

        {/* Verification Result */}
        {result && result.verified && cert && (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl shadow-emerald-900/5 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 text-white px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <span className="verify-pulse absolute inset-0 rounded-full bg-emerald-300/40" />
                <div className="relative w-16 h-16 rounded-full bg-white text-emerald-700 flex items-center justify-center shadow-lg">
                  <ShieldCheck className="w-9 h-9" />
                </div>
              </div>
              <div className="flex-1">
                <div className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                  Authenticity Confirmed
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold mt-0.5">Verified Certificate</h2>
                <p className="text-xs text-emerald-100 mt-1 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Verified against{' '}
                  {result.source === 'both'
                    ? 'Live Google Sheet & Issued Registry'
                    : result.source === 'google_sheet'
                      ? 'Live Google Sheet'
                      : 'Official Issued Registry'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="no-print self-start sm:self-center inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Proof
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Awarded To
                  </div>
                  <div className="font-display text-3xl font-bold text-navy-900 mt-1">
                    {cert.name}
                  </div>
                  <div className="text-base font-medium text-slate-700 mt-1">{cert.course}</div>
                </div>
                <div className="text-left sm:text-right">
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-xs font-bold ${
                      cert.certificateType === 'Internship'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-blue-50 text-blue-800 border border-blue-200'
                    }`}
                  >
                    {cert.certificateType}
                  </span>
                  <div className="mt-2 font-mono text-sm font-bold text-navy-900 bg-slate-100 px-3 py-1 rounded-lg border border-slate-200">
                    {cert.certificateId}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-navy-700" /> Duration
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1.5">
                    {formatDateRange(cert.startDate, cert.endDate) || '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <Star className="w-3.5 h-3.5 text-gold-600" /> Performance
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1.5">
                    {cert.performanceRating || '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Grade
                  </div>
                  <div className="text-lg font-bold text-amber-700 mt-1">
                    {cert.grade || '—'}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-[11px] text-slate-500 border-t border-slate-100">
                <span>
                  Issuing Authority: <strong className="text-slate-700">{orgName}</strong> · MSME Reg. No.:{' '}
                  <code className="font-mono font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                    UDYAM-TN-21-0057427
                  </code>
                </span>
                <span>
                  Checked on {new Date(result.verifiedAt).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        )}

        {result && !result.verified && (
          <div className="bg-white rounded-3xl border border-amber-200 shadow-lg p-7 sm:p-9 text-center">
            <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="w-9 h-9" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Certificate Not Found</h2>
            <p className="font-mono text-sm font-semibold text-amber-800 mt-2 bg-amber-50 inline-block px-3 py-1 rounded-lg border border-amber-200">
              {result.certificateId}
            </p>
            <p className="text-sm text-slate-600 mt-3 max-w-md mx-auto">
              {result.message ||
                'Double-check the Certificate ID printed on the document and try again.'}
            </p>
            {result.sheetError && (
              <p className="text-xs text-slate-400 mt-2">
                Note: Live sheet check reported: {result.sheetError}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
