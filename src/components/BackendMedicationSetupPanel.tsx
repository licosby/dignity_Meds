import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, Layers, Plus, ShieldCheck } from 'lucide-react';
import {
  COMMON_MEDICATION_PAIRINGS,
  CompendiumDrug,
  DrugCategoryType,
  PHARMACEUTICAL_COMPENDIUM,
} from '../engine/drugCatalog';
import {
  AddPrnMedicationInput,
  AddScheduledMedicationInput,
} from '../engine/hmiEngine';
import { ScheduledMedication, SkipRiskLevel } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';

interface BackendMedicationSetupPanelProps {
  onAddScheduled: (input: AddScheduledMedicationInput) => void;
  onAddPrn: (input: AddPrnMedicationInput) => void;
}

const TIME_PRESETS = [
  { label: '7:00 AM (Before Breakfast)', timeLabel: '7:00 AM', minutes: 420 },
  { label: '8:00 AM (Morning)', timeLabel: '8:00 AM', minutes: 480 },
  { label: '12:00 PM (Lunch)', timeLabel: '12:00 PM', minutes: 720 },
  { label: '5:00 PM (Before Dinner)', timeLabel: '5:00 PM', minutes: 1020 },
  { label: '8:00 PM (Evening)', timeLabel: '8:00 PM', minutes: 1200 },
];

const MANUAL_OPTION_VALUE = '__MANUAL__';
const CUSTOM_DOSE_VALUE = '__CUSTOM_DOSE__';

