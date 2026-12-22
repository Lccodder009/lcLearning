import { Crosshair, Map, Swords, Mic, ShoppingBag } from 'lucide-react';
import type { AppView, UiLang } from '../types/game';

interface GameBottomNavProps {
  activeView: AppView;
  uiLang: UiLang;
  onNavigate: (view: AppView) => void;
}

const TABS: Array<{
  id: AppView;
  labelEn: string;
  labelKh: string;
  icon: typeof Map;
  activeBg: string;
}> = [
  { id: 'arcade', labelEn: 'Cannon', labelKh: 'បាញ់ពាក្យ', icon: Crosshair, activeBg: 'bg-sky-500 border-sky-200 shadow-[0_3px_0_#0369A1]' },
  { id: 'map', labelEn: 'Map', labelKh: 'ផែនទី', icon: Map, activeBg: 'bg-emerald-500 border-emerald-200 shadow-[0_3px_0_#047857]' },
  { id: 'play', labelEn: 'Boss', labelKh: 'ប្រកួត', icon: Swords, activeBg: 'bg-blue-500 border-blue-200 shadow-[0_3px_0_#1D4ED8]' },
  { id: 'voice', labelEn: 'Voice', labelKh: 'សម្លេង', icon: Mic, activeBg: 'bg-rose-500 border-rose-200 shadow-[0_3px_0_#BE123C]' },
  { id: 'shop', labelEn: 'Shop', labelKh: 'ហាង', icon: ShoppingBag, activeBg: 'bg-amber-500 border-amber-200 shadow-[0_3px_0_#B45309]' },
];

export function GameBottomNav({ activeView, uiLang, onNavigate }: GameBottomNavProps) {
  return (
    <nav className="relative z-40 shrink-0 grid grid-cols-5 gap-1 px-2 pt-2 pb-[max(0.45rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-slate-950 via-slate-900 to-slate-900/95 border-t border-white/15">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = activeView === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onNavigate(tab.id)}
            className={`flex flex-col items-center justify-center rounded-xl py-1.5 border cursor-pointer transition-all duration-150 ${
              active
                ? `${tab.activeBg} text-white -translate-y-1`
                : 'border-transparent bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" />
            <span className="mt-0.5 text-[10px] font-bold leading-none whitespace-nowrap">
              {uiLang === 'bi' ? tab.labelKh : tab.labelEn}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
