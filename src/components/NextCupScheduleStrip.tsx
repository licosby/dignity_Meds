import { ArrowRight, CheckCircle2, Clock, CupSoda } from 'lucide-react';
import { ScheduledMedication, TimePeriodGroup } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface NextCupScheduleStripProps {
  timeGroups: TimePeriodGroup[];
  nextCupGroup: TimePeriodGroup | null;
  onSelectCup: (firstMedId: string) => void;
}

function MiniCupGraphic({
  meds,
  highlighted,
  completed,
}: {
  meds: ScheduledMedication[];
  highlighted: boolean;
  completed: boolean;
}) {
  const visibleMeds = meds.slice(0, 4);
  const strokeColor = highlighted ? '#0052CC' : completed ? '#0E8345' : '#94A3B8';
  const fillColor = highlighted ? '#FFFFFF' : completed ? '#E8F5E9' : '#F8FAFC';

  return (
    <svg
      width="34"
      height="32"
      viewBox="0 0 44 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M7 9H37L33.5 33.5C33.2 35.5 31.5 37 29.5 37H14.5C12.5 37 10.8 35.5 10.5 33.5L7 9Z"
        fill={fillColor}
        stroke={strokeColor}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <ellipse
        cx="22"
        cy="9"
        rx="15"
        ry="3.2"
        fill={highlighted ? '#EBF4FF' : completed ? '#D1FAE5' : '#E2E8F0'}
        stroke={strokeColor}
        strokeWidth="1.5"
      />
      {visibleMeds.map((med, idx) => {
        const positions = [
          { cx: 16, cy: 27 },
          { cx: 24, cy: 28.5 },
          { cx: 29, cy: 22.5 },
          { cx: 19, cy: 21 },
        ];
        const pos = positions[idx];
        return (
          <g key={med.id}>
            {med.pillVisual.shape === 'capsule' ? (
              <rect
                x={pos.cx - 5}
                y={pos.cy - 2.6}
                width="10"
                height="5.2"
                rx="2.6"
                fill={med.pillVisual.colorHex}
                stroke="#475569"
                strokeWidth="1"
              />
            ) : med.pillVisual.shape === 'oval' ? (
              <ellipse
                cx={pos.cx}
                cy={pos.cy}
                rx="4.8"
                ry="3.1"
                fill={med.pillVisual.colorHex}
                stroke="#475569"
                strokeWidth="1"
              />
            ) : (
              <circle
                cx={pos.cx}
                cy={pos.cy}
                r="3.8"
                fill={med.pillVisual.colorHex}
                stroke="#475569"
                strokeWidth="1"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function getCupStatusLabel(group: TimePeriodGroup, isNextCup: boolean): string {
  if (group.status === 'TAKEN') return isNextCup ? 'Tomorrow' : 'Taken';
  if (group.status === 'MISSED') return 'Missed';
  if (group.status === 'AWAITING_CONFIRMATION') return 'Confirm Taken';
  if (group.status === 'CUP_READY') return 'In Tray';
  if (group.status === 'DISPENSING') return 'Dispensing';
  if (group.status === 'DUE_NOW') return 'Due Now';
  return isNextCup ? 'Up Next' : 'Later';
}

export function NextCupScheduleStrip({
  timeGroups,
  nextCupGroup,
  onSelectCup,
}: NextCupScheduleStripProps) {
  if (timeGroups.length === 0) return null;

  const isNextCupTomorrow =
    nextCupGroup !== null &&
    (nextCupGroup.status === 'TAKEN' || nextCupGroup.status === 'MISSED');

  const isNextCupDueNow =
    nextCupGroup !== null &&
    (nextCupGroup.status === 'DUE_NOW' ||
      nextCupGroup.status === 'CUP_READY' ||
      nextCupGroup.status === 'AWAITING_CONFIRMATION');

  return (
    <section
      aria-label="Medications grouped by dispense time period"
      data-testid="home-cup-timeline"
      className="bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-3.5 space-y-2.5 shrink-0"
    >
      {/* Hero Header Row with Single Primary Dispense CTA */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <h2 className="font-display text-xl font-bold text-[#0A2540] whitespace-nowrap">
            Today&apos;s Dispense Cups
          </h2>
          <span className="text-xs text-[#475569] truncate hidden sm:inline">
            Grouped by dispense time · Highlighted cup releases together next
          </span>
        </div>

        {nextCupGroup && (
          <div className="flex items-center gap-3 shrink-0" data-testid="next-scheduled-cup-callout">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#004085] font-mono tabular-nums whitespace-nowrap">
              <CupSoda className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
              Next Cup: {isNextCupTomorrow ? 'Tomorrow · ' : ''}
              {nextCupGroup.timeLabel} ({nextCupGroup.meds.length}{' '}
              {nextCupGroup.meds.length === 1 ? 'med' : 'meds'})
            </span>
            <button
              type="button"
              onClick={() => onSelectCup(nextCupGroup.meds[0].id)}
              className="btn-clinical-primary min-h-[42px] inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-sm font-bold whitespace-nowrap"
            >
              {isNextCupDueNow
                ? `Dispense ${nextCupGroup.timeLabel} Cup`
                : `View ${nextCupGroup.timeLabel} Cup`}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* 4-Column Grouped Cup Cards with Color-Coded MedicationTypeAvatars */}
      <div className="grid grid-cols-4 gap-2.5">
        {timeGroups.map((group) => {
          const isNextCup =
            nextCupGroup !== null && group.scheduledMinutes === nextCupGroup.scheduledMinutes;
          const isTaken = group.status === 'TAKEN' && !isNextCup;
          const isMissed = group.status === 'MISSED' && !isNextCup;
          const statusLabel = getCupStatusLabel(group, isNextCup);

          return (
            <button
              key={group.scheduledMinutes}
              type="button"
              data-testid={`cup-group-${group.scheduledMinutes}`}
              data-next-cup={isNextCup ? 'true' : 'false'}
              onClick={() => onSelectCup(group.meds[0].id)}
              className={`text-left rounded-xl p-2.5 transition-colors flex flex-col justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                isNextCup
                  ? 'bg-[#EBF4FF] border-2 border-[#0052CC] shadow-xs'
                  : isTaken
                    ? 'bg-[#E8F5E9]/70 border border-[#A7F3D0] hover:bg-[#E8F5E9]'
                    : isMissed
                      ? 'bg-[#FEE2E2] border border-[#FCA5A5] hover:bg-[#FECACA]/70'
                      : 'bg-[#F8FAFC] border border-[#D8E2EC] hover:bg-[#F0F4F8]'
              }`}
            >
              <div className="space-y-1.5 w-full">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <MiniCupGraphic
                      meds={group.meds}
                      highlighted={isNextCup}
                      completed={isTaken}
                    />
                    <div className="min-w-0">
                      <span
                        className={`block text-[10px] font-bold uppercase tracking-wider truncate leading-tight ${
                          isNextCup
                            ? 'text-[#0052CC]'
                            : isTaken
                              ? 'text-[#0E8345]'
                              : isMissed
                                ? 'text-[#DC2626]'
                                : 'text-[#64748B]'
                        }`}
                      >
                        {isNextCup ? 'Next Scheduled Cup' : statusLabel}
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums leading-tight ${
                            isNextCup ? 'text-[#0A2540]' : 'text-[#0F172A]'
                          }`}
                        >
                          {group.timeLabel}
                        </span>
                        <span
                          className={`text-[11px] font-medium tabular-nums truncate ${
                            isNextCup ? 'text-[#004085]' : 'text-[#475569]'
                          }`}
                        >
                          · {group.meds.length}{' '}
                          {group.meds.length === 1 ? 'med' : 'meds'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isTaken ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0E8345] shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isNextCup ? 'text-[#0052CC]' : 'text-[#94A3B8]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Color-Coded Graphical Medication Icons inside Each Grouped Cup */}
                <ul className="space-y-1 pt-1 border-t border-[#D8E2EC]">
                  {group.meds.map((med) => (
                    <li
                      key={med.id}
                      className="flex items-center gap-1.5 text-xs leading-tight text-[#0F172A]"
                    >
                      <MedicationTypeAvatar
                        name={med.name}
                        drugType={med.drugType}
                        size="xs"
                      />
                      <span className="font-semibold truncate">{med.name}</span>
                      <span className="text-[11px] font-mono text-[#475569] shrink-0">
                        {med.dose}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
