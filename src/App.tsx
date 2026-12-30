import { useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  CheckCheck,
  ChevronDown,
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  FolderOpen,
  LogIn,
  LogOut,
  PenLine,
  Plus,
  RotateCcw,
  Search,
  Undo2,
  X,
} from 'lucide-react';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  createSheetInCloud,
  deleteSheetFromCloud,
  fetchUserSheetsFromCloud,
  syncSheetChangesToCloud,
} from './services/firestoreService';
import { AddItemModal } from './components/AddItemModal';
import { ChecklistCards } from './components/ChecklistCards';
import { ChecklistTable } from './components/ChecklistTable';
import { OriginalPdfViewer } from './components/OriginalPdfViewer';
import { PrintPreview } from './components/PrintPreview';
import { ProgressOverview } from './components/ProgressOverview';
import { SheetDrawer } from './components/SheetDrawer';
import { SignaturePadModal } from './components/SignaturePadModal';
import { TopBar } from './components/TopBar';
import {
  INDONESIAN_MONTHS,
  ITEM_CATEGORIES,
  computeSheetStats,
  createBlankSheet,
  createDefaultItems,
  createDefaultSheet,
  createId,
  exportSheetToCsv,
  exportSheetToJson,
  formatDateInputID,
  isValidImportedSheet,
  loadSheetsFromStorage,
  normalizeImportedSheet,
  saveSheetsToStorage,
} from './data/defaultSheet';
import {
  ChecklistItem,
  ChecklistSheet,
  FilterStatus,
  ItemCategory,
  OfficerSignoff,
  ViewMode,
} from './types';

interface ToastState {
  message: string;
  undoAction?: () => void;
}

