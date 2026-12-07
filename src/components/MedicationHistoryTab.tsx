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
        <div className="rounded-2xl bg-white border border-[#D8E2EC] shadow-sm px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#475569]">Successfully Dispensed (7d)</p>
            <p className="text-[11px] text-[#64748B]">Verified doses lifted from tray</p>
          </div>
          <p className="font-mono text-2xl font-bold text-[#0E8345] tabular-nums">
            {summary.dispensedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#D8E2EC] shadow-sm px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#475569]">Missed Medications (7d)</p>
            <p className="text-[11px] text-[#64748B]">Past safe window or skipped</p>
          </div>
          <p
            className={`font-mono text-2xl font-bold tabular-nums ${
              summary.missedCount > 0 ? 'text-[#DC2626]' : 'text-[#0F172A]'
            }`}
          >
            {summary.missedCount}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#D8E2EC] shadow-sm px-4 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-[#475569]">Scheduled Consistency</p>
            <p className="text-[11px] text-[#64748B]">
              Steady routine, {patientFirstName} · Nov 14 – Nov 20
            </p>
          </div>
          <p className="font-mono text-2xl font-bold text-[#0052CC] tabular-nums">
            {summary.scheduledAdherencePercent}%
          </p>
        </div>
      </div>

      {/* Filter, Sort & Static Pagination Toolbar */}
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-white border border-[#D8E2EC] shadow-sm px-4 py-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Filter medication history by outcome"
            className="inline-flex items-center p-0.5 bg-[#E2EBF4] border border-[#CBD9E6] rounded-xl"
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
                className={`min-h-[42px] px-3.5 py-1.5 text-sm font-bold rounded-lg whitespace-nowrap transition-colors ${
                  filter === item.id
                    ? 'bg-white text-[#0052CC] border border-[#C2DCFF] shadow-xs'
                    : 'text-[#475569] hover:text-[#0A2540] border border-transparent'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleSort}
            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#D8E2EC] bg-[#F8FAFC] hover:bg-[#EBF4FF] text-sm font-semibold text-[#0F172A] whitespace-nowrap transition-colors"
          >
            <ArrowUpDown className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
            {sortOrder === 'NEWEST_FIRST' ? 'Newest First' : 'Oldest First'}
          </button>
        </div>

        {/* Static Page Controls */}
        <div className="flex items-center gap-2 shrink-0" aria-label="History page navigation">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[#D8E2EC] bg-white hover:bg-[#F0F4F8] disabled:opacity-40 text-sm font-semibold text-[#0F172A]"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            Previous
          </button>
          <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums px-2">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[#D8E2EC] bg-white hover:bg-[#F0F4F8] disabled:opacity-40 text-sm font-semibold text-[#0F172A]"
          >
            Next
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Static 6-Row Paginated Chronological Log */}
      {pageEntries.length === 0 ? (
        <div className="flex-1 rounded-2xl bg-white border border-[#D8E2EC] shadow-sm p-6 flex flex-col items-center justify-center text-center gap-1.5">
          <p className="text-lg font-bold text-[#0F172A]">
            No matching medication records in the past 7 days
          </p>
          <p className="text-sm text-[#475569]">
            Switch the filter back to All to review your complete 7-day history.
          </p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm overflow-hidden flex flex-col">
          <ul className="flex-1 min-h-0 grid grid-rows-6 divide-y divide-[#E2E8F0]">
            {pageEntries.map((entry) => {
              const isMissed = entry.outcome === 'MISSED';
              return (
                <li
                  key={entry.id}
                  className={`px-5 flex items-center justify-between gap-4 min-h-0 ${
                    isMissed ? 'bg-[#FEE2E2]/45' : ''
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-36 shrink-0">
                      <p className="text-xs font-bold text-[#0F172A] truncate">
                        {entry.dateLabel}
                      </p>
                      <p className="font-mono text-xs text-[#475569] tabular-nums">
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
                        <span className="text-[15px] font-bold text-[#0F172A] truncate">
                          {entry.medicationName} {entry.dose}
                        </span>
                        <span className="text-xs text-[#475569] shrink-0">
                          · {entry.category === 'PRN' ? 'As-Needed' : 'Scheduled'}
                        </span>
                        {entry.skipRiskLevel && isMissed && (
                          <span className="text-xs font-bold text-[#DC2626] shrink-0">
                            · {entry.skipRiskLevel} Risk
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#475569] truncate">{entry.note}</p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {isMissed ? (
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#DC2626]">
                        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Missed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E8345]">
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
