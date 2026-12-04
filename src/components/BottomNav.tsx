import React from 'react';
import { AspectRatioIcon } from './icons/AspectRatioIcon';
import { Palette, Printer, Wifi } from 'lucide-react';
import { ActiveTab } from '../types/tablepass';

interface BottomNavProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'wifi', label: '1. Wi-Fi', icon: <Wifi className="w-5 h-5" /> },
    { id: 'studio', label: '2. Studio', icon: <AspectRatioIcon className="w-5 h-5" /> },
    { id: 'brand', label: '3. Brand', icon: <Palette className="w-5 h-5" /> },
    { id: 'export', label: '4. Export', icon: <Printer className="w-5 h-5" /> },
  ];

  return (
    <nav
      aria-label="Mobile studio tabs"
      className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-[#fbf9f4]/95 backdrop-blur-md border-t border-[#e4e2dd]"
    >
      <div className="grid grid-cols-4 items-center h-16 px-2 gap-1">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors whitespace-nowrap ${
                isActive
                  ? 'text-[#294e3b] font-semibold bg-[#c2ecd2]/60 border border-[#a7d0b7]'
                  : 'text-[#414843] hover:text-[#1b1c19] font-medium'
              }`}
            >
              {tab.icon}
              <span className="text-[11px] leading-tight mt-0.5">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
