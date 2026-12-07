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
      className="absolute inset-0 z-50 bg-[#0A2540]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="care-coach-modal-title"
        data-testid="care-coach-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[740px] max-h-[calc(100%-16px)] overflow-y-auto rounded-2xl bg-white border border-[#D8E2EC] text-[#0F172A] shadow-[0_24px_64px_-12px_rgba(10,37,64,0.45)] flex flex-col"
      >
        {/* Deep Navy Clinical Header with Amber Shield & Prominent >= 56px Close Target */}
        <div className="bg-[#0A2540] px-5 sm:px-6 py-4 border-b-2 border-[#00A3E0] flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] flex items-center justify-center shrink-0">
              <ShieldAlert className="w-7 h-7 text-[#D97706]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-wider text-[#FCD34D]">
                {copy.subtitle}
              </p>
              <h2
                id="care-coach-modal-title"
                className="font-display text-2xl font-bold text-white leading-tight mt-0.5"
              >
                {copy.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            data-testid="care-coach-close-btn"
            onClick={onClose}
            className="min-h-[56px] min-w-[112px] px-5 py-2.5 rounded-xl bg-white/12 hover:bg-white/22 border border-white/30 hover:border-white text-white text-base font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00A3E0]"
          >
            <span aria-hidden="true">✕</span>
            <span>{copy.closeLabel}</span>
          </button>
        </div>

        {/* Clean White & Cool Mist Clinical Body */}
        <div className="p-5 sm:p-6 flex flex-col gap-4">
          {/* Plain-Language Explanation & Visual Countdown Pill */}
          <div className="rounded-xl bg-[#F0F4F8] border border-[#D8E2EC] p-4 space-y-3">
            <div className="space-y-1.5">
              <p className="text-base font-bold text-[#0F172A] leading-snug">
                {lastDispensedLine}
              </p>
              <p className="text-sm text-[#334155] leading-relaxed">{clinicalReasonLine}</p>
            </div>

            <div
              data-testid="care-coach-countdown-pill"
              className="inline-flex items-center gap-2 rounded-full bg-[#FEF3C7] border border-[#F59E0B] px-4 py-2 text-sm font-bold text-[#78350F] shadow-xs"
            >
              <span>{countdownPillText}</span>
            </div>
          </div>

          {/* Empathetic Non-Pharmacological Comfort Alternatives */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#0A2540]">{copy.alternativesHeader}</h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Alternative 1: Warm Heating Pad */}
              <div className="rounded-xl bg-white border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0F172A]">{copy.heatingPadTitle}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Gentle warmth helps relax stiff joints while your stomach rests safely.
                  </p>
                </div>

                {timerSecondsLeft !== null ? (
                  <div
                    data-testid="comfort-timer-active"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] text-[#78350F] text-xs font-bold inline-flex items-center justify-center gap-1.5 font-mono tabular-nums"
                  >
                    <Timer className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
                    <span>Comfort Timer: {formatTimer(timerSecondsLeft)}</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="comfort-timer-btn"
                    onClick={handleStartHeatingPadTimer}
                    className="btn-clinical-primary w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    {copy.heatingPadButton}
                  </button>
                )}
              </div>

              {/* Alternative 2: Hydration Check */}
              <div className="rounded-xl bg-white border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0F172A]">{copy.hydrationTitle}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{copy.hydrationBody}</p>
                </div>

                <button
                  type="button"
                  onClick={onToggleHydration}
                  aria-pressed={hydrationActive}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                    hydrationActive
                      ? 'bg-[#E8F5E9] border border-[#A7F3D0] text-[#0E8345]'
                      : 'btn-clinical-secondary'
                  }`}
                >
                  {hydrationActive ? '✓ Hydration Reminder Set' : 'Remind Me to Sip Water'}
                </button>
              </div>

              {/* Alternative 3: Check In With Caregiver */}
              <div className="rounded-xl bg-white border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#0F172A]">{copy.caregiverTitle}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    Let Sarah know you&apos;re feeling sore so she can check in gently.
                  </p>
                </div>

                {painUpdateSent ? (
                  <div
                    data-testid="pain-update-sent-status"
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] text-[#0E8345] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#0E8345] shrink-0" aria-hidden="true" />
                    <span>Pain Update Sent to Sarah</span>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="send-pain-update-btn"
                    onClick={() => setPainUpdateSent(true)}
                    className="btn-clinical-secondary w-full min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold"
                  >
                    {copy.caregiverButton}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Severe Pain Escalation Notice */}
          <div className="pt-3.5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs text-[#475569] leading-relaxed">{copy.escalationNotice}</p>
              {clinicCallInitiated && (
                <p
                  role="status"
                  data-testid="clinic-call-status"
                  className="text-xs font-bold text-[#0052CC]"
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
              className="btn-clinical-secondary min-h-[46px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
              {copy.callClinicButton}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
