import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CupSoda,
  Info,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import {
  REFILL_REMINDER_THRESHOLD,
  formatMinutesToTime,
  getGreetingForTime,
  getMedicationsNeedingRefill,
  getTimePeriodGroups,
} from '../engine/hmiEngine';
import { getMedicationVisualIdentity } from '../engine/medicationVisuals';
import { HmiState, ScheduledMedication } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';
import { PillVisual } from './PillVisual';

interface DosingViewProps {
  state: HmiState;
  onSelectMed: (medId: string) => void;
  onDispenseTimePeriod: (scheduledMinutes: number) => void;
  onLiftCup: () => void;
  onConfirmTaken: () => void;
  onResolveMismatch: () => void;
  onMarkTimePeriodMissed: (scheduledMinutes: number) => void;
  onOpenInventory: () => void;
}

function getSkipRiskStyle(level: ScheduledMedication['skipRiskLevel']) {
  if (level === 'CRITICAL') {
    return {
      label: 'Critical Priority',
      segments: 3,
      activeColor: 'bg-[#B91C1C]',
      textColor: 'text-[#991B1B]',
      panelBg: 'bg-[#FDF5F5] border-[#F0D5D5]',
    };
  }
  if (level === 'MODERATE') {
    return {
      label: 'Moderate Priority',
      segments: 2,
      activeColor: 'bg-[#B45309]',
      textColor: 'text-[#92400E]',
      panelBg: 'bg-[#FDF9F0] border-[#EFE2C6]',
    };
  }
  return {
    label: 'Low Priority',
    segments: 1,
    activeColor: 'bg-[#1B6B58]',
    textColor: 'text-[#145344]',
    panelBg: 'bg-[#F3F8F6] border-[#D4E6DF]',
  };
}

