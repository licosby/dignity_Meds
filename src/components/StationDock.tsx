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
      ? 'bg-[#2563EB] chassis-ring-pulse-blue'
      : chassis_light_ring === 'SOLID_GREEN'
        ? 'bg-[#1B6B58]'
        : chassis_light_ring === 'AMBER_CAUTION'
          ? 'bg-[#D97706]'
          : 'bg-[#CFCAC0]';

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

  return (
    <footer
      aria-label="Physical station tray and light ring status"
      className="px-6 lg:px-8 h-12 bg-[#EAE7DE] border-t border-[#D9D5CA] flex items-center justify-between gap-4 shrink-0"
    >
      {/* Physical Ambient Chassis Light Ring Strip */}
      <div className="flex items-center gap-3.5 min-w-0">
        <div
          aria-label={ringLabel}
          className={`w-12 h-2.5 rounded-full shrink-0 transition-colors ${ringClass}`}
        />
        <div className="text-sm text-[#3E4946] truncate">
          <span className="font-semibold text-[#192321]">{ringLabel}</span>
          <span aria-hidden="true" className="mx-2 text-[#9A9589]">
            ·
          </span>
          <span>
            Tray:{' '}
            {cupPresent
              ? cupCount > 1
                ? `Cup Present (${cupCount} Meds)`
                : 'Cup Present'
              : awaitingConfirm
                ? 'Empty (Confirm Taken)'
                : tray_weight_sensor === 'CUP_REMOVED'
                  ? 'Cup Lifted'
                  : 'Empty'}
          </span>
          {optical_sensor === 'INSPECTING_WELL' && (
            <>
              <span aria-hidden="true" className="mx-2 text-[#9A9589]">
                ·
              </span>
              <span className="font-medium text-[#1B6B58]">Inspecting drop...</span>
            </>
          )}
        </div>
      </div>

      {/* Physical Cup Lift / Confirm Taken Quick Controls (Hardware & JSON button removed) */}
      <div className="flex items-center gap-3 shrink-0">
        {cupPresent && (
          <button
            type="button"
            onClick={onLiftCup}
            className="min-h-[38px] inline-flex items-center gap-2 px-4 py-1 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <CupSoda className="w-4 h-4" aria-hidden="true" />
            {cupCount > 1 ? `Lift Cup (${cupCount} Meds)` : 'Lift Cup from Tray'}
          </button>
        )}

        {awaitingConfirm && (
          <button
            type="button"
            onClick={onConfirmTaken}
            className="min-h-[38px] inline-flex items-center gap-2 px-4 py-1 rounded-xl bg-[#1B6B58] hover:bg-[#155747] text-white text-sm font-semibold transition-colors whitespace-nowrap"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {awaitingCount > 1 ? `Hey, I took those (${awaitingCount})` : 'Hey, I took those'}
          </button>
        )}

        {!cupPresent && !awaitingConfirm && (
          <span className="text-xs font-medium text-[#52605C] whitespace-nowrap">
            Private Local Countertop Station
          </span>
        )}
      </div>
    </footer>
  );
}
