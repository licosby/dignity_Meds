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
          <h1 className="font-display text-2xl lg:text-[28px] leading-tight font-semibold text-[#192321]">
            Full Medication Schedule
          </h1>
          <p className="text-sm text-[#52605C]">
            Last dose taken, next scheduled release, and color-coded medication types ·{' '}
            <span className="font-mono font-semibold text-[#192321]">{currentTime}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Filter medication schedule"
            className="inline-flex items-center p-1 bg-[#EAE7DE] rounded-xl"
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
                className={`min-h-[42px] px-3.5 py-1.5 text-sm font-semibold rounded-lg whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onGoToDispense()}
            className="min-h-[48px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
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
        className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E3E0D7] overflow-hidden flex flex-col"
      >
        <div
          data-testid="schedule-scroll-container"
          className="flex-1 min-h-0 overflow-y-auto"
        >
          <table className="w-full text-left border-collapse table-fixed">
            <thead className="sticky top-0 z-10 bg-[#FAF9F5]">
              <tr className="bg-[#FAF9F5] border-b border-[#E3E0D7] text-xs font-semibold text-[#52605C]">
                <th className="py-2.5 px-5 w-[31%]">Medication</th>
                <th className="py-2.5 px-3 w-[15%]">Category</th>
                <th className="py-2.5 px-3 w-[16%]">Last Dose</th>
                <th className="py-2.5 px-3 w-[17%]">Next Release</th>
                <th className="py-2.5 px-3 w-[10%]">Skip Risk</th>
                <th className="py-2.5 px-5 w-[11%] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE2] text-sm">
              {scheduledRows.map((med) => {
                const visual = getMedicationVisualIdentity({
                  name: med.name,
                  drugType: med.drugType,
                });
                return (
                  <tr key={med.id} className="hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="py-2 px-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MedicationTypeAvatar
                          name={med.name}
                          drugType={med.drugType}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#192321] truncate leading-tight">
                            {med.name}{' '}
                            <span className="font-mono text-[#1B6B58]">{med.dose}</span>
                          </div>
                          <div className="text-xs text-[#52605C] truncate">{med.foodRule}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#192321] text-xs leading-tight">
                        {visual.label}
                      </div>
                      <div className="text-[11px] text-[#52605C]">
                        {med.drugType} · {med.scheduledTimeLabel} Cup
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#3E4946] tabular-nums whitespace-nowrap">
                      {med.lastDoseLabel}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums ${
                          med.status === 'DUE_NOW' ||
                          med.status === 'CUP_READY' ||
                          med.status === 'AWAITING_CONFIRMATION'
                            ? 'text-[#1B6B58]'
                            : med.status === 'MISSED'
                              ? 'text-[#991B1B]'
                              : 'text-[#192321]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        {getNextReleaseLabel(med)}
                      </span>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          med.skipRiskLevel === 'CRITICAL'
                            ? 'text-[#991B1B]'
                            : med.skipRiskLevel === 'MODERATE'
                              ? 'text-[#92400E]'
                              : 'text-[#145344]'
                        }`}
                      >
                        {med.skipRiskLevel}
                      </span>
                    </td>
                    <td className="py-2 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onGoToDispense(med.id)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#EEF6F3] hover:border-[#1B6B58] text-xs font-semibold text-[#192321] transition-colors"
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
                  <tr key={prn.id} className="hover:bg-[#FAF9F5]/80 transition-colors">
                    <td className="py-2 px-5">
                      <div className="flex items-center gap-3 min-w-0">
                        <MedicationTypeAvatar
                          name={prn.name}
                          drugType={prn.drugType}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#192321] truncate leading-tight">
                            {prn.name}{' '}
                            <span className="font-mono text-[#1B6B58]">{prn.dose}</span>
                          </div>
                          <div className="text-xs text-[#52605C] truncate">{prn.purpose}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <div className="font-medium text-[#192321] text-xs leading-tight">
                        {visual.label}
                      </div>
                      <div className="text-[11px] text-[#52605C]">
                        {prn.drugType} · PRN ({prn.intervalHours}h)
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-xs text-[#3E4946] tabular-nums whitespace-nowrap">
                      {prnEval.lastTakenLabel === 'Not taken today'
                        ? 'Not taken today'
                        : `Today · ${prnEval.lastTakenLabel}`}
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          prnEval.isLocked ? 'text-[#B45309]' : 'text-[#1B6B58]'
                        }`}
                      >
                        {prnEval.isLocked
                          ? `Safe in ${prnEval.cooldownLabel}`
                          : 'Available As-Needed'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-xs text-[#52605C] whitespace-nowrap">
                      As-Needed
                    </td>
                    <td className="py-2 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onGoToPrn(prn.id)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#FAF9F5] text-xs font-semibold text-[#192321] transition-colors"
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
