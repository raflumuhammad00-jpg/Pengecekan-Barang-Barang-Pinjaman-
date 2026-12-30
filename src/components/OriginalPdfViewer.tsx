import { ArrowLeft, Download, ExternalLink, FileText } from 'lucide-react';
import { PDF_ASSET_URL } from '../data/defaultSheet';

interface OriginalPdfViewerProps {
  onBackToEditor: () => void;
}

export function OriginalPdfViewer({ onBackToEditor }: OriginalPdfViewerProps) {
  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-[#F2F6FB] text-[#16325B]">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#16325B]">
              Dokumen PDF Asli
            </h2>
            <p className="text-xs text-slate-500">
              Lembar_Pengecekan_Barang_Div._Konsumsi_cdbeb8ae.pdf · 1 halaman ·
              21 daftar barang
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToEditor}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Editor
          </button>
          <a
            href={PDF_ASSET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka Tab Baru
          </a>
          <a
            href={PDF_ASSET_URL}
            download="Lembar_Pengecekan_Barang_Div._Konsumsi.pdf"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#16325B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E4276]"
          >
            <Download className="h-3.5 w-3.5" />
            Unduh PDF Asli
          </a>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        <iframe
          src={PDF_ASSET_URL}
          title="Pratinjau PDF asli Lembar Pengecekan Barang Divisi Konsumsi"
          className="h-[760px] w-full border-0 bg-white"
        />
      </div>

      <p className="text-center text-xs text-slate-500">
        Jika pratinjau PDF tidak muncul di browser seluler Anda, gunakan tombol{' '}
        <span className="font-semibold text-[#16325B]">Unduh PDF Asli</span> di
        atas untuk membukanya langsung.
      </p>
    </div>
  );
}
