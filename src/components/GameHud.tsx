import { Volume2, VolumeX, Share2, Check, Flame, Coins, Languages } from 'lucide-react';
import { LC_APP_ICON } from '../data/curriculum';
import type { UiLang } from '../types/game';

interface GameHudProps {
  totalScore: number;
  coins: number;
  streak: number;
  uiLang: UiLang;
  muted: boolean;
  copied: boolean;
  onToggleLang: () => void;
  onToggleMute: () => void;
  onShare: () => void;
  onTapLogo: () => void;
}

export function GameHud({
  totalScore,
  coins,
  streak,
  uiLang,
  muted,
  copied,
  onToggleLang,
  onToggleMute,
  onShare,
  onTapLogo,
}: GameHudProps) {
  const playerLevel = Math.floor(totalScore / 450) + 1;
  const xpPct = Math.round(((totalScore % 450) / 450) * 100);

  return (
    <header className="relative z-40 shrink-0 flex items-center justify-between gap-2 px-3 py-2 bg-gradient-to-b from-sky-900/85 to-sky-900/65 backdrop-blur-md border-b border-white/20 text-white">
      {/* Brand Icon + Level Shield */}
      <button
        type="button"
        onClick={onTapLogo}
        className="flex items-center gap-2 min-w-0 cursor-pointer active:scale-95 transition-transform"
      >
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-xl border-2 border-amber-300 shadow-[0_2px_0_#78350F]">
          <img
            src={LC_APP_ICON}
            alt="LC Learning"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <div className="flex flex-col items-start leading-none">
          <span className="font-display text-sm font-extrabold tracking-tight text-white whitespace-nowrap drop-shadow">
            LC Learning
          </span>
          <div className="mt-1 flex items-center gap-1.5">
            <span className="text-[10px] font-bold text-amber-300 tabular-nums">
              LVL {playerLevel}
            </span>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-black/40 border border-white/20">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-500 transition-all duration-300"
                style={{ width: `${Math.max(8, xpPct)}%` }}
              />
            </div>
          </div>
        </div>
      </button>

      {/* Right Economy Counters + Quick Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {streak > 0 && (
          <div className="flex items-center gap-0.5 rounded-full bg-rose-600/90 border border-rose-300/60 px-2 py-1 text-xs font-extrabold tabular-nums shadow-xs">
            <Flame className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
            <span>{streak}</span>
          </div>
        )}

        <div className="flex items-center gap-1 rounded-full bg-amber-500/25 border border-amber-300/60 px-2.5 py-1 text-xs font-extrabold text-amber-200 tabular-nums">
          <Coins className="h-3.5 w-3.5 text-amber-300" />
          <span>{coins}</span>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label="Toggle language"
          title={uiLang === 'bi' ? 'EN + ខ្មែរ' : 'English'}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 border border-white/20 text-white cursor-pointer hover:bg-white/25 active:scale-95 transition-all"
        >
          <Languages className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 border border-white/20 text-white cursor-pointer hover:bg-white/25 active:scale-95 transition-all"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-300" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onShare}
          aria-label="Share game link"
          className={`flex h-8 w-8 items-center justify-center rounded-lg border text-white cursor-pointer active:scale-95 transition-all ${
            copied
              ? 'bg-emerald-500 border-emerald-300'
              : 'bg-sky-500 border-sky-300 hover:bg-sky-400'
          }`}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
}
