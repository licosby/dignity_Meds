import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CupSoda,
  Info,
  Lock,
  ShieldAlert,
  Utensils,
} from 'lucide-react';
import {
  REFILL_REMINDER_THRESHOLD,
  formatMinutesToTime,
  getMedicationsNeedingRefill,
  getTimePeriodGroups,
} from '../engine/hmiEngine';
import { TimelineBucketId, getLocalizedCopy } from '../engine/i18n';
import { getMedicationVisualIdentity } from '../engine/medicationVisuals';
import { HmiState, ScheduledMedication } from '../engine/types';
import { DailyScheduleScrubber } from './DailyScheduleScrubber';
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
  onOpenCareCoach: () => void;
}

function getSkipRiskStyle(level: ScheduledMedication['skipRiskLevel']) {
  if (level === 'CRITICAL') {
    return {
      segments: 3,
      activeColor: 'bg-[#B91C1C]',
      textColor: 'text-[#991B1B]',
      panelBg: 'bg-[#FDF5F5] border-[#F0D5D5]',
    };
  }
  if (level === 'MODERATE') {
    return {
      segments: 2,
      activeColor: 'bg-[#B45309]',
      textColor: 'text-[#92400E]',
      panelBg: 'bg-[#FDF9F0] border-[#EFE2C6]',
    };
  }
  return {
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
  onOpenCareCoach,
}: DosingViewProps) {
  const [activeBucket, setActiveBucket] = useState<TimelineBucketId>('MORNING');
  const [confirmSkipMinutes, setConfirmSkipMinutes] = useState<number | null>(null);

  const copy = getLocalizedCopy(state.language);
  const bucket = copy.timelineBuckets[activeBucket];

  const timeGroups = getTimePeriodGroups(state.scheduledMeds);
  const morningGroup =
    timeGroups.find((g) => g.scheduledMinutes === 480) ?? timeGroups[0];
  const matchedGroup =
    activeBucket === 'MORNING'
      ? morningGroup
      : timeGroups.find((g) => g.scheduledMinutes === bucket.scheduledMinutes) ?? null;

  const focusedMed =
    activeBucket === 'MORNING'
      ? morningGroup.meds.find((m) => m.id === state.selectedScheduledMedId) ??
        morningGroup.meds[0]
      : matchedGroup?.meds[0] ?? null;

  const greeting = copy.greeting(state.patientFirstName);
  const currentTime = formatMinutesToTime(state.stationMinutes);

  // Use the selected bucket's localized clinical fields when focused on the bucket primary med
  const isShowingCustomMorningSelection =
    activeBucket === 'MORNING' && focusedMed && focusedMed.id !== 'lisinopril-10';

  const displayMedName = isShowingCustomMorningSelection
    ? focusedMed.name
    : bucket.medicationName;
  const displayMedDose = isShowingCustomMorningSelection
    ? focusedMed.dose
    : bucket.dose;
  const displayWhyTakeIt = isShowingCustomMorningSelection
    ? focusedMed.whyTakeIt
    : bucket.whyTakeIt;
  const displaySkipLevel = isShowingCustomMorningSelection
    ? focusedMed.skipRiskLevel
    : bucket.skipRiskLevel;
  const displaySkipExplanation = isShowingCustomMorningSelection
    ? focusedMed.skipRiskExplanation
    : bucket.skipRiskExplanation;
  const displayBadges = isShowingCustomMorningSelection
    ? [
        focusedMed.foodRule,
        getMedicationVisualIdentity({
          name: focusedMed.name,
          drugType: focusedMed.drugType,
        }).label,
      ]
    : bucket.badges;

  const skipStyle = getSkipRiskStyle(displaySkipLevel);
  const isOpticalMismatch = state.hardware.optical_sensor === 'MISMATCH_ALERT';

  const isMorningActive = activeBucket === 'MORNING';
  const isDispensingThis = isMorningActive && morningGroup.status === 'DISPENSING';
  const isCupReadyThis =
    isMorningActive &&
    state.cupMedType === 'SCHEDULED' &&
    morningGroup.meds.some((m) => state.cupMedIds.includes(m.id));
  const isAwaitingConfirmThis =
    isMorningActive &&
    state.awaitingTakeConfirmMedType === 'SCHEDULED' &&
    morningGroup.meds.some((m) => state.awaitingTakeConfirmMedIds.includes(m.id));
  const isAnotherCupInTray =
    state.hardware.tray_weight_sensor === 'CUP_PRESENT' && !isCupReadyThis;
  const isAnotherAwaitingConfirm =
    state.awaitingTakeConfirmMedIds.length > 0 && !isAwaitingConfirmThis;

  const cupMedsList = isCupReadyThis
    ? state.scheduledMeds.filter((m) => state.cupMedIds.includes(m.id))
    : isAwaitingConfirmThis
      ? state.scheduledMeds.filter((m) => state.awaitingTakeConfirmMedIds.includes(m.id))
      : morningGroup.meds;
  const cupMedsNames = cupMedsList.map((m) => `${m.name} ${m.dose}`).join(', ');
  const medsNeedingRefill = getMedicationsNeedingRefill(state);
  const anyLowInActiveGroup = morningGroup.meds.some(
    (m) => m.dosesLeft < REFILL_REMINDER_THRESHOLD
  );

  const handleSelectTimelineBucket = (nextBucket: TimelineBucketId) => {
    setActiveBucket(nextBucket);
    setConfirmSkipMinutes(null);
    const nextContent = copy.timelineBuckets[nextBucket];
    const match = state.scheduledMeds.find((m) => m.id === nextContent.medId);
    if (match) {
      onSelectMed(match.id);
    }
  };

  return (
    <div
      data-testid="dosing-static-page"
      className="h-full px-6 lg:px-7 py-2.5 flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-3.5 min-w-0">
          <h1
            data-testid="dosing-greeting"
            className="font-display text-2xl lg:text-[26px] leading-none font-semibold text-[#192321] whitespace-nowrap"
          >
            {greeting}
          </h1>
          <p className="text-xs lg:text-sm text-[#52605C] truncate">{copy.dosing.subtitle}</p>
        </div>

        <div className="font-mono text-2xl font-semibold text-[#192321] tabular-nums shrink-0">
          {currentTime}
        </div>
      </div>

      {/* Polypharmacy Daily Schedule Scrubber (4 Large Pill-Shaped >=52px Time Buckets) */}
      <DailyScheduleScrubber
        language={state.language}
        activeBucket={activeBucket}
        onSelectBucket={handleSelectTimelineBucket}
      />

      {/* Warm Confirmation or Optical Mismatch Strip */}
      {state.lastCupTakenMessage && (
        <section
          aria-live="polite"
          className="rounded-xl bg-[#EEF6F3] border border-[#C6E0D6] px-4 py-2 flex items-center justify-between gap-4 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-[#1B6B58] shrink-0" aria-hidden="true" />
            <p className="font-display text-base font-medium text-[#124A3D] truncate">
              {state.lastCupTakenMessage}
            </p>
          </div>
          {anyLowInActiveGroup && (
            <button
              type="button"
              onClick={onOpenInventory}
              className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#E5C17B] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Open Refill Page
            </button>
          )}
        </section>
      )}

      {isOpticalMismatch && (
        <section
          role="alert"
          className="rounded-xl bg-[#FDF9F0] border border-[#E5C17B] px-4 py-2 flex items-center justify-between gap-4 shrink-0"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#B45309] shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-[#78350F] truncate">
              Gentle Optical Check Needed — Cup held safely so nothing is missed or doubled.
            </p>
          </div>
          <button
            type="button"
            onClick={onResolveMismatch}
            className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-xl whitespace-nowrap shrink-0"
          >
            Reset Optical Sensor
          </button>
        </section>
      )}

      {/* Main 2-Column Countertop Layout — locked to remaining viewport height */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Dominant Focal Anchor: Dynamic Active Medication & Cup Card (8 cols) */}
        <section
          key={activeBucket}
          aria-label="Selected time-period medication cup"
          data-testid="time-period-cup-card"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#E3E0D7] p-4 flex flex-col justify-between gap-2.5 min-h-0 transition-all duration-200"
        >
          {/* Active Medication Title + Clinical Badges Row */}
          <div className="flex items-start justify-between gap-3 pb-2 border-b border-[#ECEAE2] shrink-0">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2
                  data-testid="active-bucket-med-title"
                  className="font-display text-2xl font-semibold text-[#192321] leading-tight"
                >
                  {displayMedName}{' '}
                  {!displayMedName.includes(displayMedDose) && (
                    <span className="text-[#1B6B58] font-mono text-xl">{displayMedDose}</span>
                  )}
                </h2>
                <span className="text-xs font-mono font-semibold text-[#52605C]">
                  · {bucket.emoji} {bucket.label}
                </span>
              </div>

              {/* Dynamic Localized Badges */}
              <div
                data-testid="active-med-badges"
                className="flex flex-wrap items-center gap-1.5"
              >
                {displayBadges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#EEF6F3] border border-[#C6E0D6] text-[11px] font-semibold text-[#145344]"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-lg ${
                  isMorningActive
                    ? 'bg-[#EEF6F3] text-[#145344]'
                    : 'bg-[#F2F0E8] text-[#52605C]'
                }`}
              >
                {bucket.statusBadge}
              </span>
            </div>
          </div>

          {/* Grid View of Medications in This Cup (Scrollable inside static card) */}
          {isMorningActive ? (
            <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between shrink-0">
                <h3 className="text-xs font-semibold text-[#52605C]">
                  {copy.dosing.medsInCupHeading(bucket.timeLabel)}
                </h3>
                <span className="text-xs font-mono text-[#6A7672] tabular-nums">
                  {morningGroup.meds.length} meds in 1 cup
                </span>
              </div>

              <div
                data-testid="cup-medications-list"
                className="flex-1 min-h-0 overflow-y-auto pr-0.5 grid grid-cols-3 gap-2.5 content-start"
              >
                {morningGroup.meds.map((med) => {
                  const isFocused = focusedMed ? med.id === focusedMed.id : false;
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
                      className={`w-full text-left rounded-xl p-2.5 border transition-colors flex flex-col justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                        isFocused
                          ? 'bg-[#EEF6F3] border-2 border-[#1B6B58]'
                          : 'bg-[#FAF9F5] border-[#E3E0D7] hover:bg-white hover:border-[#CFCAC0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <div className="flex items-center gap-1.5">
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

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#192321] leading-snug truncate">
                          {med.name}
                        </p>
                        <div className="flex items-center gap-1 text-[11px]">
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

                      <div className="pt-1 border-t border-[#DCD8CD]/75 flex items-center justify-between gap-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#3E4946] truncate">
                          <Utensils
                            className="w-3 h-3 text-[#1B6B58] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{med.foodRule}</span>
                        </span>
                        <span className={`font-semibold shrink-0 ${riskTextColor}`}>
                          {copy.dosing.skipRiskLevelLabels[med.skipRiskLevel]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Single-Cup Upcoming Time Bucket Preview Card (Afternoon / Evening / Bedtime) */
            <div
              data-testid="upcoming-bucket-preview"
              className="flex-1 min-h-0 flex flex-col justify-center"
            >
              <div className="rounded-xl bg-[#FAF9F5] border border-[#E3E0D7] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <MedicationTypeAvatar
                    name={bucket.medicationName}
                    drugType={activeBucket === 'BEDTIME' ? 'OTC' : 'RX'}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-mono font-semibold text-[#1B6B58]">
                      {bucket.emoji} {bucket.label} · Single-Cup Scheduled Slot
                    </p>
                    <p className="text-lg font-semibold text-[#192321] truncate">
                      {bucket.medicationName}{' '}
                      {!bucket.medicationName.includes(bucket.dose) && (
                        <span className="font-mono text-[#1B6B58]">{bucket.dose}</span>
                      )}
                    </p>
                    <p className="text-xs text-[#52605C]">
                      {bucket.badges.join(' · ')}
                    </p>
                  </div>
                </div>
                {matchedGroup?.meds[0] && (
                  <div className="shrink-0 flex items-center gap-3">
                    <PillVisual
                      visual={matchedGroup.meds[0].pillVisual}
                      name={matchedGroup.meds[0].name}
                      compact
                    />
                    <div className="text-right">
                      <p className="font-mono text-sm font-semibold text-[#192321] tabular-nums">
                        {matchedGroup.meds[0].dosesLeft} left
                      </p>
                      <p className="text-[11px] text-[#52605C]">In Hopper</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Focused Medication Clinical Detail: Why Take It + Skip-Risk Meter */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-[#F8F7F3] border border-[#E6E3DA] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#192321]">
                <Info className="w-3.5 h-3.5 text-[#1B6B58]" aria-hidden="true" />
                <span>{copy.dosing.whyTakeHeading(displayMedName)}</span>
              </div>
              <p
                data-testid="active-med-why-take"
                className="text-xs leading-relaxed text-[#25322F]"
              >
                {displayWhyTakeIt}
              </p>
            </div>

            <div className={`rounded-xl border p-3 space-y-1.5 ${skipStyle.panelBg}`}>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${skipStyle.textColor}`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span data-testid="active-med-skip-level">
                    {copy.dosing.skipRiskHeading}: {copy.dosing.skipRiskLevelLabels[displaySkipLevel]}
                  </span>
                </div>
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="meter"
                aria-label={`${displayMedName} skip risk level ${displaySkipLevel}`}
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

              <p
                data-testid="active-med-skip-explanation"
                className="text-xs leading-snug text-[#25322F]"
              >
                {displaySkipExplanation}
              </p>
            </div>
          </div>

          {/* Primary Giant Touch Action Area */}
          <div className="space-y-1.5 shrink-0">
            {isCupReadyThis ? (
              <div className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-3 space-y-2">
                <div className="flex items-center gap-2 text-[#124A3D]">
                  <CupSoda className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-semibold truncate">
                    Optical sensor verified {cupMedsList.length} in your 8:00 AM cup ({cupMedsNames}
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLiftCup}
                  className="w-full min-h-[54px] px-6 py-2.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] active:scale-[0.99] text-white text-lg font-semibold tracking-tight transition-all"
                >
                  {copy.dosing.liftCup}
                </button>
              </div>
            ) : isAwaitingConfirmThis ? (
              <div
                data-testid="tray-empty-confirm-card"
                className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-3 space-y-2"
              >
                <div className="flex items-center gap-2 text-[#124A3D]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-semibold truncate">
                    Cup tray is empty — tap once you&apos;ve taken: {cupMedsNames}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmTaken}
                  className="w-full min-h-[54px] px-6 py-2.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] active:scale-[0.99] text-white text-lg font-semibold tracking-tight transition-all"
                >
                  {copy.dosing.confirmTaken}
                </button>
              </div>
            ) : isMorningActive && morningGroup.status === 'TAKEN' ? (
              <div className="rounded-xl bg-[#F6F5F0] border border-[#E3E0D7] px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-[#1B6B58]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-semibold">{copy.dosing.allTakenStatus}</span>
                </div>
                <span className="text-xs font-medium text-[#52605C]">All set for 8:00 AM</span>
              </div>
            ) : isMorningActive ? (
              <>
                <button
                  type="button"
                  data-testid="primary-dispense-cta"
                  onClick={() => onDispenseTimePeriod(480)}
                  disabled={
                    isDispensingThis ||
                    isAnotherCupInTray ||
                    isAnotherAwaitingConfirm ||
                    morningGroup.dispensableMeds.length === 0 ||
                    isOpticalMismatch
                  }
                  className="w-full min-h-[56px] px-6 py-3 rounded-xl bg-[#1B6B58] hover:bg-[#155747] disabled:opacity-45 disabled:cursor-not-allowed active:scale-[0.99] text-white text-lg font-semibold tracking-tight transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B58]"
                >
                  {isDispensingThis ? copy.dosing.dispensingNow : bucket.ctaLabel}
                </button>

                {morningGroup.status === 'DUE_NOW' && !isDispensingThis && (
                  <div>
                    {confirmSkipMinutes === 480 ? (
                      <div className="rounded-xl bg-[#FDF9F0] border border-[#E5C17B] px-3.5 py-2 flex items-center justify-between gap-3">
                        <p className="text-xs text-[#78350F]">
                          Marking this 8:00 AM cup missed will notify {state.caregiverName}.
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmSkipMinutes(null)}
                            className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#192321] bg-white border border-[#D4D0C5] rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onMarkTimePeriodMissed(480);
                              setConfirmSkipMinutes(null);
                            }}
                            className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#B45309] hover:bg-[#92400E] rounded-lg"
                          >
                            Confirm Missed
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-[#52605C]">
                        <span>
                          All {morningGroup.dispensableMeds.length} morning medications dispense
                          together and are optically verified.
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmSkipMinutes(480)}
                          className="min-h-[30px] px-2 text-xs font-medium text-[#52605C] hover:text-[#192321] underline underline-offset-4 whitespace-nowrap shrink-0"
                        >
                          Skip this cup
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <button
                type="button"
                data-testid="primary-dispense-cta"
                disabled
                className="w-full min-h-[56px] px-6 py-3 rounded-xl bg-[#EAE7DE] border border-[#D4D0C5] text-[#52605C] text-base font-semibold tracking-tight inline-flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{bucket.ctaLabel}</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Today's Cups + Localized PRN Care Coach Card + Refill Alert (4 cols) */}
        <aside
          aria-label="Today's scheduled time periods and PRN status"
          className="lg:col-span-4 flex flex-col gap-2.5 min-h-0"
        >
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#E3E0D7] p-3.5 flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-[#ECEAE2] shrink-0">
              <h2 className="font-display text-lg font-semibold text-[#192321]">
                {copy.dosing.todaysCupsTitle}
              </h2>
              <span className="text-xs font-medium text-[#52605C] tabular-nums">
                {timeGroups.filter((g) => g.status === 'TAKEN').length}/{timeGroups.length} taken
              </span>
            </div>

            <div className="divide-y divide-[#ECEAE2] flex-1 min-h-0 overflow-y-auto flex flex-col justify-start gap-0.5 pt-1">
              {timeGroups.map((group) => {
                const isSelected =
                  (activeBucket === 'MORNING' && group.scheduledMinutes === 480) ||
                  (activeBucket === 'AFTERNOON' && group.scheduledMinutes === 720) ||
                  (activeBucket === 'EVENING' && group.scheduledMinutes === 1200);
                return (
                  <button
                    key={group.scheduledMinutes}
                    type="button"
                    onClick={() => {
                      if (group.scheduledMinutes === 480) setActiveBucket('MORNING');
                      else if (group.scheduledMinutes === 720) setActiveBucket('AFTERNOON');
                      else if (group.scheduledMinutes === 1200) setActiveBucket('EVENING');
                      onSelectMed(group.meds[0].id);
                    }}
                    className={`w-full text-left py-2 px-2.5 rounded-xl transition-colors flex items-start justify-between gap-2 focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                      isSelected ? 'bg-[#EEF6F3]' : 'hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-[#52605C] font-mono tabular-nums">
                        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="font-semibold text-[#192321]">{group.timeLabel}</span>
                        <span>
                          · {group.meds.length} {group.meds.length === 1 ? 'med' : 'meds'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {group.meds.map((m) => (
                          <MedicationTypeAvatar
                            key={m.id}
                            name={m.name}
                            drugType={m.drugType}
                            size="xs"
                          />
                        ))}
                        <span className="text-xs font-semibold text-[#192321] truncate">
                          {group.meds.map((m) => m.name.replace(' (Low-Dose)', '')).join(', ')}
                        </span>
                      </div>
                    </div>

                    <span className="text-[11px] font-semibold text-[#52605C] shrink-0 pt-0.5">
                      {group.status === 'TAKEN'
                        ? 'Taken'
                        : group.status === 'DUE_NOW'
                          ? 'Due Now'
                          : group.status === 'CUP_READY'
                            ? 'In Tray'
                            : 'Later'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Localized PRN As-Needed Relief Card (opens Care Coach Modal on tap!) */}
          <button
            type="button"
            data-testid="dosing-prn-quick-card"
            onClick={onOpenCareCoach}
            className="w-full text-left rounded-2xl bg-[#161B22] hover:bg-[#1E2530] border border-[#D29922] p-3.5 space-y-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#D29922]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F0F6FC] leading-snug">
                {copy.dosing.prnQuickCardTitle}
              </span>
              <Lock className="w-3.5 h-3.5 text-[#D29922] shrink-0" aria-hidden="true" />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#D29922] font-mono tabular-nums">
                {copy.dosing.prnQuickCardCountdown}
              </span>
              <span className="text-[11px] font-medium text-[#8B949E] underline underline-offset-2">
                {copy.dosing.prnQuickCardHint}
              </span>
            </div>
          </button>

          {medsNeedingRefill.length > 0 && (
            <section
              aria-label="Refill reminder under 7 doses"
              className="rounded-2xl bg-[#FDF9F0] border border-[#E5C17B] p-3 flex items-center justify-between gap-2.5 shrink-0"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#92400E] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
                  Refill Soon (&lt;{REFILL_REMINDER_THRESHOLD})
                </p>
                <p className="text-[11px] text-[#78350F] font-medium truncate">
                  {medsNeedingRefill.map((m) => `${m.name} (${m.dosesLeft})`).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInventory}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                Refill Page
              </button>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
