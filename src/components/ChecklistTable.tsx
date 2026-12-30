import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Copy,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CHECK_STATUS_META,
  ITEM_CATEGORIES,
  QUICK_NOTE_PRESETS,
  UNIT_OPTIONS,
} from '../data/defaultSheet';
import { CheckStatus, ChecklistItem, ItemCategory } from '../types';

interface ChecklistTableProps {
  items: ChecklistItem[];
  allItemsCount: number;
  dateCol1Label: string;
  dateCol2Label: string;
  onUpdateColumnLabel: (col: 'dateCol1Label' | 'dateCol2Label', value: string) => void;
  onUpdateItem: (id: string, patch: Partial<ChecklistItem>) => void;
  onDuplicateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onMoveItem: (id: string, direction: 'up' | 'down') => void;
  onAddItemClick: () => void;
  onQuickAddRow: () => void;
  onResetFilters: () => void;
  canReorder: boolean;
}

interface StatusPopoverState {
  itemId: string;
  col: 'check8' | 'check10';
}

function StatusCellButton({
  item,
  col,
  isOpen,
  onToggleOpen,
  onClose,
  onQuickToggle,
  onSetStatus,
  onSetActualQty,
}: {
  item: ChecklistItem;
  col: 'check8' | 'check10';
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onQuickToggle: () => void;
  onSetStatus: (status: CheckStatus) => void;
  onSetActualQty: (qty: number | null) => void;
}) {
  const status = item[col];
  const actualKey = col === 'check8' ? 'actualQty8' : 'actualQty10';
  const actualQty = item[actualKey];
  const meta = CHECK_STATUS_META[status];
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen, onClose]);

  const statusIcon =
    status === 'ok' ? (
      <Check className="h-4 w-4 stroke-[2.6]" />
    ) : status === 'short' ? (
      <AlertTriangle className="h-3.5 w-3.5 stroke-[2.2]" />
    ) : status === 'damaged' ? (
      <X className="h-4 w-4 stroke-[2.5]" />
    ) : (
      <span className="text-[11px] font-medium text-slate-300">—</span>
    );

  return (
    <div ref={popoverRef} className="relative flex flex-col items-center justify-center">
      <div className="inline-flex items-center">
        <button
          type="button"
          onClick={onQuickToggle}
          title={
            status === 'unchecked'
              ? 'Klik untuk centang lengkap'
              : `${meta.label} — klik untuk ubah`
          }
          aria-label={`${item.name} (${col === 'check8' ? 'Kolom 1' : 'Kolom 2'}): ${meta.label}`}
          className={`inline-flex h-9 w-11 cursor-pointer items-center justify-center rounded-l-md border transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#16325B] ${meta.bgClass} ${meta.borderClass} ${meta.textClass}`}
        >
          {statusIcon}
        </button>
        <button
          type="button"
          onClick={onToggleOpen}
          title="Pilih status lengkap, kurang, atau rusak"
          aria-label="Pilih status pengecekan"
          aria-expanded={isOpen}
          className={`inline-flex h-9 w-5 cursor-pointer items-center justify-center rounded-r-md border border-l-0 transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-[#16325B] ${meta.bgClass} ${meta.borderClass} text-slate-500 hover:text-[#16325B]`}
        >
          <ChevronDown className="h-3 w-3" />
        </button>
      </div>

      {status === 'short' && typeof actualQty === 'number' && (
        <span className="font-mono-num mt-0.5 text-[10px] font-medium text-[#B45309]">
          ada {actualQty}/{item.qty}
        </span>
      )}

      {isOpen && (
        <div
          role="menu"
          className="animate-slide-up absolute top-10 left-1/2 z-40 w-52 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-2 py-1 text-[11px] font-medium text-slate-500">
            Pilih kondisi barang
          </div>
          {(['ok', 'short', 'damaged', 'unchecked'] as CheckStatus[]).map((opt) => {
            const optMeta = CHECK_STATUS_META[opt];
            const selected = status === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onSetStatus(opt);
                  if (opt !== 'short') {
                    onSetActualQty(null);
                    onClose();
                  } else if (actualQty == null) {
                    onSetActualQty(Math.max(0, item.qty - 1));
                  }
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-[#F2F6FB] text-[#16325B]'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded border text-[11px] font-bold ${optMeta.bgClass} ${optMeta.borderClass} ${optMeta.textClass}`}
                  >
                    {opt === 'ok' ? '✓' : opt === 'short' ? '!' : opt === 'damaged' ? '×' : ''}
                  </span>
                  <span>{optMeta.label}</span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 text-[#16325B]" />}
              </button>
            );
          })}

          {status === 'short' && (
            <div className="mt-1.5 border-t border-slate-100 px-2 pt-2 pb-1">
              <label className="block text-[11px] font-medium text-slate-600">
                Jumlah aktual tersedia:
              </label>
              <div className="mt-1 flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={Math.max(999, item.qty)}
                  value={actualQty ?? ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    onSetActualQty(val === '' ? null : Math.max(0, Number(val)));
                  }}
                  className="font-mono-num w-20 rounded border border-slate-300 px-2 py-1 text-xs text-slate-900 focus:border-[#16325B] focus:outline-none"
                />
                <span className="text-xs text-slate-500">
                  dari {item.qty} {item.unit}
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ChecklistTable({
  items,
  allItemsCount,
  dateCol1Label,
  dateCol2Label,
  onUpdateColumnLabel,
  onUpdateItem,
  onDuplicateItem,
  onDeleteItem,
  onMoveItem,
  onAddItemClick,
  onQuickAddRow,
  onResetFilters,
  canReorder,
}: ChecklistTableProps) {
  const [openPopover, setOpenPopover] = useState<StatusPopoverState | null>(null);
  const [focusedNoteId, setFocusedNoteId] = useState<string | null>(null);

  const cycleStatus = (current: CheckStatus): CheckStatus => {
    if (current === 'unchecked') return 'ok';
    if (current === 'ok') return 'unchecked';
    return 'ok';
  };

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
            ? 'Tambahkan peralatan pertama untuk mulai mencatat pengecekan divisi konsumsi.'
            : 'Coba ubah kata kunci pencarian atau tampilkan semua barang.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {allItemsCount > 0 ? (
            <button
              type="button"
              onClick={onResetFilters}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Tampilkan Semua Barang
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddItemClick}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#16325B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E4276]"
            >
              <Plus className="h-4 w-4" />
              Tambah Barang Pertama
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full min-w-[780px] border-collapse text-left text-sm">
        <thead>
          <tr className="bg-[#16325B] text-white">
            <th className="w-12 border-r border-white/15 px-3 py-3 text-center text-xs font-semibold">
              No.
            </th>
            <th className="min-w-[210px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold">
              Nama Barang
            </th>
            <th className="w-40 border-r border-white/15 px-3 py-3 text-center text-xs font-semibold">
              Jumlah
            </th>
            <th className="w-28 border-r border-white/15 px-2 py-2.5 text-center text-xs font-semibold">
              <input
                type="text"
                value={dateCol1Label}
                onChange={(e) =>
                  onUpdateColumnLabel('dateCol1Label', e.target.value)
                }
                aria-label="Edit judul kolom tanggal pertama"
                className="w-full rounded bg-transparent px-1 py-0.5 text-center text-xs font-semibold text-white placeholder:text-white/60 hover:bg-white/10 focus:bg-white/15 focus:outline-none"
              />
            </th>
            <th className="w-28 border-r border-white/15 px-2 py-2.5 text-center text-xs font-semibold">
              <input
                type="text"
                value={dateCol2Label}
                onChange={(e) =>
                  onUpdateColumnLabel('dateCol2Label', e.target.value)
                }
                aria-label="Edit judul kolom tanggal kedua"
                className="w-full rounded bg-transparent px-1 py-0.5 text-center text-xs font-semibold text-white placeholder:text-white/60 hover:bg-white/10 focus:bg-white/15 focus:outline-none"
              />
            </th>
            <th className="min-w-[220px] border-r border-white/15 px-3.5 py-3 text-xs font-semibold">
              Keterangan
            </th>
            <th className="no-print w-24 px-2 py-3 text-center text-xs font-semibold">
              Aksi
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {items.map((item, idx) => {
            const hasIssue =
              item.check8 === 'short' ||
              item.check8 === 'damaged' ||
              item.check10 === 'short' ||
              item.check10 === 'damaged';
            const bothOk = item.check8 === 'ok' && item.check10 === 'ok';
            const rowBg = hasIssue
              ? 'bg-[#FFFDF5] hover:bg-[#FEF9E7]'
              : bothOk
                ? 'bg-[#F8FEFB] hover:bg-[#ECFDF5]/60'
                : idx % 2 === 1
                  ? 'bg-[#FAFBFD] hover:bg-[#F2F6FB]/70'
                  : 'bg-white hover:bg-[#F2F6FB]/60';

            return (
              <tr
                key={item.id}
                className={`group align-top transition-colors ${rowBg}`}
              >
                {/* No. */}
                <td className="font-mono-num border-r border-slate-200 px-3 py-3 text-center text-xs font-medium text-slate-500">
                  {idx + 1}
                </td>

                {/* Nama Barang + Kategori (clean unboxed metadata) */}
                <td className="border-r border-slate-200 px-3 py-2">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) =>
                      onUpdateItem(item.id, { name: e.target.value })
                    }
                    placeholder="Nama barang..."
                    aria-label={`Nama barang baris ${idx + 1}`}
                    className="w-full rounded px-1.5 py-1 text-sm font-medium text-[#0F1F38] transition-colors hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-[#16325B] focus:outline-none"
                  />
                  <div className="mt-0.5 flex items-center gap-1.5 px-1.5">
                    <select
                      value={item.category}
                      onChange={(e) =>
                        onUpdateItem(item.id, {
                          category: e.target.value as ItemCategory,
                        })
                      }
                      aria-label={`Kategori ${item.name}`}
                      className="cursor-pointer bg-transparent text-[11px] text-slate-500 transition-colors hover:text-[#16325B] focus:outline-none"
                    >
                      {ITEM_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>

                {/* Jumlah stepper + unit */}
                <td className="border-r border-slate-200 px-2.5 py-2.5">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItem(item.id, { qty: Math.max(0, item.qty - 1) })
                      }
                      aria-label={`Kurangi jumlah ${item.name}`}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#16325B] hover:text-[#16325B]"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={item.qty}
                      onChange={(e) => {
                        const num = Math.max(0, parseInt(e.target.value, 10) || 0);
                        onUpdateItem(item.id, { qty: num });
                      }}
                      aria-label={`Jumlah ${item.name}`}
                      className="font-mono-num w-11 rounded border border-transparent bg-transparent py-1 text-center text-sm font-semibold text-[#0F1F38] hover:border-slate-300 focus:border-[#16325B] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateItem(item.id, { qty: item.qty + 1 })
                      }
                      aria-label={`Tambah jumlah ${item.name}`}
                      className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded border border-slate-200 bg-white text-slate-600 transition-colors hover:border-[#16325B] hover:text-[#16325B]"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1 flex justify-center">
                    <select
                      value={UNIT_OPTIONS.includes(item.unit) ? item.unit : 'buah'}
                      onChange={(e) =>
                        onUpdateItem(item.id, { unit: e.target.value })
                      }
                      aria-label={`Satuan ${item.name}`}
                      className="cursor-pointer bg-transparent text-center text-[11px] text-slate-500 hover:text-[#16325B] focus:outline-none"
                    >
                      {UNIT_OPTIONS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>
                </td>

                {/* Tanggal 8 */}
                <td className="border-r border-slate-200 px-2 py-2.5 text-center align-middle">
                  <StatusCellButton
                    item={item}
                    col="check8"
                    isOpen={
                      openPopover?.itemId === item.id &&
                      openPopover.col === 'check8'
                    }
                    onToggleOpen={() =>
                      setOpenPopover((prev) =>
                        prev?.itemId === item.id && prev.col === 'check8'
                          ? null
                          : { itemId: item.id, col: 'check8' }
                      )
                    }
                    onClose={() => setOpenPopover(null)}
                    onQuickToggle={() =>
                      onUpdateItem(item.id, {
                        check8: cycleStatus(item.check8),
                        actualQty8: null,
                      })
                    }
                    onSetStatus={(status) =>
                      onUpdateItem(item.id, { check8: status })
                    }
                    onSetActualQty={(qty) =>
                      onUpdateItem(item.id, { actualQty8: qty })
                    }
                  />
                </td>

                {/* Tanggal 10 */}
                <td className="border-r border-slate-200 px-2 py-2.5 text-center align-middle">
                  <StatusCellButton
                    item={item}
                    col="check10"
                    isOpen={
                      openPopover?.itemId === item.id &&
                      openPopover.col === 'check10'
                    }
                    onToggleOpen={() =>
                      setOpenPopover((prev) =>
                        prev?.itemId === item.id && prev.col === 'check10'
                          ? null
                          : { itemId: item.id, col: 'check10' }
                      )
                    }
                    onClose={() => setOpenPopover(null)}
                    onQuickToggle={() =>
                      onUpdateItem(item.id, {
                        check10: cycleStatus(item.check10),
                        actualQty10: null,
                      })
                    }
                    onSetStatus={(status) =>
                      onUpdateItem(item.id, { check10: status })
                    }
                    onSetActualQty={(qty) =>
                      onUpdateItem(item.id, { actualQty10: qty })
                    }
                  />
                </td>

                {/* Keterangan + quick presets on focus */}
                <td className="border-r border-slate-200 px-3 py-2">
                  <textarea
                    rows={item.note.length > 36 ? 2 : 1}
                    value={item.note}
                    onFocus={() => setFocusedNoteId(item.id)}
                    onBlur={() => {
                      window.setTimeout(() => {
                        setFocusedNoteId((prev) => (prev === item.id ? null : prev));
                      }, 150);
                    }}
                    onChange={(e) =>
                      onUpdateItem(item.id, { note: e.target.value })
                    }
                    placeholder="Tulis catatan kondisi..."
                    aria-label={`Keterangan ${item.name}`}
                    className="w-full resize-none rounded px-1.5 py-1.5 text-xs leading-relaxed text-slate-700 placeholder:text-slate-400 transition-colors hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-[#16325B] focus:outline-none"
                  />
                  {focusedNoteId === item.id && (
                    <div className="mt-1 flex flex-wrap gap-1 px-1">
                      {QUICK_NOTE_PRESETS.slice(0, 4).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onUpdateItem(item.id, { note: preset });
                            setFocusedNoteId(null);
                          }}
                          className="cursor-pointer rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 transition-colors hover:border-[#16325B] hover:text-[#16325B]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  )}
                </td>

                {/* Row Actions */}
                <td className="no-print px-2 py-2.5 text-center align-middle">
                  <div className="flex items-center justify-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
                    {canReorder && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveItem(item.id, 'up')}
                          title="Geser ke atas"
                          aria-label={`Geser ${item.name} ke atas`}
                          className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-[#16325B] disabled:cursor-not-allowed disabled:opacity-25"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1}
                          onClick={() => onMoveItem(item.id, 'down')}
                          title="Geser ke bawah"
                          aria-label={`Geser ${item.name} ke bawah`}
                          className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-[#16325B] disabled:cursor-not-allowed disabled:opacity-25"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDuplicateItem(item.id)}
                      title="Duplikat baris"
                      aria-label={`Duplikat ${item.name}`}
                      className="cursor-pointer rounded p-1 text-slate-500 hover:bg-slate-200/70 hover:text-[#16325B]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      title="Hapus barang"
                      aria-label={`Hapus ${item.name}`}
                      className="cursor-pointer rounded p-1 text-slate-500 hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Inline quick-add bar at the bottom of the sheet */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFBFD] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onQuickAddRow}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold text-[#16325B] transition-colors hover:bg-[#E6EDF6]"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Baris Cepat
          </button>
          <span className="text-slate-300" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={onAddItemClick}
            className="cursor-pointer text-xs font-medium text-slate-600 transition-colors hover:text-[#16325B] hover:underline"
          >
            Tambah via Formulir Detail
          </button>
        </div>
        <span className="font-mono-num text-xs text-slate-500">
          Menampilkan {items.length} dari {allItemsCount} barang
        </span>
      </div>
    </div>
  );
}
