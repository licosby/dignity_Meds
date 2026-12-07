import { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { DosingView } from './components/DosingView';
import { HardwareSimulatorDrawer } from './components/HardwareSimulatorDrawer';
import { HomeDashboardView } from './components/HomeDashboardView';
import { InventoryEhrView } from './components/InventoryEhrView';
import { PatientSetupView } from './components/PatientSetupView';
import { PrnCareCoachModal } from './components/PrnCareCoachModal';
import { PrnView } from './components/PrnView';
import { RefillModal } from './components/RefillModal';
import { ScheduleView } from './components/ScheduleView';
import { StationDock } from './components/StationDock';
import { TopBar } from './components/TopBar';
import {
  acknowledgeCaregiverNotification,
  addManualMedicalRecord,
  addPrnMedication,
  addScheduledMedication,
  approveCaregiverPushRefill,
  closeRefillModal,
  completeManualHopperReload,
  completeScheduledDispense,
  confirmMedicationsTaken,
  connectMedicalPortal,
  createInitialHmiState,
  dispensePrnMedication,
  importMyChartRecords,
  liftCupFromTray,
  lockPatientSetupGuard,
  markDoseMissed,
  markTimePeriodMissed,
  openRefillModal,
  orderPharmacyRefill,
  removeMedicalRecord,
  requestMyChartRefill,
  resolveOpticalMismatch,
  savePatientLoginSetup,
  sendPcpRenewalMessage,
  setActiveScreen,
  setAppLanguage,
  setElderCaregiverProtection,
  setScheduleMode,
  setStationConnectivityMode,
  setUploadsStopped,
  simulateDownwardOpticalInspection,
  simulateHopperCarouselDrop,
  startTimePeriodDispense,
  submitCaregiverPin,
  switchRefillMode,
  toggleComfortReminder,
  toggleOfflineEdgeMode,
  unlockPatientSetupGuard,
  updateManualSchedule,
  verifyRfidCartridge,
} from './engine/hmiEngine';
import { getLocalizedCopy } from './engine/i18n';
import { HmiState } from './engine/types';

export default function App() {
  const [state, setState] = useState<HmiState>(() => createInitialHmiState());
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [motorToastVisible, setMotorToastVisible] = useState(false);
  const [opticalOverlayVisible, setOpticalOverlayVisible] = useState(false);
  const [careCoachOpen, setCareCoachOpen] = useState(false);

  const dispenseTimerRef = useRef<number | null>(null);
  const motorToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (dispenseTimerRef.current !== null) {
        window.clearTimeout(dispenseTimerRef.current);
      }
      if (motorToastTimerRef.current !== null) {
        window.clearTimeout(motorToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && state.activeScreen === 'REFILL_MODAL') {
        setState((prev) => closeRefillModal(prev));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.activeScreen]);

  const handleStartTimePeriodDispense = (scheduledMinutes: number) => {
    setState((prev) => startTimePeriodDispense(prev, scheduledMinutes));
    if (dispenseTimerRef.current !== null) {
      window.clearTimeout(dispenseTimerRef.current);
    }
    dispenseTimerRef.current = window.setTimeout(() => {
      setState((prev) => completeScheduledDispense(prev));
      dispenseTimerRef.current = null;
    }, 650);
  };

  const handleSimulateCarouselDrop = () => {
    setState((prev) => simulateHopperCarouselDrop(prev));
    setMotorToastVisible(true);
    if (motorToastTimerRef.current !== null) {
      window.clearTimeout(motorToastTimerRef.current);
    }
    motorToastTimerRef.current = window.setTimeout(() => {
      setMotorToastVisible(false);
      motorToastTimerRef.current = null;
    }, 5200);
  };

  const handleSimulateOpticalInspection = () => {
    setState((prev) => simulateDownwardOpticalInspection(prev));
    setOpticalOverlayVisible(true);
  };

  const handleToggleOfflineEdge = () => {
    setState((prev) => toggleOfflineEdgeMode(prev));
  };

  const copy = getLocalizedCopy(state.language);
  const ibuprofenMed =
    state.prnMeds.find((m) => m.id === 'ibuprofen-200') ?? state.prnMeds[0];
  const activeCareCoachMed =
    state.activeScreen === 'PRN_VIEW'
      ? state.prnMeds.find((m) => m.id === state.selectedPrnMedId) ?? ibuprofenMed
      : ibuprofenMed;
  const heatingPadActive =
    state.comfortReminders.find((r) => r.id === 'heating-pad')?.active ?? false;
  const hydrationActive =
    state.comfortReminders.find((r) => r.id === 'warm-water')?.active ?? false;

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#ECEAE2] flex items-center justify-center p-0 2xl:p-4">
      {/* Fixed 10.1-inch Landscape Countertop Tablet Display Shell (1280×800 zero-scroll canvas) */}
      <div className="relative w-full max-w-[1280px] h-full max-h-[800px] bg-[#F6F5F0] 2xl:rounded-[28px] 2xl:border 2xl:border-[#D5D1C5] 2xl:shadow-[0_18px_50px_-24px_rgba(25,35,33,0.22)] flex flex-col overflow-hidden">
        <TopBar
          activeScreen={state.activeScreen}
          language={state.language}
          offlineEdgeMode={state.hardwareTelemetry.offlineEdgeMode}
          onNavigate={(screen) => setState((prev) => setActiveScreen(prev, screen))}
          onOpenRefillHatch={() => setState((prev) => openRefillModal(prev))}
          onSelectLanguage={(lang) => setState((prev) => setAppLanguage(prev, lang))}
        />

        {/* Network Outage / Offline Edge Mode Banner (100% Local Zero-Lockout Assurance) */}
        {state.hardwareTelemetry.offlineEdgeMode && (
          <div
            role="status"
            aria-live="polite"
            data-testid="offline-edge-banner"
            className="shrink-0 bg-[#161B22] border-b border-[#D29922] px-5 py-2 flex items-center justify-center gap-2.5 text-[#F0F6FC]"
          >
            <WifiOff className="w-4 h-4 text-[#D29922] shrink-0" aria-hidden="true" />
            <p className="text-xs sm:text-sm font-semibold text-[#F0F6FC] truncate">
              {copy.offlineBannerText}
            </p>
          </div>
        )}

        <main className="flex-1 min-h-0 overflow-hidden">
          {state.activeScreen === 'HOME_DASHBOARD' ? (
            <HomeDashboardView
              state={state}
              onSelectRiskMed={(medId) =>
                setState((prev) => ({
                  ...prev,
                  selectedScheduledMedId: medId,
                }))
              }
              onGoToDispense={(medId) =>
                setState((prev) => ({
                  ...setActiveScreen(prev, 'DOSING_VIEW'),
                  selectedScheduledMedId: medId ?? prev.selectedScheduledMedId,
                }))
              }
              onGoToSchedule={() =>
                setState((prev) => setActiveScreen(prev, 'SCHEDULE_VIEW'))
              }
              onGoToPrn={(prnId) =>
                setState((prev) => ({
                  ...setActiveScreen(prev, 'PRN_VIEW'),
                  selectedPrnMedId: prnId ?? prev.selectedPrnMedId,
                }))
              }
              onOpenRefillPage={() =>
                setState((prev) => setActiveScreen(prev, 'INVENTORY_EHR_VIEW'))
              }
            />
          ) : state.activeScreen === 'SCHEDULE_VIEW' ? (
            <ScheduleView
              state={state}
              onGoToDispense={(medId) =>
                setState((prev) => ({
                  ...setActiveScreen(prev, 'DOSING_VIEW'),
                  selectedScheduledMedId: medId ?? prev.selectedScheduledMedId,
                }))
              }
              onGoToPrn={(prnId) =>
                setState((prev) => ({
                  ...setActiveScreen(prev, 'PRN_VIEW'),
                  selectedPrnMedId: prnId ?? prev.selectedPrnMedId,
                }))
              }
            />
          ) : state.activeScreen === 'PRN_VIEW' ? (
            <PrnView
              state={state}
              onSelectPrn={(prnId) =>
                setState((prev) => ({
                  ...prev,
                  selectedPrnMedId: prnId,
                  lastCupTakenMessage: null,
                }))
              }
              onDispensePrn={(prnId) =>
                setState((prev) => dispensePrnMedication(prev, prnId))
              }
              onLiftCup={() => setState((prev) => liftCupFromTray(prev))}
              onConfirmTaken={() => setState((prev) => confirmMedicationsTaken(prev))}
              onToggleComfortReminder={(reminderId) =>
                setState((prev) => toggleComfortReminder(prev, reminderId))
              }
              onOpenCareCoach={() => setCareCoachOpen(true)}
            />
          ) : state.activeScreen === 'INVENTORY_EHR_VIEW' ? (
            <InventoryEhrView
              state={state}
              onOrderRefill={(medId, pharmacy) =>
                setState((prev) => orderPharmacyRefill(prev, medId, pharmacy))
              }
              onRequestMyChartRefill={(medId) =>
                setState((prev) => requestMyChartRefill(prev, medId))
              }
              onSelectPharmacy={(pharmacy) =>
                setState((prev) => ({ ...prev, selectedPharmacy: pharmacy }))
              }
              onSendPcpRenewal={(medId, msg) =>
                setState((prev) => sendPcpRenewalMessage(prev, medId, msg))
              }
              onSetScheduleMode={(mode) =>
                setState((prev) => setScheduleMode(prev, mode))
              }
              onUpdateManualSchedule={(medId, timeLabel, foodRule) =>
                setState((prev) =>
                  updateManualSchedule(prev, medId, timeLabel, foodRule)
                )
              }
              onAddScheduled={(input) =>
                setState((prev) => addScheduledMedication(prev, input))
              }
              onAddPrn={(input) => setState((prev) => addPrnMedication(prev, input))}
              onOpenRefillForMed={(medId) =>
                setState((prev) => openRefillModal(prev, medId))
              }
              onAcknowledgeNotification={(notifId, enteredPin) =>
                setState((prev) =>
                  acknowledgeCaregiverNotification(prev, notifId, enteredPin)
                )
              }
              onSimulateMissedDose={(medId) =>
                setState((prev) => markDoseMissed(prev, medId))
              }
            />
          ) : state.activeScreen === 'PATIENT_SETUP_VIEW' ? (
            <PatientSetupView
              state={state}
              onSaveLogin={(input) =>
                setState((prev) => savePatientLoginSetup(prev, input))
              }
              onSetConnectivityMode={(mode) =>
                setState((prev) => setStationConnectivityMode(prev, mode))
              }
              onConnectPortal={(provider, accountLabel) =>
                setState((prev) => connectMedicalPortal(prev, provider, accountLabel))
              }
              onImportMyChartRecords={(keys) =>
                setState((prev) => importMyChartRecords(prev, keys))
              }
              onAddManualRecord={(input) =>
                setState((prev) => addManualMedicalRecord(prev, input))
              }
              onRemoveRecord={(recordId) =>
                setState((prev) => removeMedicalRecord(prev, recordId))
              }
              onSetUploadsStopped={(stopped) =>
                setState((prev) => setUploadsStopped(prev, stopped))
              }
              onSetElderProtection={(enabled) =>
                setState((prev) => setElderCaregiverProtection(prev, enabled))
              }
              onUnlockGuard={(pin) =>
                setState((prev) => unlockPatientSetupGuard(prev, pin))
              }
              onLockGuard={() => setState((prev) => lockPatientSetupGuard(prev))}
            />
          ) : (
            <DosingView
              state={state}
              onSelectMed={(medId) =>
                setState((prev) => ({
                  ...prev,
                  selectedScheduledMedId: medId,
                  lastCupTakenMessage: null,
                }))
              }
              onDispenseTimePeriod={handleStartTimePeriodDispense}
              onLiftCup={() => setState((prev) => liftCupFromTray(prev))}
              onConfirmTaken={() => setState((prev) => confirmMedicationsTaken(prev))}
              onResolveMismatch={() =>
                setState((prev) => resolveOpticalMismatch(prev))
              }
              onMarkTimePeriodMissed={(scheduledMinutes) =>
                setState((prev) => markTimePeriodMissed(prev, scheduledMinutes))
              }
              onOpenInventory={() =>
                setState((prev) => setActiveScreen(prev, 'INVENTORY_EHR_VIEW'))
              }
              onOpenCareCoach={() => setCareCoachOpen(true)}
            />
          )}
        </main>

        <StationDock
          state={state}
          onLiftCup={() => setState((prev) => liftCupFromTray(prev))}
          onConfirmTaken={() => setState((prev) => confirmMedicationsTaken(prev))}
        />

        {/* Floating Hardware Telemetry / Portfolio Demo Simulator Drawer */}
        <HardwareSimulatorDrawer
          state={state}
          isOpen={simulatorOpen}
          motorToastVisible={motorToastVisible}
          opticalOverlayVisible={opticalOverlayVisible}
          onToggleOpen={() => setSimulatorOpen((prev) => !prev)}
          onClose={() => setSimulatorOpen(false)}
          onSimulateHopperDrop={handleSimulateCarouselDrop}
          onSimulateOpticalInspection={handleSimulateOpticalInspection}
          onToggleOfflineEdgeMode={handleToggleOfflineEdge}
          onDismissMotorToast={() => setMotorToastVisible(false)}
          onDismissOpticalOverlay={() => setOpticalOverlayVisible(false)}
        />

        {/* Interactive PRN Care Coach Modal */}
        {careCoachOpen && (
          <PrnCareCoachModal
            med={activeCareCoachMed}
            stationMinutes={state.stationMinutes}
            language={state.language}
            heatingPadActive={heatingPadActive}
            hydrationActive={hydrationActive}
            onActivateHeatingPadTimer={() =>
              setState((prev) => toggleComfortReminder(prev, 'heating-pad'))
            }
            onToggleHydration={() =>
              setState((prev) => toggleComfortReminder(prev, 'warm-water'))
            }
            onClose={() => setCareCoachOpen(false)}
          />
        )}
      </div>

      {/* Tri-Modal Refill Hatch Dialog */}
      {state.activeScreen === 'REFILL_MODAL' && (
        <RefillModal
          state={state}
          onClose={() => setState((prev) => closeRefillModal(prev))}
          onSelectTargetMed={(medId) =>
            setState((prev) => ({ ...prev, refillTargetMedId: medId }))
          }
          onSwitchMode={(mode) => setState((prev) => switchRefillMode(prev, mode))}
          onVerifyRfid={() => setState((prev) => verifyRfidCartridge(prev))}
          onSubmitPin={(pin) => setState((prev) => submitCaregiverPin(prev, pin))}
          onApprovePush={() =>
            setState((prev) => approveCaregiverPushRefill(prev))
          }
          onCompleteManualReload={(doses) =>
            setState((prev) => completeManualHopperReload(prev, doses))
          }
        />
      )}
    </div>
  );
}
