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
  const strokeColor = highlighted ? '#1B6B58' : completed ? '#7EA698' : '#A9A497';
  const fillColor = highlighted ? '#FFFFFF' : completed ? '#F4F8F6' : '#FAF9F5';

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
        fill={highlighted ? '#E3F2EC' : '#F2F0E8'}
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
                stroke="#757065"
                strokeWidth="1"
              />
            ) : med.pillVisual.shape === 'oval' ? (
              <ellipse
                cx={pos.cx}
                cy={pos.cy}
                rx="4.8"
                ry="3.1"
                fill={med.pillVisual.colorHex}
                stroke="#757065"
                strokeWidth="1"
              />
            ) : (
              <circle
                cx={pos.cx}
                cy={pos.cy}
                r="3.8"
                fill={med.pillVisual.colorHex}
                stroke="#757065"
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
      className="bg-white rounded-2xl border border-[#E3E0D7] p-3.5 space-y-2.5 shrink-0"
    >
      {/* Hero Header Row with Single Primary Dispense CTA */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <h2 className="font-display text-xl font-semibold text-[#192321] whitespace-nowrap">
            Today&apos;s Dispense Cups
          </h2>
          <span className="text-xs text-[#52605C] truncate hidden sm:inline">
            Grouped by dispense time · Highlighted cup releases together next
          </span>
        </div>

        {nextCupGroup && (
          <div className="flex items-center gap-3 shrink-0" data-testid="next-scheduled-cup-callout">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#145344] font-mono tabular-nums whitespace-nowrap">
              <CupSoda className="w-4 h-4 text-[#1B6B58]" aria-hidden="true" />
              Next Cup: {isNextCupTomorrow ? 'Tomorrow · ' : ''}
              {nextCupGroup.timeLabel} ({nextCupGroup.meds.length}{' '}
              {nextCupGroup.meds.length === 1 ? 'med' : 'meds'})
            </span>
            <button
              type="button"
              onClick={() => onSelectCup(nextCupGroup.meds[0].id)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-1.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold transition-colors whitespace-nowrap"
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
              className={`text-left rounded-xl p-2.5 transition-colors flex flex-col justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                isNextCup
                  ? 'bg-[#EEF6F3] border-2 border-[#1B6B58]'
                  : isTaken
                    ? 'bg-[#FAF9F5] border border-[#E3E0D7] hover:bg-[#F3F2EC]'
                    : isMissed
                      ? 'bg-[#FDF5F5] border border-[#E8C5C5] hover:bg-[#FAEDED]'
                      : 'bg-white border border-[#E3E0D7] hover:bg-[#FAF9F5]'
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
                        className={`block text-[10px] font-semibold uppercase tracking-wider truncate leading-tight ${
                          isNextCup
                            ? 'text-[#145344]'
                            : isTaken
                              ? 'text-[#1B6B58]'
                              : isMissed
                                ? 'text-[#991B1B]'
                                : 'text-[#6A7672]'
                        }`}
                      >
                        {isNextCup ? 'Next Scheduled Cup' : statusLabel}
                      </span>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums leading-tight ${
                            isNextCup ? 'text-[#124A3D]' : 'text-[#192321]'
                          }`}
                        >
                          {group.timeLabel}
                        </span>
                        <span
                          className={`text-[11px] font-medium tabular-nums truncate ${
                            isNextCup ? 'text-[#1E473D]' : 'text-[#52605C]'
                          }`}
                        >
                          · {group.meds.length}{' '}
                          {group.meds.length === 1 ? 'med' : 'meds'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isTaken ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B58] shrink-0" aria-hidden="true" />
                  ) : (
                    <Clock
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isNextCup ? 'text-[#1B6B58]' : 'text-[#8C9692]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Color-Coded Graphical Medication Icons inside Each Grouped Cup */}
                <ul className="space-y-1 pt-1 border-t border-[#DCD8CD]/70">
                  {group.meds.map((med) => (
                    <li
                      key={med.id}
                      className="flex items-center gap-1.5 text-xs leading-tight text-[#192321]"
                    >
                      <MedicationTypeAvatar
                        name={med.name}
                        drugType={med.drugType}
                        size="xs"
                      />
                      <span className="font-semibold truncate">{med.name}</span>
                      <span className="text-[11px] font-mono text-[#52605C] shrink-0">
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
