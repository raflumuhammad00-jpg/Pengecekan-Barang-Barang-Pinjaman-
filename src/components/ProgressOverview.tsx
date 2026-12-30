import { CheckCircle2 } from 'lucide-react';
import { FilterStatus, SheetStats } from '../types';

interface ProgressOverviewProps {
  stats: SheetStats;
  dateCol1Label: string;
  dateCol2Label: string;
  activeFilter: FilterStatus;
  onSelectFilter: (filter: FilterStatus) => void;
}

export function ProgressOverview({
  stats,
  dateCol1Label,
  dateCol2Label,
  activeFilter,
  onSelectFilter,
}: ProgressOverviewProps) {
  const allCompleteBoth =
    stats.totalItems > 0 && stats.bothOkCount === stats.totalItems;

  return (
    <section
      aria-label="Ringkasan progres pengecekan"
      className="no-print border-b border-slate-200 bg-white"
    >
      <div className="grid grid-cols-2 divide-y divide-slate-200 md:grid-cols-4 md:divide-x md:divide-y-0">
        {/* Metric 1: Total Barang */}
        <button
          type="button"
          onClick={() => onSelectFilter('all')}
          className={`flex cursor-pointer flex-col items-start justify-between px-4 py-3.5 text-left transition-colors sm:px-5 sm:py-4 ${
            activeFilter === 'all' ? 'bg-[#F2F6FB]' : 'hover:bg-slate-50'
          }`}
        >
          <span className="text-xs font-medium text-slate-500">
            Total Inventaris
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-semibold text-[#0F1F38]">
              {stats.totalItems}
            </span>
            <span className="text-xs text-slate-500">
              jenis · <span className="font-mono-num">{stats.totalUnits}</span> unit
            </span>
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500">
            Lengkap kedua tanggal:{' '}
            <span className="font-mono-num font-semibold text-[#0D8A5E]">
              {stats.bothOkCount}
            </span>
          </div>
        </button>

        {/* Metric 2: Tanggal 8 Progress */}
        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'checked_8' ? 'all' : 'checked_8')
          }
          className={`flex cursor-pointer flex-col items-start justify-between px-4 py-3.5 text-left transition-colors sm:px-5 sm:py-4 border-l border-slate-200 md:border-l-0 ${
            activeFilter === 'checked_8' ? 'bg-[#F2F6FB]' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-slate-500">
              Cek {dateCol1Label}
            </span>
            <span className="font-mono-num text-xs font-semibold text-[#16325B]">
              {stats.progress8Pct}%
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[#16325B]">
              {stats.checked8Count}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              / {stats.totalItems} barang
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full origin-left rounded-full bg-[#16325B] transition-transform duration-300"
              style={{
                transform: `scaleX(${Math.min(1, Math.max(0, stats.progress8Pct / 100))})`,
              }}
            />
          </div>
        </button>

        {/* Metric 3: Tanggal 10 Progress */}
        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'checked_10' ? 'all' : 'checked_10')
          }
          className={`flex cursor-pointer flex-col items-start justify-between px-4 py-3.5 text-left transition-colors sm:px-5 sm:py-4 ${
            activeFilter === 'checked_10' ? 'bg-[#F2F6FB]' : 'hover:bg-slate-50'
          }`}
        >
          <div className="flex w-full items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-slate-500">
              Cek {dateCol2Label}
            </span>
            <span className="font-mono-num text-xs font-semibold text-[#0D8A5E]">
              {stats.progress10Pct}%
            </span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono-num text-2xl font-semibold text-[#0D8A5E]">
              {stats.checked10Count}
            </span>
            <span className="font-mono-num text-xs text-slate-500">
              / {stats.totalItems} barang
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full origin-left rounded-full bg-[#0D8A5E] transition-transform duration-300"
              style={{
                transform: `scaleX(${Math.min(1, Math.max(0, stats.progress10Pct / 100))})`,
              }}
            />
          </div>
        </button>

        {/* Metric 4: Perlu Perhatian / Kurang & Rusak */}
        <button
          type="button"
          onClick={() =>
            onSelectFilter(activeFilter === 'issue' ? 'all' : 'issue')
          }
          className={`flex cursor-pointer flex-col items-start justify-between px-4 py-3.5 text-left transition-colors sm:px-5 sm:py-4 border-l border-slate-200 md:border-l-0 ${
            activeFilter === 'issue' ? 'bg-[#FFFBEB]' : 'hover:bg-slate-50'
          }`}
        >
          <span className="text-xs font-medium text-slate-500">
            Perlu Perhatian
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`font-mono-num text-2xl font-semibold ${
                stats.issueAnyCount > 0 ? 'text-[#B45309]' : 'text-slate-700'
              }`}
            >
              {stats.issueAnyCount}
            </span>
            <span className="text-xs text-slate-500">kurang / rusak</span>
          </div>
          <div className="mt-2.5 text-[11px] text-slate-500">
            Belum tuntas:{' '}
            <span className="font-mono-num font-medium text-slate-700">
              {stats.pendingCount}
            </span>{' '}
            barang
          </div>
        </button>
      </div>

      {allCompleteBoth && (
        <div className="flex items-center justify-between gap-3 border-t border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-medium text-[#065F46] sm:px-6">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D8A5E]" />
            <span>
              Semua {stats.totalItems} barang sudah dicek dan lengkap untuk{' '}
              {dateCol1Label} dan {dateCol2Label}. Pastikan tanda tangan petugas
              sudah terisi sebelum mencetak.
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
