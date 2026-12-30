import { AlertTriangle, Check, Copy, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  CHECK_STATUS_META,
  ITEM_CATEGORIES,
  QUICK_NOTE_PRESETS,
} from '../data/defaultSheet';
import { CheckStatus, ChecklistItem, ItemCategory } from '../types';

interface ChecklistCardsProps {
  items: ChecklistItem[];
  allItemsCount: number;
  dateCol1Label: string;
  dateCol2Label: string;
  onUpdateItem: (id: string, patch: Partial<ChecklistItem>) => void;
  onDuplicateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onAddItemClick: () => void;
  onResetFilters: () => void;
}

const STATUS_SEQUENCE: CheckStatus[] = ['unchecked', 'ok', 'short', 'damaged'];

export function ChecklistCards({
  items,
  allItemsCount,
  dateCol1Label,
  dateCol2Label,
  onUpdateItem,
  onDuplicateItem,
  onDeleteItem,
  onAddItemClick,
  onResetFilters,
}: ChecklistCardsProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <p className="text-base font-semibold text-[#0F1F38]">
          {allItemsCount === 0
            ? 'Belum ada barang dalam daftar'
            : 'Tidak ada barang yang cocok dengan filter'}
        </p>
        <p className="mt-1.5 max-w-md text-sm text-slate-500">
          {allItemsCount === 0
            ? 'Tambahkan peralatan pertama untuk mulai mengecek dari ponsel atau tablet.'
            : 'Coba ubah filter atau kata kunci pencarian.'}
        </p>
        <button
          type="button"
          onClick={allItemsCount > 0 ? onResetFilters : onAddItemClick}
          className="mt-5 cursor-pointer rounded-lg bg-[#16325B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E4276]"
        >
          {allItemsCount > 0 ? 'Tampilkan Semua' : 'Tambah Barang'}
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => {
          const hasIssue =
            item.check8 === 'short' ||
            item.check8 === 'damaged' ||
            item.check10 === 'short' ||
            item.check10 === 'damaged';
          const bothOk = item.check8 === 'ok' && item.check10 === 'ok';

          const renderDateControl = (
            col: 'check8' | 'check10',
            label: string
          ) => {
            const status = item[col];
            const meta = CHECK_STATUS_META[status];
            const cycleNext = () => {
              const currentIdx = STATUS_SEQUENCE.indexOf(status);
              const next = STATUS_SEQUENCE[(currentIdx + 1) % STATUS_SEQUENCE.length];
              onUpdateItem(item.id, {
                [col]: next,
                ...(col === 'check8'
                  ? { actualQty8: next === 'short' ? Math.max(0, item.qty - 1) : null }
                  : { actualQty10: next === 'short' ? Math.max(0, item.qty - 1) : null }),
              });
            };

            return (
              <button
                type="button"
                onClick={cycleNext}
                className={`flex min-h-[54px] flex-1 cursor-pointer flex-col items-start justify-center rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#16325B] ${meta.bgClass} ${meta.borderClass}`}
              >
                <span className="text-[11px] font-medium text-slate-500">
                  {label}
                </span>
                <span
                  className={`mt-0.5 flex items-center gap-1.5 text-xs font-semibold ${
                    status === 'unchecked' ? 'text-slate-600' : meta.textClass
                  }`}
                >
                  {status === 'ok' && <Check className="h-3.5 w-3.5 stroke-[2.6]" />}
                  {status === 'short' && <AlertTriangle className="h-3.5 w-3.5" />}
                  {status === 'damaged' && <X className="h-3.5 w-3.5 stroke-[2.4]" />}
                  {meta.shortLabel}
                </span>
              </button>
            );
          };

          return (
            <article
              key={item.id}
              className={`flex flex-col rounded-xl border p-4 transition-colors ${
                hasIssue
                  ? 'border-[#F59E0B] bg-[#FFFDF5]'
                  : bothOk
                    ? 'border-[#6EE7B7] bg-[#F8FEFB]'
                    : 'border-slate-200 bg-white'
              }`}
            >
              {/* Top line: index + category + quick actions */}
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className="font-mono-num font-semibold text-[#16325B]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <select
                    value={item.category}
                    onChange={(e) =>
                      onUpdateItem(item.id, {
                        category: e.target.value as ItemCategory,
                      })
                    }
                    aria-label={`Kategori ${item.name}`}
                    className="cursor-pointer truncate bg-transparent text-xs text-slate-500 hover:text-[#16325B] focus:outline-none"
                  >
                    {ITEM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => onDuplicateItem(item.id)}
                    aria-label={`Duplikat ${item.name}`}
                    className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#16325B]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    aria-label={`Hapus ${item.name}`}
                    className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Editable Item Name */}
              <input
                type="text"
                value={item.name}
                onChange={(e) => onUpdateItem(item.id, { name: e.target.value })}
                aria-label="Nama barang"
                className="font-display mt-2 w-full rounded bg-transparent text-lg font-semibold text-[#0F1F38] hover:bg-slate-100/70 focus:bg-white focus:px-1.5 focus:ring-1 focus:ring-[#16325B] focus:outline-none"
              />

              {/* Quantity stepper */}
              <div className="mt-2.5 flex items-center justify-between border-b border-slate-200/70 pb-3">
                <span className="text-xs text-slate-500">Jumlah tercatat</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(item.id, { qty: Math.max(0, item.qty - 1) })
                    }
                    aria-label="Kurangi jumlah"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:border-[#16325B]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-mono-num min-w-[60px] text-center text-sm font-semibold text-[#0F1F38]">
                    {item.qty} {item.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateItem(item.id, { qty: item.qty + 1 })
                    }
                    aria-label="Tambah jumlah"
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:border-[#16325B]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Dual large touch targets for Tanggal 8 & Tanggal 10 */}
              <div className="mt-3 flex items-stretch gap-2">
                {renderDateControl('check8', dateCol1Label)}
                {renderDateControl('check10', dateCol2Label)}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Ketuk tombol tanggal untuk mengganti status: Belum → Lengkap →
                Kurang → Rusak.
              </p>

              {/* Editable Keterangan */}
              <div className="mt-3 pt-1">
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) =>
                    onUpdateItem(item.id, { note: e.target.value })
                  }
                  placeholder="Tambah keterangan kondisi..."
                  aria-label={`Keterangan ${item.name}`}
                  className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 placeholder:text-slate-400 focus:border-[#16325B] focus:outline-none"
                />
                {!item.note && (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {QUICK_NOTE_PRESETS.slice(0, 3).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateItem(item.id, { note: preset })}
                        className="cursor-pointer rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 hover:border-[#16325B] hover:text-[#16325B]"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          );
        })}

        {/* Add new item card slot */}
        <button
          type="button"
          onClick={onAddItemClick}
          className="flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-slate-600 transition-colors hover:border-[#16325B] hover:bg-[#F2F6FB] hover:text-[#16325B]"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white">
            <Plus className="h-5 w-5" />
          </span>
          <span className="text-sm font-semibold">Tambah Barang Baru</span>
          <span className="text-xs text-slate-500">
            Masukkan nama, jumlah, dan kategori
          </span>
        </button>
      </div>
    </div>
  );
}
