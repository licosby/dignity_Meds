import { CheckCircle2, CupSoda, HeartHandshake, Info, Lock, ShieldCheck } from 'lucide-react';
import { evaluatePrnLockout, formatMinutesToTime } from '../engine/hmiEngine';
import { getLocalizedCopy } from '../engine/i18n';
import { getMedicationVisualIdentity } from '../engine/medicationVisuals';
import { HmiState } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface PrnViewProps {
  state: HmiState;
  onSelectPrn: (prnId: string) => void;
  onDispensePrn: (prnId: string) => void;
  onLiftCup: () => void;
  onConfirmTaken: () => void;
  onToggleComfortReminder: (reminderId: string) => void;
  onOpenCareCoach: () => void;
}

export function PrnView({
  state,
  onSelectPrn,
  onDispensePrn,
  onLiftCup,
  onConfirmTaken,
  onToggleComfortReminder,
  onOpenCareCoach,
}: PrnViewProps) {
  const copy = getLocalizedCopy(state.language);
  const selectedPrn =
    state.prnMeds.find((m) => m.id === state.selectedPrnMedId) ?? state.prnMeds[0];
  const selectedVisual = getMedicationVisualIdentity({
    name: selectedPrn.name,
    drugType: selectedPrn.drugType,
  });
  const evaluation = evaluatePrnLockout(selectedPrn, state.stationMinutes);
  const currentTime = formatMinutesToTime(state.stationMinutes);

  const isCupReadyThis = state.cupMedType === 'PRN' && state.cupMedId === selectedPrn.id;
  const isAwaitingConfirmThis =
    state.awaitingTakeConfirmMedType === 'PRN' &&
    state.awaitingTakeConfirmMedId === selectedPrn.id;
  const isAnotherCupInTray =
    state.hardware.tray_weight_sensor === 'CUP_PRESENT' && !isCupReadyThis;
  const isAnotherAwaitingConfirm =
    Boolean(state.awaitingTakeConfirmMedId) && !isAwaitingConfirmThis;

  return (
    <div
      data-testid="prn-static-page"
      className="h-full px-6 lg:px-8 py-4 flex flex-col gap-4 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="font-display text-2xl lg:text-[30px] leading-tight font-bold text-[#0A2540]">
            As-Needed (PRN) Relief
          </h1>
          <p className="text-sm text-[#475569]">
            Gentle spacing protection so every discretionary dose stays kind to your stomach and
            liver
          </p>
        </div>
        <div className="font-mono text-2xl font-bold text-[#0A2540] tabular-nums">
          {currentTime}
        </div>
      </div>

      {state.lastCupTakenMessage && (
        <section
          aria-live="polite"
          className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] px-5 py-2.5 flex items-center gap-3 shrink-0 shadow-xs"
        >
          <CheckCircle2 className="w-6 h-6 text-[#0E8345] shrink-0" aria-hidden="true" />
          <p className="font-display text-lg font-semibold text-[#065F46] truncate">
            {state.lastCupTakenMessage}
          </p>
        </section>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* PRN Medication Selector Shelf (4 cols) */}
        <section
          aria-label="As-needed medications"
          className="lg:col-span-4 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-5 flex flex-col gap-3 min-h-0"
        >
          <h2 className="font-display text-xl font-bold text-[#0F172A] pb-2 border-b border-[#E2E8F0] shrink-0">
            Your As-Needed Shelf
          </h2>
          <div className="divide-y divide-[#E2E8F0] flex-1 flex flex-col justify-start">
            {state.prnMeds.map((med) => {
              const medEval = evaluatePrnLockout(med, state.stationMinutes);
              const isSelected = med.id === selectedPrn.id;

              return (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => onSelectPrn(med.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-xl transition-colors flex items-center justify-between gap-3 min-h-[72px] focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                    isSelected
                      ? 'bg-[#EBF4FF] border border-[#C2DCFF]'
                      : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MedicationTypeAvatar
                      name={med.name}
                      drugType={med.drugType}
                      size="md"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-base font-bold truncate ${
                          isSelected ? 'text-[#0A2540]' : 'text-[#0F172A]'
                        }`}
                      >
                        {med.name} {med.dose}
                      </p>
                      <p className="text-xs text-[#475569] truncate mt-0.5">{med.purpose}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        medEval.isLocked ? 'text-[#D97706]' : 'text-[#0E8345]'
                      }`}
                    >
                      {medEval.isLocked ? `Wait ${medEval.cooldownLabel}` : 'Available'}
                    </span>
                    <p className="text-[11px] text-[#64748B] mt-0.5">Every {med.intervalHours}h</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active PRN Safety Guard Detail Panel (8 cols) */}
        <section
          aria-label="Selected PRN medication safety details"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#D8E2EC] shadow-md p-6 flex flex-col justify-between gap-4 min-h-0"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MedicationTypeAvatar
                name={selectedPrn.name}
                drugType={selectedPrn.drugType}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#475569]">
                  {selectedVisual.label} · {selectedPrn.drugType} · Safe spacing: every{' '}
                  {selectedPrn.intervalHours} hours
                </p>
                <h2 className="font-display text-2xl lg:text-3xl font-bold text-[#0F172A] mt-0.5 leading-tight">
                  {selectedPrn.id === 'ibuprofen-200' ? (
                    copy.dosing.prnQuickCardTitle
                  ) : (
                    <>
                      {selectedPrn.name}{' '}
                      <span className="text-[#0052CC] font-semibold">{selectedPrn.dose}</span>
                    </>
                  )}
                </h2>
                <p className="text-sm text-[#475569] mt-0.5">
                  Last taken:{' '}
                  <span className="font-semibold text-[#0F172A]">{evaluation.lastTakenLabel}</span> ·{' '}
                  <span className="tabular-nums font-semibold text-[#0F172A]">{selectedPrn.dosesLeft}</span> doses in station
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {evaluation.isLocked ? (
                <button
                  type="button"
                  data-testid="prn-hopper-locked-badge"
                  onClick={onOpenCareCoach}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#F59E0B] text-sm font-bold text-[#92400E] transition-colors cursor-pointer shadow-xs"
                >
                  <Lock className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <span>Hopper Locked</span>
                  <Info className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] text-sm font-bold text-[#0E8345]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Safe Window Open</span>
                </div>
              )}
            </div>
          </div>

          {/* Safety Guard Cooldown Notice OR Available Notice */}
          {evaluation.isLocked ? (
            <button
              type="button"
              data-testid="prn-interval-guard-banner"
              onClick={onOpenCareCoach}
              className="w-full text-left rounded-xl bg-[#FEF3C7]/85 hover:bg-[#FEF3C7] border border-[#F59E0B] p-4 flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div>
                <h3 className="text-xs font-bold text-[#92400E] flex items-center gap-1.5">
                  <span>Dosing Interval Protection</span>
                  <span className="underline underline-offset-2 font-semibold text-[#0052CC]">
                    · {copy.dosing.prnQuickCardHint}
                  </span>
                </h3>
                <p className="text-base leading-relaxed text-[#78350F] mt-1">
                  {selectedPrn.id === 'ibuprofen-200'
                    ? copy.careCoach.ibuprofenReason
                    : evaluation.explanation}
                </p>
              </div>
              <div className="text-right shrink-0 pl-4 border-l border-[#F59E0B]/60">
                <span className="text-xs font-semibold text-[#78350F] block">Next Safe Dose</span>
                <span className="font-mono text-lg font-bold text-[#92400E] tabular-nums whitespace-nowrap">
                  {selectedPrn.id === 'ibuprofen-200'
                    ? copy.dosing.prnQuickCardCountdown
                    : evaluation.cooldownLabel}
                </span>
              </div>
            </button>
          ) : (
            <div className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] p-4">
              <p className="text-base leading-relaxed text-[#065F46]">
                {evaluation.explanation}
              </p>
            </div>
          )}

          {/* Giant Touch Dispense CTA */}
          {isCupReadyThis ? (
            <div className="rounded-xl bg-[#EBF4FF] border border-[#93C5FD] p-4 space-y-3">
              <div className="flex items-center gap-2.5 text-[#0A2540]">
                <CupSoda className="w-5 h-5 text-[#0052CC] shrink-0" aria-hidden="true" />
                <p className="text-base font-semibold">
                  {selectedPrn.name} {selectedPrn.dose} cup verified in the tray.
                </p>
              </div>
              <button
                type="button"
                onClick={onLiftCup}
                className="btn-clinical-primary w-full min-h-[64px] px-6 py-3.5 rounded-xl text-xl font-bold"
              >
                Lift {selectedPrn.name} Cup from Tray
              </button>
            </div>
          ) : isAwaitingConfirmThis ? (
            <div className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] p-4 space-y-3">
              <div className="flex items-center gap-2.5 text-[#065F46]">
                <CheckCircle2 className="w-5 h-5 text-[#0E8345] shrink-0" aria-hidden="true" />
                <p className="text-base font-semibold">
                  Tray is empty — tap below once you&apos;ve taken {selectedPrn.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={onConfirmTaken}
                className="w-full min-h-[64px] px-6 py-3.5 rounded-xl bg-[#0E8345] hover:bg-[#0A6C38] text-white text-xl font-bold transition-all shadow-sm"
              >
                Hey, I took those
              </button>
            </div>
          ) : evaluation.isLocked ? (
            <button
              type="button"
              data-testid="prn-request-locked-btn"
              onClick={onOpenCareCoach}
              className="w-full min-h-[66px] px-6 py-4 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border-2 border-[#D97706] text-[#0A2540] text-lg font-bold inline-flex items-center justify-center gap-3 transition-colors cursor-pointer shadow-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D97706]"
            >
              <Lock className="w-5 h-5 text-[#D97706] shrink-0" aria-hidden="true" />
              <span>
                Request PRN Dose — {selectedPrn.name} {selectedPrn.dose} (Safe Guard Active · Tap
                for Care Coach)
              </span>
            </button>
          ) : (
            <button
              type="button"
              data-testid="prn-dispense-btn"
              disabled={
                isAnotherCupInTray ||
                isAnotherAwaitingConfirm ||
                selectedPrn.dosesLeft === 0
              }
              onClick={() => onDispensePrn(selectedPrn.id)}
              className="btn-clinical-primary w-full min-h-[66px] px-6 py-4 rounded-xl text-xl font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]"
            >
              Dispense {selectedPrn.name} {selectedPrn.dose} Now
            </button>
          )}

          {/* Non-Pharmacological Comfort Tips */}
          <div className="pt-3 border-t border-[#E2E8F0] space-y-3">
            <div className="flex items-start gap-2.5">
              <HeartHandshake className="w-5 h-5 text-[#0052CC] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Gentle Comfort Ideas While You Rest
                </h3>
                <p className="text-sm text-[#475569] mt-0.5">{selectedPrn.comfortTip}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {state.comfortReminders.map((rem) => (
                <button
                  key={rem.id}
                  type="button"
                  onClick={() => onToggleComfortReminder(rem.id)}
                  aria-pressed={rem.active}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-semibold border transition-colors ${
                    rem.active
                      ? 'bg-[#EBF4FF] border-[#0052CC] text-[#004085]'
                      : 'bg-[#F0F4F8] border-[#D8E2EC] text-[#334155] hover:bg-[#E2EBF4]'
                  }`}
                >
                  {rem.active ? `Active: ${rem.label}` : rem.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
