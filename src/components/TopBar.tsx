import { Printer } from 'lucide-react';
import { ViewMode } from '../types';

interface TopBarProps {
  viewMode: ViewMode;
  onChangeView: (mode: ViewMode) => void;
  onPrint: () => void;
}

const NAV_ITEMS: Array<{ id: ViewMode; label: string }> = [
  { id: 'table', label: 'Tabel' },
  { id: 'cards', label: 'Kartu' },
  { id: 'print', label: 'Cetak A4' },
  { id: 'original', label: 'PDF Asli' },
];

export function TopBar({ viewMode, onChangeView, onPrint }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200/90 bg-white/92 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => onChangeView('table')}
          className="font-display shrink-0 cursor-pointer whitespace-nowrap text-lg font-bold tracking-tight text-[#16325B] transition-opacity hover:opacity-80 sm:text-xl"
        >
          Lembar Konsumsi
        </button>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Mode tampilan"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = viewMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'text-[#16325B]'
                    : 'text-slate-500 hover:text-[#16325B]'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#16325B] transition-transform duration-200 origin-center ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#16325B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E4276] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16325B] sm:text-sm"
          >
            <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Cetak / PDF</span>
          </button>
        </div>
      </div>

      {/* Compact mobile view switch row (keeps total sticky height well under 15% of viewport) */}
      <nav
        aria-label="Mode tampilan seluler"
        className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-3 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`shrink-0 flex-1 cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-center text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#16325B] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
