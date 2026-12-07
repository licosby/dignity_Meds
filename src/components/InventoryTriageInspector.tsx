import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Info,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { getLocalizedCopy } from '../engine/i18n';
import { HmiState, PharmacyPartner } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface InventoryTriageInspectorProps {
  state: HmiState;
  onOrderRefill: (medId: string, pharmacy: PharmacyPartner) => void;
  onSendPcpRenewal: (medId: string, customMessage?: string) => void;
}

interface TriageRecordItem {
  id: string;
  name: string;
  dose: string;
  fullName: string;
  drugType: 'RX' | 'OTC';
  dosesRemaining: number;
  maxCapacity: number;
  statusTone: 'URGENT' | 'AMPLE' | 'PRN';
  statusBadgeText: string;
  prescriber: string;
  lastRenewalAndRx: string;
  ndcAndSlot: string;
  foodRequirement: string;
  interactionWarning: string;
  isLowStock: boolean;
}

function buildTriageItems(state: HmiState): TriageRecordItem[] {
  const lisinopril = state.scheduledMeds.find((m) => m.id === 'lisinopril-10');
  const metformin = state.scheduledMeds.find((m) => m.id === 'metformin-500');
  const atorvastatin = state.scheduledMeds.find((m) => m.id === 'atorvastatin-20');
  const ibuprofen = state.prnMeds.find((m) => m.id === 'ibuprofen-200');

  const lisinoprilDoses = lisinopril && lisinopril.dosesLeft < 6 ? lisinopril.dosesLeft : 5;
  const ibuprofenDoses = ibuprofen?.dosesLeft ?? 14;

  return [
    {
      id: 'lisinopril-10',
      name: 'Lisinopril',
      dose: '10mg',
      fullName: 'Lisinopril 10mg',
      drugType: 'RX',
      dosesRemaining: lisinoprilDoses,
      maxCapacity: 30,
      statusTone: 'URGENT',
      statusBadgeText: `${lisinoprilDoses} Doses Remaining`,
      prescriber: 'Dr. Sarah Vance, MD (Internal Medicine, City Health Clinic)',
      lastRenewalAndRx: 'Last Rx Renewal: Nov 14, 2026 · Rx #948201-B',
      ndcAndSlot: 'NDC Lot: 68180-517-01 · Carousel Compartment: Tray Slot #4',
      foodRequirement: 'Take with breakfast or morning snack.',
      interactionWarning: 'No known adverse interactions with active regimen.',
      isLowStock: true,
    },
    {
      id: 'metformin-500',
      name: 'Metformin',
      dose: '500mg',
      fullName: 'Metformin 500mg',
      drugType: 'RX',
      dosesRemaining: metformin && metformin.dosesLeft > 20 ? metformin.dosesLeft : 22,
      maxCapacity: 30,
      statusTone: 'AMPLE',
      statusBadgeText: '22 Doses Remaining',
      prescriber: 'Dr. Sarah Vance, MD (Internal Medicine, City Health Clinic)',
      lastRenewalAndRx: 'Last Rx Renewal: Nov 02, 2026 · Rx #948114-A',
      ndcAndSlot: 'NDC Lot: 00378-7185-01 · Carousel Compartment: Tray Slot #9',
      foodRequirement: 'Take with lunch or midday meal to prevent stomach upset.',
      interactionWarning: 'No known adverse interactions with active regimen.',
      isLowStock: false,
    },
    {
      id: 'atorvastatin-20',
      name: 'Atorvastatin',
      dose: '20mg',
      fullName: 'Atorvastatin 20mg',
      drugType: 'RX',
      dosesRemaining: atorvastatin && atorvastatin.dosesLeft > 25 ? atorvastatin.dosesLeft : 28,
      maxCapacity: 30,
      statusTone: 'AMPLE',
      statusBadgeText: '28 Doses Remaining',
      prescriber: 'Dr. Sarah Vance, MD (Internal Medicine, City Health Clinic)',
      lastRenewalAndRx: 'Last Rx Renewal: Oct 29, 2026 · Rx #947882-C',
      ndcAndSlot: 'NDC Lot: 00071-0156-23 · Carousel Compartment: Tray Slot #14',
      foodRequirement: 'Take with or without food in the evening (within 2 hours of dinner).',
      interactionWarning: 'Avoid large quantities of grapefruit juice; safe with active regimen.',
      isLowStock: false,
    },
    {
      id: 'ibuprofen-200',
      name: 'Ibuprofen',
      dose: '200mg',
      fullName: 'Ibuprofen 200mg',
      drugType: 'OTC',
      dosesRemaining: ibuprofenDoses,
      maxCapacity: 30,
      statusTone: 'PRN',
      statusBadgeText: `${ibuprofenDoses} Doses Remaining`,
      prescriber: 'Dr. Sarah Vance, MD (PRN Standing Order · City Health Clinic)',
      lastRenewalAndRx: 'Standing PRN Order · Reviewed Nov 14, 2026 · Order #PRN-204',
      ndcAndSlot: 'NDC Lot: 00573-0164-20 · Carousel Compartment: PRN Well #1',
      foodRequirement: 'Take with a full glass of water and food; mandatory 4-hour interval guard.',
      interactionWarning:
        'Use sparingly alongside Lisinopril 10mg to protect kidneys; PRN lockout enforced.',
      isLowStock: false,
    },
  ];
}

