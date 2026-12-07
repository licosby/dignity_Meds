import { useState } from 'react';
import { ArrowRight, Clock, CupSoda } from 'lucide-react';
import {
  evaluatePrnLockout,
  formatMinutesToTime,
  getNextReleaseLabel,
} from '../engine/hmiEngine';
import { getMedicationVisualIdentity } from '../engine/medicationVisuals';
import { HmiState } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface ScheduleViewProps {
  state: HmiState;
  onGoToDispense: (medId?: string) => void;
  onGoToPrn: (prnId?: string) => void;
}

type ScheduleFilter = 'ALL' | 'DAILY' | 'PRN';

export function ScheduleView({
  state,
  onGoToDispense,
  onGoToPrn,
}: ScheduleViewProps) {
  const [filter, setFilter] = useState<ScheduleFilter>('ALL');
  const currentTime = formatMinutesToTime(state.stationMinutes);

  const scheduledRows = filter === 'PRN' ? [] : state.scheduledMeds;
  const prnRows = filter === 'DAILY' ? [] : state.prnMeds;

  const totalCount = state.scheduledMeds.length + state.prnMeds.length;

  return (
    <div
      data-testid="schedule-static-page"
      className="h-full px-6 lg:px-8 py-4 flex flex-col gap-3.5 overflow-hidden"
    >
      {/* Header + Filter Controls */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="font-display text-2xl lg:text-[28px] leading-tight font-bold text-[#0A2540]">
            Full Medication Schedule
          </h1>
          <p className="text-sm text-[#475569]">
            Last dose taken, next scheduled release, and color-coded medication types ·{' '}
            <span className="font-mono font-bold text-[#0A2540]">{currentTime}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Filter medication schedule"
            className="inline-flex items-center p-1 bg-[#E2EBF4] border border-[#CBD9E6] rounded-xl"
          >
            {[
              { id: 'ALL' as const, label: `All (${totalCount})` },
              { id: 'DAILY' as const, label: `Daily (${state.scheduledMeds.length})` },
              { id: 'PRN' as const, label: `As-Needed (${state.prnMeds.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                aria-pressed={filter === tab.id}
                className={`min-h-[42px] px-3.5 py-1.5 text-sm font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  filter === tab.id
                    ? 'bg-white text-[#0052CC] border border-[#C2DCFF] shadow-xs'
                    : 'text-[#475569] hover:text-[#0A2540] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onGoToDispense()}
            className="btn-clinical-primary min-h-[48px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0"
          >
            <CupSoda className="w-4 h-4" aria-hidden="true" />
            Open Dispense
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Scrollable Full Medication Table inside Static Screen */}
      <section
        aria-label="Complete medication schedule"
        className="flex-1 min-h-0 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm overflow-hidden flex flex-col"
      >
        <div
          data-testid="schedule-scroll-container"
          className="flex-1 min-h-0 overflow-y-auto"
        >
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="sticky top-0 z-10 bg-[#F0F4F8]">
              <tr className="bg-[#F0F4F8] border-b border-[#D8E2EC] text-xs font-bold uppercase tracking-wide text-[#475569]">
                <th className="py-2.5 px-5 w-[31%]">Medication</th>
                <th className="py-2.5 px-3 w-[15%]">Category</th>
                <th className="py-2.5 px-3 w-[16%]">Last Dose</th>
                <th className="py-2.5 px-3 w-[17%]">Next Release</th>
                <th className="py-2.5 px-3 w-[10%]">Skip Risk</th>
                <th className="py-2.5 px-5 w-[11%] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {scheduledRows.map((med) => {
                const visual = getMedicationVisualIdentity({
                  name: med.name,
                  drugType: med.drugType,
                });
                return (
                  <tr key={med.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2 px-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MedicationTypeAvatar
                          name={med.name}
                          drugType={med.drugType}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#0F172A] truncate leading-tight">
                            {med.name}{' '}
                            <span className="font-mono text-[#0052CC]">{med.dose}</span>
                          </div>
                          <div className="text-xs text-[#475569] truncate">{med.foodRule}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A] text-xs leading-tight">
                        {visual.label}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {med.drugType} · {med.scheduledTimeLabel} Cup
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {med.lastDoseLabel}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                          med.status === 'DUE_NOW' ||
                          med.status === 'CUP_READY' ||
                          med.status === 'AWAITING_CONFIRMATION'
                            ? 'text-[#0052CC]'
                            : med.status === 'MISSED'
                              ? 'text-[#DC2626]'
                              : 'text-[#0F172A]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {getNextReleaseLabel(med)}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          med.skipRiskLevel === 'CRITICAL'
                            ? 'text-[#DC2626]'
                            : med.skipRiskLevel === 'MODERATE'
                              ? 'text-[#D97706]'
                              : 'text-[#0E8345]'
                        }`}
                      >
                        {med.skipRiskLevel}
                      </span>
                    </td>
                    <td className="py-2 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onGoToDispense(med.id)}
                        className="btn-clinical-secondary min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold"
                      >
                        {med.status === 'AWAITING_CONFIRMATION'
                          ? 'Confirm'
                          : med.status === 'DUE_NOW' || med.status === 'CUP_READY'
                            ? 'Dispense'
                            : 'View Cup'}
                      </button>
                    </td>
                  </tr>
                );
              })}

              {prnRows.map((prn) => {
                const prnEval = evaluatePrnLockout(prn, state.stationMinutes);
                const visual = getMedicationVisualIdentity({
                  name: prn.name,
                  drugType: prn.drugType,
                });
                return (
                  <tr key={prn.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-2 px-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MedicationTypeAvatar
                          name={prn.name}
                          drugType={prn.drugType}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#0F172A] truncate leading-tight">
                            {prn.name}{' '}
                            <span className="font-mono text-[#0052CC]">{prn.dose}</span>
                          </div>
                          <div className="text-xs text-[#475569] truncate">{prn.purpose}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="font-semibold text-[#0F172A] text-xs leading-tight">
                        {visual.label}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {prn.drugType} · PRN ({prn.intervalHours}h)
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#334155] tabular-nums whitespace-nowrap">
                      {prnEval.lastTakenLabel === 'Not taken today'
                        ? 'Not taken today'
                        : `Today · ${prnEval.lastTakenLabel}`}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono text-xs font-bold tabular-nums ${
                          prnEval.isLocked ? 'text-[#D97706]' : 'text-[#0E8345]'
                        }`}
                      >
                        {prnEval.isLocked
                          ? `Safe in ${prnEval.cooldownLabel}`
                          : 'Available As-Needed'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs font-medium text-[#64748B] whitespace-nowrap">
                      As-Needed
                    </td>
                    <td className="py-2 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onGoToPrn(prn.id)}
                        className="btn-clinical-secondary min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold"
                      >
                        Open PRN
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
