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
    <div className="bg-white border-b border-[#E3E0D7] shrink-0">
      <header className="flex items-center justify-between gap-2 px-3.5 lg:px-4 h-14">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('HOME_DASHBOARD')}
            className="font-display text-lg font-semibold tracking-tight text-[#192321] whitespace-nowrap shrink-0 min-h-[40px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B58] rounded"
          >
            DignityMeds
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
                  className={`relative min-h-[44px] px-0.5 text-[12px] font-medium whitespace-nowrap shrink-0 flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B6B58] rounded ${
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
        </div>

        {/* Right Header Area: Local Edge Privacy Shield + 1-Tap Multilingual Switcher + Refill Hatch */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Local Edge Privacy Shield / Offline Edge Backup Shield */}
          <div
            data-testid="header-privacy-shield"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10.5px] font-semibold whitespace-nowrap transition-colors ${
              offlineEdgeMode
                ? 'bg-[#161B22] border-[#D29922] text-[#F0F6FC]'
                : 'bg-[#EEF6F3] border-[#BBD9CE] text-[#145344]'
            }`}
          >
            {!offlineEdgeMode && (
              <ShieldCheck className="w-3.5 h-3.5 text-[#1B6B58] shrink-0" aria-hidden="true" />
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
            className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#0D1117] border border-[#30363D]"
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
                  className={`min-h-[26px] px-1.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#388BFD] text-white'
                      : 'text-[#C9D1D9] hover:text-white hover:bg-[#161B22]'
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
            className="min-h-[36px] px-3 py-1 text-xs font-semibold text-white bg-[#192321] hover:bg-[#2B3A37] active:scale-[0.99] rounded-xl transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B58]"
          >
            {copy.nav.refillHatch}
          </button>
        </div>
      </header>
    </div>
  );
}
