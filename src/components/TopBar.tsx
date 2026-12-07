import { ShieldCheck } from 'lucide-react';
import { AppLanguage, getLocalizedCopy } from '../engine/i18n';
import { ActiveScreen } from '../engine/types';

interface TopBarProps {
  activeScreen: ActiveScreen;
  language: AppLanguage;
  offlineEdgeMode: boolean;
  onSelectLanguage: (lang: AppLanguage) => void;
  onNavigate: (screen: Exclude<ActiveScreen, 'REFILL_MODAL'>) => void;
  onOpenRefillHatch: () => void;
}

const LANGUAGES: { id: AppLanguage; label: string }[] = [
  { id: 'EN', label: 'EN' },
  { id: 'ES', label: 'ES' },
  { id: 'ZH', label: '中文' },
];

export function TopBar({
  activeScreen,
  language,
  offlineEdgeMode,
  onSelectLanguage,
  onNavigate,
  onOpenRefillHatch,
}: TopBarProps) {
  const copy = getLocalizedCopy(language);

  const navItems: { id: Exclude<ActiveScreen, 'REFILL_MODAL'>; label: string }[] = [
    { id: 'HOME_DASHBOARD', label: copy.nav.home },
    { id: 'DOSING_VIEW', label: copy.nav.dispense },
    { id: 'SCHEDULE_VIEW', label: copy.nav.schedule },
    { id: 'PRN_VIEW', label: copy.nav.prn },
    { id: 'INVENTORY_EHR_VIEW', label: copy.nav.inventory },
    { id: 'PATIENT_SETUP_VIEW', label: copy.nav.setup },
  ];

  return (
    <div className="bg-white border-b-2 border-[#0052CC] shadow-[0_2px_10px_-4px_rgba(10,37,64,0.12)] shrink-0">
      <header className="flex items-center justify-between gap-2 px-3.5 lg:px-4 h-14">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('HOME_DASHBOARD')}
            className="font-display text-lg font-bold tracking-tight text-[#0A2540] whitespace-nowrap shrink-0 min-h-[40px] flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052CC] rounded"
          >
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full bg-[#00A3E0] shadow-[0_0_8px_rgba(0,163,224,0.65)] shrink-0"
            />
            <span>DignityMeds</span>
          </button>

          <nav
            aria-label="Primary station screens"
            className="flex items-center gap-2 lg:gap-2.5 overflow-x-auto"
          >
            {navItems.map((item) => {
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative min-h-[44px] px-0.5 text-[12px] font-medium whitespace-nowrap shrink-0 flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0052CC] rounded transition-colors ${
                    isActive
                      ? 'text-[#0052CC] font-semibold'
                      : 'text-[#334155] hover:text-[#0A2540]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#00A3E0] rounded-t-sm"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right Header Area: Local Edge Privacy Shield + 1-Tap Multilingual Switcher + Refill Hatch */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Local Edge Privacy Shield / Offline Edge Backup Shield */}
          <div
            data-testid="header-privacy-shield"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              offlineEdgeMode
                ? 'bg-[#FEF3C7] border-[#D97706] text-[#92400E]'
                : 'bg-[#E8F5E9] border-[#A7F3D0] text-[#0E8345]'
            }`}
          >
            {!offlineEdgeMode && (
              <ShieldCheck className="w-3.5 h-3.5 text-[#0E8345] shrink-0" aria-hidden="true" />
            )}
            <span>
              {offlineEdgeMode ? copy.privacyShieldOffline : copy.privacyShieldOnline}
            </span>
          </div>

          {/* 1-Tap Multilingual Language Switcher [ 🌐 EN | ES | 中文 ] */}
          <div
            role="group"
            aria-label="Select interface language"
            data-testid="language-switcher"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#F0F4F8] border border-[#D8E2EC]"
          >
            <span
              aria-hidden="true"
              className="pl-1.5 pr-0.5 text-[11px] leading-none select-none"
            >
              🌐
            </span>
            {LANGUAGES.map((lang) => {
              const active = language === lang.id;
              return (
                <button
                  key={lang.id}
                  type="button"
                  data-testid={`lang-btn-${lang.id}`}
                  aria-pressed={active}
                  onClick={() => onSelectLanguage(lang.id)}
                  className={`min-h-[26px] px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'btn-clinical-primary'
                      : 'text-[#334155] hover:text-[#0A2540] hover:bg-white'
                  }`}
                >
                  {lang.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenRefillHatch}
            className="min-h-[36px] px-3 py-1 text-xs rounded-xl btn-clinical-secondary whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0052CC]"
          >
            {copy.nav.refillHatch}
          </button>
        </div>
      </header>
    </div>
  );
}
