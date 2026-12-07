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
          className="shrink-0 rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] px-4 py-2.5 flex items-center justify-between gap-3 text-[#065F46] shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#0E8345] shrink-0" aria-hidden="true" />
            <p className="text-xs font-bold leading-snug">{refillToast}</p>
          </div>
          <button
            type="button"
            aria-label="Dismiss refill confirmation"
            onClick={() => setRefillToast(null)}
            className="w-7 h-7 rounded-lg bg-white/80 hover:bg-white text-[#065F46] flex items-center justify-center shrink-0 border border-[#A7F3D0]"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Side-by-Side 5-Col / 7-Col Crisp White Clinical Split-Pane */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-3.5 overflow-hidden">
        {/* LEFT PANE (5 Columns): Medication Triage List sorted by urgency */}
        <section
          aria-label="Medication Triage List"
          data-testid="triage-list-pane"
          className="col-span-5 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] shrink-0">
            <h2 className="text-sm font-bold text-[#0A2540]">
              {copy.inventory.triageListTitle}
            </h2>
            <span className="text-[11px] font-mono font-medium text-[#64748B]">
              Sorted by stock urgency
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-0.5">
            {triageItems.map((item) => {
              const isSelected = item.id === selectedItem.id;
              const pct = Math.max(8, Math.round((item.dosesRemaining / item.maxCapacity) * 100));

              const badgeStyle =
                item.statusTone === 'URGENT'
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                  : item.statusTone === 'PRN'
                    ? 'bg-[#EBF4FF] border-[#C2DCFF] text-[#004085]'
                    : 'bg-[#E8F5E9] border-[#A7F3D0] text-[#0E8345]';

              const barFill =
                item.statusTone === 'URGENT'
                  ? 'bg-[#D97706]'
                  : item.statusTone === 'PRN'
                    ? 'bg-[#00A3E0]'
                    : 'bg-[#0E8345]';

              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`triage-item-${item.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-all duration-150 flex flex-col gap-2 focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                    isSelected
                      ? 'bg-[#EBF4FF] border-2 border-[#0052CC] shadow-xs'
                      : 'bg-[#F8FAFC] hover:bg-[#F0F4F8] border-[#D8E2EC]'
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
                        <p className="text-sm font-bold text-[#0F172A] truncate leading-tight">
                          {item.fullName}
                        </p>
                        <p className="text-[11px] font-medium text-[#475569] mt-0.5">
                          {item.statusTone === 'PRN'
                            ? 'PRN As-Needed Stock'
                            : item.statusTone === 'URGENT'
                              ? 'Urgent Refill Warning'
                              : 'Ample Stock'}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap shrink-0 ${badgeStyle}`}
                    >
                      {item.statusTone === 'URGENT' && (
                        <AlertTriangle className="w-3 h-3 text-[#D97706]" aria-hidden="true" />
                      )}
                      {item.statusTone === 'AMPLE' && (
                        <CheckCircle2 className="w-3 h-3 text-[#0E8345]" aria-hidden="true" />
                      )}
                      {item.statusTone === 'PRN' && (
                        <Info className="w-3 h-3 text-[#0052CC]" aria-hidden="true" />
                      )}
                      <span>{item.statusBadgeText}</span>
                    </span>
                  </div>

                  {/* Micro-progress bar */}
                  <div className="flex items-center gap-2.5">
                    <div className="flex-1 h-2 rounded-full bg-[#E2E8F0] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barFill}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[11px] font-bold text-[#334155] tabular-nums shrink-0">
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
          className="col-span-7 bg-white rounded-2xl border border-[#D8E2EC] shadow-md p-4 flex flex-col justify-between gap-3 min-h-0 overflow-hidden transition-all duration-150"
        >
          {/* Inspector Header */}
          <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-[#E2E8F0] shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <MedicationTypeAvatar
                name={selectedItem.name}
                drugType={selectedItem.drugType}
                size="md"
              />
              <div className="min-w-0">
                <h2
                  data-testid="inspector-clinical-header"
                  className="font-display text-xl font-bold text-[#0A2540] truncate leading-tight"
                >
                  {copy.inventory.clinicalRecordPrefix} {selectedItem.fullName}
                </h2>
                <p className="text-xs font-medium text-[#475569] mt-0.5">
                  {selectedItem.dosesRemaining} of {selectedItem.maxCapacity} doses loaded ·{' '}
                  {selectedItem.drugType}
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 ${
                selectedItem.isLowStock
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                  : selectedItem.statusTone === 'PRN'
                    ? 'bg-[#EBF4FF] border-[#C2DCFF] text-[#004085]'
                    : 'bg-[#E8F5E9] border-[#A7F3D0] text-[#0E8345]'
              }`}
            >
              {selectedItem.statusBadgeText}
            </span>
          </div>

          {/* 3 Structured Clinical Data Modules */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5">
            {/* Module 1: Prescribing Clinician & Verification */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#D8E2EC] p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0052CC]">
                <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.inventory.clinicianModuleTitle}</span>
              </div>
              <p className="text-sm font-bold text-[#0F172A] leading-snug">
                Prescribed by: {selectedItem.prescriber}
              </p>
              <p className="text-xs text-[#334155] font-mono">{selectedItem.lastRenewalAndRx}</p>
              <p className="text-xs text-[#64748B] font-mono">{selectedItem.ndcAndSlot}</p>
            </div>

            {/* Module 2: Safety & Administration Rules */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#D8E2EC] p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E8345]">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{copy.inventory.safetyModuleTitle}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-white border border-[#D8E2EC] p-2.5 space-y-0.5">
                  <span className="block text-[11px] font-bold text-[#475569]">
                    {copy.inventory.foodRequirementLabel}
                  </span>
                  <p className="text-[#0F172A] leading-snug font-medium">
                    {selectedItem.foodRequirement}
                  </p>
                </div>
                <div className="rounded-lg bg-white border border-[#D8E2EC] p-2.5 space-y-0.5">
                  <span className="block text-[11px] font-bold text-[#475569]">
                    {copy.inventory.interactionsLabel}
                  </span>
                  <p className="text-[#0F172A] leading-snug font-medium">
                    {selectedItem.interactionWarning}
                  </p>
                </div>
              </div>
            </div>

            {/* Module 3: Direct Action Fulfillment Bar */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#D8E2EC] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
                  {copy.inventory.fulfillmentModuleTitle}
                </span>
                {isRenewalSent && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0E8345]">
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
                      className="min-h-[46px] px-4 py-2 rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] text-[#0E8345] text-xs font-bold inline-flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#0E8345]" aria-hidden="true" />
                      <span>Refill Order #8841 Dispatched · Walgreens #4012</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid="one-tap-refill-dispatch-btn"
                      onClick={handleDispatchRefill}
                      className="btn-clinical-primary min-h-[46px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2"
                    >
                      <span>{copy.inventory.refillDispatchCta}</span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    data-testid="one-tap-refill-dispatch-btn"
                    onClick={handleDispatchRefill}
                    className="btn-clinical-primary min-h-[46px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2"
                  >
                    <span>{copy.inventory.refillDispatchCta}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="message-dr-vance-btn"
                  onClick={handleOpenRenewalDialog}
                  className="btn-clinical-secondary min-h-[46px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4 text-[#0052CC] shrink-0" aria-hidden="true" />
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
          className="absolute inset-0 z-30 bg-[#0A2540]/55 backdrop-blur-[1px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl bg-white border border-[#D8E2EC] text-[#0F172A] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#0A2540] px-5 py-3.5 border-b-2 border-[#00A3E0] flex items-start justify-between gap-3">
              <div>
                <h3
                  id="dr-vance-renewal-title"
                  className="font-display text-lg font-bold text-white"
                >
                  Message Dr. Sarah Vance, MD for Renewal
                </h3>
                <p className="text-xs text-[#CBD5E1] mt-0.5">
                  Encrypted Epic MyChart Clinician Inbox · {selectedItem.fullName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close renewal dialog"
                onClick={() => setRenewalDialogOpen(false)}
                className="w-8 h-8 rounded-lg bg-white/12 hover:bg-white/22 text-white flex items-center justify-center border border-white/25"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <textarea
                rows={3}
                aria-label="Renewal message to Dr. Sarah Vance"
                value={renewalNote}
                onChange={(e) => setRenewalNote(e.target.value)}
                className="w-full rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] p-3 text-xs text-[#0F172A] focus:outline-2 focus:outline-[#0052CC]"
              />

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRenewalDialogOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F0F4F8] hover:bg-[#E2EBF4] border border-[#D8E2EC] text-[#334155] text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="confirm-dr-vance-msg-btn"
                  onClick={handleConfirmRenewal}
                  className="btn-clinical-primary min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  Send Renewal Request
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