export function BackendMedicationSetupPanel({
  onAddScheduled,
  onAddPrn,
}: BackendMedicationSetupPanelProps) {
  const rxDrugs = useMemo(
    () =>
      PHARMACEUTICAL_COMPENDIUM.filter((d) => d.drugType === 'RX').sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    []
  );
  const otcDrugs = useMemo(
    () =>
      PHARMACEUTICAL_COMPENDIUM.filter((d) => d.drugType === 'OTC').sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    []
  );

  const initialDrug = rxDrugs[0] ?? PHARMACEUTICAL_COMPENDIUM[0];

  const [selectedDrugId, setSelectedDrugId] = useState<string>(initialDrug.id);
  const [selectedDoseOption, setSelectedDoseOption] = useState<string>(initialDrug.defaultStrength);
  const [customDoseText, setCustomDoseText] = useState('');

  const [manualName, setManualName] = useState('');
  const [manualDrugType, setManualDrugType] = useState<DrugCategoryType>('RX');

  const [regimenType, setRegimenType] = useState<'SCHEDULED' | 'PRN'>(initialDrug.defaultRegimen);
  const [timeMinutes, setTimeMinutes] = useState<number>(initialDrug.defaultMinutes);
  const [prnIntervalHours, setPrnIntervalHours] = useState<number>(
    initialDrug.defaultPrnIntervalHours ?? 6
  );
  const [foodRule, setFoodRule] = useState<ScheduledMedication['foodRule']>(
    initialDrug.foodRule
  );
  const [skipRisk, setSkipRisk] = useState<SkipRiskLevel>(initialDrug.skipRiskLevel);
  const [monthlyDoses, setMonthlyDoses] = useState<number>(30);
  const [customNote, setCustomNote] = useState('');

  const [selectedPairingId, setSelectedPairingId] = useState<string>(
    COMMON_MEDICATION_PAIRINGS[0]?.id ?? ''
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isManualDrug = selectedDrugId === MANUAL_OPTION_VALUE;
  const selectedDrug: CompendiumDrug | undefined = isManualDrug
    ? undefined
    : PHARMACEUTICAL_COMPENDIUM.find((d) => d.id === selectedDrugId);

  const handleSelectDrugChange = (nextId: string) => {
    setSelectedDrugId(nextId);
    setFormError(null);
    setStatusMessage(null);

    if (nextId === MANUAL_OPTION_VALUE) {
      setSelectedDoseOption(CUSTOM_DOSE_VALUE);
      setCustomDoseText('');
      return;
    }

    const found = PHARMACEUTICAL_COMPENDIUM.find((d) => d.id === nextId);
    if (found) {
      setSelectedDoseOption(found.defaultStrength);
      setCustomDoseText('');
      setRegimenType(found.defaultRegimen);
      setTimeMinutes(found.defaultMinutes);
      setPrnIntervalHours(found.defaultPrnIntervalHours ?? 6);
      setFoodRule(found.foodRule);
      setSkipRisk(found.skipRiskLevel);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const resolvedName = isManualDrug ? manualName.trim() : selectedDrug?.name ?? '';
    const resolvedDose =
      isManualDrug || selectedDoseOption === CUSTOM_DOSE_VALUE
        ? customDoseText.trim()
        : selectedDoseOption;
    const resolvedDrugType: DrugCategoryType = isManualDrug
      ? manualDrugType
      : selectedDrug?.drugType ?? 'RX';

    if (!resolvedName) {
      setFormError('Please enter the medication name.');
      return;
    }
    if (!resolvedDose) {
      setFormError('Please select or enter a dose strength (e.g., 10mg or 2000 IU).');
      return;
    }

    const preset = TIME_PRESETS.find((t) => t.minutes === timeMinutes) ?? TIME_PRESETS[1];

    if (regimenType === 'PRN') {
      onAddPrn({
        name: resolvedName,
        dose: resolvedDose,
        drugType: resolvedDrugType,
        purpose:
          customNote.trim() || selectedDrug?.whyTakeIt || 'As-needed relief',
        intervalHours: prnIntervalHours,
        dosesLeft: monthlyDoses,
      });
      setStatusMessage(
        `Assigned ${resolvedName} ${resolvedDose} (${resolvedDrugType}) to As-Needed (every ${prnIntervalHours}h).`
      );
    } else {
      onAddScheduled({
        name: resolvedName,
        dose: resolvedDose,
        drugType: resolvedDrugType,
        scheduledTimeLabel: preset.timeLabel,
        scheduledMinutes: preset.minutes,
        foodRule,
        whyTakeIt:
          customNote.trim() ||
          selectedDrug?.whyTakeIt ||
          `Supports daily wellness (${resolvedName}).`,
        skipRiskLevel: skipRisk,
        dosesLeft: monthlyDoses,
        pillShape: selectedDrug?.pillShape,
        pillColorHex: selectedDrug?.pillColorHex,
        imprint: selectedDrug?.imprint,
      });
      setStatusMessage(
        `Assigned ${resolvedName} ${resolvedDose} (${resolvedDrugType}) at ${preset.timeLabel} (${monthlyDoses} monthly doses).`
      );
    }

    if (isManualDrug) {
      setManualName('');
      setCustomDoseText('');
      setCustomNote('');
    }
  };

  const handleApplyPairing = () => {
    const pair = COMMON_MEDICATION_PAIRINGS.find((p) => p.id === selectedPairingId);
    if (!pair) return;
    const addedLabels: string[] = [];

    for (const item of pair.items) {
      const drug = PHARMACEUTICAL_COMPENDIUM.find((d) => d.id === item.drugId);
      if (!drug) continue;
      onAddScheduled({
        name: drug.name,
        dose: item.strength,
        drugType: drug.drugType,
        scheduledTimeLabel: item.timeLabel,
        scheduledMinutes: item.minutes,
        foodRule: drug.foodRule,
        whyTakeIt: drug.whyTakeIt,
        skipRiskLevel: drug.skipRiskLevel,
        dosesLeft: 30,
        pillShape: drug.pillShape,
        pillColorHex: drug.pillColorHex,
        imprint: drug.imprint,
      });
      addedLabels.push(`${drug.name} ${item.strength}`);
    }

    setFormError(null);
    setStatusMessage(`Added paired regimen (${pair.title}): ${addedLabels.join(' + ')}.`);
  };

  const selectedPairing = COMMON_MEDICATION_PAIRINGS.find((p) => p.id === selectedPairingId);
  const previewName = isManualDrug ? manualName.trim() || 'Custom Medication' : selectedDrug?.name ?? '';
  const previewDrugType = isManualDrug ? manualDrugType : selectedDrug?.drugType ?? 'RX';

  return (
    <section
      aria-label="Caregiver and clinician medication setup"
      data-testid="backend-medication-setup"
      className="h-full bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-4 flex flex-col justify-between gap-3 overflow-hidden"
    >
      {/* Top Header + Live Visual Icon Preview */}
      <div className="flex items-center justify-between gap-4 pb-2.5 border-b border-[#E2E8F0] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <MedicationTypeAvatar
            name={previewName}
            drugType={previewDrugType}
            therapeuticClass={selectedDrug?.therapeuticClass}
            size="md"
          />
          <div className="min-w-0">
            <h2 className="font-display text-xl font-bold text-[#0A2540] flex items-center gap-2 leading-tight">
              <ShieldCheck className="w-4 h-4 text-[#0052CC] shrink-0" aria-hidden="true" />
              Caregiver &amp; Clinician Medication Setup
            </h2>
            <p className="text-xs text-[#475569] mt-0.5 truncate">
              Select an Rx or OTC medication from the backend formulary dropdown, apply a paired
              regimen, or enter a custom dose manually.
            </p>
          </div>
        </div>

        {statusMessage && (
          <div
            aria-live="polite"
            className="rounded-xl bg-[#E8F5E9] border border-[#A7F3D0] px-3 py-1.5 flex items-center gap-2 text-[#065F46] max-w-md shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 text-[#0E8345] shrink-0" aria-hidden="true" />
            <p className="text-xs font-bold truncate">{statusMessage}</p>
          </div>
        )}
        {formError && (
          <p
            role="alert"
            className="rounded-xl bg-[#FEE2E2] border border-[#FCA5A5] px-3 py-1.5 text-xs font-bold text-[#DC2626] shrink-0"
          >
            {formError}
          </p>
        )}
      </div>

      {/* Primary Medication Dropdown Form */}
      <form onSubmit={handleSubmit} className="space-y-2.5 flex-1 min-h-0 flex flex-col justify-center">
        <div className="grid grid-cols-12 gap-3">
          <label className="col-span-6 text-xs font-bold text-[#0F172A]">
            Medication (Rx &amp; OTC Formulary)
            <select
              aria-label="Medication Formulary Dropdown"
              value={selectedDrugId}
              onChange={(e) => handleSelectDrugChange(e.target.value)}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#0F172A] focus:outline-2 focus:outline-[#0052CC]"
            >
              <optgroup label="Prescription Medications (Rx)">
                {rxDrugs.map((drug) => (
                  <option key={drug.id} value={drug.id}>
                    {drug.name} — {drug.therapeuticClass} (Rx)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Over-the-Counter Medications (OTC)">
                {otcDrugs.map((drug) => (
                  <option key={drug.id} value={drug.id}>
                    {drug.name} — {drug.therapeuticClass.replace(/\s*\(OTC\)\s*$/i, '')} (OTC)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Manual Dosing Entry">
                <option value={MANUAL_OPTION_VALUE}>
                  Other — Enter Custom Medication Manually
                </option>
              </optgroup>
            </select>
          </label>

          {!isManualDrug && selectedDrug ? (
            <label className="col-span-3 text-xs font-bold text-[#0F172A]">
              Dose / Strength
              <select
                aria-label="Dose Strength Dropdown"
                value={selectedDoseOption}
                onChange={(e) => setSelectedDoseOption(e.target.value)}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm font-mono text-[#0F172A] focus:outline-2 focus:outline-[#0052CC]"
              >
                {selectedDrug.commonStrengths.map((str) => (
                  <option key={str} value={str}>
                    {str}
                  </option>
                ))}
                <option value={CUSTOM_DOSE_VALUE}>Custom dose (enter manually)...</option>
              </select>
            </label>
          ) : (
            <label className="col-span-3 text-xs font-bold text-[#0F172A]">
              Custom Medication Name *
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="e.g., Potassium Chloride"
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#0F172A]"
              />
            </label>
          )}

          <label className="col-span-3 text-xs font-bold text-[#0F172A]">
            Schedule Type
            <select
              value={regimenType}
              onChange={(e) => setRegimenType(e.target.value as 'SCHEDULED' | 'PRN')}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
            >
              <option value="SCHEDULED">Scheduled Daily</option>
              <option value="PRN">As-Needed (PRN)</option>
            </select>
          </label>
        </div>

        {/* Conditional Manual Dose Row OR Pairing Context Note */}
        {isManualDrug || selectedDoseOption === CUSTOM_DOSE_VALUE ? (
          <div className="grid grid-cols-12 gap-3 rounded-xl bg-[#F0F4F8] border border-[#D8E2EC] px-3 py-2">
            <label className="col-span-7 text-xs font-bold text-[#0F172A]">
              Manual Dose / Strength *
              <input
                type="text"
                value={customDoseText}
                onChange={(e) => setCustomDoseText(e.target.value)}
                placeholder="e.g., 10mEq, 15mg, or 2 tablets"
                className="mt-1 w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
              />
            </label>
            {isManualDrug && (
              <label className="col-span-5 text-xs font-bold text-[#0F172A]">
                Category
                <select
                  value={manualDrugType}
                  onChange={(e) => setManualDrugType(e.target.value as DrugCategoryType)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-lg bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
                >
                  <option value="RX">Prescription (Rx)</option>
                  <option value="OTC">Over-the-Counter (OTC)</option>
                </select>
              </label>
            )}
          </div>
        ) : (
          selectedDrug &&
          selectedDrug.commonlyPairedWith.length > 0 && (
            <div className="rounded-xl bg-[#EBF4FF] border border-[#C2DCFF] px-3.5 py-2 text-xs text-[#004085] truncate">
              <span className="font-bold text-[#0A2540]">Commonly paired with: </span>
              {selectedDrug.commonlyPairedWith.join(' · ')}
            </div>
          )
        )}

        {/* Timing, Food Rule, Skip Risk & Monthly Count */}
        <div className="grid grid-cols-4 gap-3">
          {regimenType === 'SCHEDULED' ? (
            <label className="text-xs font-bold text-[#0F172A]">
              Release Time
              <select
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
              >
                {TIME_PRESETS.map((p) => (
                  <option key={p.minutes} value={p.minutes}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="text-xs font-bold text-[#0F172A]">
              Safe Interval (Hours)
              <input
                type="number"
                min={2}
                max={24}
                value={prnIntervalHours}
                onChange={(e) => setPrnIntervalHours(Number(e.target.value))}
                className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm font-mono text-[#0F172A]"
              />
            </label>
          )}

          <label className="text-xs font-bold text-[#0F172A]">
            Food Guidance
            <select
              value={foodRule}
              onChange={(e) =>
                setFoodRule(e.target.value as ScheduledMedication['foodRule'])
              }
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
            >
              <option value="Take with Food">Take with Food</option>
              <option value="Empty Stomach">Empty Stomach</option>
              <option value="With or Without Food">With or Without Food</option>
            </select>
          </label>

          <label className="text-xs font-bold text-[#0F172A]">
            Skip-Risk Level
            <select
              value={skipRisk}
              onChange={(e) => setSkipRisk(e.target.value as SkipRiskLevel)}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A]"
            >
              <option value="LOW">Low Priority</option>
              <option value="MODERATE">Moderate Priority</option>
              <option value="CRITICAL">Critical Priority</option>
            </select>
          </label>

          <label className="text-xs font-bold text-[#0F172A]">
            Monthly Doses Loaded
            <input
              type="number"
              min={1}
              max={30}
              value={monthlyDoses}
              onChange={(e) =>
                setMonthlyDoses(Math.max(1, Math.min(30, Number(e.target.value) || 1)))
              }
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-white border border-[#CBD5E1] text-sm font-mono text-[#0F172A]"
            />
          </label>
        </div>

        {/* Patient Note + Primary Add CTA */}
        <div className="flex items-end justify-between gap-3">
          <label className="flex-1 text-xs font-bold text-[#0F172A]">
            Plain-Language Note for Patient (Optional)
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder={
                selectedDrug?.whyTakeIt ??
                'e.g., Supports healthy heart rhythm and balance.'
              }
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#0F172A]"
            />
          </label>

          <button
            type="submit"
            className="btn-clinical-primary min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Add Medication to Schedule
          </button>
        </div>
      </form>

      {/* Secondary Quick-Select Dropdown for Commonly Paired Regimens */}
      <div className="pt-2.5 border-t border-[#E2E8F0] flex items-end justify-between gap-3 shrink-0">
        <div className="flex-1 min-w-0">
          <label className="block text-xs font-bold text-[#0F172A]">
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#0052CC]" aria-hidden="true" />
              Or Select a Commonly Paired Regimen
            </span>
            <select
              aria-label="Commonly Paired Regimen Dropdown"
              value={selectedPairingId}
              onChange={(e) => setSelectedPairingId(e.target.value)}
              className="mt-1 w-full min-h-[44px] px-3 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-sm text-[#0F172A]"
            >
              {COMMON_MEDICATION_PAIRINGS.map((pair) => (
                <option key={pair.id} value={pair.id}>
                  {pair.title} — {pair.scheduleSummary}
                </option>
              ))}
            </select>
          </label>
          {selectedPairing && (
            <p className="text-[11px] text-[#475569] mt-1 truncate">
              {selectedPairing.clinicalContext}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleApplyPairing}
          className="btn-clinical-secondary min-h-[44px] px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0"
        >
          Add Paired Regimen
        </button>
      </div>
    </section>
  );
}
