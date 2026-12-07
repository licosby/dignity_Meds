import { useEffect, useState } from 'react';
import { CheckCircle2, PhoneCall, ShieldAlert, Timer } from 'lucide-react';
import { evaluatePrnLockout } from '../engine/hmiEngine';
import { AppLanguage, getLocalizedCopy } from '../engine/i18n';
import { PrnMedication } from '../engine/types';

interface PrnCareCoachModalProps {
  med: PrnMedication;
  stationMinutes: number;
  language: AppLanguage;
  heatingPadActive: boolean;
  hydrationActive: boolean;
  onActivateHeatingPadTimer: () => void;
  onToggleHydration: () => void;
  onClose: () => void;
}

export function PrnCareCoachModal({
  med,
  stationMinutes,
  language,
  heatingPadActive,
  hydrationActive,
  onActivateHeatingPadTimer,
  onToggleHydration,
  onClose,
}: PrnCareCoachModalProps) {
  const evaluation = evaluatePrnLockout(med, stationMinutes);
  const isIbuprofen = med.id === 'ibuprofen-200';
  const copy = getLocalizedCopy(language).careCoach;

  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number | null>(
    heatingPadActive ? 15 * 60 : null
  );
  const [painUpdateSent, setPainUpdateSent] = useState(false);
  const [clinicCallInitiated, setClinicCallInitiated] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (timerSecondsLeft === null || timerSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimerSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerSecondsLeft]);

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  const handleStartHeatingPadTimer = () => {
    setTimerSecondsLeft(15 * 60);
    if (!heatingPadActive) {
      onActivateHeatingPadTimer();
    }
  };

  const lastDispensedLine = isIbuprofen
    ? copy.ibuprofenLastDispensed
    : `${med.name} ${med.dose} was last dispensed today at ${evaluation.lastTakenLabel}.`;

  const clinicalReasonLine = isIbuprofen
    ? copy.ibuprofenReason
    : `${med.safetyNote}, this medication requires a mandatory ${med.intervalHours}-hour resting window between doses.`;

  const countdownPillText = isIbuprofen
    ? copy.ibuprofenCountdown
    : `⏱ Next safe dose available in: ${evaluation.cooldownLabel}`;

  return (
    <div
      data-testid="care-coach-backdrop"
      onClick={onClose}
      className="absolute inset-0 z-50 bg-[#0D1117]/75 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="care-coach-modal-title"
        data-testid="care-coach-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[740px] max-h-[calc(100%-16px)] overflow-y-auto rounded-2xl bg-[#161B22] border-2 border-[#D29922] text-[#F0F6FC] shadow-[0_24px_64px_-12px_rgba(0,0,0,0.75)] p-5 sm:p-6 flex flex-col gap-4"
      >
        {/* Modal Header with Amber Shield & Prominent >= 56px Close Target */}
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#30363D]">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#D29922]/15 border border-[#D29922] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-7 h-7 text-[#D29922]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#D29922]">
                {copy.subtitle}
              </p>
              <h2
                id="care-coach-modal-title"
                className="font-display text-2xl font-semibold text-[#F0F6FC] leading-tight mt-0.5"
              >
                {copy.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="care-coach-close-btn"
            onClick={onClose}
            className="min-h-[56px] min-w-[112px] px-5 py-2.5 rounded-xl bg-[#21262D] hover:bg-[#30363D] border border-[#484F58] hover:border-[#F0F6FC] text-[#F0F6FC] text-base font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D29922]"
          >
            <span aria-hidden="true">✕</span>
            <span>{copy.closeLabel}</span>
          </button>
        </div>

        {/* Plain-Language Explanation & Visual Countdown Pill */}
        <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-4 space-y-3">
          <div className="space-y-1.5">
            <p className="text-base font-semibold text-[#F0F6FC] leading-snug">
              {lastDispensedLine}
            </p>
            <p className="text-sm text-[#C9D1D9] leading-relaxed">{clinicalReasonLine}</p>
          </div>

          <div
            data-testid="care-coach-countdown-pill"
            className="inline-flex items-center gap-2 rounded-full bg-[#D29922]/15 border border-[#D29922] px-4 py-2 text-sm font-semibold text-[#F0F6FC]"
          >
            <span>{countdownPillText}</span>
          </div>
        </div>

        {/* Empathetic Non-Pharmacological Comfort Alternatives */}
        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-[#F0F6FC]">{copy.alternativesHeader}</h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Alternative 1: Warm Heating Pad */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F0F6FC]">{copy.heatingPadTitle}</p>
                <p className="text-xs text-[#8B949E] leading-relaxed">
                  Gentle warmth helps relax stiff joints while your stomach rests safely.
                </p>
              </div>

              {timerSecondsLeft !== null ? (
                <div
                  data-testid="comfort-timer-active"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#D29922]/20 border border-[#D29922] text-[#F0F6FC] text-xs font-semibold inline-flex items-center justify-center gap-1.5 font-mono tabular-nums"
                >
                  <Timer className="w-4 h-4 text-[#D29922] shrink-0" aria-hidden="true" />
                  <span>Comfort Timer: {formatTimer(timerSecondsLeft)}</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="comfort-timer-btn"
                  onClick={handleStartHeatingPadTimer}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#D29922] hover:bg-[#E3B341] text-[#0D1117] text-xs font-bold transition-colors"
                >
                  {copy.heatingPadButton}
                </button>
              )}
            </div>

            {/* Alternative 2: Hydration Check */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F0F6FC]">{copy.hydrationTitle}</p>
                <p className="text-xs text-[#C9D1D9] leading-relaxed">{copy.hydrationBody}</p>
              </div>

              <button
                type="button"
                onClick={onToggleHydration}
                aria-pressed={hydrationActive}
                className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  hydrationActive
                    ? 'bg-[#238636]/20 border-[#3FB950] text-[#F0F6FC]'
                    : 'bg-[#161B22] hover:bg-[#21262D] border-[#30363D] text-[#F0F6FC]'
                }`}
              >
                {hydrationActive ? '✓ Hydration Reminder Set' : 'Remind Me to Sip Water'}
              </button>
            </div>

            {/* Alternative 3: Check In With Caregiver */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 flex flex-col justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F0F6FC]">{copy.caregiverTitle}</p>
                <p className="text-xs text-[#8B949E] leading-relaxed">
                  Let Sarah know you&apos;re feeling sore so she can check in gently.
                </p>
              </div>

              {painUpdateSent ? (
                <div
                  data-testid="pain-update-sent-status"
                  className="min-h-[44px] px-3 py-2 rounded-xl bg-[#238636]/20 border border-[#3FB950] text-[#F0F6FC] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#3FB950] shrink-0" aria-hidden="true" />
                  <span>Pain Update Sent to Sarah</span>
                </div>
              ) : (
                <button
                  type="button"
                  data-testid="send-pain-update-btn"
                  onClick={() => setPainUpdateSent(true)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#21262D] hover:bg-[#30363D] border border-[#388BFD] text-[#F0F6FC] text-xs font-semibold transition-colors"
                >
                  {copy.caregiverButton}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Severe Pain Escalation Notice */}
        <div className="pt-3 border-t border-[#30363D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs text-[#C9D1D9] leading-relaxed">{copy.escalationNotice}</p>
            {clinicCallInitiated && (
              <p
                role="status"
                data-testid="clinic-call-status"
                className="text-xs font-semibold text-[#D29922]"
              >
                Direct clinic line dialed: Dr. Vance&apos;s Clinic (555) 234-8910 — Nurse triage
                notified.
              </p>
            )}
          </div>

          <button
            type="button"
            data-testid="call-clinic-btn"
            onClick={() => setClinicCallInitiated(true)}
            className="min-h-[46px] px-4 py-2 rounded-xl bg-transparent hover:bg-[#21262D] border border-[#8B949E] hover:border-[#F0F6FC] text-[#F0F6FC] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <PhoneCall className="w-4 h-4 text-[#D29922]" aria-hidden="true" />
            {copy.callClinicButton}
          </button>
        </div>
      </div>
    </div>
  );
}
