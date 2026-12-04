import React from 'react';
import { Lock, MemoryStick } from 'lucide-react';
import { ActiveTab } from '../types/tablepass';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  ramMode: boolean;
  onToggleRamMode: () => void;
  hasPinLock: boolean;
  onOpenPinModal: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'wifi', label: '1. Wi-Fi' },
  { id: 'studio', label: '2. Studio' },
  { id: 'brand', label: '3. Brand' },
  { id: 'export', label: '4. Export' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  ramMode,
  onToggleRamMode,
  hasPinLock,
  onOpenPinModal,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 w-full bg-[#fbf9f4]/95 backdrop-blur-md border-b border-[#e4e2dd] pt-safe">
      <div className="max-w-7xl mx-auto h-14 sm:h-16 px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand Wordmark (single line, no clutter) */}
        <button
          type="button"
          onClick={() => onTabChange('wifi')}
          className="font-[Epilogue,sans-serif] text-lg sm:text-xl font-semibold tracking-tight text-[#1b1c19] whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-[#325744] rounded-md"
        >
          TablePass
        </button>

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav
          aria-label="Primary studio sections"
          className="hidden lg:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-[#325744] text-[#325744] font-semibold'
                    : 'border-transparent text-[#414843] hover:text-[#1b1c19]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Contextual Control */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenPinModal}
            aria-label={hasPinLock ? 'Manage Vault PIN Lock' : 'Set Vault PIN Lock'}
            className="hidden sm:inline-flex min-h-[40px] px-3 py-1.5 rounded-lg bg-[#f5f3ee] border border-[#e4e2dd] text-xs font-semibold text-[#414843] hover:text-[#1b1c19] hover:bg-[#eae8e3] items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Lock className="w-3.5 h-3.5 text-[#325744]" />
            <span>{hasPinLock ? 'Vault Locked' : 'PIN Lock'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleRamMode}
            aria-pressed={ramMode}
            className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              ramMode
                ? 'bg-[#325744] border-[#325744] text-white'
                : 'bg-white border-[#c1c8c1] text-[#1b1c19] hover:bg-[#f5f3ee]'
            }`}
          >
            <MemoryStick className="w-3.5 h-3.5" />
            <span>{ramMode ? 'RAM Wipe: ON' : 'RAM Wipe'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
