import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  ITEM_CATEGORIES,
  UNIT_OPTIONS,
  createId,
} from '../data/defaultSheet';
import { CheckStatus, ChecklistItem, ItemCategory } from '../types';

interface AddItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (item: ChecklistItem) => void;
}

export function AddItemModal({ isOpen, onClose, onAdd }: AddItemModalProps) {
  const [name, setName] = useState('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('buah');
  const [category, setCategory] = useState<ItemCategory>('Alat Masak');
  const [check8, setCheck8] = useState<CheckStatus>('unchecked');
  const [check10, setCheck10] = useState<CheckStatus>('unchecked');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName('');
    setQty(1);
    setUnit('buah');
    setCategory('Alat Masak');
    setCheck8('unchecked');
    setCheck10('unchecked');
    setNote('');
    setError('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Nama barang wajib diisi.');
      return;
    }
    onAdd({
      id: createId('itm'),
      name: name.trim(),
      qty: Math.max(0, Number(qty) || 0),
      unit: unit.trim() || 'buah',
      category,
      check8,
      actualQty8: null,
      check10,
      actualQty10: null,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-item-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#0F1F38]/45 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="add-item-title"
            className="font-display text-lg font-bold text-[#16325B]"
          >
            Tambah Barang Baru
          </h2>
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
          <div>
            <label
              htmlFor="new-item-name"
              className="block text-xs font-semibold text-slate-700"
            >
              Nama Barang
            </label>
            <input
              id="new-item-name"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Piring Melamin"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
            />
            {error && <p className="mt-1 text-xs text-[#DC2626]">{error}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-item-qty"
                className="block text-xs font-semibold text-slate-700"
              >
                Jumlah
              </label>
              <input
                id="new-item-qty"
                type="number"
                min={0}
                max={9999}
                value={qty}
                onChange={(e) => setQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="font-mono-num mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="new-item-unit"
                className="block text-xs font-semibold text-slate-700"
              >
                Satuan
              </label>
              <select
                id="new-item-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-item-category"
              className="block text-xs font-semibold text-slate-700"
            >
              Kategori
            </label>
            <select
              id="new-item-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ItemCategory)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
            >
              {ITEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-item-c8"
                className="block text-xs font-semibold text-slate-700"
              >
                Status Tanggal 8
              </label>
              <select
                id="new-item-c8"
                value={check8}
                onChange={(e) => setCheck8(e.target.value as CheckStatus)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              >
                <option value="unchecked">Belum dicek</option>
                <option value="ok">Lengkap &amp; baik</option>
                <option value="short">Kurang</option>
                <option value="damaged">Rusak</option>
              </select>
            </div>
            <div>
              <label
                htmlFor="new-item-c10"
                className="block text-xs font-semibold text-slate-700"
              >
                Status Tanggal 10
              </label>
              <select
                id="new-item-c10"
                value={check10}
                onChange={(e) => setCheck10(e.target.value as CheckStatus)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
              >
                <option value="unchecked">Belum dicek</option>
                <option value="ok">Lengkap &amp; baik</option>
                <option value="short">Kurang</option>
                <option value="damaged">Rusak</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-item-note"
              className="block text-xs font-semibold text-slate-700"
            >
              Keterangan (opsional)
            </label>
            <textarea
              id="new-item-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Catatan kondisi barang..."
              className="mt-1 w-full resize-none rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F1F38] focus:border-[#16325B] focus:outline-none"
            />
          </div>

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
              Tambahkan Barang
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
