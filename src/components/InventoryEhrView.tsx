import { useState } from 'react';
import {
  Bell,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  AddPrnMedicationInput,
  AddScheduledMedicationInput,
  CAREGIVER_PIN_CODE,
  verifyCaregiverPin,
} from '../engine/hmiEngine';
import { getLocalizedCopy } from '../engine/i18n';
import {
  HmiState,
  PharmacyPartner,
  ScheduleMode,
  ScheduledMedication,
} from '../engine/types';
import { BackendMedicationSetupPanel } from './BackendMedicationSetupPanel';
import { InventoryTriageInspector } from './InventoryTriageInspector';
import { MedicationHistoryTab } from './MedicationHistoryTab';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface InventoryEhrViewProps {
  state: HmiState;
  onOrderRefill: (medId: string, pharmacy: PharmacyPartner) => void;
  onRequestMyChartRefill: (medId: string) => void;
  onSelectPharmacy: (pharmacy: PharmacyPartner) => void;
  onSendPcpRenewal: (medId: string, customMessage?: string) => void;
  onSetScheduleMode: (mode: ScheduleMode) => void;
  onUpdateManualSchedule: (
    medId: string,
    scheduledTimeLabel: string,
    foodRule: ScheduledMedication['foodRule']
  ) => void;
  onAddScheduled: (input: AddScheduledMedicationInput) => void;
  onAddPrn: (input: AddPrnMedicationInput) => void;
  onOpenRefillForMed: (medId: string) => void;
  onAcknowledgeNotification: (notifId: string, enteredPin: string) => void;
  onSimulateMissedDose: (medId: string) => void;
}

type InventorySubTab = 'REFILLS' | 'CAREGIVER' | 'HISTORY' | 'MANUAL_SETUP';

const ALERT_PAGE_SIZE = 3;

