import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Lock,
  RefreshCw,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AddPrnMedicationInput,
  AddScheduledMedicationInput,
  CAREGIVER_PIN_CODE,
  REFILL_REMINDER_THRESHOLD,
  verifyCaregiverPin,
} from '../engine/hmiEngine';
import {
  HmiState,
  PharmacyPartner,
  ScheduleMode,
  ScheduledMedication,
} from '../engine/types';
import { BackendMedicationSetupPanel } from './BackendMedicationSetupPanel';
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

const HOPPER_PAGE_SIZE = 6;
const ALERT_PAGE_SIZE = 3;

export function InventoryEhrView({
  state,
  onOrderRefill,
  onRequestMyChartRefill,
  onSelectPharmacy,
  onSendPcpRenewal,
  onSetScheduleMode,
  onUpdateManualSchedule,
  onAddScheduled,
  onAddPrn,
  onOpenRefillForMed,
  onAcknowledgeNotification,
  onSimulateMissedDose,
}: InventoryEhrViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<InventorySubTab>('REFILLS');
  const [hopperPage, setHopperPage] = useState(1);
  const [alertPage, setAlertPage] = useState(1);

  // Modal state for PCP renewal & Manual schedule edit (keeps main view zero-scroll)
  const [pcpDraftMed, setPcpDraftMed] = useState<ScheduledMedication | null>(null);
  const [pcpDraftText, setPcpDraftText] = useState('');
  const [editingMed, setEditingMed] = useState<ScheduledMedication | null>(null);
  const [editTime, setEditTime] = useState('');
  const [editFoodRule, setEditFoodRule] =
    useState<ScheduledMedication['foodRule']>('Take with Food');

  // Caregiver PIN state
  const [pinTargetNotifId, setPinTargetNotifId] = useState<string | null>(null);
  const [ackPinInput, setAckPinInput] = useState('');
  const [ackPinError, setAckPinError] = useState<string | null>(null);
  const [ehrSyncFlash, setEhrSyncFlash] = useState(false);

  const refillReminderMeds = state.scheduledMeds.filter(
    (m) => m.dosesLeft < REFILL_REMINDER_THRESHOLD
  );
  const unacknowledgedAlerts = state.caregiverNotifications.filter((n) => !n.acknowledged);

  // Paginated hopper cards (2 cols × 3 rows = 6 per page)
  const totalHopperPages = Math.max(1, Math.ceil(state.scheduledMeds.length / HOPPER_PAGE_SIZE));
  const safeHopperPage = Math.min(hopperPage, totalHopperPages);
  const pagedHopperMeds = state.scheduledMeds.slice(
    (safeHopperPage - 1) * HOPPER_PAGE_SIZE,
    safeHopperPage * HOPPER_PAGE_SIZE
  );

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

  const openPcpComposer = (med: ScheduledMedication) => {
    setPcpDraftMed(med);
    setPcpDraftText(
      `Hello ${state.pcpName}, ${state.patientName}'s prescription for ${med.name} ${med.dose} has ${med.refillsRemaining} refills remaining. Please authorize a 90-day renewal to ${state.selectedPharmacy}.`
    );
  };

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

  const handleSyncNow = () => {
    onSetScheduleMode('EPIC_MYCHART_EHR');
    setEhrSyncFlash(true);
    setTimeout(() => setEhrSyncFlash(false), 1800);
  };

  const startEditingManual = (med: ScheduledMedication) => {
    setEditingMed(med);
    setEditTime(med.scheduledTimeLabel);
    setEditFoodRule(med.foodRule);
  };

  const handleSwitchScheduleMode = (mode: ScheduleMode) => {
    onSetScheduleMode(mode);
    if (mode === 'MANUAL_SETUP') {
      setActiveSubTab('MANUAL_SETUP');
    }
  };

  return (
    <div className="h-full overflow-hidden flex flex-col px-6 py-3 gap-2.5">
      {/* Compact Header + Pharmacy + Schedule Mode + 4 Static Sub-Tabs */}
      <div className="shrink-0 space-y-2 pb-2 border-b border-[#E3E0D7]">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold text-[#192321] leading-tight">
              Inventory, EHR &amp; Care Circle
            </h1>
            <div className="flex items-center gap-2 text-xs text-[#52605C] mt-0.5">
              <span className="font-semibold text-[#1B6B58]">
                {state.scheduleMode === 'EPIC_MYCHART_EHR'
                  ? 'Epic MyChart EHR Connected'
                  : 'Manual Schedule Mode Active'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{state.lastEhrSyncLabel}</span>
              {state.scheduleMode === 'EPIC_MYCHART_EHR' && (
                <button
                  type="button"
                  onClick={handleSyncNow}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-[#1B6B58] hover:bg-[#EEF6F3] rounded-md"
                >
                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                  {ehrSyncFlash ? 'Synced' : 'Sync'}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Pharmacy Switcher */}
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#52605C]" aria-hidden="true" />
              <div className="inline-flex p-0.5 bg-[#EAE7DE] rounded-xl">
                {(['Walgreens', 'CVS'] as PharmacyPartner[]).map((partner) => (
                  <button
                    key={partner}
                    type="button"
                    onClick={() => onSelectPharmacy(partner)}
                    aria-pressed={state.selectedPharmacy === partner}
                    className={`min-h-[40px] px-3 py-1 text-xs font-semibold rounded-lg transition-colors ${
                      state.selectedPharmacy === partner
                        ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                        : 'text-[#52605C] hover:text-[#192321] border border-transparent'
                    }`}
                  >
                    {partner}
                  </button>
                ))}
              </div>
            </div>

            {/* Dual Schedule Mode Toggle */}
            <div
              role="group"
              aria-label="Schedule source mode"
              className="inline-flex items-center p-0.5 bg-[#EAE7DE] rounded-xl"
            >
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('EPIC_MYCHART_EHR')}
                aria-pressed={state.scheduleMode === 'EPIC_MYCHART_EHR'}
                className={`min-h-[40px] px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  state.scheduleMode === 'EPIC_MYCHART_EHR'
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321] border border-transparent'
                }`}
              >
                Epic MyChart EHR
              </button>
              <button
                type="button"
                onClick={() => handleSwitchScheduleMode('MANUAL_SETUP')}
                aria-pressed={state.scheduleMode === 'MANUAL_SETUP'}
                className={`min-h-[40px] px-3 py-1 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  state.scheduleMode === 'MANUAL_SETUP'
                    ? 'bg-white text-[#192321] border border-[#D4D0C5] shadow-xs'
                    : 'text-[#52605C] hover:text-[#192321] border border-transparent'
                }`}
              >
                Manual Schedule Setup
              </button>
            </div>
          </div>
        </div>

        {/* 4 Clean Static Sub-Tabs (Zero Scroll Navigation) */}
        <div
          role="tablist"
          aria-label="Inventory and care circle sections"
          className="flex items-center gap-2"
        >
          {[
            {
              id: 'REFILLS' as const,
              label:
                refillReminderMeds.length > 0
                  ? `Refills & Supply (${refillReminderMeds.length} Low)`
                  : 'Refills & Supply',
            },
            {
              id: 'CAREGIVER' as const,
              label:
                unacknowledgedAlerts.length > 0
                  ? `Caregiver Alerts (${unacknowledgedAlerts.length})`
                  : 'Caregiver Alerts',
            },
            {
              id: 'HISTORY' as const,
              label: 'Medication History',
            },
            {
              id: 'MANUAL_SETUP' as const,
              label: 'Manual Setup',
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
                className={`min-h-[44px] px-4 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors border ${
                  isSelected
                    ? 'bg-[#1B6B58] text-white border-[#1B6B58]'
                    : 'bg-white text-[#3E4946] border-[#E3E0D7] hover:bg-[#FAF9F5]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: REFILLS & LIVE HOPPER SUPPLY */}
      {activeSubTab === 'REFILLS' && (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden">
          {/* Low Supply Refill Reminder Strip (< 7 Doses Left) */}
          {refillReminderMeds.length > 0 && (
            <section
              aria-label="Low supply refill alerts"
              data-testid="refill-mychart-pharmacy-section"
              className="shrink-0 rounded-2xl bg-[#FDF9F0] border border-[#E5C17B] px-4 py-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-[#78350F]">
                    Refill Reminder · Under {REFILL_REMINDER_THRESHOLD} Doses Left (
                    {refillReminderMeds.length})
                  </h2>
                </div>
                <span className="text-xs text-[#78350F]/90">
                  Connect directly to Epic MyChart or {state.selectedPharmacy}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {refillReminderMeds.slice(0, 2).map((med) => (
                  <div
                    key={med.id}
                    className="rounded-xl bg-white border border-[#E8CFA0] px-3.5 py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MedicationTypeAvatar
                        name={med.name}
                        drugType={med.drugType}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-[#192321] truncate">
                          {med.name} {med.dose}
                        </h3>
                        <p className="text-xs text-[#B45309] font-semibold font-mono tabular-nums">
                          {med.dosesLeft}/{med.maxCapacity} left · {med.refillsRemaining} refills
                        </p>
                      </div>
                    </div>

                    {med.myChartRefillRequested ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B58] shrink-0">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        MyChart Sent ({med.myChartRefillRequested.requestId})
                      </span>
                    ) : med.refillOrdered ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B58] shrink-0">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Sent to {med.refillOrdered.pharmacy}
                      </span>
                    ) : (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRequestMyChartRefill(med.id)}
                          className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Request via Epic MyChart
                        </button>
                        <button
                          type="button"
                          onClick={() => onOrderRefill(med.id, state.selectedPharmacy)}
                          className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#B45309] hover:bg-[#92400E] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          Send to {state.selectedPharmacy}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Live Hopper Pill Counter (2-col × 3-row static grid) */}
          <section
            aria-label="Live medication hopper inventory"
            className="flex-1 min-h-0 flex flex-col gap-2 overflow-hidden"
          >
            <div className="flex items-center justify-between shrink-0">
              <h2 className="font-display text-lg font-semibold text-[#192321]">
                Live Hopper Pill Counter ({state.scheduledMeds.length} Scheduled Medications)
              </h2>
              {totalHopperPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeHopperPage <= 1}
                    onClick={() => setHopperPage((p) => Math.max(1, p - 1))}
                    className="min-h-[36px] px-3 rounded-lg border border-[#D4D0C5] bg-white disabled:opacity-40 text-xs font-semibold text-[#192321]"
                  >
                    Prev
                  </button>
                  <span className="font-mono text-xs font-semibold text-[#52605C]">
                    {safeHopperPage}/{totalHopperPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeHopperPage >= totalHopperPages}
                    onClick={() => setHopperPage((p) => Math.min(totalHopperPages, p + 1))}
                    className="min-h-[36px] px-3 rounded-lg border border-[#D4D0C5] bg-white disabled:opacity-40 text-xs font-semibold text-[#192321]"
                  >
                    Next
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 min-h-0 grid grid-cols-2 grid-rows-3 gap-2.5 overflow-hidden">
              {pagedHopperMeds.map((med) => {
                const isLow = med.dosesLeft < REFILL_REMINDER_THRESHOLD;
                const fillPct = Math.round((med.dosesLeft / med.maxCapacity) * 100);

                return (
                  <div
                    key={med.id}
                    className="rounded-2xl bg-white border border-[#E3E0D7] px-4 py-2.5 flex flex-col justify-between min-h-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MedicationTypeAvatar
                          name={med.name}
                          drugType={med.drugType}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-semibold text-[#192321] truncate leading-tight">
                            {med.name} {med.dose}
                          </h3>
                          <p className="text-xs text-[#52605C] font-mono tabular-nums truncate">
                            {med.scheduledTimeLabel} · {med.refillsRemaining} refills left
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono text-sm font-semibold tabular-nums ${
                            isLow ? 'text-[#B45309]' : 'text-[#192321]'
                          }`}
                        >
                          {med.dosesLeft}/{med.maxCapacity}
                        </span>
                        <div className="w-20 h-1.5 rounded-full bg-[#ECEAE2] overflow-hidden mt-1">
                          <div
                            className={`h-full rounded-full ${
                              isLow ? 'bg-[#D97706]' : 'bg-[#1B6B58]'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {med.refillsRemaining === 0 ? (
                          med.pcpRenewalRequested ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B58] truncate">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              Sent to {med.pcpRenewalRequested.doctorName}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openPcpComposer(med)}
                              className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#192321] hover:bg-[#2B3A37] text-white text-xs font-semibold whitespace-nowrap"
                            >
                              Message Dr. PCP for Renewal
                            </button>
                          )
                        ) : med.myChartRefillRequested ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B58] truncate">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            Requested via Epic MyChart
                          </span>
                        ) : med.refillOrdered ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B6B58] truncate">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            Ordered ({med.refillOrdered.pharmacy})
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOrderRefill(med.id, state.selectedPharmacy)}
                            className="min-h-[42px] px-3 py-1.5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-xs font-semibold whitespace-nowrap"
                          >
                            1-Tap Order ({state.selectedPharmacy})
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {state.scheduleMode === 'MANUAL_SETUP' && (
                          <button
                            type="button"
                            onClick={() => startEditingManual(med)}
                            className="min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D4D0C5] bg-white hover:bg-[#F6F5F0] text-[#192321] text-xs font-semibold whitespace-nowrap"
                          >
                            Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenRefillForMed(med.id)}
                          className="min-h-[42px] px-3 py-1.5 rounded-xl border border-[#D4D0C5] bg-[#FAF9F5] hover:bg-[#ECEAE2] text-[#192321] text-xs font-semibold whitespace-nowrap"
                        >
                          Reload
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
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

      {/* Centered Overlay Modal for PCP Renewal Composer (Zero-Scroll Safe) */}
      {pcpDraftMed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Renewal authorization request to ${state.pcpName}`}
          className="fixed inset-0 z-40 bg-[#192321]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-xl bg-white rounded-3xl border border-[#DDD9CE] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MedicationTypeAvatar
                  name={pcpDraftMed.name}
                  drugType={pcpDraftMed.drugType}
                  size="sm"
                />
                <div>
                  <h3 className="text-lg font-semibold text-[#192321]">
                    Renewal Request to {state.pcpName}
                  </h3>
                  <p className="text-xs text-[#52605C]">Direct Epic MyChart Clinical Message</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPcpDraftMed(null)}
                aria-label="Close renewal composer"
                className="min-h-[42px] min-w-[42px] rounded-xl border border-[#D4D0C5] flex items-center justify-center text-[#192321]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <textarea
              rows={4}
              value={pcpDraftText}
              onChange={(e) => setPcpDraftText(e.target.value)}
              className="w-full rounded-xl bg-[#FAF9F5] border border-[#CFCAC0] p-3.5 text-sm text-[#192321]"
            />

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPcpDraftMed(null)}
                className="min-h-[46px] px-4 py-2 rounded-xl border border-[#D4D0C5] bg-white text-sm font-semibold text-[#192321]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSendPcpRenewal(pcpDraftMed.id, pcpDraftText);
                  setPcpDraftMed(null);
                }}
                className="min-h-[46px] inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                Send Renewal Request
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Overlay Modal for Manual Schedule Editing (Zero-Scroll Safe) */}
      {editingMed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit schedule for ${editingMed.name}`}
          className="fixed inset-0 z-40 bg-[#192321]/45 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white rounded-3xl border border-[#DDD9CE] shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <MedicationTypeAvatar
                  name={editingMed.name}
                  drugType={editingMed.drugType}
                  size="sm"
                />
                <h3 className="text-lg font-semibold text-[#192321]">
                  Edit {editingMed.name} {editingMed.dose}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingMed(null)}
                aria-label="Close schedule editor"
                className="min-h-[42px] min-w-[42px] rounded-xl border border-[#D4D0C5] flex items-center justify-center text-[#192321]"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-[#192321]">
                Scheduled Time
                <input
                  type="text"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-[#FAF9F5] border border-[#CFCAC0] text-base text-[#192321]"
                />
              </label>
              <label className="block text-sm font-semibold text-[#192321]">
                Food Instruction
                <select
                  value={editFoodRule}
                  onChange={(e) =>
                    setEditFoodRule(e.target.value as ScheduledMedication['foodRule'])
                  }
                  className="mt-1 w-full min-h-[46px] px-3.5 rounded-xl bg-[#FAF9F5] border border-[#CFCAC0] text-base text-[#192321]"
                >
                  <option value="Take with Food">Take with Food</option>
                  <option value="Empty Stomach">Empty Stomach</option>
                  <option value="With or Without Food">With or Without Food</option>
                </select>
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setEditingMed(null)}
                className="min-h-[46px] px-4 rounded-xl border border-[#D4D0C5] bg-white text-sm font-semibold text-[#192321]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (editTime.trim()) {
                    onUpdateManualSchedule(editingMed.id, editTime.trim(), editFoodRule);
                    setEditingMed(null);
                  }
                }}
                className="min-h-[46px] px-5 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold"
              >
                Save Schedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
