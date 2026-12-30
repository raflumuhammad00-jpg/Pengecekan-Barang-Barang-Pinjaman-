import {
  CheckStatus,
  ChecklistItem,
  ChecklistSheet,
  ItemCategory,
  SheetStats,
} from '../types';

export const PDF_ASSET_URL =
  '/assets/aistudio/Lembar_Pengecekan_Barang_Div._Konsumsi_cdbeb8ae.pdf';

export const STORAGE_KEY = 'div_konsumsi_checklists_v1';
export const ACTIVE_SHEET_KEY = 'div_konsumsi_active_sheet_v1';

export const ITEM_CATEGORIES: ItemCategory[] = [
  'Alat Masak',
  'Alat Potong & Aduk',
  'Elektronik',
  'Penyajian & Termos',
  'Energi & Gas',
];

export const UNIT_OPTIONS: string[] = [
  'buah',
  'set',
  'unit',
  'pasang',
  'lembar',
  'tabung',
  'lusin',
  'pack',
];

export const QUICK_NOTE_PRESETS: string[] = [
  'Lengkap & baik',
  'Kurang 1 buah',
  'Perlu dibersihkan',
  'Rusak ringan',
  'Belum kembali',
  'Dipinjam divisi lain',
];

export const INDONESIAN_MONTHS: string[] = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const CHECK_STATUS_META: Record<
  CheckStatus,
  {
    label: string;
    shortLabel: string;
    symbol: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
  }
> = {
  unchecked: {
    label: 'Belum dicek',
    shortLabel: 'Belum',
    symbol: '',
    textClass: 'text-slate-400',
    bgClass: 'bg-white hover:bg-slate-50',
    borderClass: 'border-slate-300',
  },
  ok: {
    label: 'Lengkap & baik',
    shortLabel: 'Lengkap',
    symbol: '✓',
    textClass: 'text-[#0D8A5E]',
    bgClass: 'bg-[#ECFDF5] hover:bg-[#D1FAE5]',
    borderClass: 'border-[#0D8A5E]',
  },
  short: {
    label: 'Kurang / tidak lengkap',
    shortLabel: 'Kurang',
    symbol: '!',
    textClass: 'text-[#B45309]',
    bgClass: 'bg-[#FFFBEB] hover:bg-[#FEF3C7]',
    borderClass: 'border-[#D97706]',
  },
  damaged: {
    label: 'Rusak / perlu ganti',
    shortLabel: 'Rusak',
    symbol: '×',
    textClass: 'text-[#DC2626]',
    bgClass: 'bg-[#FEF2F2] hover:bg-[#FEE2E2]',
    borderClass: 'border-[#DC2626]',
  },
};

export function createId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

