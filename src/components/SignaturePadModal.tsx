import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenLine, Type, Upload, X } from 'lucide-react';
import { OfficerSignoff } from '../types';

interface SignaturePadModalProps {
  isOpen: boolean;
  title: string;
  initialData: OfficerSignoff;
  onClose: () => void;
  onSave: (updated: OfficerSignoff) => void;
}

type SignMode = 'draw' | 'type' | 'upload';

export function SignaturePadModal({
  isOpen,
  title,
  initialData,
  onClose,
  onSave,
}: SignaturePadModalProps) {
  const [name, setName] = useState(initialData.name);
  const [dateSigned, setDateSigned] = useState(
    initialData.dateSigned || new Date().toISOString().slice(0, 10)
  );
  const [mode, setMode] = useState<SignMode>(
    initialData.signatureText && !initialData.signatureDataUrl ? 'type' : 'draw'
  );
  const [signatureText, setSignatureText] = useState(
    initialData.signatureText || ''
  );
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(
    initialData.signatureDataUrl
  );
  const [inkColor, setInkColor] = useState<'#16325B' | '#0F172A'>('#16325B');
  const [hasDrawn, setHasDrawn] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setName(initialData.name);
    setDateSigned(
      initialData.dateSigned || new Date().toISOString().slice(0, 10)
    );
    setSignatureText(initialData.signatureText || initialData.name || '');
    setUploadedUrl(initialData.signatureDataUrl);
    setHasDrawn(Boolean(initialData.signatureDataUrl));
    setMode(
      initialData.signatureText && !initialData.signatureDataUrl
        ? 'type'
        : 'draw'
    );
  }, [isOpen, initialData]);

  // Initialize crisp Retina canvas & preload existing image if present
  useEffect(() => {
    if (!isOpen || mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = inkColor;

    if (initialData.signatureDataUrl && !hasDrawn) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
        setHasDrawn(true);
      };
      img.src = initialData.signatureDataUrl;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) ctx.strokeStyle = inkColor;
  }, [inkColor]);

  if (!isOpen) return null;

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const pos = getPointerPos(e);
    isDrawingRef.current = true;
    lastPointRef.current = pos;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
    ctx.stroke();
    setHasDrawn(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !lastPointRef.current) return;
    const pos = getPointerPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    lastPointRef.current = pos;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer already released
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    setHasDrawn(false);
    setUploadedUrl(null);
    setSignatureText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    if (file.size > 2 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const rawUrl = reader.result;
      if (rawUrl.length <= 78000) {
        setUploadedUrl(rawUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxW = 420;
        const ratio = Math.min(1, maxW / (img.width || maxW));
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(1, Math.round(img.width * ratio));
        tmp.height = Math.max(1, Math.round(img.height * ratio));
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.fillStyle = '#FFFFFF';
          tctx.fillRect(0, 0, tmp.width, tmp.height);
          tctx.drawImage(img, 0, 0, tmp.width, tmp.height);
          setUploadedUrl(tmp.toDataURL('image/jpeg', 0.72));
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let finalDataUrl: string | null = null;
    let finalText = '';

    if (mode === 'draw') {
      const canvas = canvasRef.current;
      if (canvas && hasDrawn) {
        finalDataUrl = canvas.toDataURL('image/png');
      } else {
        finalDataUrl = null;
      }
    } else if (mode === 'type') {
      finalText = signatureText.trim();
      finalDataUrl = null;
    } else if (mode === 'upload') {
      finalDataUrl = uploadedUrl;
    }

    onSave({
      ...initialData,
      name: name.trim(),
      dateSigned,
      signatureDataUrl: finalDataUrl,
      signatureText: finalText,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="signature-modal-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="signature-modal-title"
              className="font-display text-lg font-bold text-[#16325B]"
            >
              {title}
            </h2>
            <p className="text-xs text-slate-500">
              Isi nama petugas, tanggal pengecekan, dan tanda tangan digital.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#16325B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="officer-name-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Nama Petugas
              </label>
              <input
                id="officer-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!signatureText && mode === 'type') {
                    setSignatureText(e.target.value);
                  }
                }}
                placeholder="Contoh: Siti Rahmawati"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="officer-date-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Tanggal Cek
              </label>
              <input
                id="officer-date-input"
                type="date"
                value={dateSigned}
                onChange={(e) => setDateSigned(e.target.value)}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              />
            </div>
          </div>

          {/* Mode tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setMode('draw')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'draw'
                    ? 'bg-white text-[#16325B] shadow-sm'
                    : 'text-slate-600 hover:text-[#16325B]'
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Gambar
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('type');
                  if (!signatureText && name) setSignatureText(name);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'type'
                    ? 'bg-white text-[#16325B] shadow-sm'
                    : 'text-slate-600 hover:text-[#16325B]'
                }`}
              >
                <Type className="h-3.5 w-3.5" />
                Ketik
              </button>
              <button
                type="button"
                onClick={() => setMode('upload')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'upload'
                    ? 'bg-white text-[#16325B] shadow-sm'
                    : 'text-slate-600 hover:text-[#16325B]'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Unggah
              </button>
            </div>

            {mode === 'draw' && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-500">Tinta:</span>
                <button
                  type="button"
                  onClick={() => setInkColor('#16325B')}
                  aria-label="Tinta biru tua"
                  className={`h-5 w-5 cursor-pointer rounded-full bg-[#16325B] ${
                    inkColor === '#16325B' ? 'ring-2 ring-[#16325B] ring-offset-2' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setInkColor('#0F172A')}
                  aria-label="Tinta hitam"
                  className={`h-5 w-5 cursor-pointer rounded-full bg-[#0F172A] ${
                    inkColor === '#0F172A' ? 'ring-2 ring-[#0F172A] ring-offset-2' : ''
                  }`}
                />
              </div>
            )}
          </div>

          {/* Signature area */}
          {mode === 'draw' && (
            <div className="relative overflow-hidden rounded-lg border border-slate-300 bg-[#FAFBFD]">
              <canvas
                ref={canvasRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="h-44 w-full touch-none cursor-crosshair"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-8 bottom-7 left-8 border-b border-dashed border-slate-300"
              />
              {!hasDrawn && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-slate-400">
                  Goreskan tanda tangan di sini (mouse atau sentuhan layar)
                </div>
              )}
              <button
                type="button"
                onClick={clearCanvas}
                className="absolute top-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-[#DC2626]"
              >
                <Eraser className="h-3 w-3" />
                Hapus
              </button>
            </div>
          )}

          {mode === 'type' && (
            <div className="space-y-3 rounded-lg border border-slate-300 bg-[#FAFBFD] p-4">
              <input
                type="text"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder="Ketik nama untuk tanda tangan..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              />
              <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-4">
                {signatureText.trim() ? (
                  <span className="font-signature text-5xl text-[#16325B]">
                    {signatureText}
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">
                    Pratinjau tanda tangan tulisan tangan
                  </span>
                )}
              </div>
            </div>
          )}

          {mode === 'upload' && (
            <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-300 bg-[#FAFBFD] p-6">
              {uploadedUrl ? (
                <div className="relative flex w-full flex-col items-center">
                  <img
                    src={uploadedUrl}
                    alt="Tanda tangan petugas"
                    className="max-h-32 w-auto object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setUploadedUrl(null)}
                    className="mt-2 cursor-pointer text-xs font-medium text-[#DC2626] hover:underline"
                  >
                    Hapus gambar
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-center text-xs text-slate-500">
                    Unggah foto tanda tangan berformat PNG atau JPG (maks. 2 MB)
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#16325B] hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Pilih File Gambar
                  </button>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-[#16325B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E4276]"
            >
              Simpan Tanda Tangan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
