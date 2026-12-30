import { formatDateInputID } from '../data/defaultSheet';
import { CheckStatus, ChecklistSheet, OfficerSignoff } from '../types';

interface PrintPreviewProps {
  sheet: ChecklistSheet;
  onEditOfficer?: (which: 'officer8' | 'officer10') => void;
  isStandalonePrintOnly?: boolean;
}

function renderPrintCheck(status: CheckStatus, actualQty?: number | null, totalQty?: number) {
  if (status === 'ok') {
    return (
      <span className="font-semibold text-[#0D8A5E]" title="Lengkap">
        ✓
      </span>
    );
  }
  if (status === 'short') {
    return (
      <span className="text-[11px] font-semibold text-[#B45309]">
        ! {typeof actualQty === 'number' && totalQty != null ? `(${actualQty}/${totalQty})` : 'Kurang'}
      </span>
    );
  }
  if (status === 'damaged') {
    return (
      <span className="text-[11px] font-semibold text-[#DC2626]">
        × Rusak
      </span>
    );
  }
  return <span className="text-transparent select-none">.</span>;
}

function SignoffBlock({
  officer,
  onClick,
}: {
  officer: OfficerSignoff;
  onClick?: () => void;
}) {
  const formattedDate = officer.dateSigned
    ? formatDateInputID(officer.dateSigned)
    : '';

  return (
    <div
      onClick={onClick}
      className={`flex flex-col items-center text-center ${
        onClick
          ? 'no-print-cursor cursor-pointer rounded-lg px-3 py-2 transition-colors hover:bg-[#F2F6FB]'
          : ''
      }`}
    >
      <p className="text-[13px] font-medium text-[#0F1F38]">{officer.label}</p>
      {formattedDate && (
        <p className="mt-0.5 text-[11px] text-slate-500">{formattedDate}</p>
      )}
      <div className="mt-2 flex h-16 w-48 items-end justify-center">
        {officer.signatureDataUrl ? (
          <img
            src={officer.signatureDataUrl}
            alt={`Tanda tangan ${officer.name || officer.label}`}
            className="max-h-16 max-w-full object-contain"
          />
        ) : officer.signatureText ? (
          <span className="font-signature text-4xl leading-none text-[#16325B]">
            {officer.signatureText}
          </span>
        ) : (
          <span className="no-print text-[11px] text-slate-400">
            (Klik untuk tanda tangan)
          </span>
        )}
      </div>
      <div className="mt-1 w-48 border-b border-[#0F1F38]" />
      <p className="mt-1 text-[13px] font-medium text-[#0F1F38]">
        ( {officer.name || '____________________________'} )
      </p>
    </div>
  );
}

export function PrintPreview({
  sheet,
  onEditOfficer,
  isStandalonePrintOnly = false,
}: PrintPreviewProps) {
  return (
    <div
      className={`print-sheet mx-auto w-full max-w-[210mm] bg-white text-[#0F1F38] ${
        isStandalonePrintOnly
          ? 'hidden print:block'
          : 'rounded-xl border border-slate-200 p-6 shadow-sm sm:p-10'
      }`}
    >
      {/* Header matching the original PDF structure */}
      <div className="flex flex-col justify-between gap-4 border-b-[3px] border-[#16325B] pb-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#16325B] sm:text-[26px]">
            {sheet.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">{sheet.subtitle}</p>
        </div>

        <div className="min-w-[230px] space-y-1.5 text-[13px]">
          <div className="flex items-baseline gap-2">
            <span className="w-24 shrink-0 text-right font-medium text-slate-700">
              Bulan/Tahun:
            </span>
            <span className="flex-1 border-b border-slate-500 pb-0.5 font-medium text-[#0F1F38]">
              {sheet.monthYear || '\u00A0'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="w-24 shrink-0 text-right font-medium text-slate-700">
              Acara:
            </span>
            <span className="flex-1 border-b border-slate-500 pb-0.5 font-medium text-[#0F1F38]">
              {sheet.eventName || '\u00A0'}
            </span>
          </div>
        </div>
      </div>

      {/* Main checklist table matching exact PDF columns */}
      <table className="print-table mt-4 w-full border-collapse border border-slate-300 text-[12.5px]">
        <thead>
          <tr className="bg-[#16325B] text-white">
            <th className="w-10 border border-[#16325B] px-2 py-2 text-center font-semibold">
              No.
            </th>
            <th className="border border-[#16325B] px-3 py-2 text-left font-semibold">
              Nama Barang
            </th>
            <th className="w-24 border border-[#16325B] px-2 py-2 text-center font-semibold">
              Jumlah
            </th>
            <th className="w-24 border border-[#16325B] px-2 py-2 text-center font-semibold">
              {sheet.dateCol1Label}
            </th>
            <th className="w-24 border border-[#16325B] px-2 py-2 text-center font-semibold">
              {sheet.dateCol2Label}
            </th>
            <th className="w-40 border border-[#16325B] px-3 py-2 text-left font-semibold">
              Keterangan
            </th>
          </tr>
        </thead>
        <tbody>
          {sheet.items.map((item, idx) => (
            <tr
              key={item.id}
              className={idx % 2 === 1 ? 'bg-[#F8FAFC]' : 'bg-white'}
            >
              <td className="font-mono-num border border-slate-300 px-2 py-1.5 text-center text-slate-700">
                {idx + 1}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 font-medium text-[#0F1F38]">
                {item.name}
              </td>
              <td className="font-mono-num border border-slate-300 px-2 py-1.5 text-center text-slate-800">
                {item.qty} {item.unit}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-center">
                {renderPrintCheck(item.check8, item.actualQty8, item.qty)}
              </td>
              <td className="border border-slate-300 px-2 py-1.5 text-center">
                {renderPrintCheck(item.check10, item.actualQty10, item.qty)}
              </td>
              <td className="border border-slate-300 px-3 py-1.5 text-[11.5px] text-slate-700">
                {item.note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Instructions Box (subtle hairline border) */}
      <div className="mt-4 rounded border border-slate-200 bg-[#F4F6F9] px-4 py-3 text-[12px] leading-relaxed text-slate-700">
        <strong className="font-semibold text-[#16325B]">Petunjuk: </strong>
        {sheet.instructions}
      </div>

      {/* Signatures */}
      <div className="print-signoff mt-8 grid grid-cols-2 gap-8 px-2">
        <SignoffBlock
          officer={sheet.officer8}
          onClick={onEditOfficer ? () => onEditOfficer('officer8') : undefined}
        />
        <SignoffBlock
          officer={sheet.officer10}
          onClick={onEditOfficer ? () => onEditOfficer('officer10') : undefined}
        />
      </div>

      {/* Footer matching original PDF */}
      <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-3 text-[11px] text-slate-500">
        <span>{sheet.title} — Divisi Konsumsi</span>
        <span>Halaman 1 dari 1</span>
      </div>
    </div>
  );
}
