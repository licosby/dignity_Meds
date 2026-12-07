import { CheckCircle2, CupSoda } from 'lucide-react';
import { HmiState } from '../engine/types';

interface StationDockProps {
  state: HmiState;
  onLiftCup: () => void;
  onConfirmTaken: () => void;
}

export function StationDock({
  state,
  onLiftCup,
  onConfirmTaken,
}: StationDockProps) {
  const { chassis_light_ring, tray_weight_sensor, optical_sensor } = state.hardware;
  const cupPresent = tray_weight_sensor === 'CUP_PRESENT';
  const cupCount = state.cupMedIds.length;
  const awaitingConfirm = state.awaitingTakeConfirmMedIds.length > 0;
  const awaitingCount = state.awaitingTakeConfirmMedIds.length;

  const ringClass =
    chassis_light_ring === 'GENTLE_PULSE_BLUE'
      ? 'bg-[#00A3E0] chassis-ring-pulse-blue'
      : chassis_light_ring === 'SOLID_GREEN'
        ? 'bg-[#10B981]'
        : chassis_light_ring === 'AMBER_CAUTION'
          ? 'bg-[#D97706]'
          : 'bg-[#CBD5E1]';

  const ringLabel =
    chassis_light_ring === 'GENTLE_PULSE_BLUE'
      ? 'Tray Ring: Gentle Pulse Blue (Dose Ready)'
      : chassis_light_ring === 'SOLID_GREEN'
        ? awaitingConfirm
          ? 'Tray Ring: Solid Green (Tray Empty · Confirm Taken)'
          : 'Tray Ring: Solid Green (Cup Verified)'
        : chassis_light_ring === 'AMBER_CAUTION'
          ? 'Tray Ring: Warm Amber (Attention Needed)'
          : 'Tray Ring: Soft Off';

  const trayStatusText = state.hardwareTelemetry.trayStatusOverride
    ? state.hardwareTelemetry.trayStatusOverride
    : cupPresent
      ? cupCount > 1
        ? `Cup Present (${cupCount} Meds)`
        : 'Cup Present'
      : awaitingConfirm
        ? 'Empty (Confirm Taken)'
        : tray_weight_sensor === 'CUP_REMOVED'
          ? 'Cup Lifted'
          : 'Empty';

  return (
    <footer
      aria-label="Physical station tray and light ring status"
      className="pl-6 lg:pl-8 pr-[210px] h-12 bg-[#E6EEF6] border-t border-[#CBD9E6] flex items-center justify-between gap-4 shrink-0"
    >
      {/* Physical Ambient Chassis Light Ring Strip */}
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          aria-label={ringLabel}
          className={`w-12 h-2.5 rounded-full shrink-0 transition-colors ${ringClass}`}
        />
        <div className="text-sm text-[#334155] truncate">
          <span className="font-semibold text-[#0F172A]">{ringLabel}</span>
          <span aria-hidden="true" className="mx-2 text-[#94A3B8]">
            ·
          </span>
          <span data-testid="station-tray-status">
            Tray:{' '}
            <strong className="font-semibold text-[#0A2540]">{trayStatusText}</strong>
          </span>
          {optical_sensor === 'INSPECTING_WELL' && (
            <>
              <span aria-hidden="true" className="mx-2 text-[#94A3B8]">
                ·
              </span>
              <span className="font-semibold text-[#0052CC]">Inspecting drop...</span>
            </>
          )}
        </div>
      </div>

      {/* Physical Cup Lift / Confirm Taken Quick Controls */}
      <div className="flex items-center gap-3 shrink-0 pr-2">
        {cupPresent && (
          <button
            type="button"
            onClick={onLiftCup}
            className="min-h-[36px] inline-flex items-center gap-2 px-3.5 py-1 rounded-xl btn-clinical-primary text-xs whitespace-nowrap"
          >
            <CupSoda className="w-4 h-4" aria-hidden="true" />
            {cupCount > 1 ? `Lift Cup (${cupCount} Meds)` : 'Lift Cup from Tray'}
          </button>
        )}

        {awaitingConfirm && (
          <button
            type="button"
            onClick={onConfirmTaken}
            className="min-h-[36px] inline-flex items-center gap-2 px-3.5 py-1 rounded-xl bg-[#0E8345] hover:bg-[#0B6B38] text-white text-xs font-semibold transition-colors whitespace-nowrap shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {awaitingCount > 1 ? `Hey, I took those (${awaitingCount})` : 'Hey, I took those'}
          </button>
        )}
      </div>
    </footer>
  );
}
