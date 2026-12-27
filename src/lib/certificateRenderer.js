import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { buildVerifyUrl, formatDateRange, formatReadableDate } from './sheetSchema';

const imageCache = new Map();

function loadImage(src) {
  if (!src) return Promise.reject(new Error('Missing image source'));
  if (imageCache.has(src)) return Promise.resolve(imageCache.get(src));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

function buildCitationLines(record) {
  const isIntern = String(record.certificateType || '').toLowerCase().includes('intern');
  const start = record.startDate ? formatReadableDate(record.startDate) : 'Start Date';
  const end = record.endDate ? formatReadableDate(record.endDate) : 'End Date';
  const perf = record.performanceRating || 'Excellent';
  const grade = record.grade || 'A+';
  const article = /^[aeiou]/i.test(perf.trim()) ? 'an' : 'a';

  if (isIntern) {
    return `has successfully completed the hands-on internship program from ${start} to ${end}, demonstrating strong initiative and professionalism, and earning ${article} ${perf} rating with Grade ${grade}.`;
  }
  return `for successfully completing the comprehensive training program from ${start} to ${end}, demonstrating strong practical mastery and excellence, with ${article} ${perf} performance rating and Grade ${grade}.`;
}

function getFieldText(key, record) {
  switch (key) {
    case 'name':
      return record.name || 'Student Name';
    case 'course':
      return record.course || 'Course / Program Title';
    case 'citation':
      return buildCitationLines(record);
    case 'certificateId':
      return (record.certificateId || 'SKA-CC-0000').toUpperCase();
    case 'startDate':
      return formatReadableDate(record.startDate);
    case 'endDate':
      return formatReadableDate(record.endDate);
    case 'dateRange':
      return formatDateRange(record.startDate, record.endDate) || '—';
    case 'performanceRating':
      return record.performanceRating || '—';
    case 'grade':
      return record.grade || '—';
    case 'certificateType': {
      const t = String(record.certificateType || 'Course Completion').trim();
      if (t.toLowerCase().startsWith('of ')) return t;
      return `OF ${t.toUpperCase()}`;
    }
    default:
      return '';
  }
}

export async function renderCertificateToCanvas(canvas, template, record, options = {}) {
  const { verifyBaseUrl = '', scale = 1, showGuides = false } = options;
  if (!canvas || !template) return;

  // Guard against async double-draw race conditions when switching records quickly
  const renderToken = Symbol('ska-render');
  canvas.__skaRenderToken = renderToken;

  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }
  }
  if (canvas.__skaRenderToken !== renderToken) return;

  const baseW = template.width || 1600;
  const baseH = template.height || 1131;
  const isPortrait = baseH > baseW;
  const targetW = Math.round(baseW * scale);
  const targetH = Math.round(baseH * scale);
  // Use smaller dimension normalized against 1131 so text & logos stay balanced in both Portrait & Landscape
  const unitScale = scale * (Math.min(baseW, baseH) / 1131);

  // Render atomically into an offscreen buffer, then blit once if this render is still current
  const buffer = document.createElement('canvas');
  buffer.width = targetW;
  buffer.height = targetH;
  const ctx = buffer.getContext('2d');
  ctx.clearRect(0, 0, targetW, targetH);

  // 1. Background template
  try {
    const bgImg = await loadImage(template.imageDataUrl);
    ctx.drawImage(bgImg, 0, 0, targetW, targetH);
  } catch {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.strokeStyle = '#C89B3C';
    ctx.lineWidth = 6 * scale;
    ctx.strokeRect(20 * scale, 20 * scale, targetW - 40 * scale, targetH - 40 * scale);
  }

  if (showGuides) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 102, 255, 0.25)';
    ctx.setLineDash([8 * scale, 8 * scale]);
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.moveTo(targetW / 2, 0);
    ctx.lineTo(targetW / 2, targetH);
    ctx.stroke();
    ctx.restore();
  }

  const fields = template.fields || {};

  // 2. Embedded image assets (Skillauro logo + Authorized Signatory signature)
  const assetKeys = ['logo', 'signature'];
  for (const key of assetKeys) {
    const cfg = fields[key];
    if (!cfg || !cfg.visible || !cfg.src) continue;
    try {
      const img = await loadImage(cfg.src);
      const drawW = Math.round((cfg.width || 200) * unitScale);
      const ratio = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.7;
      const drawH = Math.round(drawW * ratio);
      const cx = (cfg.x / 100) * targetW;
      const cy = (cfg.y / 100) * targetH;
      ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
    } catch (err) {
      console.warn(`Asset ${key} failed to load:`, err.message);
    }
  }

  // 3. Text fields
  const textKeys = Object.keys(fields).filter(
    (k) => k !== 'qr' && k !== 'logo' && k !== 'signature',
  );

  for (const key of textKeys) {
    const cfg = fields[key];
    if (!cfg || !cfg.visible) continue;
    let text = getFieldText(key, record);
    if (!text) continue;
    if (cfg.uppercase) text = text.toUpperCase();

    const x = (cfg.x / 100) * targetW;
    const y = (cfg.y / 100) * targetH;
    const scaledSize = Math.max(10, Math.round((cfg.fontSize || 24) * unitScale));

    ctx.save();
    ctx.font = `${cfg.fontWeight || '600'} ${scaledSize}px "${cfg.fontFamily || 'Inter'}", sans-serif`;
    ctx.fillStyle = cfg.color || '#061A3E';
    ctx.textAlign = cfg.align || 'center';
    ctx.textBaseline = 'middle';

    if ('letterSpacing' in ctx && cfg.letterSpacing) {
      ctx.letterSpacing = `${cfg.letterSpacing * unitScale}px`;
    }

    const maxWidth =
      key === 'citation'
        ? targetW * (isPortrait ? 0.76 : 0.72)
        : key === 'course' || key === 'name'
          ? targetW * (isPortrait ? 0.8 : 0.76)
          : key === 'certificateType'
            ? targetW * (isPortrait ? 0.44 : 0.32)
            : targetW * (isPortrait ? 0.38 : 0.2);

    const measured = ctx.measureText(text).width;
    if (key === 'citation') {
      const words = text.split(' ');
      const lines = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      const lineH = scaledSize * 1.48;
      const startY = y - ((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineH));
    } else if (key === 'course' && measured > maxWidth) {
      const words = text.split(' ');
      const lines = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      const lineH = scaledSize * 1.24;
      const startY = y - ((lines.length - 1) * lineH) / 2;
      lines.forEach((line, idx) => ctx.fillText(line, x, startY + idx * lineH, maxWidth));
    } else if (measured > maxWidth) {
      ctx.fillText(text, x, y, maxWidth);
    } else {
      ctx.fillText(text, x, y);
    }
    ctx.restore();
  }

  // 4. Real scannable QR code pointing to public verification page
  const qrCfg = fields.qr;
  if (qrCfg && qrCfg.visible) {
    const verifyUrl = buildVerifyUrl(record.certificateId || 'SKA-CC-0000', verifyBaseUrl);
    const size = Math.round((qrCfg.size || 126) * unitScale);
    const pad = Math.round(9 * unitScale);
    const boxW = size + pad * 2;
    const labelH = qrCfg.showLabel ? Math.round(22 * unitScale) : 0;
    const boxH = size + pad * 2 + labelH;
    const centerX = (qrCfg.x / 100) * targetW;
    const centerY = (qrCfg.y / 100) * targetH;
    const left = centerX - boxW / 2;
    const top = centerY - boxH / 2;

    try {
      const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
        width: Math.max(256, size * 2),
        margin: 1,
        errorCorrectionLevel: 'M',
        color: {
          dark: qrCfg.color || '#061A3E',
          light: qrCfg.bgColor || '#FFFFFF',
        },
      });
      const qrImg = await loadImage(qrDataUrl);

      ctx.save();
      ctx.shadowColor = 'rgba(6, 26, 62, 0.14)';
      ctx.shadowBlur = 14 * unitScale;
      ctx.shadowOffsetY = 4 * unitScale;
      ctx.fillStyle = qrCfg.bgColor || '#FFFFFF';
      ctx.strokeStyle = 'rgba(0, 82, 204, 0.25)';
      ctx.lineWidth = Math.max(1, 2 * unitScale);
      roundRectPath(ctx, left, top, boxW, boxH, 12 * unitScale);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.stroke();

      ctx.drawImage(qrImg, left + pad, top + pad, size, size);

      if (qrCfg.showLabel) {
        ctx.fillStyle = '#0A2861';
        ctx.font = `700 ${Math.max(10, Math.round(12 * unitScale))}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(qrCfg.label || 'Scan to Verify', centerX, top + pad + size + labelH * 0.52);
      }
      ctx.restore();
    } catch (err) {
      console.error('QR generation failed:', err);
    }
  }

  // Only commit to visible canvas if no newer render superseded this one
  if (canvas.__skaRenderToken !== renderToken) return;
  canvas.width = targetW;
  canvas.height = targetH;
  const outCtx = canvas.getContext('2d');
  outCtx.clearRect(0, 0, targetW, targetH);
  outCtx.drawImage(buffer, 0, 0);
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function safeFileName(record, ext) {
  const id = String(record.certificateId || 'certificate')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .trim();
  const name = String(record.name || 'student')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);
  return `${id}_${name}.${ext}`;
}

export async function downloadCertificatePng(template, record, verifyBaseUrl = '') {
  const canvas = document.createElement('canvas');
  await renderCertificateToCanvas(canvas, template, record, { verifyBaseUrl, scale: 1.5 });
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = safeFileName(record, 'png');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function downloadCertificatePdf(template, record, verifyBaseUrl = '') {
  const canvas = document.createElement('canvas');
  await renderCertificateToCanvas(canvas, template, record, { verifyBaseUrl, scale: 1.5 });
  const imgData = canvas.toDataURL('image/jpeg', 0.96);
  const w = canvas.width;
  const h = canvas.height;
  const orientation = w >= h ? 'landscape' : 'portrait';
  const pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
  pdf.addImage(imgData, 'JPEG', 0, 0, w, h, undefined, 'FAST');
  pdf.save(safeFileName(record, 'pdf'));
}

export async function printCertificate(template, record, verifyBaseUrl = '') {
  const canvas = document.createElement('canvas');
  await renderCertificateToCanvas(canvas, template, record, { verifyBaseUrl, scale: 1.5 });
  const imgData = canvas.toDataURL('image/png', 1.0);
  const win = window.open('', '_blank', 'width=1100,height=800');
  if (!win) {
    throw new Error('Pop-up blocked. Please allow pop-ups to print the certificate.');
  }
  const orientation = canvas.width >= canvas.height ? 'landscape' : 'portrait';
  win.document.write(`<!doctype html>
<html>
<head>
  <title>Print Certificate — ${record.certificateId || ''}</title>
  <style>
    @page { size: ${orientation}; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
    img { max-width: 100vw; max-height: 100vh; width: auto; height: auto; display: block; }
  </style>
</head>
<body>
  <img src="${imgData}" onload="window.print();" />
</body>
</html>`);
  win.document.close();
}

export async function downloadBatchPdf(records, pickTemplateFn, verifyBaseUrl = '', onProgress) {
  if (!records.length) return;
  let pdf = null;
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const tpl = pickTemplateFn(rec);
    const canvas = document.createElement('canvas');
    await renderCertificateToCanvas(canvas, tpl, rec, { verifyBaseUrl, scale: 1.25 });
    const imgData = canvas.toDataURL('image/jpeg', 0.94);
    const w = canvas.width;
    const h = canvas.height;
    const orientation = w >= h ? 'landscape' : 'portrait';
    if (!pdf) {
      pdf = new jsPDF({ orientation, unit: 'px', format: [w, h], compress: true });
    } else {
      pdf.addPage([w, h], orientation);
    }
    pdf.addImage(imgData, 'JPEG', 0, 0, w, h, undefined, 'FAST');
    if (onProgress) onProgress(i + 1, records.length);
  }
  if (pdf) {
    pdf.save(`Skillauro_Certificates_Batch_${new Date().toISOString().slice(0, 10)}.pdf`);
  }
}

export async function downloadBatchZipPng(records, pickTemplateFn, verifyBaseUrl = '', onProgress) {
  if (!records.length) return;
  const zip = new JSZip();
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const tpl = pickTemplateFn(rec);
    const canvas = document.createElement('canvas');
    await renderCertificateToCanvas(canvas, tpl, rec, { verifyBaseUrl, scale: 1.25 });
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 1.0));
    zip.file(safeFileName(rec, 'png'), blob);
    if (onProgress) onProgress(i + 1, records.length);
  }
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Skillauro_Certificates_PNG_${new Date().toISOString().slice(0, 10)}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function rasterizePdfFirstPage(file) {
  const pdfjsLib = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const page = await pdf.getPage(1);
  const baseViewport = page.getViewport({ scale: 1 });
  const targetMax = 1600;
  const scale = targetMax / Math.max(baseViewport.width, baseViewport.height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  await page.render({ canvasContext: ctx, viewport }).promise;
  return {
    dataUrl: canvas.toDataURL('image/png', 1.0),
    width: canvas.width,
    height: canvas.height,
  };
}