export default function App() {
  const initialLoad = useMemo(() => loadSheetsFromStorage(), []);
  const [sheets, setSheets] = useState<ChecklistSheet[]>(initialLoad.sheets);
  const [activeSheetId, setActiveSheetId] = useState<string>(
    initialLoad.activeId
  );

  // Default to Cards on very small screens on first load for effortless tapping
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 640 ? 'cards' : 'table'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<ItemCategory | 'ALL'>(
    'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [bulkMenuOpen, setBulkMenuOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState<
    'officer8' | 'officer10' | null
  >(null);
  const [lastSavedLabel, setLastSavedLabel] = useState('Tersimpan lokal');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'synced' | 'error'>('idle');
  const [cloudSheetIds, setCloudSheetIds] = useState<Set<string>>(() => new Set());

  const toastTimerRef = useRef<number | null>(null);
  const bulkMenuRef = useRef<HTMLDivElement>(null);
  const syncTimerRef = useRef<number | null>(null);
  const cloudItemIdsRef = useRef<Map<string, Set<string>>>(new Map());
  const dirtyItemsRef = useRef<Map<string, Set<string>>>(new Map());
  const dirtySheetMetaRef = useRef<Set<string>>(new Set());
  const sheetsRef = useRef<ChecklistSheet[]>(sheets);

  useEffect(() => {
    sheetsRef.current = sheets;
  }, [sheets]);

  const activeSheet = useMemo(
    () => sheets.find((s) => s.id === activeSheetId) || sheets[0],
    [sheets, activeSheetId]
  );

  const stats = useMemo(() => computeSheetStats(activeSheet), [activeSheet]);

  const isActiveInCloud = cloudSheetIds.has(activeSheet.id);

  // Persist to localStorage automatically
  useEffect(() => {
    saveSheetsToStorage(sheets, activeSheetId);
    if (!authUser) {
      setLastSavedLabel('Tersimpan lokal');
    }
  }, [sheets, activeSheetId, authUser]);

  // Helper to surface friendly error toast for quota/auth/network issues
  const handleSyncError = (error: unknown, fallbackMessage: string) => {
    const raw = error instanceof Error ? error.message : String(error);
    if (raw.includes('Quota exceeded')) {
      showToast(
        'Kuota harian cloud tercapai. Data tetap tersimpan lokal dan kuota direset besok.'
      );
    } else if (raw.includes('email_verified') || raw.includes('permission')) {
      showToast('Akses cloud ditolak. Pastikan Anda masuk dengan akun Google terverifikasi.');
    } else {
      showToast(fallbackMessage);
    }
    setSyncState('error');
  };

  // Subscribe to Firebase Auth readiness & load user's cloud sheets once per sign-in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);

      if (!user) {
        setCloudSheetIds(new Set());
        cloudItemIdsRef.current.clear();
        dirtyItemsRef.current.clear();
        dirtySheetMetaRef.current.clear();
        setSyncState('idle');
        setLastSavedLabel('Tersimpan lokal');
        return;
      }

      setCloudLoading(true);
      try {
        const cloudSheets = await fetchUserSheetsFromCloud(user.uid);
        const nextCloudIds = new Set<string>();
        const nextItemMap = new Map<string, Set<string>>();

        cloudSheets.forEach((cs) => {
          nextCloudIds.add(cs.id);
          nextItemMap.set(cs.id, new Set(cs.items.map((i) => i.id)));
        });

        setCloudSheetIds(nextCloudIds);
        cloudItemIdsRef.current = nextItemMap;

        if (cloudSheets.length > 0) {
          setSheets((prev) => {
            const localOnly = prev.filter((ls) => !nextCloudIds.has(ls.id));
            return [...cloudSheets, ...localOnly];
          });
          setActiveSheetId(cloudSheets[0].id);
          setSyncState('synced');
          setLastSavedLabel('Tersinkron ke cloud');
        } else {
          setSyncState('idle');
          setLastSavedLabel('Belum ada di cloud');
        }
      } catch (error) {
        handleSyncError(error, 'Gagal memuat data dari cloud.');
      } finally {
        setCloudLoading(false);
      }
    });

    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scheduleCloudSync = (sheetId: string) => {
    if (!auth.currentUser || !cloudSheetIds.has(sheetId)) return;
    dirtySheetMetaRef.current.add(sheetId);
    setSyncState('saving');
    setLastSavedLabel('Menyimpan ke cloud...');

    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      const targetSheet = sheetsRef.current.find((s) => s.id === sheetId);
      if (!targetSheet) return;

      const prevIds = cloudItemIdsRef.current.get(sheetId) ?? new Set<string>();
      const dirtyIds = dirtyItemsRef.current.get(sheetId) ?? new Set<string>();
      dirtyItemsRef.current.set(sheetId, new Set());
      dirtySheetMetaRef.current.delete(sheetId);

      try {
        await syncSheetChangesToCloud(targetSheet, prevIds, dirtyIds, uid);
        cloudItemIdsRef.current.set(
          sheetId,
          new Set(targetSheet.items.map((i) => i.id))
        );
        setSyncState('synced');
        setLastSavedLabel('Tersinkron ke cloud');
      } catch (error) {
        handleSyncError(error, 'Gagal menyinkronkan perubahan ke cloud.');
      }
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, []);

  const markItemDirty = (sheetId: string, itemId: string) => {
    if (!dirtyItemsRef.current.has(sheetId)) {
      dirtyItemsRef.current.set(sheetId, new Set());
    }
    dirtyItemsRef.current.get(sheetId)!.add(itemId);
  };

  const markAllItemsDirty = (sheetId: string, items: ChecklistItem[]) => {
    const set = dirtyItemsRef.current.get(sheetId) ?? new Set<string>();
    items.forEach((i) => set.add(i.id));
    dirtyItemsRef.current.set(sheetId, set);
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch {
      showToast('Proses masuk Google dibatalkan atau gagal.');
    }
  };

  const handleSignOut = async () => {
    try {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      await signOutUser();
      showToast('Anda telah keluar. Perubahan tetap tersimpan lokal.');
    } catch {
      showToast('Gagal keluar dari akun.');
    }
  };

  const uploadSheetToCloud = async (sheet: ChecklistSheet) => {
    if (!authUser) {
      await handleSignIn();
      return;
    }
    setSyncState('saving');
    setLastSavedLabel('Mengunggah ke cloud...');
    try {
      await createSheetInCloud(sheet, authUser.uid);
      setCloudSheetIds((prev) => {
        const next = new Set(prev);
        next.add(sheet.id);
        return next;
      });
      cloudItemIdsRef.current.set(
        sheet.id,
        new Set(sheet.items.map((i) => i.id))
      );
      setSyncState('synced');
      setLastSavedLabel('Tersinkron ke cloud');
      showToast('Lembar berhasil disimpan ke cloud.');
    } catch (error) {
      handleSyncError(error, 'Gagal mengunggah lembar ke cloud.');
    }
  };

  // Close bulk menu on outside click
  useEffect(() => {
    if (!bulkMenuOpen) return;
    function onDown(e: MouseEvent) {
      if (
        bulkMenuRef.current &&
        !bulkMenuRef.current.contains(e.target as Node)
      ) {
        setBulkMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [bulkMenuOpen]);

  // Close toast automatically
  const showToast = (message: string, undoAction?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undoAction });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const updateActiveSheet = (
    updater: (sheet: ChecklistSheet) => ChecklistSheet
  ) => {
    const targetId = activeSheet.id;
    setSheets((prev) =>
      prev.map((sheet) =>
        sheet.id === targetId
          ? { ...updater(sheet), updatedAt: new Date().toISOString() }
          : sheet
      )
    );
    scheduleCloudSync(targetId);
  };

  const updateItem = (itemId: string, patch: Partial<ChecklistItem>) => {
    markItemDirty(activeSheet.id, itemId);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: sheet.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item
      ),
    }));
  };

  const addItem = (item: ChecklistItem) => {
    markItemDirty(activeSheet.id, item.id);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: [...sheet.items, item],
    }));
    showToast(`"${item.name}" ditambahkan ke daftar.`);
  };

  const quickAddRow = () => {
    const newItem: ChecklistItem = {
      id: createId('itm'),
      name: '',
      qty: 1,
      unit: 'buah',
      category: categoryFilter !== 'ALL' ? categoryFilter : 'Alat Masak',
      check8: 'unchecked',
      actualQty8: null,
      check10: 'unchecked',
      actualQty10: null,
      note: '',
    };
    markItemDirty(activeSheet.id, newItem.id);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: [...sheet.items, newItem],
    }));
  };

  const duplicateItem = (itemId: string) => {
    const newId = createId('itm');
    markItemDirty(activeSheet.id, newId);
    updateActiveSheet((sheet) => {
      const idx = sheet.items.findIndex((i) => i.id === itemId);
      if (idx === -1) return sheet;
      const orig = sheet.items[idx];
      const copy: ChecklistItem = {
        ...orig,
        id: newId,
        name: `${orig.name} (salinan)`,
      };
      const next = [...sheet.items];
      next.splice(idx + 1, 0, copy);
      markAllItemsDirty(sheet.id, next);
      return { ...sheet, items: next };
    });
    showToast('Baris barang diduplikat.');
  };

  const deleteItem = (itemId: string) => {
    const prevItems = activeSheet.items;
    const removed = prevItems.find((i) => i.id === itemId);
    if (!removed) return;
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: sheet.items.filter((i) => i.id !== itemId),
    }));
    showToast(`"${removed.name || 'Baris'}" dihapus.`, () => {
      markItemDirty(activeSheet.id, removed.id);
      updateActiveSheet((sheet) => ({ ...sheet, items: prevItems }));
      setToast(null);
    });
  };

  const moveItem = (itemId: string, direction: 'up' | 'down') => {
    updateActiveSheet((sheet) => {
      const idx = sheet.items.findIndex((i) => i.id === itemId);
      if (idx === -1) return sheet;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= sheet.items.length) return sheet;
      const next = [...sheet.items];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      markItemDirty(sheet.id, next[idx].id);
      markItemDirty(sheet.id, next[target].id);
      return { ...sheet, items: next };
    });
  };

  // Bulk actions
  const markAllColumn = (col: 'check8' | 'check10', label: string) => {
    const prevItems = activeSheet.items;
    markAllItemsDirty(activeSheet.id, prevItems);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: sheet.items.map((item) => ({
        ...item,
        [col]: 'ok',
        ...(col === 'check8' ? { actualQty8: null } : { actualQty10: null }),
      })),
    }));
    setBulkMenuOpen(false);
    showToast(`Semua barang ditandai lengkap untuk ${label}.`, () => {
      markAllItemsDirty(activeSheet.id, prevItems);
      updateActiveSheet((sheet) => ({ ...sheet, items: prevItems }));
      setToast(null);
    });
  };

  const copyCol8ToCol10 = () => {
    const prevItems = activeSheet.items;
    markAllItemsDirty(activeSheet.id, prevItems);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: sheet.items.map((item) => ({
        ...item,
        check10: item.check8,
        actualQty10: item.actualQty8 ?? null,
      })),
    }));
    setBulkMenuOpen(false);
    showToast(
      `Status ${activeSheet.dateCol1Label} disalin ke ${activeSheet.dateCol2Label}.`,
      () => {
        markAllItemsDirty(activeSheet.id, prevItems);
        updateActiveSheet((sheet) => ({ ...sheet, items: prevItems }));
        setToast(null);
      }
    );
  };

  const clearAllChecks = () => {
    const prevItems = activeSheet.items;
    markAllItemsDirty(activeSheet.id, prevItems);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: sheet.items.map((item) => ({
        ...item,
        check8: 'unchecked',
        actualQty8: null,
        check10: 'unchecked',
        actualQty10: null,
      })),
    }));
    setBulkMenuOpen(false);
    showToast('Semua tanda ceklis dikosongkan.', () => {
      markAllItemsDirty(activeSheet.id, prevItems);
      updateActiveSheet((sheet) => ({ ...sheet, items: prevItems }));
      setToast(null);
    });
  };

  // Archive actions
  const handleCreateFromTemplate = () => {
    const fresh = createDefaultSheet({
      eventName: `Acara Baru (${sheets.length + 1})`,
    });
    setSheets((prev) => [fresh, ...prev]);
    setActiveSheetId(fresh.id);
    setDrawerOpen(false);
    if (authUser) {
      void uploadSheetToCloud(fresh);
    } else {
      showToast('Lembar baru dari template 21 barang PDF dibuat.');
    }
  };

  const handleCreateBlank = () => {
    const blank = createBlankSheet(`Lembar Kosong (${sheets.length + 1})`);
    setSheets((prev) => [blank, ...prev]);
    setActiveSheetId(blank.id);
    setDrawerOpen(false);
    if (authUser) {
      void uploadSheetToCloud(blank);
    } else {
      showToast('Lembar kosong baru dibuat.');
    }
  };

  const handleDuplicateActive = () => {
    const nowIso = new Date().toISOString();
    const copy: ChecklistSheet = {
      ...activeSheet,
      id: createId('sheet'),
      eventName: `${activeSheet.eventName || 'Lembar Konsumsi'} (Salinan)`,
      items: activeSheet.items.map((item) => ({
        ...item,
        id: createId('itm'),
      })),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setSheets((prev) => [copy, ...prev]);
    setActiveSheetId(copy.id);
    if (authUser) {
      void uploadSheetToCloud(copy);
    } else {
      showToast('Lembar berhasil diduplikat.');
    }
  };

  const handleDeleteSheet = (id: string) => {
    if (sheets.length <= 1) return;
    const next = sheets.filter((s) => s.id !== id);
    setSheets(next);
    if (activeSheetId === id) {
      setActiveSheetId(next[0].id);
    }
    if (authUser && cloudSheetIds.has(id)) {
      setCloudSheetIds((prev) => {
        const updated = new Set(prev);
        updated.delete(id);
        return updated;
      });
      cloudItemIdsRef.current.delete(id);
      void deleteSheetFromCloud(id, authUser.uid).catch((error) => {
        handleSyncError(error, 'Gagal menghapus lembar dari cloud.');
      });
    }
    showToast('Lembar dihapus dari arsip.');
  };

  const handleResetDefaultItems = () => {
    const prevItems = activeSheet.items;
    const freshItems = createDefaultItems();
    markAllItemsDirty(activeSheet.id, freshItems);
    updateActiveSheet((sheet) => ({
      ...sheet,
      items: freshItems,
    }));
    showToast('Daftar 21 barang asli PDF dimuat ulang.', () => {
      markAllItemsDirty(activeSheet.id, prevItems);
      updateActiveSheet((sheet) => ({ ...sheet, items: prevItems }));
      setToast(null);
    });
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!isValidImportedSheet(parsed)) {
          showToast('Format file JSON tidak sesuai dengan lembar pengecekan.');
          return;
        }
        const imported = normalizeImportedSheet(parsed);
        setSheets((prev) => [imported, ...prev]);
        setActiveSheetId(imported.id);
        setDrawerOpen(false);
        showToast(
          `Berhasil mengimpor "${imported.eventName || imported.title}".`
        );
      } catch {
        showToast('Gagal membaca file JSON. Pastikan file tidak rusak.');
      }
    };
    reader.readAsText(file);
  };

  const handleSaveOfficer = (updated: OfficerSignoff) => {
    if (!editingOfficer) return;
    updateActiveSheet((sheet) => ({
      ...sheet,
      [editingOfficer]: updated,
    }));
    showToast('Tanda tangan petugas tersimpan.');
  };

  const handlePrint = () => {
    window.print();
  };

  // Filtered list
  const canReorder =
    searchQuery.trim() === '' &&
    categoryFilter === 'ALL' &&
    statusFilter === 'all';

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeSheet.items.filter((item) => {
      if (categoryFilter !== 'ALL' && item.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const haystack = `${item.name} ${item.note} ${item.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      switch (statusFilter) {
        case 'pending':
          return item.check8 === 'unchecked' || item.check10 === 'unchecked';
        case 'complete_both':
          return item.check8 === 'ok' && item.check10 === 'ok';
        case 'checked_8':
          return item.check8 !== 'unchecked';
        case 'checked_10':
          return item.check10 !== 'unchecked';
        case 'issue':
          return (
            item.check8 === 'short' ||
            item.check8 === 'damaged' ||
            item.check10 === 'short' ||
            item.check10 === 'damaged'
          );
        default:
          return true;
      }
    });
  }, [activeSheet.items, searchQuery, categoryFilter, statusFilter]);

  const monthSuggestions = useMemo(() => {
    const year = new Date().getFullYear();
    return INDONESIAN_MONTHS.map((m) => `${m} ${year}`);
  }, []);

  const renderOfficerCard = (
    which: 'officer8' | 'officer10',
    officer: OfficerSignoff
  ) => {
    const hasSignature = Boolean(
      officer.signatureDataUrl || officer.signatureText
    );
    const formattedDate = officer.dateSigned
      ? formatDateInputID(officer.dateSigned)
      : '';

    return (
      <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-[#FAFBFD] px-5 py-5 text-center transition-colors hover:border-[#16325B]/50">
        <p className="text-xs font-semibold text-slate-600">{officer.label}</p>
        {formattedDate && (
          <p className="mt-0.5 text-[11px] text-slate-400">{formattedDate}</p>
        )}

        <button
          type="button"
          onClick={() => setEditingOfficer(which)}
          className="mt-3 flex h-20 w-full max-w-[240px] cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-3 transition-colors hover:border-[#16325B] hover:bg-[#F2F6FB]"
        >
          {officer.signatureDataUrl ? (
            <img
              src={officer.signatureDataUrl}
              alt={`Tanda tangan ${officer.name || officer.label}`}
              className="max-h-16 max-w-full object-contain"
            />
          ) : officer.signatureText ? (
            <span className="font-signature text-4xl text-[#16325B]">
              {officer.signatureText}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16325B]">
              <PenLine className="h-3.5 w-3.5" />
              Klik untuk Tanda Tangan
            </span>
          )}
        </button>

        <div className="mt-3 w-full max-w-[240px] border-t border-slate-300 pt-2">
          <input
            type="text"
            value={officer.name}
            onChange={(e) =>
              updateActiveSheet((sheet) => ({
                ...sheet,
                [which]: { ...sheet[which], name: e.target.value },
              }))
            }
            placeholder="Ketik nama petugas..."
            aria-label={`Nama ${officer.label}`}
            className="w-full rounded bg-transparent px-2 py-1 text-center text-sm font-medium text-[#0F1F38] placeholder:text-slate-400 hover:bg-white focus:bg-white focus:ring-1 focus:ring-[#16325B] focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={() => setEditingOfficer(which)}
          className="mt-1.5 cursor-pointer text-[11px] font-medium text-slate-500 hover:text-[#16325B] hover:underline"
        >
          {hasSignature ? 'Ubah tanda tangan & tanggal' : 'Tambah tanda tangan digital'}
        </button>
      </div>
    );
  };

  return (
    <div className="canvas-stationery min-h-screen flex flex-col">
      <TopBar
        viewMode={viewMode}
        onChangeView={setViewMode}
        onPrint={handlePrint}
      />

      {/* Main Content Workspace */}
      <main className="no-print mx-auto w-full max-w-[1280px] flex-1 px-3 py-5 sm:px-6 sm:py-7">
        {/* Compact Utility Bar Above the Sheet */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#16325B] shadow-[0_1px_2px_rgba(15,31,56,0.04)] transition-colors hover:border-[#16325B] hover:bg-[#F2F6FB]"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Arsip Lembar</span>
              <span className="font-mono-num text-slate-500">
                ({sheets.length})
              </span>
            </button>

            <span className="hidden items-center gap-1.5 text-xs text-slate-500 sm:inline-flex">
              {authUser ? (
                syncState === 'error' ? (
                  <CloudOff className="h-3.5 w-3.5 text-[#DC2626]" />
                ) : (
                  <Cloud
                    className={`h-3.5 w-3.5 ${
                      syncState === 'synced'
                        ? 'text-[#0D8A5E]'
                        : 'text-[#16325B]'
                    }`}
                  />
                )
              ) : null}
              <span>{cloudLoading ? 'Memuat cloud...' : lastSavedLabel}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {authReady && authUser && !isActiveInCloud && (
              <button
                type="button"
                disabled={syncState === 'saving'}
                onClick={() => void uploadSheetToCloud(activeSheet)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#0D8A5E] bg-[#ECFDF5] px-3 py-2 text-xs font-semibold text-[#065F46] transition-colors hover:bg-[#D1FAE5] disabled:opacity-60"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span>Simpan ke Cloud</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => exportSheetToCsv(activeSheet)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#16325B]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#0D8A5E]" />
              <span className="hidden sm:inline">Unduh</span> CSV
            </button>
            <button
              type="button"
              onClick={() => exportSheetToJson(activeSheet)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#16325B]"
            >
              <Download className="h-3.5 w-3.5 text-[#16325B]" />
              <span className="hidden sm:inline">Cadangkan</span> JSON
            </button>

            {authReady &&
              (authUser ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5">
                  {authUser.photoURL && (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || 'Akun Google'}
                      referrerPolicy="no-referrer"
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  )}
                  <span className="hidden max-w-[110px] truncate text-xs font-medium text-slate-700 md:inline">
                    {authUser.displayName || authUser.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="Keluar dari akun Google"
                    aria-label="Keluar dari akun Google"
                    className="inline-flex cursor-pointer items-center gap-1 rounded p-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-[#DC2626]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleSignIn()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#16325B]/25 bg-white px-3 py-2 text-xs font-semibold text-[#16325B] transition-colors hover:border-[#16325B] hover:bg-[#F2F6FB]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Masuk Google</span>
                </button>
              ))}
          </div>
        </div>

        {/* Paper Sheet Container (Single-Elevation Depth) */}
        {viewMode === 'print' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
              <span>
                Pratinjau halaman A4 siap cetak. Klik area tanda tangan langsung
                di kertas untuk mengubah tanda tangan petugas.
              </span>
              <button
                type="button"
                onClick={handlePrint}
                className="cursor-pointer rounded-lg bg-[#16325B] px-4 py-2 font-semibold text-white hover:bg-[#1E4276]"
              >
                Cetak Sekarang / Simpan PDF
              </button>
            </div>
            <PrintPreview
              sheet={activeSheet}
              onEditOfficer={(which) => setEditingOfficer(which)}
            />
          </div>
        ) : viewMode === 'original' ? (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_28px_rgba(15,31,56,0.06)]">
            <OriginalPdfViewer onBackToEditor={() => setViewMode('table')} />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_28px_rgba(15,31,56,0.06)]">
            {/* Document Header (Directly Editable — Echoes Original PDF Navy Band) */}
            <div className="h-2 w-full bg-[#16325B]" aria-hidden="true" />
            <div className="border-b border-slate-200 px-5 py-6 sm:px-8 sm:py-7">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="flex-1 space-y-1.5">
                  <input
                    type="text"
                    value={activeSheet.title}
                    onChange={(e) =>
                      updateActiveSheet((sheet) => ({
                        ...sheet,
                        title: e.target.value,
                      }))
                    }
                    aria-label="Judul lembar pengecekan"
                    className="font-display w-full max-w-2xl rounded-md bg-transparent px-1 -ml-1 text-2xl font-bold tracking-tight text-[#16325B] transition-colors hover:bg-[#F2F6FB] focus:bg-[#F2F6FB] focus:outline-none sm:text-3xl"
                  />
                  <input
                    type="text"
                    value={activeSheet.subtitle}
                    onChange={(e) =>
                      updateActiveSheet((sheet) => ({
                        ...sheet,
                        subtitle: e.target.value,
                      }))
                    }
                    aria-label="Subjudul lembar pengecekan"
                    className="w-full max-w-xl rounded-md bg-transparent px-1 -ml-1 text-sm font-medium text-slate-600 transition-colors hover:bg-[#F2F6FB] focus:bg-[#F2F6FB] focus:outline-none sm:text-[15px]"
                  />
                </div>

                {/* Inline editable Bulan/Tahun & Acara fields matching PDF */}
                <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[380px]">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="month-year-input"
                      className="text-xs font-semibold text-slate-600"
                    >
                      Bulan/Tahun
                    </label>
                    <input
                      id="month-year-input"
                      list="month-year-options"
                      type="text"
                      value={activeSheet.monthYear}
                      onChange={(e) =>
                        updateActiveSheet((sheet) => ({
                          ...sheet,
                          monthYear: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Desember 2026"
                      className="rounded-lg border border-slate-300 bg-[#FAFBFD] px-3 py-2 text-sm font-medium text-[#0F1F38] placeholder:text-slate-400 focus:border-[#16325B] focus:bg-white focus:outline-none"
                    />
                    <datalist id="month-year-options">
                      {monthSuggestions.map((val) => (
                        <option key={val} value={val} />
                      ))}
                    </datalist>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor="event-name-input"
                      className="text-xs font-semibold text-slate-600"
                    >
                      Acara
                    </label>
                    <input
                      id="event-name-input"
                      type="text"
                      value={activeSheet.eventName}
                      onChange={(e) =>
                        updateActiveSheet((sheet) => ({
                          ...sheet,
                          eventName: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Rapat Tahunan Divisi"
                      className="rounded-lg border border-slate-300 bg-[#FAFBFD] px-3 py-2 text-sm font-medium text-[#0F1F38] placeholder:text-slate-400 focus:border-[#16325B] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive Progress Strip */}
            <ProgressOverview
              stats={stats}
              dateCol1Label={activeSheet.dateCol1Label}
              dateCol2Label={activeSheet.dateCol2Label}
              activeFilter={statusFilter}
              onSelectFilter={setStatusFilter}
            />

            {/* Filter & Bulk Action Toolbar */}
            <div className="no-print flex flex-col gap-3 border-b border-slate-200 bg-[#FAFBFD] px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                {/* Live Search */}
                <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama barang atau catatan..."
                    aria-label="Cari barang"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-8 pl-9 text-xs text-[#0F1F38] placeholder:text-slate-400 focus:border-[#16325B] focus:outline-none sm:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Category dropdown */}
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as ItemCategory | 'ALL')
                  }
                  aria-label="Filter kategori barang"
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#16325B] focus:outline-none sm:text-sm"
                >
                  <option value="ALL">Semua Kategori</option>
                  {ITEM_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {/* Segmented status filters */}
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-slate-200/70 p-0.5">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'pending', label: 'Belum' },
                      { id: 'complete_both', label: 'Lengkap' },
                      { id: 'issue', label: 'Masalah' },
                    ] as Array<{ id: FilterStatus; label: string }>
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-white text-[#16325B] shadow-xs'
                            : 'text-slate-600 hover:text-[#16325B]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right controls: Bulk Menu + Add Item */}
              <div className="flex items-center gap-2">
                <div ref={bulkMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setBulkMenuOpen((o) => !o)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:text-sm"
                  >
                    <CheckCheck className="h-4 w-4 text-[#16325B]" />
                    <span>Aksi Massal</span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                  </button>

                  {bulkMenuOpen && (
                    <div
                      role="menu"
                      className="animate-slide-up absolute right-0 z-30 mt-1.5 w-60 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          markAllColumn('check8', activeSheet.dateCol1Label)
                        }
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#ECFDF5] hover:text-[#065F46]"
                      >
                        Centang semua {activeSheet.dateCol1Label}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          markAllColumn('check10', activeSheet.dateCol2Label)
                        }
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#ECFDF5] hover:text-[#065F46]"
                      >
                        Centang semua {activeSheet.dateCol2Label}
                      </button>
                      <button
                        type="button"
                        onClick={copyCol8ToCol10}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F2F6FB] hover:text-[#16325B]"
                      >
                        Salin {activeSheet.dateCol1Label} →{' '}
                        {activeSheet.dateCol2Label}
                      </button>
                      <div className="my-1 border-t border-slate-100" />
                      <button
                        type="button"
                        onClick={clearAllChecks}
                        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Kosongkan semua ceklis
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setAddModalOpen(true)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#16325B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E4276] sm:text-sm"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Barang</span>
                </button>
              </div>
            </div>

            {/* Active Editor View: Table or Cards */}
            {viewMode === 'table' ? (
              <ChecklistTable
                items={filteredItems}
                allItemsCount={activeSheet.items.length}
                dateCol1Label={activeSheet.dateCol1Label}
                dateCol2Label={activeSheet.dateCol2Label}
                onUpdateColumnLabel={(col, value) =>
                  updateActiveSheet((sheet) => ({ ...sheet, [col]: value }))
                }
                onUpdateItem={updateItem}
                onDuplicateItem={duplicateItem}
                onDeleteItem={deleteItem}
                onMoveItem={moveItem}
                onAddItemClick={() => setAddModalOpen(true)}
                onQuickAddRow={quickAddRow}
                onResetFilters={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setStatusFilter('all');
                }}
                canReorder={canReorder}
              />
            ) : (
              <ChecklistCards
                items={filteredItems}
                allItemsCount={activeSheet.items.length}
                dateCol1Label={activeSheet.dateCol1Label}
                dateCol2Label={activeSheet.dateCol2Label}
                onUpdateItem={updateItem}
                onDuplicateItem={duplicateItem}
                onDeleteItem={deleteItem}
                onAddItemClick={() => setAddModalOpen(true)}
                onResetFilters={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setStatusFilter('all');
                }}
              />
            )}

            {/* Editable Petunjuk Section (Subtle hairline border, no thick border-l-4) */}
            <div className="border-t border-slate-200 px-5 pt-6 pb-2 sm:px-8">
              <div className="rounded-xl border border-slate-200 bg-[#F4F6F9] px-4 py-3.5">
                <label
                  htmlFor="sheet-instructions"
                  className="block text-xs font-semibold text-[#16325B]"
                >
                  Petunjuk (dapat diedit)
                </label>
                <textarea
                  id="sheet-instructions"
                  rows={2}
                  value={activeSheet.instructions}
                  onChange={(e) =>
                    updateActiveSheet((sheet) => ({
                      ...sheet,
                      instructions: e.target.value,
                    }))
                  }
                  className="mt-1 w-full resize-none rounded bg-transparent text-xs leading-relaxed text-slate-700 hover:bg-white/70 focus:bg-white focus:px-2 focus:py-1 focus:ring-1 focus:ring-[#16325B] focus:outline-none sm:text-[13px]"
                />
              </div>
            </div>

            {/* Dual Officer Sign-off & Digital Signature Panel */}
            <section
              aria-label="Tanda tangan petugas pengecekan"
              className="px-5 py-6 sm:px-8 sm:py-8"
            >
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                {renderOfficerCard('officer8', activeSheet.officer8)}
                {renderOfficerCard('officer10', activeSheet.officer10)}
              </div>
            </section>

            {/* Sheet Footer matching original PDF */}
            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#FAFBFD] px-5 py-3.5 text-xs text-slate-500 sm:px-8">
              <span>{activeSheet.title} — Divisi Konsumsi</span>
              <span className="font-mono-num">
                {stats.totalItems} barang · {stats.totalUnits} unit · Selesai{' '}
                {stats.overallPct}%
              </span>
            </footer>
          </div>
        )}
      </main>

      {/* Dedicated A4 Print-Only Output (active from any view when user clicks Cetak / PDF) */}
      <PrintPreview sheet={activeSheet} isStandalonePrintOnly />

      {/* Slide-over Archive Drawer */}
      <SheetDrawer
        isOpen={drawerOpen}
        sheets={sheets}
        activeSheetId={activeSheet.id}
        cloudSheetIds={cloudSheetIds}
        isSignedIn={Boolean(authUser)}
        onClose={() => setDrawerOpen(false)}
        onSelectSheet={setActiveSheetId}
        onCreateFromTemplate={handleCreateFromTemplate}
        onCreateBlank={handleCreateBlank}
        onDuplicateActive={handleDuplicateActive}
        onDeleteSheet={handleDeleteSheet}
        onExportCsv={() => exportSheetToCsv(activeSheet)}
        onExportJson={() => exportSheetToJson(activeSheet)}
        onImportJsonFile={handleImportJsonFile}
        onResetDefaultItems={handleResetDefaultItems}
      />

      {/* Add Item Modal */}
      <AddItemModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdd={addItem}
      />

      {/* Signature Pad Modal */}
      <SignaturePadModal
        isOpen={editingOfficer !== null}
        title={
          editingOfficer === 'officer8'
            ? activeSheet.officer8.label.replace(/,$/, '')
            : activeSheet.officer10.label.replace(/,$/, '')
        }
        initialData={
          editingOfficer === 'officer8'
            ? activeSheet.officer8
            : activeSheet.officer10
        }
        onClose={() => setEditingOfficer(null)}
        onSave={handleSaveOfficer}
      />

      {/* Toast Notification with Undo */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print animate-slide-up fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-[#0F2342] px-4 py-3 text-xs font-medium text-white shadow-xl sm:right-6 sm:bottom-6 sm:left-auto sm:text-sm"
        >
          <span>{toast.message}</span>
          <div className="flex shrink-0 items-center gap-2">
            {toast.undoAction && (
              <button
                type="button"
                onClick={toast.undoAction}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold text-white hover:bg-white/25"
              >
                <Undo2 className="h-3.5 w-3.5" />
                Urungkan
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup pemberitahuan"
              className="cursor-pointer rounded p-1 text-white/70 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
