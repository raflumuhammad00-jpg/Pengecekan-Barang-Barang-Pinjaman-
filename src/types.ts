export type CheckStatus = 'unchecked' | 'ok' | 'short' | 'damaged';

export type ItemCategory =
  | 'Alat Masak'
  | 'Alat Potong & Aduk'
  | 'Elektronik'
  | 'Penyajian & Termos'
  | 'Energi & Gas';

export type ViewMode = 'table' | 'cards' | 'print' | 'original';

export type FilterStatus =
  | 'all'
  | 'pending'
  | 'complete_both'
  | 'checked_8'
  | 'checked_10'
  | 'issue';

export interface ChecklistItem {
  id: string;
  name: string;
  qty: number;
  unit: string;
  category: ItemCategory;
  check8: CheckStatus;
  actualQty8?: number | null;
  check10: CheckStatus;
  actualQty10?: number | null;
  note: string;
}

export interface OfficerSignoff {
  label: string;
  name: string;
  dateSigned: string;
  signatureDataUrl: string | null;
  signatureText?: string;
}

export interface ChecklistSheet {
  id: string;
  title: string;
  subtitle: string;
  monthYear: string;
  eventName: string;
  instructions: string;
  dateCol1Label: string;
  dateCol2Label: string;
  items: ChecklistItem[];
  officer8: OfficerSignoff;
  officer10: OfficerSignoff;
  createdAt: string;
  updatedAt: string;
}

export interface SheetStats {
  totalItems: number;
  totalUnits: number;
  checked8Count: number;
  ok8Count: number;
  issue8Count: number;
  checked10Count: number;
  ok10Count: number;
  issue10Count: number;
  bothOkCount: number;
  issueAnyCount: number;
  pendingCount: number;
  progress8Pct: number;
  progress10Pct: number;
  overallPct: number;
}
