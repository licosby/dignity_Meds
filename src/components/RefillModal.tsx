import { useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  Radio,
  Smartphone,
  Unlock,
  X,
} from 'lucide-react';
import { CAREGIVER_PIN_CODE } from '../engine/hmiEngine';
import { HmiState, RefillMode } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';
import { CarouselRingVisual } from './PillVisual';

interface RefillModalProps {
  state: HmiState;
  onClose: () => void;
  onSelectTargetMed: (medId: string) => void;
  onSwitchMode: (mode: RefillMode) => void;
  onVerifyRfid: () => void;
  onSubmitPin: (pin: string) => void;
  onApprovePush: () => void;
  onCompleteManualReload: (dosesAdded: number) => void;
}

export function RefillModal({
  state,
  onClose,
  onSelectTargetMed,
  onSwitchMode,
  onVerifyRfid,
  onSubmitPin,
  onApprovePush,
  onCompleteManualReload,
}: RefillModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [openStep, setOpenStep] = useState<1 | 2 | 3>(1);

  const targetMed =
    state.scheduledMeds.find((m) => m.id === state.refillTargetMedId) ??
    state.scheduledMeds[0];

  const mode = state.hardware.refill_mode;
  const isUnlocked = state.hardware.carousel_lock !== 'LOCKED';

  const handleDigit = (digit: string) => {
    if (pinInput.length < 4) {
      setPinInput((prev) => prev + digit);
    }
  };

  const handlePinVerify = () => {
    onSubmitPin(pinInput);
    if (pinInput !== CAREGIVER_PIN_CODE) {
      setPinInput('');
    }
  };

  const handleModeChange = (nextMode: RefillMode) => {
    setPinInput('');
    setOpenStep(1);
    onSwitchMode(nextMode);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="refill-modal-title"
      className="fixed inset-0 z-50 bg-[#0A2540]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-hidden"
    >
      <div className="w-full max-w-4xl max-h-[760px] bg-white rounded-3xl border border-[#D8E2EC] shadow-2xl overflow-hidden flex flex-col">
        {/* Deep Navy Clinical Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 bg-[#0A2540] border-b-2 border-[#00A3E0] shrink-0">
          <div className="flex items-center gap-3">
            <MedicationTypeAvatar
              name={targetMed.name}
              drugType={targetMed.drugType}
              size="md"
            />
            <div>
              <h2
                id="refill-modal-title"
                className="font-display text-2xl font-bold text-white leading-tight"
              >
                Top Refill Hatch · Tri-Modal Access
              </h2>
              <p className="text-sm text-[#CBD5E1]">
                Carousel Solenoid:{' '}
                <span
                  className={`font-bold ${
                    isUnlocked ? 'text-[#34D399]' : 'text-[#00A3E0]'
                  }`}
                >
                  {state.hardware.carousel_lock}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Refill Hatch dialog"
            className="min-h-[46px] min-w-[46px] rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-hidden">
          {/* Medication Target Selector + Mode Switcher */}
          <div className="flex items-center justify-between gap-4">
            <label className="text-sm font-bold text-[#0F172A] flex items-center gap-2.5">
              <span>Medication:</span>
              <select
                value={targetMed.id}
                onChange={(e) => onSelectTargetMed(e.target.value)}
                className="min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-sm font-semibold text-[#0F172A] focus:outline-2 focus:outline-[#0052CC]"
              >
                {state.scheduledMeds.map((med) => (
                  <option key={med.id} value={med.id}>
                    {med.name} {med.dose} ({med.dosesLeft}/{med.maxCapacity} left)
                  </option>
                ))}
              </select>
            </label>

            <div
              role="tablist"
              aria-label="Refill access modes"
              className="inline-flex p-1 bg-[#E2EBF4] border border-[#CBD9E6] rounded-xl"
            >
              {[
                { id: 'PRE_PACK_RFID' as const, label: 'Pre-Pack RFID' },
                { id: 'CAREGIVER_PIN' as const, label: 'Caregiver PIN' },
                { id: 'OPEN_ACCESS' as const, label: 'Open Access' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.id}
                  onClick={() => handleModeChange(tab.id)}
                  className={`min-h-[42px] px-4 py-1.5 text-sm font-bold rounded-lg whitespace-nowrap transition-colors ${
                    mode === tab.id
                      ? 'bg-white text-[#0052CC] border border-[#C2DCFF] shadow-xs'
                      : 'text-[#475569] hover:text-[#0A2540] border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* MODE 1: PRE-PACK RFID CARTRIDGE */}
          {mode === 'PRE_PACK_RFID' && (
            <div className="rounded-2xl bg-[#F0F4F8] border border-[#D8E2EC] p-5 space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-white border border-[#D8E2EC] shadow-xs flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5 text-[#0052CC]" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A]">
                    Mode 1: Sealed 30-Day Pre-Pack RFID Cartridge
                  </h3>
                  <p className="text-sm text-[#475569] mt-1">
                    Place the sealed pharmacy cartridge for {targetMed.name} {targetMed.dose} onto
                    the top reader. DignityMeds automatically verifies the lot number and expiration
                    date before seating.
                  </p>
                </div>
              </div>

              {state.refillSession.rfidScanResult ? (
                <div className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-[#0E8345] font-bold text-base">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                    <span>RFID Cartridge Verified &amp; Seated</span>
                  </div>
                  <p className="text-sm text-[#065F46] font-mono tabular-nums">
                    Lot: {state.refillSession.rfidScanResult.lotNumber} · Exp:{' '}
                    {state.refillSession.rfidScanResult.expirationDate} · Loaded:{' '}
                    {state.refillSession.rfidScanResult.cartridgeDoses} doses
                  </p>
                  <p className="text-xs text-[#047857]">
                    Hatch re-locked cleanly. Optical verification confirmed.
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onVerifyRfid}
                  className="btn-clinical-primary w-full min-h-[56px] px-6 py-3 rounded-xl text-base font-bold"
                >
                  Scan &amp; Insert Sealed RFID Cartridge ({targetMed.name} {targetMed.dose})
                </button>
              )}
            </div>
          )}

          {/* MODE 2: CAREGIVER PIN / BIOMETRIC */}
          {mode === 'CAREGIVER_PIN' && (
            <div className="rounded-2xl bg-[#F0F4F8] border border-[#D8E2EC] p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#D8E2EC] shadow-xs flex items-center justify-center shrink-0">
                  {state.refillSession.pinAuthorized ? (
                    <Unlock className="w-5 h-5 text-[#0E8345]" aria-hidden="true" />
                  ) : (
                    <KeyRound className="w-5 h-5 text-[#0052CC]" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A]">
                    Mode 2: Caregiver PIN or App Push Authorization
                  </h3>
                  <p className="text-sm text-[#475569]">
                    Enter your 4-digit caregiver PIN (demo PIN:{' '}
                    <span className="font-mono font-bold text-[#0052CC]">
                      {CAREGIVER_PIN_CODE}
                    </span>
                    ) or request biometric approval on {state.caregiverName}&apos;s phone.
                  </p>
                </div>
              </div>

              {state.refillSession.pinAuthorized ? (
                <div className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] p-4 space-y-3">
                  <div className="flex items-center gap-2 text-[#0E8345] font-bold text-base">
                    <Unlock className="w-5 h-5" aria-hidden="true" />
                    <span>Solenoid Latch Released ({state.hardware.carousel_lock})</span>
                  </div>
                  <p className="text-sm text-[#065F46]">
                    Top hatch is unlocked for safe loading of {targetMed.name} {targetMed.dose}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onCompleteManualReload(14)}
                    className="btn-clinical-primary min-h-[52px] px-6 py-2.5 rounded-xl text-base font-bold"
                  >
                    Confirm 14 Doses Loaded &amp; Re-Lock Hatch
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-5 items-start">
                  <div className="space-y-3">
                    <div
                      aria-label="Entered PIN digits"
                      className="h-12 rounded-xl bg-white border border-[#CBD5E1] flex items-center justify-center gap-4 font-mono text-2xl font-bold tracking-widest text-[#0F172A]"
                    >
                      {[0, 1, 2, 3].map((idx) => (
                        <span
                          key={idx}
                          className="w-7 text-center border-b-2 border-[#94A3B8]"
                        >
                          {pinInput[idx] ? '•' : ''}
                        </span>
                      ))}
                    </div>

                    {state.refillSession.pinError && (
                      <p role="alert" className="text-xs font-bold text-[#DC2626]">
                        {state.refillSession.pinError}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Unlock'].map(
                        (key) => {
                          if (key === 'Clear') {
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => setPinInput('')}
                                className="min-h-[46px] rounded-xl bg-white border border-[#D8E2EC] hover:bg-[#EBF4FF] text-sm font-bold text-[#475569]"
                              >
                                Clear
                              </button>
                            );
                          }
                          if (key === 'Unlock') {
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={handlePinVerify}
                                disabled={pinInput.length !== 4}
                                className="btn-clinical-primary min-h-[46px] rounded-xl text-sm font-bold"
                              >
                                Unlock
                              </button>
                            );
                          }
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleDigit(key)}
                              className="min-h-[46px] rounded-xl bg-white border border-[#D8E2EC] hover:bg-[#EBF4FF] text-lg font-bold font-mono text-[#0F172A]"
                            >
                              {key}
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-[#D8E2EC] shadow-sm p-4 space-y-3">
                    <div className="flex items-center gap-2 text-[#0F172A] font-bold text-sm">
                      <Smartphone className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
                      <span>Remote Caregiver App Push</span>
                    </div>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      Send a biometric Face ID / Touch ID unlock request directly to{' '}
                      {state.caregiverName}&apos;s DignityMeds Companion app.
                    </p>
                    <button
                      type="button"
                      onClick={onApprovePush}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#13355A] text-white text-sm font-bold transition-colors"
                    >
                      Request &amp; Approve Caregiver Push
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MODE 3: OPEN ACCESS VISUAL SLOT GUIDANCE */}
          {mode === 'OPEN_ACCESS' && (
            <div className="rounded-2xl bg-[#F0F4F8] border border-[#D8E2EC] p-5">
              <div className="grid grid-cols-12 gap-5 items-center">
                <div className="col-span-5 flex flex-col items-center">
                  <CarouselRingVisual
                    highlightedSlots={targetMed.assignedSlots}
                    filledCount={
                      openStep === 1
                        ? 0
                        : openStep === 2
                          ? Math.ceil(targetMed.assignedSlots.length / 2)
                          : targetMed.assignedSlots.length
                    }
                  />
                  <p className="text-xs font-medium text-[#475569] mt-1.5 text-center">
                    Amber: wells to fill · Emerald: verified loaded
                  </p>
                </div>

                <div className="col-span-7 space-y-3.5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0052CC]">
                      {isUnlocked ? (
                        <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        Mode 3: Open Access · Solenoid {state.hardware.carousel_lock}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0F172A] mt-0.5">
                      Step-by-Step Slot Guide for {targetMed.name} {targetMed.dose}
                    </h3>
                  </div>

                  <ol className="space-y-2 text-sm">
                    <li
                      className={`p-3 rounded-xl border ${
                        openStep === 1
                          ? 'bg-white border-[#0052CC] font-semibold text-[#0F172A] shadow-xs'
                          : 'bg-white/60 border-[#D8E2EC] text-[#475569]'
                      }`}
                    >
                      1. Lift the unlocked top refill lid — aligned wells{' '}
                      <span className="font-mono font-bold text-[#0052CC]">
                        {targetMed.assignedSlots[0]}–
                        {targetMed.assignedSlots[targetMed.assignedSlots.length - 1]}
                      </span>
                      .
                    </li>
                    <li
                      className={`p-3 rounded-xl border ${
                        openStep === 2
                          ? 'bg-white border-[#0052CC] font-semibold text-[#0F172A] shadow-xs'
                          : 'bg-white/60 border-[#D8E2EC] text-[#475569]'
                      }`}
                    >
                      2. Place one {targetMed.name} {targetMed.dose} tablet into each illuminated
                      well (up to 7 doses).
                    </li>
                    <li
                      className={`p-3 rounded-xl border ${
                        openStep === 3
                          ? 'bg-[#E8F5E9] border-[#A7F3D0] font-semibold text-[#065F46]'
                          : 'bg-white/60 border-[#D8E2EC] text-[#475569]'
                      }`}
                    >
                      3. Close the lid gently so the optical sensor verifies every well and secures
                      the carousel.
                    </li>
                  </ol>

                  <div className="flex flex-wrap gap-3">
                    {openStep === 1 && (
                      <button
                        type="button"
                        onClick={() => setOpenStep(2)}
                        className="btn-clinical-primary min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-bold"
                      >
                        Lid Opened — Next Step
                      </button>
                    )}
                    {openStep === 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setOpenStep(3);
                          onCompleteManualReload(7);
                        }}
                        className="btn-clinical-primary min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-bold"
                      >
                        Close Lid &amp; Verify 7 Loaded Doses
                      </button>
                    )}
                    {openStep === 3 && (
                      <button
                        type="button"
                        onClick={onClose}
                        className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0A2540] hover:bg-[#13355A] text-white text-sm font-bold transition-colors"
                      >
                        Done — Return to Station
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