// Transcribed verbatim from Lembar_Pengecekan_Barang_Div._Konsumsi_cdbeb8ae.pdf
const DEFAULT_PDF_ITEMS: Array<{
  name: string;
  qty: number;
  unit: string;
  category: ItemCategory;
}> = [
  { name: 'Wajan', qty: 2, unit: 'buah', category: 'Alat Masak' },
  { name: 'Panci', qty: 3, unit: 'buah', category: 'Alat Masak' },
  { name: 'Sotel', qty: 3, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Serok', qty: 3, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Pisau', qty: 6, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Talenan', qty: 3, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Centong Sayur', qty: 2, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Magicom Besar', qty: 1, unit: 'buah', category: 'Elektronik' },
  { name: 'Magicom Tanggung', qty: 1, unit: 'buah', category: 'Elektronik' },
  { name: 'Gunting', qty: 3, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Coper', qty: 3, unit: 'buah', category: 'Elektronik' },
  { name: 'Nampan', qty: 5, unit: 'buah', category: 'Penyajian & Termos' },
  { name: 'Baskom kecil/sedang', qty: 5, unit: 'buah', category: 'Penyajian & Termos' },
  { name: 'Termos air panas', qty: 3, unit: 'buah', category: 'Penyajian & Termos' },
  { name: 'Dispenser Termos', qty: 1, unit: 'buah', category: 'Penyajian & Termos' },
  { name: 'Termos Nasi Besar', qty: 1, unit: 'buah', category: 'Penyajian & Termos' },
  { name: 'Centong Nasi', qty: 3, unit: 'buah', category: 'Alat Potong & Aduk' },
  { name: 'Kompor 2 Tungku', qty: 1, unit: 'buah', category: 'Alat Masak' },
  { name: 'Rolan', qty: 2, unit: 'buah', category: 'Energi & Gas' },
  { name: 'Ceret', qty: 4, unit: 'buah', category: 'Alat Masak' },
  { name: 'Tabung gas kosong', qty: 2, unit: 'buah', category: 'Energi & Gas' },
];

export function createDefaultItems(): ChecklistItem[] {
  return DEFAULT_PDF_ITEMS.map((item) => ({
    id: createId('itm'),
    name: item.name,
    qty: item.qty,
    unit: item.unit,
    category: item.category,
    check8: 'unchecked',
    actualQty8: null,
    check10: 'unchecked',
    actualQty10: null,
    note: '',
  }));
}

export function getCurrentMonthYear(): string {
  const now = new Date();
  return `${INDONESIAN_MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

export function createDefaultSheet(overrides?: Partial<ChecklistSheet>): ChecklistSheet {
  const nowIso = new Date().toISOString();
  return {
    id: createId('sheet'),
    title: 'Lembar Pengecekan Barang',
    subtitle: 'Divisi Konsumsi — Ceklis Tanggal 8 & Tanggal 10',
    monthYear: '',
    eventName: '',
    instructions:
      'Beri tanda centang (✓) pada kolom Tanggal 8 dan Tanggal 10 apabila barang sudah dicek dan lengkap. Gunakan kolom Keterangan untuk mencatat kondisi barang (kurang, rusak, dll.).',
    dateCol1Label: 'Tanggal 8',
    dateCol2Label: 'Tanggal 10',
    items: createDefaultItems(),
    officer8: {
      label: 'Petugas Cek Tanggal 8,',
      name: '',
      dateSigned: '',
      signatureDataUrl: null,
      signatureText: '',
    },
    officer10: {
      label: 'Petugas Cek Tanggal 10,',
      name: '',
      dateSigned: '',
      signatureDataUrl: null,
      signatureText: '',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
    ...overrides,
  };
}

export function createBlankSheet(eventName = 'Acara Baru'): ChecklistSheet {
  const nowIso = new Date().toISOString();
  return {
    id: createId('sheet'),
    title: 'Lembar Pengecekan Barang',
    subtitle: 'Divisi Konsumsi — Ceklis Tanggal 8 & Tanggal 10',
    monthYear: getCurrentMonthYear(),
    eventName,
    instructions:
      'Beri tanda centang (✓) pada kolom Tanggal 8 dan Tanggal 10 apabila barang sudah dicek dan lengkap. Gunakan kolom Keterangan untuk mencatat kondisi barang (kurang, rusak, dll.).',
    dateCol1Label: 'Tanggal 8',
    dateCol2Label: 'Tanggal 10',
    items: [
      {
        id: createId('itm'),
        name: 'Contoh Barang',
        qty: 1,
        unit: 'buah',
        category: 'Alat Masak',
        check8: 'unchecked',
        actualQty8: null,
        check10: 'unchecked',
        actualQty10: null,
        note: '',
      },
    ],
    officer8: {
      label: 'Petugas Cek Tanggal 8,',
      name: '',
      dateSigned: '',
      signatureDataUrl: null,
      signatureText: '',
    },
    officer10: {
      label: 'Petugas Cek Tanggal 10,',
      name: '',
      dateSigned: '',
      signatureDataUrl: null,
      signatureText: '',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function computeSheetStats(sheet: ChecklistSheet): SheetStats {
  const totalItems = sheet.items.length;
  const totalUnits = sheet.items.reduce((acc, item) => acc + (Number(item.qty) || 0), 0);

  let checked8Count = 0;
  let ok8Count = 0;
  let issue8Count = 0;
  let checked10Count = 0;
  let ok10Count = 0;
  let issue10Count = 0;
  let bothOkCount = 0;
  let issueAnyCount = 0;
  let pendingCount = 0;

  for (const item of sheet.items) {
    const is8Checked = item.check8 !== 'unchecked';
    const is10Checked = item.check10 !== 'unchecked';
    const is8Issue = item.check8 === 'short' || item.check8 === 'damaged';
    const is10Issue = item.check10 === 'short' || item.check10 === 'damaged';

    if (is8Checked) checked8Count++;
    if (item.check8 === 'ok') ok8Count++;
    if (is8Issue) issue8Count++;

    if (is10Checked) checked10Count++;
    if (item.check10 === 'ok') ok10Count++;
    if (is10Issue) issue10Count++;

    if (item.check8 === 'ok' && item.check10 === 'ok') bothOkCount++;
    if (is8Issue || is10Issue || item.note.trim().length > 0 && (is8Issue || is10Issue)) {
      issueAnyCount++;
    }
    if (!is8Checked || !is10Checked) pendingCount++;
  }

  const progress8Pct = totalItems > 0 ? Math.round((checked8Count / totalItems) * 100) : 0;
  const progress10Pct = totalItems > 0 ? Math.round((checked10Count / totalItems) * 100) : 0;
  const overallPct =
    totalItems > 0
      ? Math.round(((checked8Count + checked10Count) / (totalItems * 2)) * 100)
      : 0;

  return {
    totalItems,
    totalUnits,
    checked8Count,
    ok8Count,
    issue8Count,
    checked10Count,
    ok10Count,
    issue10Count,
    bothOkCount,
    issueAnyCount,
    pendingCount,
    progress8Pct,
    progress10Pct,
    overallPct,
  };
}

export function loadSheetsFromStorage(): { sheets: ChecklistSheet[]; activeId: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const savedActive = localStorage.getItem(ACTIVE_SHEET_KEY);
        const validActive = parsed.find((s: ChecklistSheet) => s.id === savedActive)
          ? savedActive!
          : parsed[0].id;
        return { sheets: parsed, activeId: validActive };
      }
    }
  } catch {
    // Fall back to default sheet if storage is corrupted or unavailable
  }

  const defaultSheet = createDefaultSheet();
  return { sheets: [defaultSheet], activeId: defaultSheet.id };
}

export function saveSheetsToStorage(sheets: ChecklistSheet[], activeId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sheets));
    localStorage.setItem(ACTIVE_SHEET_KEY, activeId);
  } catch {
    // Silently ignore quota errors
  }
}

export function formatShortDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return '';
  }
}

export function formatDateInputID(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSheetToCsv(sheet: ChecklistSheet): void {
  const lines: string[] = [];
  lines.push(escapeCsvCell(sheet.title));
  lines.push(escapeCsvCell(sheet.subtitle));
  lines.push(`Bulan/Tahun,${escapeCsvCell(sheet.monthYear)}`);
  lines.push(`Acara,${escapeCsvCell(sheet.eventName)}`);
  lines.push('');
  lines.push(
    [
      'No.',
      'Nama Barang',
      'Jumlah',
      'Kategori',
      sheet.dateCol1Label,
      sheet.dateCol2Label,
      'Keterangan',
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  sheet.items.forEach((item, index) => {
    const status8 = CHECK_STATUS_META[item.check8].label;
    const status10 = CHECK_STATUS_META[item.check10].label;
    lines.push(
      [
        index + 1,
        item.name,
        `${item.qty} ${item.unit}`,
        item.category,
        status8,
        status10,
        item.note,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  });

  lines.push('');
  lines.push(`${escapeCsvCell(sheet.officer8.label)},${escapeCsvCell(sheet.officer8.name)}`);
  lines.push(`${escapeCsvCell(sheet.officer10.label)},${escapeCsvCell(sheet.officer10.name)}`);

  // UTF-8 BOM ensures Excel opens Indonesian text cleanly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (sheet.eventName || 'Divisi_Konsumsi')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  a.href = url;
  a.download = `Lembar_Pengecekan_${slug}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportSheetToJson(sheet: ChecklistSheet): void {
  const blob = new Blob([JSON.stringify(sheet, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (sheet.eventName || 'Divisi_Konsumsi')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
  a.href = url;
  a.download = `Lembar_Pengecekan_${slug}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function isValidImportedSheet(data: unknown): data is ChecklistSheet {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<ChecklistSheet>;
  return (
    typeof candidate.title === 'string' &&
    Array.isArray(candidate.items) &&
    candidate.items.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.name === 'string' &&
        typeof item.qty === 'number'
    )
  );
}

export function normalizeImportedSheet(raw: ChecklistSheet): ChecklistSheet {
  const nowIso = new Date().toISOString();
  const validStatuses: CheckStatus[] = ['unchecked', 'ok', 'short', 'damaged'];
  return {
    ...createDefaultSheet(),
    ...raw,
    id: createId('sheet'),
    items: raw.items.map((item) => ({
      id: createId('itm'),
      name: String(item.name || 'Barang Baru').slice(0, 120),
      qty: Number.isFinite(Number(item.qty)) && Number(item.qty) >= 0 ? Number(item.qty) : 1,
      unit: String(item.unit || 'buah').slice(0, 30),
      category: ITEM_CATEGORIES.includes(item.category) ? item.category : 'Alat Masak',
      check8: validStatuses.includes(item.check8) ? item.check8 : 'unchecked',
      actualQty8: typeof item.actualQty8 === 'number' ? item.actualQty8 : null,
      check10: validStatuses.includes(item.check10) ? item.check10 : 'unchecked',
      actualQty10: typeof item.actualQty10 === 'number' ? item.actualQty10 : null,
      note: String(item.note || '').slice(0, 300),
    })),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