export function DosingView({
  state,
  onSelectMed,
  onDispenseTimePeriod,
  onLiftCup,
  onConfirmTaken,
  onResolveMismatch,
  onMarkTimePeriodMissed,
  onOpenInventory,
}: DosingViewProps) {
  const [confirmSkipMinutes, setConfirmSkipMinutes] = useState<number | null>(null);

  const timeGroups = getTimePeriodGroups(state.scheduledMeds);
  const selectedMed =
    state.scheduledMeds.find((m) => m.id === state.selectedScheduledMedId) ??
    state.scheduledMeds[0];

  const activeGroup =
    timeGroups.find((g) => g.scheduledMinutes === selectedMed.scheduledMinutes) ?? timeGroups[0];
  const focusedMed =
    activeGroup.meds.find((m) => m.id === selectedMed.id) ?? activeGroup.meds[0];

  const greeting = getGreetingForTime(state.stationMinutes, state.patientFirstName);
  const currentTime = formatMinutesToTime(state.stationMinutes);
  const skipStyle = getSkipRiskStyle(focusedMed.skipRiskLevel);

  const isOpticalMismatch = state.hardware.optical_sensor === 'MISMATCH_ALERT';
  const isDispensingThis = activeGroup.status === 'DISPENSING';
  const isCupReadyThis =
    state.cupMedType === 'SCHEDULED' &&
    activeGroup.meds.some((m) => state.cupMedIds.includes(m.id));
  const isAwaitingConfirmThis =
    state.awaitingTakeConfirmMedType === 'SCHEDULED' &&
    activeGroup.meds.some((m) => state.awaitingTakeConfirmMedIds.includes(m.id));
  const isAnotherCupInTray =
    state.hardware.tray_weight_sensor === 'CUP_PRESENT' && !isCupReadyThis;
  const isAnotherAwaitingConfirm =
    state.awaitingTakeConfirmMedIds.length > 0 && !isAwaitingConfirmThis;

  const activeCupCount = activeGroup.dispensableMeds.length || activeGroup.meds.length;
  const cupMedsList =
    isCupReadyThis
      ? state.scheduledMeds.filter((m) => state.cupMedIds.includes(m.id))
      : isAwaitingConfirmThis
        ? state.scheduledMeds.filter((m) => state.awaitingTakeConfirmMedIds.includes(m.id))
        : activeGroup.meds;
  const cupMedsNames = cupMedsList.map((m) => `${m.name} ${m.dose}`).join(', ');
  const medsNeedingRefill = getMedicationsNeedingRefill(state);
  const anyLowInActiveGroup = activeGroup.meds.some(
    (m) => m.dosesLeft < REFILL_REMINDER_THRESHOLD
  );

  return (
    <div
      data-testid="dosing-static-page"
      className="h-full px-6 lg:px-8 py-3 flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-4 min-w-0">
          <h1 className="font-display text-2xl lg:text-[30px] leading-none font-semibold text-[#192321] whitespace-nowrap">
            {greeting}
          </h1>
          <p className="text-sm text-[#52605C] whitespace-nowrap">
            Grouped medications dispense together into one cup
          </p>
        </div>

        <div className="font-mono text-2xl font-semibold text-[#192321] tabular-nums shrink-0">
          {currentTime}
        </div>
      </div>

      {/* Warm Confirmation or Optical Mismatch Strip (only renders when active) */}
      {state.lastCupTakenMessage && (
        <section
          aria-live="polite"
          className="rounded-xl bg-[#EEF6F3] border border-[#C6E0D6] px-5 py-2.5 flex items-center justify-between gap-4 shrink-0"
        >
          <div className="flex items-center gap-3 min-w-0">
            <CheckCircle2 className="w-6 h-6 text-[#1B6B58] shrink-0" aria-hidden="true" />
            <p className="font-display text-lg font-medium text-[#124A3D] truncate">
              {state.lastCupTakenMessage}
            </p>
          </div>
          {anyLowInActiveGroup && (
            <button
              type="button"
              onClick={onOpenInventory}
              className="min-h-[42px] px-4 py-1.5 text-sm font-semibold text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#E5C17B] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Open Refill Page (MyChart / Pharmacy)
            </button>
          )}
        </section>
      )}

      {isOpticalMismatch && (
        <section
          role="alert"
          className="rounded-xl bg-[#FDF9F0] border border-[#E5C17B] px-5 py-2.5 flex items-center justify-between gap-4 shrink-0"
        >
          <div className="flex items-center gap-3 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
            <p className="text-sm font-semibold text-[#78350F] truncate">
              Gentle Optical Check Needed — Cup held safely so nothing is missed or doubled.
            </p>
          </div>
          <button
            type="button"
            onClick={onResolveMismatch}
            className="min-h-[42px] px-4 py-1.5 text-sm font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-xl whitespace-nowrap shrink-0"
          >
            Reset Optical Sensor
          </button>
        </section>
      )}

      {/* Main 2-Column Countertop Layout — locked to remaining viewport height */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Dominant Focal Anchor: Combined Time-Period Cup Card (8 cols) */}
        <section
          aria-label="Selected time-period medication cup"
          data-testid="time-period-cup-card"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#E3E0D7] p-4 flex flex-col justify-between gap-2.5 min-h-0"
        >
          {/* Time Period Cup Header */}
          <div className="flex items-start justify-between gap-4 pb-2 border-b border-[#ECEAE2] shrink-0">
            <div>
              <p className="text-xs font-semibold text-[#1B6B58] font-mono tabular-nums">
                {activeGroup.timeLabel} Time Period · {activeGroup.meds.length}{' '}
                {activeGroup.meds.length === 1 ? 'Medication' : 'Medications'} in One Cup
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#192321] mt-0.5 leading-tight">
                {activeGroup.timeLabel} Medication Cup
              </h2>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`text-sm font-semibold ${
                  activeGroup.status === 'TAKEN'
                    ? 'text-[#1B6B58]'
                    : activeGroup.status === 'MISSED'
                      ? 'text-[#991B1B]'
                      : 'text-[#192321]'
                }`}
              >
                {activeGroup.status === 'DUE_NOW' && 'Due Now'}
                {activeGroup.status === 'DISPENSING' && 'Dispensing Cup...'}
                {activeGroup.status === 'CUP_READY' && 'Cup Ready in Tray'}
                {activeGroup.status === 'AWAITING_CONFIRMATION' && 'Tray Empty · Confirm Taken'}
                {activeGroup.status === 'TAKEN' &&
                  `Taken at ${activeGroup.meds[0].takenAtLabel ?? activeGroup.timeLabel}`}
                {activeGroup.status === 'UPCOMING' && `Scheduled ${activeGroup.timeLabel}`}
                {activeGroup.status === 'MISSED' && 'Missed Safe Window'}
              </span>
              <p className="text-xs text-[#52605C] mt-0.5">
                Safe window until {activeGroup.safeWindowEndLabel}
              </p>
            </div>
          </div>

          {/* Grid View of Medications in This Cup (Scrollable inside container if many meds; outer screen stays static) */}
          <div className="space-y-2 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between shrink-0">
              <h3 className="text-xs font-semibold text-[#52605C]">
                Medications in Your {activeGroup.timeLabel} Cup (Tap any card for details)
              </h3>
              <span className="text-xs font-mono text-[#6A7672] tabular-nums">
                {activeGroup.meds.length} {activeGroup.meds.length === 1 ? 'medication' : 'medications'}
              </span>
            </div>

            <div
              data-testid="cup-medications-list"
              className={`flex-1 min-h-0 overflow-y-auto pr-0.5 grid gap-3 content-start ${
                activeGroup.meds.length === 1
                  ? 'grid-cols-1'
                  : activeGroup.meds.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-3'
              }`}
            >
              {activeGroup.meds.map((med) => {
                const isFocused = med.id === focusedMed.id;
                const visual = getMedicationVisualIdentity({
                  name: med.name,
                  drugType: med.drugType,
                });
                const riskTextColor =
                  med.skipRiskLevel === 'CRITICAL'
                    ? 'text-[#991B1B]'
                    : med.skipRiskLevel === 'MODERATE'
                      ? 'text-[#92400E]'
                      : 'text-[#1B6B58]';

                return (
                  <button
                    key={med.id}
                    type="button"
                    onClick={() => onSelectMed(med.id)}
                    aria-pressed={isFocused}
                    className={`w-full text-left rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2 focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                      isFocused
                        ? 'bg-[#EEF6F3] border-2 border-[#1B6B58]'
                        : 'bg-[#FAF9F5] border-[#E3E0D7] hover:bg-white hover:border-[#CFCAC0]'
                    }`}
                  >
                    {/* Top Row: Medication Type Icon + Physical Pill Visual + Stock Count */}
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-2">
                        <MedicationTypeAvatar
                          name={med.name}
                          drugType={med.drugType}
                          size="sm"
                        />
                        <PillVisual visual={med.pillVisual} name={med.name} compact />
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono text-xs font-semibold text-[#192321] tabular-nums">
                          {med.dosesLeft} left
                        </p>
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6A7672]">
                          {med.drugType}
                        </p>
                      </div>
                    </div>

                    {/* Middle: Name, Dose & Clinical Type */}
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-[#192321] leading-snug truncate">
                        {med.name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-0.5 text-xs">
                        <span className="text-[#1B6B58] font-mono font-semibold shrink-0">
                          {med.dose}
                        </span>
                        <span aria-hidden="true" className="text-[#B8B3A7]">
                          ·
                        </span>
                        <span className="font-medium text-[#52605C] truncate">
                          {visual.label}
                        </span>
                      </div>
                    </div>

                    {/* Bottom: Food Guidance & Skip-Risk Level */}
                    <div className="pt-1.5 border-t border-[#DCD8CD]/75 flex flex-col gap-0.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 text-[#3E4946] truncate">
                        <Utensils className="w-3.5 h-3.5 text-[#1B6B58] shrink-0" aria-hidden="true" />
                        <span className="truncate">{med.foodRule}</span>
                      </span>
                      <span className={`font-semibold ${riskTextColor}`}>
                        {med.skipRiskLevel} Skip Risk
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focused Medication Clinical Detail: Why Take It + Skip-Risk Meter */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-[#F8F7F3] border border-[#E6E3DA] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#192321]">
                <Info className="w-3.5 h-3.5 text-[#1B6B58]" aria-hidden="true" />
                <span>Why Take {focusedMed.name}</span>
              </div>
              <p className="text-xs leading-relaxed text-[#25322F]">{focusedMed.whyTakeIt}</p>
            </div>

            <div className={`rounded-xl border p-3 space-y-1.5 ${skipStyle.panelBg}`}>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${skipStyle.textColor}`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {focusedMed.name}: {focusedMed.skipRiskLevel}
                  </span>
                </div>
                <span className={`text-[11px] font-medium ${skipStyle.textColor}`}>
                  {skipStyle.label}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="meter"
                aria-label={`${focusedMed.name} skip risk level ${focusedMed.skipRiskLevel}`}
                aria-valuemin={1}
                aria-valuemax={3}
                aria-valuenow={skipStyle.segments}
              >
                {[1, 2, 3].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 rounded-full ${
                      step <= skipStyle.segments ? skipStyle.activeColor : 'bg-black/10'
                    }`}
                  />
                ))}
              </div>

              <p className="text-xs leading-snug text-[#25322F] line-clamp-2">
                {focusedMed.skipRiskExplanation}
              </p>
            </div>
          </div>

          {/* Primary Giant Touch Action Area (Big senior-friendly 64px–68px touch target!) */}
          <div className="space-y-2 shrink-0">
            {isCupReadyThis ? (
              <div className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-3.5 space-y-2.5">
                <div className="flex items-center gap-2.5 text-[#124A3D]">
                  <CupSoda className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm font-semibold truncate">
                    Optical sensor verified {cupMedsList.length} in your {activeGroup.timeLabel}{' '}
                    cup ({cupMedsNames}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLiftCup}
                  className="w-full min-h-[60px] px-6 py-3 rounded-xl bg-[#1B6B58] hover:bg-[#155747] active:scale-[0.99] text-white text-xl font-semibold tracking-tight transition-all"
                >
                  {cupMedsList.length > 1
                    ? `Lift ${activeGroup.timeLabel} Cup (${cupMedsList.length} Meds) from Tray`
                    : `Lift ${activeGroup.timeLabel} Cup from Tray`}
                </button>
              </div>
            ) : isAwaitingConfirmThis ? (
              <div
                data-testid="tray-empty-confirm-card"
                className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-3.5 space-y-2.5"
              >
                <div className="flex items-center gap-2.5 text-[#124A3D]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <p className="text-sm font-semibold truncate">
                    Cup tray is empty — tap once you&apos;ve taken: {cupMedsNames}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmTaken}
                  className="w-full min-h-[64px] px-6 py-3 rounded-xl bg-[#1B6B58] hover:bg-[#155747] active:scale-[0.99] text-white text-xl font-semibold tracking-tight transition-all"
                >
                  Hey, I took those
                </button>
              </div>
            ) : activeGroup.status === 'TAKEN' ? (
              <div className="rounded-xl bg-[#F6F5F0] border border-[#E3E0D7] px-5 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-[#1B6B58]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-semibold">
                    All {activeGroup.meds.length}{' '}
                    {activeGroup.meds.length === 1 ? 'medication' : 'medications'} for{' '}
                    {activeGroup.timeLabel} taken at{' '}
                    {activeGroup.meds[0].takenAtLabel ?? activeGroup.timeLabel}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#52605C]">All set for this slot</span>
              </div>
            ) : activeGroup.status === 'MISSED' ? (
              <div className="rounded-xl bg-[#FDF9F0] border border-[#E5C17B] px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#78350F]">
                    Safe window passed ({activeGroup.safeWindowEndLabel})
                  </p>
                  <p className="text-xs text-[#78350F]/90">
                    A check-in alert was sent to {state.caregiverName}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenInventory}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-[#192321] hover:bg-[#2B3A37] text-white text-sm font-semibold whitespace-nowrap shrink-0"
                >
                  View Caregiver Alerts
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onDispenseTimePeriod(activeGroup.scheduledMinutes)}
                  disabled={
                    isDispensingThis ||
                    isAnotherCupInTray ||
                    isAnotherAwaitingConfirm ||
                    activeGroup.dispensableMeds.length === 0 ||
                    isOpticalMismatch
                  }
                  className="w-full min-h-[58px] px-6 py-3 rounded-xl bg-[#1B6B58] hover:bg-[#155747] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.99] text-white text-xl font-semibold tracking-tight transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B58]"
                >
                  {isDispensingThis
                    ? `Dispensing All ${activeCupCount} ${activeCupCount === 1 ? 'Medication' : 'Medications'} into ${activeGroup.timeLabel} Cup...`
                    : activeGroup.dispensableMeds.length === 0
                      ? 'Station Hopper Empty — Open Refill Hatch'
                      : activeGroup.dispensableMeds.length > 1
                        ? `Dispense All ${activeGroup.dispensableMeds.length} Meds (${activeGroup.timeLabel} Cup)`
                        : `Dispense ${activeGroup.timeLabel} Medication Cup`}
                </button>

                {activeGroup.status === 'DUE_NOW' && !isDispensingThis && (
                  <div>
                    {confirmSkipMinutes === activeGroup.scheduledMinutes ? (
                      <div className="rounded-xl bg-[#FDF9F0] border border-[#E5C17B] px-4 py-2.5 flex items-center justify-between gap-3">
                        <p className="text-xs text-[#78350F]">
                          Marking this {activeGroup.timeLabel} cup missed will notify{' '}
                          {state.caregiverName}.
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmSkipMinutes(null)}
                            className="min-h-[38px] px-3 py-1 text-xs font-semibold text-[#192321] bg-white border border-[#D4D0C5] rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onMarkTimePeriodMissed(activeGroup.scheduledMinutes);
                              setConfirmSkipMinutes(null);
                            }}
                            className="min-h-[38px] px-3 py-1 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-lg"
                          >
                            Confirm Missed
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-[#52605C]">
                        <span>
                          All {activeGroup.dispensableMeds.length}{' '}
                          {activeGroup.dispensableMeds.length === 1 ? 'medication' : 'medications'}{' '}
                          dispense together and are optically verified.
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmSkipMinutes(activeGroup.scheduledMinutes)}
                          className="min-h-[34px] px-2 text-xs font-medium text-[#52605C] hover:text-[#192321] underline underline-offset-4 whitespace-nowrap shrink-0"
                        >
                          Skip this cup
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Right Column: Today's Cups Sidebar + Compact Refill Reminder (4 cols) */}
        <aside
          aria-label="Today's scheduled time periods"
          className="lg:col-span-4 flex flex-col gap-3.5 min-h-0"
        >
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E3E0D7] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#ECEAE2] shrink-0">
              <h2 className="font-display text-xl font-semibold text-[#192321]">
                Today&apos;s Cups
              </h2>
              <span className="text-xs font-medium text-[#52605C] tabular-nums">
                {timeGroups.filter((g) => g.status === 'TAKEN').length}/{timeGroups.length} taken
              </span>
            </div>

            <div className="divide-y divide-[#ECEAE2] flex-1 min-h-0 overflow-y-auto flex flex-col justify-start gap-1 pt-1">
              {timeGroups.map((group) => {
                const isSelected = group.scheduledMinutes === activeGroup.scheduledMinutes;
                return (
                  <button
                    key={group.scheduledMinutes}
                    type="button"
                    onClick={() => onSelectMed(group.meds[0].id)}
                    className={`w-full text-left py-2.5 px-3 rounded-xl transition-colors flex items-start justify-between gap-2.5 focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                      isSelected ? 'bg-[#EEF6F3]' : 'hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs text-[#52605C] font-mono tabular-nums">
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-[#192321]">{group.timeLabel}</span>
                        <span>
                          · {group.meds.length} {group.meds.length === 1 ? 'med' : 'meds'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        {group.meds.map((m) => (
                          <MedicationTypeAvatar
                            key={m.id}
                            name={m.name}
                            drugType={m.drugType}
                            size="xs"
                          />
                        ))}
                        <span
                          className={`text-xs font-semibold truncate ${
                            isSelected ? 'text-[#124A3D]' : 'text-[#192321]'
                          }`}
                        >
                          {group.meds.map((m) => m.name.replace(' (Low-Dose)', '')).join(', ')}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-xs font-semibold shrink-0 pt-0.5 ${
                        group.status === 'TAKEN'
                          ? 'text-[#1B6B58]'
                          : group.status === 'DUE_NOW' ||
                              group.status === 'CUP_READY' ||
                              group.status === 'AWAITING_CONFIRMATION'
                            ? 'text-[#192321]'
                            : group.status === 'MISSED'
                              ? 'text-[#991B1B]'
                              : 'text-[#6A7672]'
                      }`}
                    >
                      {group.status === 'TAKEN' && 'Taken'}
                      {group.status === 'DUE_NOW' && 'Due Now'}
                      {group.status === 'DISPENSING' && 'Dispensing'}
                      {group.status === 'CUP_READY' && 'In Tray'}
                      {group.status === 'AWAITING_CONFIRMATION' && 'Confirm'}
                      {group.status === 'UPCOMING' && 'Later'}
                      {group.status === 'MISSED' && 'Missed'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {medsNeedingRefill.length > 0 && (
            <section
              aria-label="Refill reminder under 7 doses"
              className="rounded-2xl bg-[#FDF9F0] border border-[#E5C17B] p-4 flex flex-col gap-2.5 shrink-0"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#92400E]">
                    Refill Soon · Under {REFILL_REMINDER_THRESHOLD} Doses
                  </p>
                  <p className="text-xs text-[#78350F] font-medium mt-0.5 truncate">
                    {medsNeedingRefill
                      .map((m) => `${m.name} (${m.dosesLeft})`)
                      .join(' · ')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenInventory}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-sm font-semibold transition-colors"
              >
                Open Refill Page (MyChart / Pharmacy)
              </button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
