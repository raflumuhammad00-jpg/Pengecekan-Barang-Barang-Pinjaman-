import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ITEM_CATEGORIES } from '../data/defaultSheet';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  CheckStatus,
  ChecklistItem,
  ChecklistSheet,
  ItemCategory,
} from '../types';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_STATUSES: CheckStatus[] = ['unchecked', 'ok', 'short', 'damaged'];

function clampStr(val: string | undefined | null, maxLen: number): string {
  return String(val ?? '').slice(0, maxLen);
}

function clampNonEmptyStr(
  val: string | undefined | null,
  fallback: string,
  maxLen: number
): string {
  const trimmed = String(val ?? '').trim();
  return (trimmed.length > 0 ? trimmed : fallback).slice(0, maxLen);
}

function clampNum(val: number | undefined | null, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function sanitizeId(id: string): string {
  if (VALID_ID_RE.test(id) && id.length <= 128) return id;
  return id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'doc_1';
}

function countCompletedChecks(items: ChecklistItem[]): number {
  let count = 0;
  for (const item of items) {
    if (item.check8 !== 'unchecked') count++;
    if (item.check10 !== 'unchecked') count++;
  }
  return count;
}

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) return ts.toDate().toISOString();
  if (typeof ts === 'string') return ts;
  return new Date().toISOString();
}

export function isSheetSyncedPayloadValid(dataUrl: string | null): string {
  if (!dataUrl) return '';
  // Guard against oversized signatures exceeding blueprint maxLength (80000)
  return dataUrl.length <= 80000 ? dataUrl : '';
}

function buildSheetDocFields(sheet: ChecklistSheet, ownerId: string) {
  return {
    ownerId,
    title: clampNonEmptyStr(sheet.title, 'Lembar Pengecekan Barang', 160),
    subtitle: clampStr(sheet.subtitle, 220),
    monthYear: clampStr(sheet.monthYear, 80),
    eventName: clampStr(sheet.eventName, 160),
    instructions: clampStr(sheet.instructions, 800),
    dateCol1Label: clampNonEmptyStr(sheet.dateCol1Label, 'Tanggal 8', 60),
    dateCol2Label: clampNonEmptyStr(sheet.dateCol2Label, 'Tanggal 10', 60),
    officer8Label: clampStr(sheet.officer8.label, 100),
    officer8Name: clampStr(sheet.officer8.name, 120),
    officer8Date: clampStr(sheet.officer8.dateSigned, 40),
    officer8SigDataUrl: isSheetSyncedPayloadValid(sheet.officer8.signatureDataUrl),
    officer8SigText: clampStr(sheet.officer8.signatureText, 120),
    officer10Label: clampStr(sheet.officer10.label, 100),
    officer10Name: clampStr(sheet.officer10.name, 120),
    officer10Date: clampStr(sheet.officer10.dateSigned, 40),
    officer10SigDataUrl: isSheetSyncedPayloadValid(
      sheet.officer10.signatureDataUrl
    ),
    officer10SigText: clampStr(sheet.officer10.signatureText, 120),
    itemCount: clampNum(sheet.items.length, 0, 500),
    completedCount: clampNum(countCompletedChecks(sheet.items), 0, 1000),
  };
}

function buildItemDocFields(
  item: ChecklistItem,
  sheetId: string,
  ownerId: string,
  sortOrder: number
) {
  const safeCategory: ItemCategory = ITEM_CATEGORIES.includes(item.category)
    ? item.category
    : 'Alat Masak';
  const safeCheck8: CheckStatus = VALID_STATUSES.includes(item.check8)
    ? item.check8
    : 'unchecked';
  const safeCheck10: CheckStatus = VALID_STATUSES.includes(item.check10)
    ? item.check10
    : 'unchecked';

  return {
    ownerId,
    sheetId,
    sortOrder: clampNum(sortOrder, 0, 10000),
    name: clampStr(item.name, 160),
    qty: clampNum(item.qty, 0, 100000),
    unit: clampStr(item.unit, 40),
    category: safeCategory,
    check8: safeCheck8,
    actualQty8:
      typeof item.actualQty8 === 'number'
        ? clampNum(item.actualQty8, 0, 100000)
        : null,
    check10: safeCheck10,
    actualQty10:
      typeof item.actualQty10 === 'number'
        ? clampNum(item.actualQty10, 0, 100000)
        : null,
    note: clampStr(item.note, 500),
  };
}

