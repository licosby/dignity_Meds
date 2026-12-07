import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
} from 'lucide-react';
import {
  REFILL_REMINDER_THRESHOLD,
  formatMinutesToTime,
  getMedicationsNeedingRefill,
  getMonthlySupplyChartData,
  getNextScheduledCupGroup,
  getTimePeriodGroups,
} from '../engine/hmiEngine';
import { getLocalizedCopy } from '../engine/i18n';
import { HmiState } from '../engine/types';
import { MedicationTypeAvatar } from './MedicationTypeAvatar';
import { NextCupScheduleStrip } from './NextCupScheduleStrip';
import { SkipRiskDialGraphic } from './SkipRiskDialGraphic';

interface HomeDashboardViewProps {
  state: HmiState;
  onSelectRiskMed: (medId: string) => void;
  onGoToDispense: (medId?: string) => void;
  onGoToSchedule: () => void;
  onGoToPrn: (prnId?: string) => void;
  onOpenRefillPage: () => void;
}

export function HomeDashboardView({
  state,
  onSelectRiskMed,
  onGoToDispense,
  onGoToSchedule,
  onGoToPrn,
  onOpenRefillPage,
}: HomeDashboardViewProps) {
  const copy = getLocalizedCopy(state.language);
  const greeting = copy.greeting(state.patientFirstName);
  const currentTime = formatMinutesToTime(state.stationMinutes);
  const supplyBars = getMonthlySupplyChartData(state);
  const medsNeedingRefill = getMedicationsNeedingRefill(state);

  const timeGroups = getTimePeriodGroups(state.scheduledMeds);
  const nextCupGroup = getNextScheduledCupGroup(state.scheduledMeds);
  const dueNowGroup = timeGroups.find(
    (g) =>
      g.status === 'DUE_NOW' ||
      g.status === 'CUP_READY' ||
      g.status === 'AWAITING_CONFIRMATION'
  );
  const dueNowMed = dueNowGroup?.meds[0];

  const selectedRiskMed =
    state.scheduledMeds.find((m) => m.id === state.selectedScheduledMedId) ??
    dueNowMed ??
    state.scheduledMeds[0];

  const takenCount = state.scheduledMeds.filter((m) => m.status === 'TAKEN').length;
  const showRefillBanner = medsNeedingRefill.length > 0;

  return (
    <div
      data-testid="home-dashboard-static"
      className="h-full px-6 py-2.5 flex flex-col gap-2.5 overflow-hidden"
    >
      {/* Row 1: Clinical Navy Header */}
      <div className="flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-3 min-w-0">
          <h1 className="font-display text-2xl lg:text-[26px] leading-none font-bold text-[#0A2540] whitespace-nowrap">
            {greeting}
          </h1>
          <p className="text-sm text-[#475569] truncate">
            <span className="tabular-nums font-semibold text-[#0F172A]">
              {takenCount} of {state.scheduledMeds.length}
            </span>{' '}
            daily doses completed
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGoToSchedule}
            className="btn-clinical-secondary min-h-[38px] inline-flex items-center gap-2 px-3.5 py-1 rounded-xl text-sm font-semibold whitespace-nowrap shadow-xs"
          >
            <CalendarClock className="w-4 h-4 text-[#0052CC]" aria-hidden="true" />
            Full Schedule
          </button>
          <div className="font-mono text-2xl font-bold text-[#0A2540] tabular-nums">
            {currentTime}
          </div>
        </div>
      </div>

      {/* Row 2 (Main Focal Point): Today's Dispense Cups — Single Primary Dispense Action */}
      <NextCupScheduleStrip
        timeGroups={timeGroups}
        nextCupGroup={nextCupGroup}
        onSelectCup={(firstMedId) => onGoToDispense(firstMedId)}
      />

      {/* Row 3 (Slim Refill Reminder Strip when < 7 Doses Remain) */}
      {showRefillBanner && (
        <section
          aria-label="Low monthly supply refill reminder"
          data-testid="home-refill-reminder"
          className="shrink-0 rounded-2xl bg-[#FEF3C7] border border-[#F59E0B] px-4 py-1.5 flex items-center justify-between gap-4 shadow-xs"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle
              className="w-4 h-4 text-[#D97706] shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <span className="text-xs font-bold uppercase tracking-wider text-[#92400E] whitespace-nowrap">
                Refill Reminder · Under {REFILL_REMINDER_THRESHOLD} Doses Left
              </span>
              <span aria-hidden="true" className="text-[#D97706]">
                ·
              </span>
              <span className="text-sm font-semibold text-[#78350F] truncate">
                {medsNeedingRefill
                  .map((m) => `${m.name} ${m.dose} (${m.dosesLeft} left)`)
                  .join(' · ')}
              </span>
              <span className="text-xs text-[#78350F]/85 hidden xl:inline">
                — Order via Epic MyChart or {state.selectedPharmacy}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenRefillPage}
            className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            Refill Page
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Row 4: Monthly Supply Bar Chart (7 cols) + Skip-Risk Overview (5 cols) */}
      <div className="flex-1 min-h-0 grid grid-cols-12 gap-3.5 overflow-hidden">
        {/* Monthly Supply Bar Chart */}
        <section
          aria-label="Monthly medication supply bar chart"
          className="col-span-7 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden"
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="font-display text-lg font-bold text-[#0F172A] leading-tight whitespace-nowrap">
                Doses Left for the Month
              </h2>
              <span className="text-xs text-[#475569] truncate">
                30-day supply · Amber &lt;{REFILL_REMINDER_THRESHOLD}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-medium text-[#475569] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0E8345]" aria-hidden="true" />
                Healthy
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" aria-hidden="true" />
                Refill (&lt;7)
              </span>
            </div>
          </div>

          <div
            className="grid grid-cols-3 grid-rows-3 gap-2 flex-1 min-h-0 overflow-y-auto"
            data-testid="monthly-supply-bar-chart"
          >
            {supplyBars.slice(0, 9).map((bar) => {
              const isSelected = bar.id === selectedRiskMed.id;
              return (
                <button
                  key={bar.id}
                  type="button"
                  data-testid="dose-supply-item"
                  onClick={() => {
                    if (bar.needsRefillReminder && bar.regimenType === 'SCHEDULED') {
                      onOpenRefillPage();
                    } else if (bar.regimenType === 'SCHEDULED') {
                      onSelectRiskMed(bar.id);
                    } else {
                      onGoToPrn(bar.id);
                    }
                  }}
                  className={`w-full h-full text-left rounded-xl px-2.5 py-2 border transition-colors flex flex-col justify-between gap-1.5 focus-visible:outline-2 focus-visible:outline-[#0052CC] ${
                    isSelected
                      ? 'bg-[#EBF4FF] border-[#0052CC] shadow-xs'
                      : bar.needsRefillReminder
                        ? 'bg-[#FEF3C7]/60 border-[#F59E0B] hover:bg-[#FEF3C7]'
                        : 'bg-[#F8FAFC] border-[#D8E2EC] hover:bg-[#F0F4F8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MedicationTypeAvatar
                        name={bar.name}
                        drugType={bar.drugType}
                        size="xs"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-semibold text-[#0F172A] truncate leading-tight">
                          {bar.name.replace(' (Low-Dose)', '')}
                        </span>
                        <span className="block text-[10px] font-mono text-[#475569] truncate leading-tight">
                          {bar.dose}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                        bar.needsRefillReminder ? 'text-[#B45309]' : 'text-[#0F172A]'
                      }`}
                    >
                      {bar.dosesLeft}/{bar.monthlyCapacity}
                    </span>
                  </div>

                  <div className="relative w-full h-1.5 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
                    <div
                      className={`h-full rounded-full transition-all ${
                        bar.needsRefillReminder ? 'bg-[#D97706]' : 'bg-[#0E8345]'
                      }`}
                      style={{ width: `${Math.max(5, bar.percentRemaining)}%` }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 w-px border-l border-dashed border-[#92400E]/60"
                      style={{
                        left: `${Math.round((REFILL_REMINDER_THRESHOLD / bar.monthlyCapacity) * 100)}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Visual Skip-Risk Overview Panel */}
        <section
          aria-label="Dashboard skip-risk meter"
          className="col-span-5 bg-white rounded-2xl border border-[#D8E2EC] shadow-sm p-3.5 flex flex-col gap-2.5 min-h-0 overflow-hidden"
        >
          <div className="space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#0F172A] leading-tight">
                Skip-Risk Overview
              </h2>
              <span className="text-xs font-medium text-[#475569]">Tap med to inspect</span>
            </div>

            <div
              role="group"
              aria-label="Select medication to inspect skip risk"
              className="grid grid-cols-3 gap-1.5"
            >
              {state.scheduledMeds.slice(0, 6).map((med) => {
                const active = med.id === selectedRiskMed.id;
                return (
                  <button
                    key={med.id}
                    type="button"
                    onClick={() => onSelectRiskMed(med.id)}
                    aria-pressed={active}
                    className={`min-h-[30px] inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-semibold min-w-0 transition-colors ${
                      active
                        ? 'bg-[#0A2540] text-white shadow-xs'
                        : 'bg-[#F0F4F8] text-[#334155] border border-[#D8E2EC] hover:bg-[#E2EBF4]'
                    }`}
                  >
                    <MedicationTypeAvatar
                      name={med.name}
                      drugType={med.drugType}
                      size="xs"
                      showTooltip={false}
                    />
                    <span className="truncate">{med.name.replace(' (Low-Dose)', '')}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 min-h-0 flex flex-col justify-center overflow-y-auto">
            <SkipRiskDialGraphic
              level={selectedRiskMed.skipRiskLevel}
              medicationName={selectedRiskMed.name}
              dose={selectedRiskMed.dose}
              drugType={selectedRiskMed.drugType}
              explanation={selectedRiskMed.skipRiskExplanation}
              safeWindowEndLabel={selectedRiskMed.safeWindowEndLabel}
              compact
            />
          </div>
        </section>
      </div>
    </div>
  );
}