export function InventoryEhrView({
  state,
  onOrderRefill,
  onSelectPharmacy,
  onSendPcpRenewal,
  onSetScheduleMode,
  onAddScheduled,
  onAddPrn,
  onAcknowledgeNotification,
  onSimulateMissedDose,
}: InventoryEhrViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<InventorySubTab>('REFILLS');
  const [alertPage, setAlertPage] = useState(1);

  const [pinTargetNotifId, setPinTargetNotifId] = useState<string | null>(null);
  const [ackPinInput, setAckPinInput] = useState('');
  const [ackPinError, setAckPinError] = useState<string | null>(null);

  const unacknowledgedAlerts = state.caregiverNotifications.filter((n) => !n.acknowledged);

  const totalAlertPages = Math.max(
    1,
    Math.ceil(state.caregiverNotifications.length / ALERT_PAGE_SIZE)
  );
  const safeAlertPage = Math.min(alertPage, totalAlertPages);
  const pagedAlerts = state.caregiverNotifications.slice(
    (safeAlertPage - 1) * ALERT_PAGE_SIZE,
    safeAlertPage * ALERT_PAGE_SIZE
  );

  const activePinNotif =
    state.caregiverNotifications.find((n) => n.id === pinTargetNotifId && !n.acknowledged) ?? null;

  const openAckPinPanel = (notifId: string) => {
    setPinTargetNotifId(notifId);
    setAckPinInput('');
    setAckPinError(null);
  };

  const closeAckPinPanel = () => {
    setPinTargetNotifId(null);
    setAckPinInput('');
    setAckPinError(null);
  };

  const handleAckPinDigit = (digit: string) => {
    setAckPinError(null);
    if (ackPinInput.length < 4) {
      setAckPinInput((prev) => prev + digit);
    }
  };

  const handleConfirmAckPin = (notifId: string) => {
    if (!verifyCaregiverPin(ackPinInput)) {
      setAckPinError(
        `Incorrect Caregiver PIN. Only ${state.caregiverName} can acknowledge this alert.`
      );
      setAckPinInput('');
      return;
    }
    onAcknowledgeNotification(notifId, ackPinInput);
    closeAckPinPanel();
  };

  const handleSwitchScheduleMode = (mode: ScheduleMode) => {
    onSetScheduleMode(mode);
    if (mode === 'MANUAL_SETUP') {
      setActiveSubTab('MANUAL_SETUP');
    } else {
      setActiveSubTab('REFILLS');
    }
  };

  const copy = getLocalizedCopy(state.language);

  return (
    <div className="h-full overflow-hidden flex flex-col px-6 py-2.5 gap-2.5">
      {/* Header: Prescription Inventory & Clinical Health Records + Source Mode Toggle + Sub-Tabs */}
      <div className="shrink-0 space-y-2 pb-2 border-b border-[#D8E2EC]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1
                data-testid="inventory-header-title"
                className="font-display text-xl lg:text-2xl font-bold text-[#0A2540] leading-tight whitespace-nowrap"
              >
                {copy.inventory.headerTitle}
              </h1>
              {state.scheduleMode === 'EPIC_MYCHART_EHR' && (
                <span
                  data-testid="live-fhir-sync-badge"
                  className="badge-clinical-ice inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap"
                >
                  {copy.inventory.liveSyncBadge}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Segmented Source Mode Control: Manual Schedule Entry vs Synced with Epic MyChart EHR */}
            <div
              role="group"
              aria-label="Schedule source mode"
              data-testid="inventory-source-toggle"
              className="inline-flex items-center p-0.5 bg-[#E2EBF4] border border-[#CBD9E6] rounded-xl"
            >
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('MANUAL_SETUP')}
                aria-pressed={state.scheduleMode === 'MANUAL_SETUP'}
                className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                  state.scheduleMode === 'MANUAL_SETUP'
                    ? 'btn-clinical-primary'
                    : 'text-[#334155] hover:text-[#0A2540]'
                }`}
              >
                {copy.inventory.manualEntryToggle}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('EPIC_MYCHART_EHR')}
                aria-pressed={state.scheduleMode === 'EPIC_MYCHART_EHR'}
                className={`min-h-[36px] px-3 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                  state.scheduleMode === 'EPIC_MYCHART_EHR'
                    ? 'btn-clinical-primary'
                    : 'text-[#334155] hover:text-[#0A2540]'
                }`}
              >
                {copy.inventory.myChartSyncedToggle}
              </button>
            </div>
          </div>
        </div>

        {/* 4 Clean Static Sub-Tabs */}
        <div
          role="tablist"
          aria-label="Inventory and care circle sections"
          className="flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            {[
              {
                id: 'REFILLS' as const,
                label: copy.inventory.tabs.triage,
              },
              {
                id: 'CAREGIVER' as const,
                label:
                  unacknowledgedAlerts.length > 0
                    ? `${copy.inventory.tabs.caregiver} (${unacknowledgedAlerts.length})`
                    : copy.inventory.tabs.caregiver,
              },
              {
                id: 'HISTORY' as const,
                label: copy.inventory.tabs.history,
              },
              {
                id: 'MANUAL_SETUP' as const,
                label: copy.inventory.tabs.manualSetup,
              },
            ].map((tab) => {
              const isSelected = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border ${
                    isSelected
                      ? 'bg-[#0A2540] text-white border-[#0A2540] shadow-xs'
                      : 'bg-white text-[#334155] border-[#D8E2EC] hover:bg-[#EBF4FF] hover:text-[#0052CC]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#475569]">
            <Building2 className="w-3.5 h-3.5 text-[#0052CC]" aria-hidden="true" />
            <span>Preferred Pharmacy:</span>
            <button
              type="button"
              onClick={() =>
                onSelectPharmacy(state.selectedPharmacy === 'Walgreens' ? 'CVS' : 'Walgreens')
              }
              className="font-bold text-[#0052CC] hover:text-[#0A2540] underline underline-offset-2"
            >
              {state.selectedPharmacy} #4012
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: HIGH-DENSITY SPLIT-PANE TRIAGE INSPECTOR */}
      {activeSubTab === 'REFILLS' && (
        <InventoryTriageInspector
          state={state}
          onOrderRefill={onOrderRefill}
          onSendPcpRenewal={onSendPcpRenewal}
        />
      )}

      {/* TAB 2: CAREGIVER PUSH NOTIFICATIONS & PIN ACKNOWLEDGMENT */}
      {activeSubTab === 'CAREGIVER' && (
        <section
          aria-label="Caregiver push notifications"
          className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0A2540]">
                Caregiver Push Notifications ({state.caregiverName})
              </h2>
              <p className="text-xs text-[#475569]">
                Sent to {state.caregiverName} ({state.caregiverRelationship}) for missed critical
                doses and 5-dose low-supply notices · Caregiver PIN required to acknowledge
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {totalAlertPages > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safeAlertPage <= 1}
                    onClick={() => setAlertPage((p) => Math.max(1, p - 1))}
                    className="min-h-[42px] px-2.5 rounded-xl border border-[#D8E2EC] bg-white disabled:opacity-40 text-xs font-semibold text-[#0F172A]"
                    aria-label="Previous alerts page"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-xs font-semibold text-[#475569] px-1">
                    {safeAlertPage}/{totalAlertPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeAlertPage >= totalAlertPages}
                    onClick={() => setAlertPage((p) => Math.min(totalAlertPages, p + 1))}
                    className="min-h-[42px] px-2.5 rounded-xl border border-[#D8E2EC] bg-white disabled:opacity-40 text-xs font-semibold text-[#0F172A]"
                    aria-label="Next alerts page"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {state.scheduledMeds.some(
                (m) => m.id === 'lisinopril-10' && m.status === 'DUE_NOW'
              ) && (
                <button
                  type="button"
                  onClick={() => onSimulateMissedDose('lisinopril-10')}
                  className="btn-clinical-secondary min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap"
                >
                  Simulate Missed 8:00 AM Dose
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-12 gap-4 overflow-hidden">
            {/* Left 7 Cols: Caregiver Alerts List */}
            <div className="col-span-7 flex flex-col gap-2.5 min-h-0 overflow-hidden">
              {pagedAlerts.length === 0 ? (
                <div className="flex-1 rounded-2xl bg-white border border-[#D8E2EC] shadow-sm p-6 flex items-center justify-center text-base text-[#475569]">
                  No caregiver notifications have been triggered yet today.
                </div>
              ) : (
                pagedAlerts.map((notif) => {
                  const isMissed = notif.alert_type === 'MISSED_DOSE';
                  const isPinSelected = activePinNotif?.id === notif.id;

                  return (
                    <article
                      key={notif.id}
                      data-testid={`caregiver-notif-${notif.id}`}
                      className={`rounded-2xl bg-white border shadow-sm p-4 flex flex-col justify-between gap-2.5 transition-colors ${
                        isPinSelected
                          ? 'border-[#0052CC] ring-2 ring-[#0052CC]/20'
                          : 'border-[#D8E2EC]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <MedicationTypeAvatar
                            name={notif.medication.name}
                            drugType="RX"
                            size="md"
                          />
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-x-2 text-xs">
                              <span
                                className={`font-bold ${
                                  isMissed ? 'text-[#DC2626]' : 'text-[#D97706]'
                                }`}
                              >
                                {isMissed ? 'Alert: Missed Dose' : 'Alert: Low Supply'}
                              </span>
                              <span aria-hidden="true" className="text-[#94A3B8]">
                                ·
                              </span>
                              <span className="font-semibold text-[#0F172A]">
                                {notif.medication.name} {notif.medication.dose}
                              </span>
                              <span aria-hidden="true" className="text-[#94A3B8]">
                                ·
                              </span>
                              <span className="font-mono text-[#475569] tabular-nums">
                                {notif.timestamp}
                              </span>
                            </div>
                            <h3 className="text-base font-bold text-[#0F172A] leading-snug">
                              {notif.push_notification.title}
                            </h3>
                            <p className="text-sm text-[#334155] leading-snug line-clamp-2">
                              {notif.push_notification.body}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {notif.acknowledged ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E8345] px-3 py-2 rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] whitespace-nowrap">
                              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              Acknowledged by {notif.acknowledgedBy ?? state.caregiverName}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                isPinSelected ? closeAckPinPanel() : openAckPinPanel(notif.id)
                              }
                              aria-expanded={isPinSelected}
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0A2540] hover:bg-[#13355A] text-white text-xs font-bold whitespace-nowrap transition-colors"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              {isPinSelected ? 'Cancel PIN' : 'Caregiver Acknowledge (PIN)'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#475569] pt-1 border-t border-[#E2E8F0]">
                        <span>
                          Recipient: {notif.recipient.name} ({notif.recipient.device_channel})
                        </span>
                        <span>Patient: {notif.patient_name}</span>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Right 5 Cols: Dedicated Caregiver PIN Verification Pad */}
            <div className="col-span-5 min-h-0 flex flex-col">
              {activePinNotif ? (
                <div
                  data-testid="caregiver-ack-pin-panel"
                  className="h-full rounded-2xl bg-white border-2 border-[#0052CC] shadow-md p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#EBF4FF] border border-[#C2DCFF] flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[#0F172A] leading-tight">
                        Caregiver PIN Required
                      </h3>
                      <p className="text-xs text-[#475569] mt-0.5">
                        Confirming{' '}
                        <span className="font-semibold text-[#0F172A]">
                          {activePinNotif.medication.name} {activePinNotif.medication.dose}
                        </span>{' '}
                        · Demo PIN:{' '}
                        <span className="font-mono font-bold text-[#0052CC]">
                          {CAREGIVER_PIN_CODE}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor={`caregiver-pin-${activePinNotif.id}`}
                      className="sr-only"
                    >
                      4-Digit Caregiver PIN
                    </label>
                    <input
                      id={`caregiver-pin-${activePinNotif.id}`}
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      autoComplete="off"
                      placeholder="••••"
                      value={ackPinInput}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setAckPinInput(digitsOnly);
                        setAckPinError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && ackPinInput.length === 4) {
                          handleConfirmAckPin(activePinNotif.id);
                        }
                      }}
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] font-mono text-2xl tracking-[0.4em] text-center text-[#0F172A] focus:outline-2 focus:outline-[#0052CC]"
                    />
                    {ackPinError && (
                      <p role="alert" className="text-xs font-bold text-[#DC2626] mt-1">
                        {ackPinError}
                      </p>
                    )}
                  </div>

                  <div
                    aria-label="Caregiver PIN touch keypad"
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', '⌫'].map(
                      (key) => {
                        if (key === 'Clear') {
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => {
                                setAckPinInput('');
                                setAckPinError(null);
                              }}
                              className="min-h-[44px] rounded-xl bg-[#F0F4F8] border border-[#D8E2EC] hover:bg-[#E2EBF4] text-xs font-bold text-[#475569]"
                            >
                              Clear
                            </button>
                          );
                        }
                        if (key === '⌫') {
                          return (
                            <button
                              key={key}
                              type="button"
                              aria-label="Delete last digit"
                              onClick={() => {
                                setAckPinInput((prev) => prev.slice(0, -1));
                                setAckPinError(null);
                              }}
                              className="min-h-[44px] rounded-xl bg-[#F0F4F8] border border-[#D8E2EC] hover:bg-[#E2EBF4] text-base font-bold text-[#475569]"
                            >
                              ⌫
                            </button>
                          );
                        }
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleAckPinDigit(key)}
                            className="min-h-[44px] rounded-xl bg-white border border-[#D8E2EC] hover:bg-[#EBF4FF] text-lg font-bold font-mono text-[#0F172A]"
                          >
                            {key}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={ackPinInput.length !== 4}
                      onClick={() => handleConfirmAckPin(activePinNotif.id)}
                      className="btn-clinical-primary min-h-[46px] flex-1 px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap"
                    >
                      Verify PIN &amp; Acknowledge
                    </button>
                    <button
                      type="button"
                      onClick={closeAckPinPanel}
                      className="min-h-[46px] px-4 py-2 rounded-xl border border-[#D8E2EC] bg-white hover:bg-[#F0F4F8] text-[#0F172A] text-sm font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full rounded-2xl bg-white border border-[#D8E2EC] shadow-sm p-6 flex flex-col justify-center items-center text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#EBF4FF] border border-[#C2DCFF] flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6 text-[#0052CC]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#0A2540]">
                    Caregiver PIN Protection
                  </h3>
                  <p className="text-sm text-[#475569] max-w-xs leading-relaxed">
                    Only {state.caregiverName} can clear push alerts using her 4-digit Caregiver
                    PIN (<span className="font-mono font-bold text-[#0052CC]">{CAREGIVER_PIN_CODE}</span>), preventing accidental dismissal.
                  </p>
                  {unacknowledgedAlerts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => openAckPinPanel(unacknowledgedAlerts[0].id)}
                      className="btn-clinical-primary min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-bold inline-flex items-center gap-2 mt-1"
                    >
                      <Bell className="w-4 h-4" aria-hidden="true" />
                      Enter PIN to Acknowledge Next Alert
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0E8345] mt-1">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      All caregiver alerts acknowledged
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: MEDICATION HISTORY */}
      {activeSubTab === 'HISTORY' && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <MedicationHistoryTab
            entries={state.medicationHistory}
            patientFirstName={state.patientFirstName}
          />
        </div>
      )}

      {/* TAB 4: MANUAL SETUP */}
      {activeSubTab === 'MANUAL_SETUP' && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <BackendMedicationSetupPanel
            onAddScheduled={onAddScheduled}
            onAddPrn={onAddPrn}
          />
        </div>
      )}
    </div>
  );
}