export async function fetchUserSheetsFromCloud(
  ownerId: string
): Promise<ChecklistSheet[]> {
  const sheetsPath = 'sheets';
  let sheetDocs;
  try {
    const q = query(
      collection(db, sheetsPath),
      where('ownerId', '==', ownerId),
      limit(50)
    );
    sheetDocs = await getDocs(q);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sheetsPath);
  }

  const results: ChecklistSheet[] = [];

  for (const sDoc of sheetDocs.docs) {
    const data = sDoc.data();
    const itemsPath = `sheets/${sDoc.id}/items`;
    let itemsSnap;
    try {
      const iq = query(
        collection(db, itemsPath),
        where('ownerId', '==', ownerId),
        limit(300)
      );
      itemsSnap = await getDocs(iq);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, itemsPath);
    }

    const items: Array<ChecklistItem & { _sortOrder: number }> =
      itemsSnap.docs.map((iDoc) => {
        const d = iDoc.data();
        return {
          id: iDoc.id,
          name: String(d.name ?? ''),
          qty: Number(d.qty ?? 0),
          unit: String(d.unit ?? 'buah'),
          category: ITEM_CATEGORIES.includes(d.category)
            ? d.category
            : 'Alat Masak',
          check8: VALID_STATUSES.includes(d.check8) ? d.check8 : 'unchecked',
          actualQty8: typeof d.actualQty8 === 'number' ? d.actualQty8 : null,
          check10: VALID_STATUSES.includes(d.check10) ? d.check10 : 'unchecked',
          actualQty10: typeof d.actualQty10 === 'number' ? d.actualQty10 : null,
          note: String(d.note ?? ''),
          _sortOrder: Number(d.sortOrder ?? 0),
        };
      });

    items.sort((a, b) => a._sortOrder - b._sortOrder);

    results.push({
      id: sDoc.id,
      title: String(data.title ?? 'Lembar Pengecekan Barang'),
      subtitle: String(data.subtitle ?? ''),
      monthYear: String(data.monthYear ?? ''),
      eventName: String(data.eventName ?? ''),
      instructions: String(data.instructions ?? ''),
      dateCol1Label: String(data.dateCol1Label ?? 'Tanggal 8'),
      dateCol2Label: String(data.dateCol2Label ?? 'Tanggal 10'),
      officer8: {
        label: String(data.officer8Label ?? 'Petugas Cek Tanggal 8,'),
        name: String(data.officer8Name ?? ''),
        dateSigned: String(data.officer8Date ?? ''),
        signatureDataUrl: data.officer8SigDataUrl || null,
        signatureText: String(data.officer8SigText ?? ''),
      },
      officer10: {
        label: String(data.officer10Label ?? 'Petugas Cek Tanggal 10,'),
        name: String(data.officer10Name ?? ''),
        dateSigned: String(data.officer10Date ?? ''),
        signatureDataUrl: data.officer10SigDataUrl || null,
        signatureText: String(data.officer10SigText ?? ''),
      },
      items: items.map(({ _sortOrder, ...rest }) => {
        void _sortOrder;
        return rest;
      }),
      createdAt: timestampToIso(data.createdAt),
      updatedAt: timestampToIso(data.updatedAt),
    });
  }

  results.sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return results;
}

/**
 * Creates a brand-new sheet document first, then batch-creates all its items
 * so the security rule `isSheetOwner(sheetId)` passes cleanly.
 */
