import { ActiveScreen } from '../engine/types';

interface TopBarProps {
  activeScreen: ActiveScreen;
  onNavigate: (screen: Exclude<ActiveScreen, 'REFILL_MODAL'>) => void;
  onOpenRefillHatch: () => void;
}

export function TopBar({
  activeScreen,
  onNavigate,
  onOpenRefillHatch,
}: TopBarProps) {
  const navItems: { id: Exclude<ActiveScreen, 'REFILL_MODAL'>; label: string }[] = [
    { id: 'HOME_DASHBOARD', label: 'Home' },
    { id: 'DOSING_VIEW', label: 'Dispense' },
    { id: 'SCHEDULE_VIEW', label: 'Schedule' },
    { id: 'PRN_VIEW', label: 'As-Needed' },
    { id: 'INVENTORY_EHR_VIEW', label: 'Inventory & EHR' },
    { id: 'PATIENT_SETUP_VIEW', label: 'Patient Setup' },
  ];

  return (
    <div className="bg-white border-b border-[#E3E0D7] shrink-0">
      <header className="flex items-center justify-between gap-4 px-6 lg:px-8 h-14">
        <button
          type="button"
          onClick={() => onNavigate('HOME_DASHBOARD')}
          className="font-display text-2xl font-semibold tracking-tight text-[#192321] whitespace-nowrap shrink-0 min-h-[44px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B58] rounded"
        >
          DignityMeds
        </button>

        <nav
          aria-label="Primary station screens"
          className="flex items-center gap-4 lg:gap-6 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[44px] px-1.5 text-[15px] lg:text-base font-medium whitespace-nowrap shrink-0 flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B58] rounded ${
                  isActive
                    ? 'text-[#1B6B58] font-semibold'
                    : 'text-[#52605C] hover:text-[#192321]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#1B6B58] rounded-t-sm"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenRefillHatch}
            className="min-h-[44px] px-5 py-1.5 text-[15px] font-semibold text-white bg-[#192321] hover:bg-[#2B3A37] active:scale-[0.99] rounded-xl transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B58]"
          >
            Refill Hatch
          </button>
        </div>
      </header>
    </div>
  );
}
