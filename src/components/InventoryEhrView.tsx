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

  // Caregiver PIN state
  const [pinTargetNotifId, setPinTargetNotifId] = useState<string | null>(null);
  const [ackPinInput, setAckPinInput] = useState('');
  const [ackPinError, setAckPinError] = useState<string | null>(null);

  const unacknowledgedAlerts = state.caregiverNotifications.filter((n) => !n.acknowledged);

  // Paginated caregiver alerts (3 per page)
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
      <div className="shrink-0 space-y-2 pb-2 border-b border-[#E3E0D7]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1
                data-testid="inventory-header-title"
                className="font-display text-xl lg:text-2xl font-semibold text-[#192321] leading-tight whitespace-nowrap"
              >
                {copy.inventory.headerTitle}
              </h1>
              {state.scheduleMode === 'EPIC_MYCHART_EHR' && (
                <span
                  data-testid="live-fhir-sync-badge"
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#388BFD]/15 border border-[#388BFD] text-[#1D4ED8] text-xs font-semibold whitespace-nowrap"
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
              className="inline-flex items-center p-0.5 bg-[#0D1117] border border-[#30363D] rounded-xl"
            >
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('MANUAL_SETUP')}
                aria-pressed={state.scheduleMode === 'MANUAL_SETUP'}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  state.scheduleMode === 'MANUAL_SETUP'
                    ? 'bg-[#388BFD] text-white'
                    : 'text-[#C9D1D9] hover:text-white'
                }`}
              >
                {copy.inventory.manualEntryToggle}
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('EPIC_MYCHART_EHR')}
                aria-pressed={state.scheduleMode === 'EPIC_MYCHART_EHR'}
                className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  state.scheduleMode === 'EPIC_MYCHART_EHR'
                    ? 'bg-[#388BFD] text-white'
                    : 'text-[#C9D1D9] hover:text-white'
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
                  className={`min-h-[38px] px-3.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors border ${
                    isSelected
                      ? 'bg-[#161B22] text-[#F0F6FC] border-[#388BFD]'
                      : 'bg-white text-[#3E4946] border-[#E3E0D7] hover:bg-[#FAF9F5]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-[#52605C]">
            <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preferred Pharmacy:</span>
            <button
              type="button"
              onClick={() =>
                onSelectPharmacy(state.selectedPharmacy === 'Walgreens' ? 'CVS' : 'Walgreens')
              }
              className="font-semibold text-[#192321] underline underline-offset-2"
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
              <h2 className="font-display text-xl font-semibold text-[#192321]">
                Caregiver Push Notifications ({state.caregiverName})
              </h2>
              <p className="text-xs text-[#52605C]">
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
                    className="min-h-[42px] px-2.5 rounded-xl border border-[#D4D0C5] bg-white disabled:opacity-40 text-xs font-semibold text-[#192321]"
                    aria-label="Previous alerts page"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-xs font-semibold text-[#52605C] px-1">
                    {safeAlertPage}/{totalAlertPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeAlertPage >= totalAlertPages}
                    onClick={() => setAlertPage((p) => Math.min(totalAlertPages, p + 1))}
                    className="min-h-[42px] px-2.5 rounded-xl border border-[#D4D0C5] bg-white disabled:opacity-40 text-xs font-semibold text-[#192321]"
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
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#FAF9F5] text-sm font-semibold text-[#192321] whitespace-nowrap"
                >
                  Simulate Missed 8:00 AM Dose
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-12 gap-4 overflow-hidden">
            {/* Left 7 Cols: Caregiver Alerts List (NO View Push Payload button) */}
            <div className="col-span-7 flex flex-col gap-2.5 min-h-0 overflow-hidden">
              {pagedAlerts.length === 0 ? (
                <div className="flex-1 rounded-2xl bg-white border border-[#E3E0D7] p-6 flex items-center justify-center text-base text-[#52605C]">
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
                      className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-2.5 transition-colors ${
                        isPinSelected
                          ? 'border-[#1B6B58] ring-2 ring-[#1B6B58]/20'
                          : 'border-[#E3E0D7]'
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
                                className={`font-semibold ${
                                  isMissed ? 'text-[#991B1B]' : 'text-[#92400E]'
                                }`}
                              >
                                {isMissed ? 'Alert: Missed Dose' : 'Alert: Low Supply'}
                              </span>
                              <span aria-hidden="true" className="text-[#B8B3A7]">
                                ·
                              </span>
                              <span className="font-medium text-[#192321]">
                                {notif.medication.name} {notif.medication.dose}
                              </span>
                              <span aria-hidden="true" className="text-[#B8B3A7]">
                                ·
                              </span>
                              <span className="font-mono text-[#52605C] tabular-nums">
                                {notif.timestamp}
                              </span>
                            </div>
                            <h3 className="text-base font-semibold text-[#192321] leading-snug">
                              {notif.push_notification.title}
                            </h3>
                            <p className="text-sm text-[#3E4946] leading-snug line-clamp-2">
                              {notif.push_notification.body}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {notif.acknowledged ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B6B58] px-3 py-2 rounded-xl bg-[#EEF6F3] border border-[#C6E0D6] whitespace-nowrap">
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
                              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#192321] hover:bg-[#2B3A37] text-white text-xs font-semibold whitespace-nowrap"
                            >
                              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              {isPinSelected ? 'Cancel PIN' : 'Caregiver Acknowledge (PIN)'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#52605C] pt-1 border-t border-[#F0EFE9]">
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
                  className="h-full rounded-2xl bg-white border-2 border-[#1B6B58] p-4 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#EEF6F3] border border-[#C6E0D6] flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4 text-[#1B6B58]" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-[#192321] leading-tight">
                        Caregiver PIN Required
                      </h3>
                      <p className="text-xs text-[#52605C] mt-0.5">
                        Confirming{' '}
                        <span className="font-semibold text-[#192321]">
                          {activePinNotif.medication.name} {activePinNotif.medication.dose}
                        </span>{' '}
                        · Demo PIN:{' '}
                        <span className="font-mono font-semibold text-[#192321]">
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
                      className="w-full min-h-[46px] px-4 rounded-xl bg-[#FAF9F5] border border-[#CFCAC0] font-mono text-2xl tracking-[0.4em] text-center text-[#192321] focus:outline-2 focus:outline-[#1B6B58]"
                    />
                    {ackPinError && (
                      <p role="alert" className="text-xs font-semibold text-[#991B1B] mt-1">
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
                              className="min-h-[44px] rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] hover:bg-[#ECEAE2] text-xs font-semibold text-[#52605C]"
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
                              className="min-h-[44px] rounded-xl bg-[#FAF9F5] border border-[#D4D0C5] hover:bg-[#ECEAE2] text-base font-semibold text-[#52605C]"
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
                            className="min-h-[44px] rounded-xl bg-white border border-[#D4D0C5] hover:bg-[#F0EEE6] text-lg font-semibold font-mono text-[#192321]"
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
                      className="min-h-[46px] flex-1 px-4 py-2 rounded-xl bg-[#1B6B58] hover:bg-[#155747] disabled:opacity-40 text-white text-sm font-semibold whitespace-nowrap"
                    >
                      Verify PIN &amp; Acknowledge
                    </button>
                    <button
                      type="button"
                      onClick={closeAckPinPanel}
                      className="min-h-[46px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#F0EEE6] text-[#192321] text-sm font-semibold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="h-full rounded-2xl bg-[#FAF9F5] border border-[#E3E0D7] p-6 flex flex-col justify-center items-center text-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-[#DDD9CE] flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6 text-[#1B6B58]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#192321]">
                    Caregiver PIN Protection
                  </h3>
                  <p className="text-sm text-[#52605C] max-w-xs leading-relaxed">
                    Only {state.caregiverName} can clear push alerts using her 4-digit Caregiver
                    PIN (<span className="font-mono font-semibold text-[#192321]">{CAREGIVER_PIN_CODE}</span>), preventing accidental dismissal.
                  </p>
                  {unacknowledgedAlerts.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => openAckPinPanel(unacknowledgedAlerts[0].id)}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#192321] hover:bg-[#2B3A37] text-white text-sm font-semibold inline-flex items-center gap-2 mt-1"
                    >
                      <Bell className="w-4 h-4" aria-hidden="true" />
                      Enter PIN to Acknowledge Next Alert
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B6B58] mt-1">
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

      {/* TAB 3: MEDICATION HISTORY (PAGINATED ZERO-SCROLL) */}
      {activeSubTab === 'HISTORY' && (
        <div className="flex-1 min-h-0 overflow-hidden">
          <MedicationHistoryTab
            entries={state.medicationHistory}
            patientFirstName={state.patientFirstName}
          />
        </div>
      )}

      {/* TAB 4: MANUAL SETUP (BACKEND FORMULARY DROPDOWN) */}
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