export async function createSheetInCloud(
  sheet: ChecklistSheet,
  ownerId: string
): Promise<void> {
  const safeSheetId = sanitizeId(sheet.id);
  const sheetPath = `sheets/${safeSheetId}`;

  try {
    await setDoc(doc(db, 'sheets', safeSheetId), {
      ...buildSheetDocFields(sheet, ownerId),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, sheetPath);
  }

  if (sheet.items.length === 0) return;

  try {
    const batch = writeBatch(db);
    sheet.items.forEach((item, idx) => {
      const safeItemId = sanitizeId(item.id);
      batch.set(doc(db, 'sheets', safeSheetId, 'items', safeItemId), {
        ...buildItemDocFields(item, safeSheetId, ownerId, idx),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `sheets/${safeSheetId}/items`
    );
  }
}

export async function updateSheetMetaInCloud(
  sheet: ChecklistSheet,
  ownerId: string
): Promise<void> {
  const safeSheetId = sanitizeId(sheet.id);
  const sheetPath = `sheets/${safeSheetId}`;
  const fields = buildSheetDocFields(sheet, ownerId);

  try {
    await updateDoc(doc(db, 'sheets', safeSheetId), {
      title: fields.title,
      subtitle: fields.subtitle,
      monthYear: fields.monthYear,
      eventName: fields.eventName,
      instructions: fields.instructions,
      dateCol1Label: fields.dateCol1Label,
      dateCol2Label: fields.dateCol2Label,
      officer8Label: fields.officer8Label,
      officer8Name: fields.officer8Name,
      officer8Date: fields.officer8Date,
      officer8SigDataUrl: fields.officer8SigDataUrl,
      officer8SigText: fields.officer8SigText,
      officer10Label: fields.officer10Label,
      officer10Name: fields.officer10Name,
      officer10Date: fields.officer10Date,
      officer10SigDataUrl: fields.officer10SigDataUrl,
      officer10SigText: fields.officer10SigText,
      itemCount: fields.itemCount,
      completedCount: fields.completedCount,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, sheetPath);
  }
}

export async function syncSheetChangesToCloud(
  sheet: ChecklistSheet,
  previousItemIds: Set<string>,
  changedItemIds: Set<string>,
  ownerId: string
): Promise<void> {
  const safeSheetId = sanitizeId(sheet.id);
  await updateSheetMetaInCloud(sheet, ownerId);

  const currentIds = new Set(sheet.items.map((i) => sanitizeId(i.id)));
  const deletedIds: string[] = [];
  previousItemIds.forEach((oldId) => {
    if (!currentIds.has(oldId)) deletedIds.push(oldId);
  });

  const toUpsert = sheet.items
    .map((item, idx) => ({ item, idx, safeId: sanitizeId(item.id) }))
    .filter(({ safeId }) => changedItemIds.has(safeId) || !previousItemIds.has(safeId));

  if (toUpsert.length === 0 && deletedIds.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const delId of deletedIds) {
      batch.delete(doc(db, 'sheets', safeSheetId, 'items', delId));
    }
    for (const { item, idx, safeId } of toUpsert) {
      const ref = doc(db, 'sheets', safeSheetId, 'items', safeId);
      const payload = buildItemDocFields(item, safeSheetId, ownerId, idx);
      if (previousItemIds.has(safeId)) {
        batch.update(ref, {
          name: payload.name,
          qty: payload.qty,
          unit: payload.unit,
          category: payload.category,
          sortOrder: payload.sortOrder,
          check8: payload.check8,
          actualQty8: payload.actualQty8,
          check10: payload.check10,
          actualQty10: payload.actualQty10,
          note: payload.note,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `sheets/${safeSheetId}/items`
    );
  }
}

export async function deleteSheetFromCloud(
  sheetId: string,
  ownerId: string
): Promise<void> {
  const safeSheetId = sanitizeId(sheetId);
  const itemsPath = `sheets/${safeSheetId}/items`;

  try {
    const q = query(
      collection(db, itemsPath),
      where('ownerId', '==', ownerId),
      limit(300)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemsPath);
  }

  try {
    await deleteDoc(doc(db, 'sheets', safeSheetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sheets/${safeSheetId}`);
  }
}