export function InventoryTriageInspector({
  state,
  onOrderRefill,
  onSendPcpRenewal,
}: InventoryTriageInspectorProps) {
  const copy = getLocalizedCopy(state.language);
  const triageItems = buildTriageItems(state);
  const [selectedId, setSelectedId] = useState<string>(triageItems[0].id);
  const [dispatchedIds, setDispatchedIds] = useState<Record<string, boolean>>({});
  const [refillToast, setRefillToast] = useState<string | null>(null);
  const [renewalDialogOpen, setRenewalDialogOpen] = useState(false);
  const [renewalNote, setRenewalNote] = useState('');
  const [renewalSentIds, setRenewalSentIds] = useState<Record<string, boolean>>({});

  const selectedItem = triageItems.find((item) => item.id === selectedId) ?? triageItems[0];
  const isDispatched = Boolean(dispatchedIds[selectedItem.id]);
  const isRenewalSent = Boolean(renewalSentIds[selectedItem.id]);

  const handleDispatchRefill = () => {
    setDispatchedIds((prev) => ({ ...prev, [selectedItem.id]: true }));
    onOrderRefill(selectedItem.id, 'Walgreens');
    setRefillToast(copy.inventory.refillDispatchToast);
  };

  const handleOpenRenewalDialog = () => {
    setRenewalNote(
      `Hello Dr. Sarah Vance, please authorize a 90-day renewal for ${state.patientName}'s ${selectedItem.fullName} to Walgreens #4012.`
    );
    setRenewalDialogOpen(true);
  };

  const handleConfirmRenewal = () => {
    onSendPcpRenewal(selectedItem.id, renewalNote);
    setRenewalSentIds((prev) => ({ ...prev, [selectedItem.id]: true }));
    setRenewalDialogOpen(false);
  };

  return (
    <div
      data-testid="inventory-split-pane-inspector"
      className="flex-1 min-h-0 flex flex-col gap-2.5 overflow-hidden relative"
    >
      {/* Confirmation Toast for 1-Tap Refill Dispatch */}
      {refillToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="refill-dispatch-toast"
          className="shrink-0 rounded-xl bg-[#0D1117] border border-[#3FB950] px-4 py-2.5 flex items-center justify-between gap-3 text-[#F0F6FC]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#3FB950] shrink-0" aria-hidden="true" />
            <p className="text-xs font-semibold leading-snug">{refillToast}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss refill confirmation"
            onClick={() => setRefillToast(null)}
            className="w-7 h-7 rounded-lg bg-[#161B22] hover:bg-[#21262D] text-[#8B949E] hover:text-[#F0F6FC] flex items-center justify-center shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Side-by-Side 5-Col / 7-Col High-Contrast Dark Split-Pane */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-3.5 overflow-hidden">
        {/* LEFT PANE (5 Columns): Medication Triage List sorted by urgency */}
        <section
          aria-label="Medication Triage List"
          data-testid="triage-list-pane"
          className="col-span-5 bg-[#161B22] rounded-2xl border border-[#30363D] p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden text-[#F0F6FC]"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#30363D] shrink-0">
            <h2 className="text-sm font-semibold text-[#F0F6FC]">
              {copy.inventory.triageListTitle}
            </h2>
            <span className="text-[11px] font-mono text-[#8B949E]">
              Sorted by stock urgency
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {triageItems.map((item) => {
              const isSelected = item.id === selectedItem.id;
              const pct = Math.max(8, Math.round((item.dosesRemaining / item.maxCapacity) * 100));

              const badgeStyle =
                item.statusTone === 'URGENT'
                  ? 'bg-[#D29922]/15 border-[#D29922] text-[#F0F6FC]'
                  : item.statusTone === 'PRN'
                    ? 'bg-[#388BFD]/15 border-[#388BFD] text-[#F0F6FC]'
                    : 'bg-[#238636]/20 border-[#3FB950] text-[#F0F6FC]';

              const barFill =
                item.statusTone === 'URGENT'
                  ? 'bg-[#D29922]'
                  : item.statusTone === 'PRN'
                    ? 'bg-[#388BFD]'
                    : 'bg-[#3FB950]';

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`triage-item-${item.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-all duration-150 flex flex-col gap-2 focus-visible:outline-2 focus-visible:outline-[#388BFD] ${
                    isSelected
                      ? 'bg-[#0D1117] border-2 border-[#388BFD] shadow-[0_0_0_1px_rgba(56,139,253,0.35)]'
                      : 'bg-[#0D1117]/60 hover:bg-[#0D1117] border-[#30363D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MedicationTypeAvatar
                        name={item.name}
                        drugType={item.drugType}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#F0F6FC] truncate leading-tight">
                          {item.fullName}
                        </p>
                        <p className="text-[11px] text-[#8B949E] mt-0.5">
                          {item.statusTone === 'PRN'
                            ? 'PRN As-Needed Stock'
                            : item.statusTone === 'URGENT'
                              ? 'Urgent Refill Warning'
                              : 'Ample Stock'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 ${badgeStyle}`}
                    >
                      {item.statusTone === 'URGENT' && (
                        <AlertTriangle className="w-3 h-3 text-[#D29922]" aria-hidden="true" />
                      )}
                      {item.statusTone === 'AMPLE' && (
                        <CheckCircle2 className="w-3 h-3 text-[#3FB950]" aria-hidden="true" />
                      )}
                      {item.statusTone === 'PRN' && (
                        <Info className="w-3 h-3 text-[#388BFD]" aria-hidden="true" />
                      )}
                      <span>{item.statusBadgeText}</span>
                    </span>
                  </div>

                  {/* Micro-progress bar */}
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2 rounded-full bg-[#21262D] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barFill}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[#C9D1D9] tabular-nums shrink-0">
                      {item.dosesRemaining}/{item.maxCapacity}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* RIGHT PANE (7 Columns): Deep-Dive Clinical & Refill Inspector */}
        <section
          key={selectedItem.id}
          aria-label="Clinical and Refill Inspector"
          data-testid="triage-inspector-pane"
          className="col-span-7 bg-[#161B22] rounded-2xl border border-[#30363D] p-4 flex flex-col justify-between gap-3 min-h-0 overflow-hidden text-[#F0F6FC] transition-all duration-150"
        >
          {/* Inspector Header */}
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#30363D] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <MedicationTypeAvatar
                name={selectedItem.name}
                drugType={selectedItem.drugType}
                size="md"
              />
              <div className="min-w-0">
                <h2
                  data-testid="inspector-clinical-header"
                  className="font-display text-xl font-semibold text-[#F0F6FC] truncate leading-tight"
                >
                  {copy.inventory.clinicalRecordPrefix} {selectedItem.fullName}
                </h2>
                <p className="text-xs text-[#8B949E] mt-0.5">
                  {selectedItem.dosesRemaining} of {selectedItem.maxCapacity} doses loaded ·{' '}
                  {selectedItem.drugType}
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap shrink-0 ${
                selectedItem.isLowStock
                  ? 'bg-[#D29922]/15 border-[#D29922] text-[#F0F6FC]'
                  : 'bg-[#238636]/20 border-[#3FB950] text-[#F0F6FC]'
              }`}
            >
              {selectedItem.statusBadgeText}
            </span>
          </div>

          {/* 3 Structured Clinical Data Modules (internally scrollable if needed) */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
            {/* Module 1: Prescribing Clinician & Verification */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#388BFD]">
                <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.inventory.clinicianModuleTitle}</span>
              </div>
              <p className="text-sm font-semibold text-[#F0F6FC] leading-snug">
                Prescribed by: {selectedItem.prescriber}
              </p>
              <p className="text-xs text-[#C9D1D9] font-mono">{selectedItem.lastRenewalAndRx}</p>
              <p className="text-xs text-[#8B949E] font-mono">{selectedItem.ndcAndSlot}</p>
            </div>

            {/* Module 2: Safety & Administration Rules */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#3FB950]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.inventory.safetyModuleTitle}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-2.5 space-y-0.5">
                  <span className="block text-[11px] font-semibold text-[#8B949E]">
                    {copy.inventory.foodRequirementLabel}
                  </span>
                  <p className="text-[#F0F6FC] leading-snug font-medium">
                    {selectedItem.foodRequirement}
                  </p>
                </div>
                <div className="rounded-lg bg-[#161B22] border border-[#30363D] p-2.5 space-y-0.5">
                  <span className="block text-[11px] font-semibold text-[#8B949E]">
                    {copy.inventory.interactionsLabel}
                  </span>
                  <p className="text-[#F0F6FC] leading-snug font-medium">
                    {selectedItem.interactionWarning}
                  </p>
                </div>
              </div>
            </div>

            {/* Module 3: Direct Action Fulfillment Bar */}
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#D29922]">
                  {copy.inventory.fulfillmentModuleTitle}
                </span>
                {isRenewalSent && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#3FB950]">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Renewal message sent to Dr. Vance
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {selectedItem.isLowStock || isDispatched ? (
                  isDispatched ? (
                    <div
                      data-testid="refill-dispatched-badge"
                      className="min-h-[46px] px-4 py-2 rounded-xl bg-[#238636]/20 border border-[#3FB950] text-[#F0F6FC] text-xs font-semibold inline-flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#3FB950]" aria-hidden="true" />
                      <span>Refill Order #8841 Dispatched · Walgreens #4012</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="one-tap-refill-dispatch-btn"
                      onClick={handleDispatchRefill}
                      className="min-h-[46px] px-4 py-2 rounded-xl bg-[#388BFD] hover:bg-[#58A6FF] active:scale-[0.99] text-[#0D1117] text-xs font-bold inline-flex items-center gap-2 transition-all"
                    >
                      <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{copy.inventory.refillDispatchCta}</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    data-testid="one-tap-refill-dispatch-btn"
                    onClick={handleDispatchRefill}
                    className="min-h-[46px] px-4 py-2 rounded-xl bg-[#21262D] hover:bg-[#30363D] border border-[#388BFD] text-[#F0F6FC] text-xs font-semibold inline-flex items-center gap-2 transition-all"
                  >
                    <Zap className="w-4 h-4 text-[#388BFD] shrink-0" aria-hidden="true" />
                    <span>{copy.inventory.refillDispatchCta}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="message-dr-vance-btn"
                  onClick={handleOpenRenewalDialog}
                  className="min-h-[46px] px-4 py-2 rounded-xl bg-[#161B22] hover:bg-[#21262D] border border-[#484F58] hover:border-[#F0F6FC] text-[#F0F6FC] text-xs font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[#388BFD] shrink-0" aria-hidden="true" />
                  <span>{copy.inventory.messageDoctorCta}</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Quick-Message Confirmation Dialog for Dr. Vance Renewal */}
      {renewalDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dr-vance-renewal-title"
          data-testid="dr-vance-renewal-dialog"
          onClick={() => setRenewalDialogOpen(false)}
          className="absolute inset-0 z-30 bg-[#0D1117]/75 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-[#161B22] border border-[#388BFD] p-5 text-[#F0F6FC] shadow-2xl space-y-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="dr-vance-renewal-title"
                  className="font-display text-lg font-semibold text-[#F0F6FC]"
                >
                  Message Dr. Sarah Vance, MD for Renewal
                </h3>
                <p className="text-xs text-[#8B949E] mt-0.5">
                  Encrypted Epic MyChart Clinician Inbox · {selectedItem.fullName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close renewal dialog"
                onClick={() => setRenewalDialogOpen(false)}
                className="w-8 h-8 rounded-lg bg-[#21262D] hover:bg-[#30363D] text-[#F0F6FC] flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <textarea
              rows={3}
              aria-label="Renewal message to Dr. Sarah Vance"
              value={renewalNote}
              onChange={(e) => setRenewalNote(e.target.value)}
              className="w-full rounded-xl bg-[#0D1117] border border-[#30363D] p-3 text-xs text-[#F0F6FC] focus:outline-2 focus:outline-[#388BFD]"
            />

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setRenewalDialogOpen(false)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#21262D] hover:bg-[#30363D] text-[#F0F6FC] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="confirm-dr-vance-msg-btn"
                onClick={handleConfirmRenewal}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#388BFD] hover:bg-[#58A6FF] text-[#0D1117] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Send Renewal Request
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
