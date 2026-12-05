import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  MedicationHistoryFilter,
  MedicationHistorySortOrder,
  filterMedicationHistory,
  summarizeMedicationHistory,
} from '../engine/hmiEngine';
import { MedicationHistoryEntry } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface MedicationHistoryTabProps {
  entries: MedicationHistoryEntry[];
  patientFirstName: string;
}

const PAGE_SIZE = 6;

export function MedicationHistoryTab({
  entries,
  patientFirstName,
}: MedicationHistoryTabProps) {
  const [filter, setFilter] = useState<MedicationHistoryFilter>('ALL');
  const [sortOrder, setSortOrder] = useState<MedicationHistorySortOrder>('NEWEST_FIRST');
  const [page, setPage] = useState(1);

  const summary = useMemo(() => summarizeMedicationHistory(entries), [entries]);
  const filteredEntries = useMemo(
    () => filterMedicationHistory(entries, filter, sortOrder),
    [entries, filter, sortOrder]
  );

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageEntries = filteredEntries.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleFilterChange = (next: MedicationHistoryFilter) => {
    setFilter(next);
    setPage(1);
  };

  const handleToggleSort = () => {
    setSortOrder((prev) => (prev === 'NEWEST_FIRST' ? 'OLDEST_FIRST' : 'NEWEST_FIRST'));
    setPage(1);
  };

  return (
    <section
      aria-label="7-day medication history log"
      className="h-full min-h-0 flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Compact 7-Day Summary Strip */}
      <div className="grid grid-cols-3 gap-3 shrink-0">
        <div className="rounded-2xl bg-white border border-[#E3E0D7] px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#52605C]">Successfully Dispensed (7d)</p>
            <p className="text-[11px] text-[#52605C]">Verified doses lifted from tray</p>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#1B6B58] tabular-nums">
            {summary.dispensedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E3E0D7] px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#52605C]">Missed Medications (7d)</p>
            <p className="text-[11px] text-[#52605C]">Past safe window or skipped</p>
          </div>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums ${
              summary.missedCount > 0 ? 'text-[#991B1B]' : 'text-[#192321]'
            }`}
          >
            {summary.missedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#E3E0D7] px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[#52605C]">Scheduled Consistency</p>
            <p className="text-[11px] text-[#52605C]">
              Steady routine, {patientFirstName} · Nov 14 – Nov 20
            </p>
          </div>
          <p className="font-mono text-2xl font-semibold text-[#192321] tabular-nums">
            {summary.scheduledAdherencePercent}%
          </p>
        </div>
      </div>

      {/* Filter, Sort & Static Pagination Toolbar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-[#E3E0D7] px-4 py-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter medication history by outcome"
            className="inline-flex items-center p-0.5 bg-[#EAE7DE] rounded-xl"
          >
            {[
              { id: 'ALL' as const, label: `All (${summary.total})` },
              { id: 'DISPENSED' as const, label: `Dispensed (${summary.dispensedCount})` },
              { id: 'MISSED' as const, label: `Missed (${summary.missedCount})` },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleFilterChange(item.id)}
                aria-pressed={filter === item.id}
                className={`min-h-[42px] px-3.5 py-1.5 text-sm font-semibold rounded-lg whitespace-nowrap ${
                  filter === item.id
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321] border border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleSort}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#D4D0C5] bg-[#FAF9F5] hover:bg-[#F0EEE6] text-sm font-semibold text-[#192321] whitespace-nowrap"
          >
            <ArrowUpDown className="w-4 h-4 text-[#52605C]" aria-hidden="true" />
            {sortOrder === 'NEWEST_FIRST' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>

        {/* Static Page Controls (Zero Scroll) */}
        <div className="flex items-center gap-2 shrink-0" aria-label="History page navigation">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#F6F5F0] disabled:opacity-40 text-sm font-semibold text-[#192321]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous
          </button>
          <span className="font-mono text-sm font-semibold text-[#192321] tabular-nums px-2">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#F6F5F0] disabled:opacity-40 text-sm font-semibold text-[#192321]"
          >
            Next
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Static 6-Row Paginated Chronological Log */}
      {pageEntries.length === 0 ? (
        <div className="flex-1 rounded-2xl bg-white border border-[#E3E0D7] p-6 flex flex-col items-center justify-center text-center gap-1.5">
          <p className="text-lg font-semibold text-[#192321]">
            No matching medication records in the past 7 days
          </p>
          <p className="text-sm text-[#52605C]">
            Switch the filter back to All to review your complete 7-day history.
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E3E0D7] overflow-hidden flex flex-col">
          <ul className="flex-1 min-h-0 grid grid-rows-6 divide-y divide-[#ECEAE2]">
            {pageEntries.map((entry) => {
              const isMissed = entry.outcome === 'MISSED';
              return (
                <li
                  key={entry.id}
                  className={`px-5 flex items-center justify-between gap-4 min-h-0 ${
                    isMissed ? 'bg-[#FDF8F8]/80' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-36 shrink-0">
                      <p className="text-xs font-semibold text-[#192321] truncate">
                        {entry.dateLabel}
                      </p>
                      <p className="font-mono text-xs text-[#52605C] tabular-nums">
                        {entry.timeLabel}
                      </p>
                    </div>

                    <MedicationTypeAvatar
                      name={entry.medicationName}
                      drugType={entry.category === 'PRN' ? 'OTC' : 'RX'}
                      size="sm"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="text-[15px] font-semibold text-[#192321] truncate">
                          {entry.medicationName} {entry.dose}
                        </span>
                        <span className="text-xs text-[#52605C] shrink-0">
                          · {entry.category === 'PRN' ? 'As-Needed' : 'Scheduled'}
                        </span>
                        {entry.skipRiskLevel && isMissed && (
                          <span className="text-xs font-semibold text-[#991B1B] shrink-0">
                            · {entry.skipRiskLevel} Risk
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#52605C] truncate">{entry.note}</p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isMissed ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#991B1B]">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Missed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B58]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Dispensed
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
