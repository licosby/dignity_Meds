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
      activeColor: 'bg-[#DC2626]',
      textColor: 'text-[#991B1B]',
      panelBg: 'bg-[#FEE2E2]/70 border-[#FCA5A5]',
    };
  }
  if (level === 'MODERATE') {
    return {
      segments: 2,
      activeColor: 'bg-[#D97706]',
      textColor: 'text-[#92400E]',
      panelBg: 'bg-[#FEF3C7]/75 border-[#FCD34D]',
    };
  }
  return {
    segments: 1,
    activeColor: 'bg-[#0E8345]',
    textColor: 'text-[#0E8345]',
    panelBg: 'bg-[#E8F5E9] border-[#A7F3D0]',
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
      {/* Compact Clinical Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-3.5 min-w-0">
          <h1
            data-testid="dosing-greeting"
            className="font-display text-2xl lg:text-[26px] leading-none font-bold text-[#0A2540] whitespace-nowrap"
          >
            {greeting}
          </h1>
          <p className="text-xs lg:text-sm text-[#475569] truncate">{copy.dosing.subtitle}</p>
        </div>

        <div className="font-mono text-2xl font-bold text-[#0A2540] tabular-nums shrink-0">
          {currentTime}
        </div>
      </div>

      {/* Polypharmacy Daily Schedule Scrubber */}
      <DailyScheduleScrubber
        language={state.language}
        activeBucket={activeBucket}
        onSelectBucket={handleSelectTimelineBucket}
      />

      {/* Clinical Confirmation or Optical Mismatch Strip */}
      {state.lastCupTakenMessage && (
        <section
          aria-live="polite"
          className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] px-4 py-2 flex items-center justify-between gap-4 shrink-0 shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-[#0E8345] shrink-0" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-[#065F46] truncate">
              {state.lastCupTakenMessage}
            </p>
          </div>
          {anyLowInActiveGroup && (
            <button
              type="button"
              onClick={onOpenInventory}
              className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-[#92400E] bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              Open Refill Page
            </button>
          )}
        </section>
      )}

      {isOpticalMismatch && (
        <section
          role="alert"
          className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-2 flex items-center justify-between gap-4 shrink-0 shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold text-[#78350F] truncate">
              Gentle Optical Check Needed — Cup held safely so nothing is missed or doubled.
            </p>
          </div>
          <button
            type="button"
            onClick={onResolveMismatch}
            className="min-h-[36px] px-3.5 py-1 text-xs font-semibold text-white bg-[#D97706] hover:bg-[#B45309] rounded-xl whitespace-nowrap shrink-0"
          >
            Reset Optical Sensor
          </button>
        </section>
      )}

      {/* Main 2-Column Countertop Layout */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Dominant Focal Anchor: Dynamic Active Medication & Cup Card (8 cols) */}
        <section
          key={activeBucket}
          aria-label="Selected time-period medication cup"
          data-testid="time-period-cup-card"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E2EC] shadow-md p-4 flex flex-col justify-between gap-2.5 min-h-0 transition-all duration-200"
        >
          {/* Active Medication Title + Ice-Blue Clinical Badges Row */}
          <div className="flex items-start justify-between gap-3 pb-2 border-b border-[#E2E8F0] shrink-0">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <h2
                  data-testid="active-bucket-med-title"
                  className="font-display text-2xl font-bold text-[#0F172A] leading-tight"
                >
                  {displayMedName}{' '}
                  {!displayMedName.includes(displayMedDose) && (
                    <span className="text-[#0052CC] font-mono text-xl">{displayMedDose}</span>
                  )}
                </h2>
                <span className="text-xs font-mono font-semibold text-[#475569]">
                  · {bucket.emoji} {bucket.label}
                </span>
              </div>

              {/* Dynamic Localized Ice-Blue Badges */}
              <div
                data-testid="active-med-badges"
                className="flex flex-wrap items-center gap-1.5"
              >
                {displayBadges.map((badge) => (
                  <span
                    key={badge}
                    className="badge-clinical-ice inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-semibold"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>

            <div className="shrink-0 text-right">
              <span
                className={`inline-block text-xs font-bold px-2.5 py-1 rounded-lg border ${
                  isMorningActive
                    ? 'bg-[#EBF4FF] text-[#0052CC] border-[#C2DCFF]'
                    : 'bg-[#F0F4F8] text-[#475569] border-[#D8E2EC]'
                }`}
              >
                {bucket.statusBadge}
              </span>
            </div>
          </div>

          {/* Grid View of Medications in This Cup */}
          {isMorningActive ? (
            <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
              <div className="flex items-center justify-between shrink-0">
                <h3 className="text-xs font-semibold text-[#475569]">
                  {copy.dosing.medsInCupHeading(bucket.timeLabel)}
                </h3>
                <span className="text-xs font-mono text-[#64748B] tabular-nums">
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
                      ? 'text-[#DC2626]'
                      : med.skipRiskLevel === 'MODERATE'
                        ? 'text-[#D97706]'
                        : 'text-[#0E8345]';

                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => onSelectMed(med.id)}
                      aria-pressed={isFocused}
                      className={`w-full text-left rounded-xl p-2.5 border transition-all flex flex-col justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                        isFocused
                          ? 'bg-[#EBF4FF] border-2 border-[#0052CC] shadow-xs'
                          : 'bg-[#F8FAFC] border-[#D8E2EC] hover:bg-white hover:border-[#94B8E0]'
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
                          <p className="font-mono text-xs font-bold text-[#0F172A] tabular-nums">
                            {med.dosesLeft} left
                          </p>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                            {med.drugType}
                          </p>
                        </div>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0F172A] leading-snug truncate">
                          {med.name}
                        </p>
                        <div className="flex items-center gap-1 text-[11px]">
                          <span className="text-[#0052CC] font-mono font-semibold shrink-0">
                            {med.dose}
                          </span>
                          <span aria-hidden="true" className="text-[#94A3B8]">
                            ·
                          </span>
                          <span className="font-medium text-[#475569] truncate">
                            {visual.label}
                          </span>
                        </div>
                      </div>

                      <div className="pt-1 border-t border-[#D8E2EC] flex items-center justify-between gap-1 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#334155] truncate">
                          <Utensils
                            className="w-3 h-3 text-[#0052CC] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{med.foodRule}</span>
                        </span>
                        <span className={`font-bold shrink-0 ${riskTextColor}`}>
                          {copy.dosing.skipRiskLevelLabels[med.skipRiskLevel]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Single-Cup Upcoming Time Bucket Preview Card */
            <div
              data-testid="upcoming-bucket-preview"
              className="flex-1 min-h-0 flex flex-col justify-center"
            >
              <div className="rounded-xl bg-[#F8FAFC] border border-[#D8E2EC] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <MedicationTypeAvatar
                    name={bucket.medicationName}
                    drugType={activeBucket === 'BEDTIME' ? 'OTC' : 'RX'}
                    size="lg"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-mono font-semibold text-[#0052CC]">
                      {bucket.emoji} {bucket.label} · Single-Cup Scheduled Slot
                    </p>
                    <p className="text-lg font-bold text-[#0F172A] truncate">
                      {bucket.medicationName}{' '}
                      {!bucket.medicationName.includes(bucket.dose) && (
                        <span className="font-mono text-[#0052CC]">{bucket.dose}</span>
                      )}
                    </p>
                    <p className="text-xs text-[#475569]">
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
                      <p className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        {matchedGroup.meds[0].dosesLeft} left
                      </p>
                      <p className="text-[11px] text-[#475569]">In Hopper</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Focused Medication Clinical Detail: Why Take It + Skip-Risk Meter */}
          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="rounded-xl bg-[#F0F4F8] border border-[#D8E2EC] p-3 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                <Info className="w-3.5 h-3.5 text-[#0052CC]" aria-hidden="true" />
                <span>{copy.dosing.whyTakeHeading(displayMedName)}</span>
              </div>
              <p
                data-testid="active-med-why-take"
                className="text-xs leading-relaxed text-[#334155]"
              >
                {displayWhyTakeIt}
              </p>
            </div>

            <div className={`rounded-xl border p-3 space-y-1.5 ${skipStyle.panelBg}`}>
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex items-center gap-1.5 text-xs font-bold ${skipStyle.textColor}`}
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
                      step <= skipStyle.segments ? skipStyle.activeColor : 'bg-slate-900/10'
                    }`}
                  />
                ))}
              </div>

              <p
                data-testid="active-med-skip-explanation"
                className="text-xs leading-snug text-[#334155]"
              >
                {displaySkipExplanation}
              </p>
            </div>
          </div>

          {/* Primary Giant Touch Action Area */}
          <div className="space-y-1.5 shrink-0">
            {isCupReadyThis ? (
              <div className="rounded-xl bg-[#EBF4FF] border border-[#93C5FD] p-3 space-y-2">
                <div className="flex items-center gap-2 text-[#0A2540]">
                  <CupSoda className="w-4 h-4 text-[#0052CC] shrink-0" aria-hidden="true" />
                  <p className="text-xs font-semibold truncate">
                    Optical sensor verified {cupMedsList.length} in your 8:00 AM cup ({cupMedsNames}
                    ).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onLiftCup}
                  className="btn-clinical-primary w-full min-h-[54px] px-6 py-2.5 rounded-xl text-lg font-bold tracking-tight"
                >
                  {copy.dosing.liftCup}
                </button>
              </div>
            ) : isAwaitingConfirmThis ? (
              <div
                data-testid="tray-empty-confirm-card"
                className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] p-3 space-y-2"
              >
                <div className="flex items-center gap-2 text-[#065F46]">
                  <CheckCircle2 className="w-4 h-4 text-[#0E8345] shrink-0" aria-hidden="true" />
                  <p className="text-xs font-semibold truncate">
                    Cup tray is empty — tap once you&apos;ve taken: {cupMedsNames}.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConfirmTaken}
                  className="w-full min-h-[54px] px-6 py-2.5 rounded-xl bg-[#0E8345] hover:bg-[#0A6C38] active:scale-[0.99] text-white text-lg font-bold tracking-tight transition-all shadow-sm"
                >
                  {copy.dosing.confirmTaken}
                </button>
              </div>
            ) : isMorningActive && morningGroup.status === 'TAKEN' ? (
              <div className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] px-5 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-[#0E8345]">
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="text-sm font-bold">{copy.dosing.allTakenStatus}</span>
                </div>
                <span className="text-xs font-semibold text-[#065F46]">All set for 8:00 AM</span>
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
                  className="btn-clinical-primary w-full min-h-[56px] px-6 py-3 rounded-xl text-lg font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]"
                >
                  {isDispensingThis ? copy.dosing.dispensingNow : bucket.ctaLabel}
                </button>

                {morningGroup.status === 'DUE_NOW' && !isDispensingThis && (
                  <div>
                    {confirmSkipMinutes === 480 ? (
                      <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-2 flex items-center justify-between gap-3">
                        <p className="text-xs font-medium text-[#78350F]">
                          Marking this 8:00 AM cup missed will notify {state.caregiverName}.
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmSkipMinutes(null)}
                            className="min-h-[34px] px-3 py-1 text-xs font-semibold text-[#0F172A] bg-white border border-[#D8E2EC] rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onMarkTimePeriodMissed(480);
                              setConfirmSkipMinutes(null);
                            }}
                            className="min-h-[34px] px-3 py-1 text-xs font-semibold text-white bg-[#D97706] hover:bg-[#B45309] rounded-lg"
                          >
                            Confirm Missed
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-[#475569]">
                        <span>
                          All {morningGroup.dispensableMeds.length} morning medications dispense
                          together and are optically verified.
                        </span>
                        <button
                          type="button"
                          onClick={() => setConfirmSkipMinutes(480)}
                          className="min-h-[30px] px-2 text-xs font-semibold text-[#475569] hover:text-[#0A2540] underline underline-offset-4 whitespace-nowrap shrink-0"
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
                className="w-full min-h-[56px] px-6 py-3 rounded-xl bg-[#F0F4F8] border border-[#CBD5E1] text-[#64748B] text-base font-semibold tracking-tight inline-flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{bucket.ctaLabel}</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Column: Today's Cups + Localized Clinical PRN Card + Refill Alert (4 cols) */}
        <aside
          aria-label="Today's scheduled time periods and PRN status"
          className="lg:col-span-4 flex flex-col gap-2.5 min-h-0"
        >
          <div className="flex-1 min-h-0 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col">
            <div className="flex items-center justify-between pb-2 border-b border-[#E2E8F0] shrink-0">
              <h2 className="font-display text-lg font-bold text-[#0F172A]">
                {copy.dosing.todaysCupsTitle}
              </h2>
              <span className="text-xs font-semibold text-[#475569] tabular-nums">
                {timeGroups.filter((g) => g.status === 'TAKEN').length}/{timeGroups.length} taken
              </span>
            </div>

            <div className="divide-y divide-[#E2E8F0] flex-1 min-h-0 overflow-y-auto flex flex-col justify-start gap-0.5 pt-1">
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
                    className={`w-full text-left py-2 px-2.5 rounded-xl transition-colors flex items-start justify-between gap-2 focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                      isSelected ? 'bg-[#EBF4FF] border border-[#C2DCFF]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-[#475569] font-mono tabular-nums">
                        <Clock
                          className={`w-3 h-3 shrink-0 ${isSelected ? 'text-[#0052CC]' : 'text-[#64748B]'}`}
                          aria-hidden="true"
                        />
                        <span className="font-bold text-[#0F172A]">{group.timeLabel}</span>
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
                        <span className="text-xs font-semibold text-[#0F172A] truncate">
                          {group.meds.map((m) => m.name.replace(' (Low-Dose)', '')).join(', ')}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-bold shrink-0 pt-0.5 ${
                        group.status === 'TAKEN'
                          ? 'text-[#0E8345]'
                          : group.status === 'DUE_NOW' || group.status === 'CUP_READY'
                            ? 'text-[#0052CC]'
                            : 'text-[#64748B]'
                      }`}
                    >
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

          {/* Localized Clinical PRN As-Needed Relief Card (opens Care Coach Modal on tap) */}
          <button
            type="button"
            data-testid="dosing-prn-quick-card"
            onClick={onOpenCareCoach}
            className="w-full text-left rounded-2xl bg-white hover:bg-[#FEF3C7]/45 border-2 border-[#D97706] shadow-sm p-3.5 space-y-1.5 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#D97706]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#0F172A] leading-snug">
                {copy.dosing.prnQuickCardTitle}
              </span>
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#FEF3C7] border border-[#F59E0B] shrink-0">
                <Lock className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#B45309] font-mono tabular-nums">
                {copy.dosing.prnQuickCardCountdown}
              </span>
              <span className="text-[11px] font-semibold text-[#0052CC] underline underline-offset-2">
                {copy.dosing.prnQuickCardHint}
              </span>
            </div>
          </button>

          {medsNeedingRefill.length > 0 && (
            <section
              aria-label="Refill reminder under 7 doses"
              className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] shadow-xs p-3 flex items-center justify-between gap-2.5 shrink-0"
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#92400E] flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" aria-hidden="true" />
                  Refill Soon (&lt;{REFILL_REMINDER_THRESHOLD})
                </p>
                <p className="text-[11px] text-[#78350F] font-semibold truncate">
                  {medsNeedingRefill.map((m) => `${m.name} (${m.dosesLeft})`).join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenInventory}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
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
