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
          <h1 className="font-display text-2xl lg:text-[30px] leading-tight font-semibold text-[#192321]">
            As-Needed (PRN) Relief
          </h1>
          <p className="text-sm text-[#52605C]">
            Gentle spacing protection so every discretionary dose stays kind to your stomach and
            liver
          </p>
        </div>
        <div className="font-mono text-2xl font-semibold text-[#192321] tabular-nums">
          {currentTime}
        </div>
      </div>

      {state.lastCupTakenMessage && (
        <section
          aria-live="polite"
          className="rounded-xl bg-[#EEF6F3] border border-[#C6E0D6] px-5 py-2.5 flex items-center gap-3 shrink-0"
        >
          <CheckCircle2 className="w-6 h-6 text-[#1B6B58] shrink-0" aria-hidden="true" />
          <p className="font-display text-lg font-medium text-[#124A3D] truncate">
            {state.lastCupTakenMessage}
          </p>
        </section>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* PRN Medication Selector Shelf (4 cols) */}
        <section
          aria-label="As-needed medications"
          className="lg:col-span-4 bg-white rounded-2xl border border-[#E3E0D7] p-5 flex flex-col gap-3 min-h-0"
        >
          <h2 className="font-display text-xl font-semibold text-[#192321] pb-2 border-b border-[#ECEAE2] shrink-0">
            Your As-Needed Shelf
          </h2>
          <div className="divide-y divide-[#ECEAE2] flex-1 flex flex-col justify-start">
            {state.prnMeds.map((med) => {
              const medEval = evaluatePrnLockout(med, state.stationMinutes);
              const isSelected = med.id === selectedPrn.id;

              return (
                <button
                  key={med.id}
                  type="button"
                  onClick={() => onSelectPrn(med.id)}
                  className={`w-full text-left py-3.5 px-3 rounded-xl transition-colors flex items-center justify-between gap-3 min-h-[72px] focus-visible:outline-2 focus-visible:outline-[#1B6B58] ${
                    isSelected ? 'bg-[#EEF6F3]' : 'hover:bg-[#FAF9F5]'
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
                        className={`text-base font-semibold truncate ${
                          isSelected ? 'text-[#124A3D]' : 'text-[#192321]'
                        }`}
                      >
                        {med.name} {med.dose}
                      </p>
                      <p className="text-xs text-[#52605C] truncate mt-0.5">{med.purpose}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs font-semibold tabular-nums ${
                        medEval.isLocked ? 'text-[#B45309]' : 'text-[#1B6B58]'
                      }`}
                    >
                      {medEval.isLocked ? `Wait ${medEval.cooldownLabel}` : 'Available'}
                    </span>
                    <p className="text-[11px] text-[#6A7672] mt-0.5">Every {med.intervalHours}h</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active PRN Safety Guard Detail Panel (8 cols) */}
        <section
          aria-label="Selected PRN medication safety details"
          className="lg:col-span-8 bg-white rounded-2xl border border-[#E3E0D7] p-6 flex flex-col justify-between gap-4 min-h-0"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <MedicationTypeAvatar
                name={selectedPrn.name}
                drugType={selectedPrn.drugType}
                size="lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#52605C]">
                  {selectedVisual.label} · {selectedPrn.drugType} · Safe spacing: every{' '}
                  {selectedPrn.intervalHours} hours
                </p>
                <h2 className="font-display text-2xl lg:text-3xl font-semibold text-[#192321] mt-0.5 leading-tight">
                  {selectedPrn.id === 'ibuprofen-200' ? (
                    copy.dosing.prnQuickCardTitle
                  ) : (
                    <>
                      {selectedPrn.name}{' '}
                      <span className="text-[#1B6B58] font-medium">{selectedPrn.dose}</span>
                    </>
                  )}
                </h2>
                <p className="text-sm text-[#52605C] mt-0.5">
                  Last taken:{' '}
                  <span className="font-medium text-[#192321]">{evaluation.lastTakenLabel}</span> ·{' '}
                  <span className="tabular-nums">{selectedPrn.dosesLeft}</span> doses in station
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {evaluation.isLocked ? (
                <button
                  type="button"
                  data-testid="prn-hopper-locked-badge"
                  onClick={onOpenCareCoach}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF9F0] hover:bg-[#FAEFD6] border border-[#D29922] text-sm font-semibold text-[#92400E] transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Hopper Locked</span>
                  <Info className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                </button>
              ) : (
                <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B58]">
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
              className="w-full text-left rounded-xl bg-[#FDF9F0] hover:bg-[#FAF1DB] border border-[#E8CFA0] p-4 flex items-center justify-between gap-4 transition-colors cursor-pointer"
            >
              <div>
                <h3 className="text-xs font-semibold text-[#92400E] flex items-center gap-1.5">
                  <span>Dosing Interval Protection</span>
                  <span className="underline underline-offset-2 font-medium">
                    · {copy.dosing.prnQuickCardHint}
                  </span>
                </h3>
                <p className="text-base leading-relaxed text-[#5C3A16] mt-1">
                  {selectedPrn.id === 'ibuprofen-200'
                    ? copy.careCoach.ibuprofenReason
                    : evaluation.explanation}
                </p>
              </div>
              <div className="text-right shrink-0 pl-4 border-l border-[#E8CFA0]">
                <span className="text-xs font-medium text-[#78350F] block">Next Safe Dose</span>
                <span className="font-mono text-lg font-semibold text-[#92400E] tabular-nums whitespace-nowrap">
                  {selectedPrn.id === 'ibuprofen-200'
                    ? copy.dosing.prnQuickCardCountdown
                    : evaluation.cooldownLabel}
                </span>
              </div>
            </button>
          ) : (
            <div className="rounded-xl bg-[#F3F8F6] border border-[#CFE3DB] p-4">
              <p className="text-base leading-relaxed text-[#1E3B33]">
                {evaluation.explanation}
              </p>
            </div>
          )}

          {/* Giant Touch Dispense CTA */}
          {isCupReadyThis ? (
            <div className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-4 space-y-3">
              <div className="flex items-center gap-2.5 text-[#124A3D]">
                <CupSoda className="w-5 h-5 shrink-0" aria-hidden="true" />
                <p className="text-base font-semibold">
                  {selectedPrn.name} {selectedPrn.dose} cup verified in the tray.
                </p>
              </div>
              <button
                type="button"
                onClick={onLiftCup}
                className="w-full min-h-[64px] px-6 py-3.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xl font-semibold transition-all"
              >
                Lift {selectedPrn.name} Cup from Tray
              </button>
            </div>
          ) : isAwaitingConfirmThis ? (
            <div className="rounded-xl bg-[#EEF6F3] border border-[#BBD9CE] p-4 space-y-3">
              <div className="flex items-center gap-2.5 text-[#124A3D]">
                <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                <p className="text-base font-semibold">
                  Tray is empty — tap below once you&apos;ve taken {selectedPrn.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={onConfirmTaken}
                className="w-full min-h-[64px] px-6 py-3.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xl font-semibold transition-all"
              >
                Hey, I took those
              </button>
            </div>
          ) : evaluation.isLocked ? (
            <button
              type="button"
              data-testid="prn-request-locked-btn"
              onClick={onOpenCareCoach}
              className="w-full min-h-[66px] px-6 py-4 rounded-xl bg-[#161B22] hover:bg-[#21262D] border-2 border-[#D29922] text-[#F0F6FC] text-lg font-semibold inline-flex items-center justify-center gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D29922]"
            >
              <Lock className="w-5 h-5 text-[#D29922] shrink-0" aria-hidden="true" />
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
              className="w-full min-h-[66px] px-6 py-4 rounded-xl text-white text-xl font-semibold transition-all bg-[#1B6B58] hover:bg-[#155747] active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B58]"
            >
              Dispense {selectedPrn.name} {selectedPrn.dose} Now
            </button>
          )}

          {/* Non-Pharmacological Comfort Tips */}
          <div className="pt-3 border-t border-[#ECEAE2] space-y-3">
            <div className="flex items-start gap-2.5">
              <HeartHandshake className="w-5 h-5 text-[#1B6B58] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-semibold text-[#192321]">
                  Gentle Comfort Ideas While You Rest
                </h3>
                <p className="text-sm text-[#52605C] mt-0.5">{selectedPrn.comfortTip}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {state.comfortReminders.map((rem) => (
                <button
                  key={rem.id}
                  type="button"
                  onClick={() => onToggleComfortReminder(rem.id)}
                  aria-pressed={rem.active}
                  className={`min-h-[46px] px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                    rem.active
                      ? 'bg-[#EEF6F3] border-[#1B6B58] text-[#124A3D]'
                      : 'bg-[#F8F7F3] border-[#DFDCD2] text-[#2C3A37] hover:bg-[#F0EEE6]'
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
