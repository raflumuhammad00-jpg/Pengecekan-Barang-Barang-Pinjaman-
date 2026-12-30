import React, { useRef, useState } from 'react';
import {
  Copy,
  Download,
  FilePlus2,
  FileSpreadsheet,
  FileUp,
  FolderOpen,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  computeSheetStats,
  formatShortDateTime,
} from '../data/defaultSheet';
import { ChecklistSheet } from '../types';

interface SheetDrawerProps {
  isOpen: boolean;
  sheets: ChecklistSheet[];
  activeSheetId: string;
  cloudSheetIds?: Set<string>;
  isSignedIn?: boolean;
  onClose: () => void;
  onSelectSheet: (id: string) => void;
  onCreateFromTemplate: () => void;
  onCreateBlank: () => void;
  onDuplicateActive: () => void;
  onDeleteSheet: (id: string) => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onResetDefaultItems: () => void;
}

export function SheetDrawer({
  isOpen,
  sheets,
  activeSheetId,
  cloudSheetIds,
  isSignedIn = false,
  onClose,
  onSelectSheet,
  onCreateFromTemplate,
  onCreateBlank,
  onDuplicateActive,
  onDeleteSheet,
  onExportCsv,
  onExportJson,
  onImportJsonFile,
  onResetDefaultItems,
}: SheetDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    e.target.value = '';
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Arsip lembar pengecekan"
      className="no-print fixed inset-0 z-50 flex bg-[#0F1F38]/40 backdrop-blur-[1px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="animate-slide-up flex h-full w-full max-w-sm flex-col border-r border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <FolderOpen className="h-5 w-5 text-[#16325B]" />
            <h2 className="font-display text-lg font-bold text-[#16325B]">
              Arsip Lembar
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup arsip"
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-[#16325B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Create new buttons */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-200 bg-[#FAFBFD] p-4">
          <button
            type="button"
            onClick={onCreateFromTemplate}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#16325B] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1E4276]"
          >
            <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
            Template PDF
          </button>
          <button
            type="button"
            onClick={onCreateBlank}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Lembar Kosong
          </button>
        </div>

        {/* Saved sheets list */}
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          <p className="text-[11px] font-semibold text-slate-500">
            Lembar tersimpan di perangkat ini ({sheets.length})
          </p>

          {sheets.map((sheet) => {
            const isActive = sheet.id === activeSheetId;
            const stats = computeSheetStats(sheet);
            const displayTitle = sheet.eventName.trim() || 'Lembar Tanpa Nama Acara';
            const sub = sheet.monthYear.trim() || 'Bulan/Tahun belum diisi';

            return (
              <div
                key={sheet.id}
                className={`rounded-xl border p-3.5 transition-colors ${
                  isActive
                    ? 'border-[#16325B] bg-[#F2F6FB]'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectSheet(sheet.id);
                    onClose();
                  }}
                  className="w-full cursor-pointer text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-[#0F1F38]">
                      {displayTitle}
                    </p>
                    <span className="font-mono-num shrink-0 text-xs font-semibold text-[#16325B]">
                      {stats.overallPct}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {sub} · {stats.totalItems} barang
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div
                      className="h-full origin-left rounded-full bg-[#0D8A5E]"
                      style={{
                        transform: `scaleX(${Math.min(1, stats.overallPct / 100)})`,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Diubah {formatShortDateTime(sheet.updatedAt)}
                    {isSignedIn && (
                      <>
                        {' · '}
                        <span
                          className={
                            cloudSheetIds?.has(sheet.id)
                              ? 'text-[#0D8A5E] font-medium'
                              : 'text-slate-400'
                          }
                        >
                          {cloudSheetIds?.has(sheet.id) ? 'Cloud' : 'Lokal'}
                        </span>
                      </>
                    )}
                  </p>
                </button>

                {sheets.length > 1 && (
                  <div className="mt-2 flex items-center justify-end border-t border-slate-200/70 pt-2">
                    {confirmDeleteId === sheet.id ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-slate-600">Hapus lembar?</span>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSheet(sheet.id);
                            setConfirmDeleteId(null);
                          }}
                          className="cursor-pointer font-semibold text-[#DC2626] hover:underline"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="cursor-pointer text-slate-500 hover:underline"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(sheet.id)}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3 w-3" />
                        Hapus
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Actions footer */}
        <div className="space-y-1.5 border-t border-slate-200 bg-[#FAFBFD] p-4">
          <p className="mb-2 text-[11px] font-semibold text-slate-500">
            Kelola lembar aktif
          </p>
          <button
            type="button"
            onClick={() => {
              onDuplicateActive();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-200/60"
          >
            <Copy className="h-4 w-4 text-slate-500" />
            Duplikat Lembar Aktif
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-200/60"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#0D8A5E]" />
            Ekspor ke Excel (CSV)
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-200/60"
          >
            <Download className="h-4 w-4 text-[#16325B]" />
            Simpan Cadangan (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-200/60"
          >
            <FileUp className="h-4 w-4 text-[#16325B]" />
            Impor File Cadangan (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              onResetDefaultItems();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#B45309] hover:bg-[#FFFBEB]"
          >
            <RotateCcw className="h-4 w-4" />
            Muat Ulang 21 Barang PDF Asli
          </button>
        </div>
      </aside>
    </div>
  );
}
