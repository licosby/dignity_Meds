import { useEffect } from 'react';
import {
  Camera,
  CheckCircle2,
  Cog,
  Cpu,
  ShieldCheck,
  Wifi,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { HmiState } from '../engine/types';

interface HardwareSimulatorDrawerProps {
  state: HmiState;
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onSimulateHopperDrop: () => void;
  onSimulateOpticalInspection: () => void;
  onToggleOfflineEdgeMode: () => void;
  motorToastVisible: boolean;
  onDismissMotorToast: () => void;
  opticalOverlayVisible: boolean;
  onDismissOpticalOverlay: () => void;
}

export function HardwareSimulatorDrawer({
  state,
  isOpen,
  onToggleOpen,
  onClose,
  onSimulateHopperDrop,
  onSimulateOpticalInspection,
  onToggleOfflineEdgeMode,
  motorToastVisible,
  onDismissMotorToast,
  opticalOverlayVisible,
  onDismissOpticalOverlay,
}: HardwareSimulatorDrawerProps) {
  const telemetry = state.hardwareTelemetry;
  const isOffline = telemetry.offlineEdgeMode;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Temporary Motor Actuator Toast (Bottom-Center above Station Dock) */}
      {motorToastVisible && telemetry.lastMotorEventMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="motor-actuator-toast"
          className={`absolute bottom-14 z-[45] rounded-xl bg-[#0D1117] border border-[#388BFD] shadow-[0_14px_36px_-10px_rgba(0,0,0,0.55)] px-4 py-3 flex items-center justify-between gap-3 text-[#F0F6FC] transition-all ${
            isOpen
              ? 'left-4 right-[416px]'
              : 'left-1/2 -translate-x-1/2 max-w-[680px] w-[calc(100%-32px)]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#161B22] border border-[#388BFD]/50 flex items-center justify-center shrink-0">
              <Cog className="w-4 h-4 text-[#388BFD] animate-spin" aria-hidden="true" />
            </span>
            <p className="text-xs sm:text-sm font-medium leading-snug text-[#F0F6FC]">
              {telemetry.lastMotorEventMessage}
            </p>
          </div>
          <button
            type="button"
            aria-label="Dismiss motor actuator notice"
            onClick={onDismissMotorToast}
            className="w-7 h-7 rounded-lg bg-[#161B22] hover:bg-[#21262D] text-[#8B949E] hover:text-[#F0F6FC] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Cantilevered Brow Downward Optical Sensor Camera Overlay Badge */}
      {opticalOverlayVisible && telemetry.lastOpticalInspectionMessage && (
        <div
          role="status"
          aria-live="polite"
          data-testid="optical-inspection-overlay"
          className={`absolute z-[45] rounded-2xl bg-[#0D1117]/95 border border-[#388BFD] shadow-[0_18px_44px_-12px_rgba(0,0,0,0.6)] p-3.5 text-[#F0F6FC] backdrop-blur-xs transition-all ${
            isOffline ? 'top-[98px]' : 'top-16'
          } ${
            isOpen
              ? 'left-4 right-[416px]'
              : 'left-1/2 -translate-x-1/2 max-w-[700px] w-[calc(100%-32px)]'
          }`}
        >
          <div className="flex items-center gap-3.5">
            {/* Simulated Cantilevered Brow Downward Camera Reticle */}
            <div
              aria-hidden="true"
              className="relative w-16 h-14 rounded-xl bg-[#161B22] border border-[#30363D] flex items-center justify-center shrink-0 overflow-hidden"
            >
              <div className="absolute top-1 left-1 w-2.5 h-2.5 border-t-2 border-l-2 border-[#388BFD]" />
              <div className="absolute top-1 right-1 w-2.5 h-2.5 border-t-2 border-r-2 border-[#388BFD]" />
              <div className="absolute bottom-1 left-1 w-2.5 h-2.5 border-b-2 border-l-2 border-[#388BFD]" />
              <div className="absolute bottom-1 right-1 w-2.5 h-2.5 border-b-2 border-r-2 border-[#388BFD]" />
              <div className="w-8 h-5 rounded-full bg-[#E9B9B5] border border-[#388BFD] flex items-center justify-center shadow-[0_0_12px_rgba(56,139,253,0.45)]">
                <span className="text-[8px] font-mono font-bold text-[#192321]">L10</span>
              </div>
              <span className="absolute bottom-0.5 right-1.5 text-[7px] font-mono text-[#388BFD]">
                RAM
              </span>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#161B22] border border-[#388BFD]/60 text-[#388BFD]">
                  <Camera className="w-3 h-3" aria-hidden="true" />
                  Cantilevered Brow Vision · Volatile RAM Only
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#3FB950]">
                  <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                  Zero Cloud Storage
                </span>
              </div>
              <p className="text-xs sm:text-sm font-medium text-[#F0F6FC] leading-snug">
                {telemetry.lastOpticalInspectionMessage}
              </p>
            </div>

            <button
              type="button"
              data-testid="dismiss-optical-overlay"
              aria-label="Dismiss optical inspection overlay"
              onClick={onDismissOpticalOverlay}
              className="w-8 h-8 rounded-lg bg-[#161B22] hover:bg-[#21262D] text-[#8B949E] hover:text-[#F0F6FC] flex items-center justify-center shrink-0 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Discrete Floating Trigger Button in Bottom-Right Corner */}
      {!isOpen && (
        <button
          type="button"
          data-testid="hardware-simulator-trigger"
          aria-expanded={isOpen}
          aria-controls="hardware-telemetry-drawer"
          onClick={onToggleOpen}
          className="absolute bottom-1.5 right-4 z-30 min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0D1117] hover:bg-[#161B22] text-[#F0F6FC] border border-[#30363D] hover:border-[#388BFD] shadow-[0_6px_18px_-6px_rgba(13,17,23,0.55)] text-xs font-mono font-semibold tracking-tight transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#388BFD]"
        >
          <span aria-hidden="true">⚙️</span>
          <span>Hardware Simulator</span>
        </button>
      )}

      {/* Subtle Scrim when Drawer is Open */}
      {isOpen && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="absolute inset-0 z-40 bg-[#0D1117]/40 backdrop-blur-[1px] transition-opacity"
        />
      )}

      {/* Dark Slide-Over Drawer Panel (#0D1117 background, #161B22 cards, #388BFD accents) */}
      <aside
        id="hardware-telemetry-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="IoT Hardware and Sensor Telemetry"
        data-testid="hardware-simulator-drawer"
        className={`absolute top-0 right-0 bottom-0 z-50 w-full max-w-[400px] bg-[#0D1117] border-l border-[#30363D] text-[#F0F6FC] shadow-[-16px_0_40px_-12px_rgba(0,0,0,0.65)] flex flex-col transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-[#30363D] flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#161B22] border border-[#388BFD]/50 flex items-center justify-center shrink-0 mt-0.5">
              <Cpu className="w-5 h-5 text-[#388BFD]" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#F0F6FC] leading-tight">
                IoT Hardware &amp; Sensor Telemetry
              </h2>
              <p className="text-xs text-[#8B949E] mt-0.5">Interactive Portfolio Demo Panel</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="hardware-simulator-close"
            aria-label="Close Hardware Simulator"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg bg-[#161B22] hover:bg-[#21262D] border border-[#30363D] hover:border-[#388BFD] text-[#F0F6FC] flex items-center justify-center text-sm font-semibold transition-colors shrink-0"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Telemetry Cards & 3 Interactive Simulation Controls */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
          {/* Live Hardware Bus Status Summary */}
          <div className="rounded-xl bg-[#161B22] border border-[#30363D] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#8B949E]">
              <span>Live Edge Telemetry</span>
              <span className="text-[#388BFD]">Local Bus Active</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-[#0D1117] border border-[#30363D] px-2.5 py-1.5">
                <span className="block text-[10px] font-mono text-[#8B949E]">STAGING DISH</span>
                <span
                  data-testid="drawer-tray-status"
                  className="block font-semibold text-[#F0F6FC] mt-0.5 leading-tight"
                >
                  {telemetry.trayStatusOverride
                    ? telemetry.trayStatusOverride
                    : state.hardware.tray_weight_sensor === 'CUP_PRESENT'
                      ? 'Cup Present'
                      : 'Empty'}
                </span>
              </div>
              <div className="rounded-lg bg-[#0D1117] border border-[#30363D] px-2.5 py-1.5">
                <span className="block text-[10px] font-mono text-[#8B949E]">NETWORK MODE</span>
                <span
                  data-testid="drawer-network-status"
                  className={`block font-semibold mt-0.5 leading-tight ${
                    isOffline ? 'text-[#D29922]' : 'text-[#3FB950]'
                  }`}
                >
                  {telemetry.networkStatusLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Control 1: Hopper Carousel Rotation & Drop */}
          <section className="rounded-xl bg-[#161B22] border border-[#30363D] p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#388BFD]">
                  Actuator · 28-Dose Carousel
                </span>
                <h3 className="text-sm font-semibold text-[#F0F6FC]">
                  Hopper Carousel Rotation &amp; Drop
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                Drops: {telemetry.carouselDropsCount}
              </span>
            </div>

            <p className="text-xs text-[#8B949E] leading-relaxed">
              Indexes stepper motor, triggers gravity-drop solenoid, and updates staging dish load
              cell telemetry.
            </p>

            <button
              type="button"
              data-testid="sim-hopper-drop-btn"
              onClick={onSimulateHopperDrop}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#388BFD] hover:bg-[#58A6FF] active:scale-[0.99] text-[#0D1117] text-xs font-bold tracking-tight inline-flex items-center justify-center gap-2 transition-all"
            >
              <Cog className="w-4 h-4 shrink-0" aria-hidden="true" />
              Simulate Hopper Carousel Rotation &amp; Drop
            </button>
          </section>

          {/* Control 2: Downward Optical Inspection */}
          <section className="rounded-xl bg-[#161B22] border border-[#30363D] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#388BFD]">
                  Cantilevered Brow · Edge Vision
                </span>
                <h3 className="text-sm font-semibold text-[#F0F6FC]">
                  Downward Optical Inspection
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#8B949E] tabular-nums">
                Scans: {telemetry.opticalInspectionsCount}
              </span>
            </div>

            <p className="text-xs text-[#8B949E] leading-relaxed">
              Runs RAM-only downward pill count &amp; imprint verification with zero cloud photo
              persistence.
            </p>

            <button
              type="button"
              data-testid="sim-optical-inspection-btn"
              onClick={onSimulateOpticalInspection}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#21262D] hover:bg-[#30363D] border border-[#388BFD] text-[#F0F6FC] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all"
            >
              <Camera className="w-4 h-4 text-[#388BFD] shrink-0" aria-hidden="true" />
              Simulate Downward Optical Inspection
            </button>
          </section>

          {/* Control 3: Toggle Network Outage (Offline Edge Mode) */}
          <section className="rounded-xl bg-[#161B22] border border-[#30363D] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#388BFD]">
                  Fail-Safe Resilience · 48h Battery
                </span>
                <h3 className="text-sm font-semibold text-[#F0F6FC]">
                  Network Outage &amp; Offline Edge Mode
                </h3>
              </div>
              {isOffline ? (
                <WifiOff className="w-4 h-4 text-[#D29922] shrink-0" aria-hidden="true" />
              ) : (
                <Wifi className="w-4 h-4 text-[#3FB950] shrink-0" aria-hidden="true" />
              )}
            </div>

            <div className="rounded-lg bg-[#0D1117] border border-[#30363D] px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-[#8B949E]">Current State:</span>
              <span
                className={`font-semibold ${isOffline ? 'text-[#D29922]' : 'text-[#3FB950]'}`}
              >
                {telemetry.networkStatusLabel}
              </span>
            </div>

            <button
              type="button"
              data-testid="sim-toggle-offline-btn"
              aria-pressed={isOffline}
              onClick={onToggleOfflineEdgeMode}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 border transition-all ${
                isOffline
                  ? 'bg-[#D29922]/15 hover:bg-[#D29922]/25 border-[#D29922] text-[#F0F6FC]'
                  : 'bg-[#21262D] hover:bg-[#30363D] border-[#388BFD] text-[#F0F6FC]'
              }`}
            >
              <Zap
                className={`w-4 h-4 shrink-0 ${isOffline ? 'text-[#D29922]' : 'text-[#388BFD]'}`}
                aria-hidden="true"
              />
              Toggle Network Outage (Offline Edge Mode)
            </button>
          </section>
        </div>

        {/* Footer Hardware Security Note */}
        <div className="px-4 py-3 border-t border-[#30363D] bg-[#161B22] flex items-center gap-2 text-[11px] text-[#8B949E] shrink-0">
          <ShieldCheck className="w-4 h-4 text-[#388BFD] shrink-0" aria-hidden="true" />
          <span>Local-first architecture · All sensors execute safely on edge MCU.</span>
        </div>
      </aside>
    </>
  );
}
