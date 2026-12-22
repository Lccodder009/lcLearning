import { Bomb, Snowflake, Lightbulb, Coins, Check, Lock } from 'lucide-react';
import { PUNISHMENTS, RIVALS } from '../data/curriculum';
import type { PlayerStats, PowerUps, PunishmentId, RivalId, UiLang } from '../types/game';

interface ShopViewProps {
  stats: PlayerStats;
  uiLang: UiLang;
  onBuyPowerUp: (type: keyof PowerUps, cost: number) => void;
  onUnlockRival: (id: RivalId, cost: number) => void;
  onSelectRival: (id: RivalId) => void;
  onUnlockPunishment: (id: PunishmentId, cost: number) => void;
  onSelectPunishment: (id: PunishmentId) => void;
}

const POWERUP_ITEMS: Array<{
  id: keyof PowerUps;
  labelEn: string;
  labelKh: string;
  cost: number;
  icon: typeof Bomb;
  bg: string;
}> = [
  { id: 'fiftyFifty', labelEn: '50/50 Bomb', labelKh: 'បំបាត់ ២ ចម្លើយ', cost: 40, icon: Bomb, bg: 'from-violet-500 to-purple-600' },
  { id: 'freeze', labelEn: 'Time Freeze', labelKh: 'បង្កកម៉ោង', cost: 35, icon: Snowflake, bg: 'from-sky-400 to-blue-600' },
  { id: 'hint', labelEn: 'Hint Bulb', labelKh: 'តម្រុយ', cost: 30, icon: Lightbulb, bg: 'from-amber-400 to-orange-500' },
];

export function ShopView({
  stats,
  uiLang,
  onBuyPowerUp,
  onUnlockRival,
  onSelectRival,
  onUnlockPunishment,
  onSelectPunishment,
}: ShopViewProps) {
  return (
    <div className="h-full overflow-y-auto no-scrollbar bg-gradient-to-b from-amber-50 via-white to-sky-50 px-3.5 py-4 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-slate-900">
            {uiLang === 'bi' ? 'ហាង LC Learning' : 'Game Shop'}
          </h2>
          <p className="text-xs font-medium text-slate-500">
            {uiLang === 'bi' ? 'ប្រើកាក់មាសដើម្បីទិញជំនួយ និងដោះសោតួអង្គ!' : 'Spend coins on power-ups, stunts & rivals.'}
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-2xl border-2 border-amber-300 bg-amber-100 px-3 py-1.5 text-sm font-extrabold text-amber-900 tabular-nums shadow-xs">
          <Coins className="h-4 w-4 text-amber-600" />
          <span>{stats.coins}</span>
        </div>
      </div>

      {/* Power-Ups */}
      <div>
        <h3 className="font-display text-sm font-extrabold text-slate-800 mb-2.5">
          {uiLang === 'bi' ? 'ជំនួយក្នុងការប្រកួត · Power-Ups' : 'Battle Power-Ups'}
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {POWERUP_ITEMS.map((item) => {
            const Icon = item.icon;
            const canAfford = stats.coins >= item.cost;
            return (
              <div
                key={item.id}
                className="flex flex-col items-center rounded-2xl border-2 border-slate-200 bg-white p-2.5 shadow-xs text-center"
              >
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-b ${item.bg} text-white shadow`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-2 text-[11px] font-extrabold text-slate-900 leading-tight">
                  {uiLang === 'bi' ? item.labelKh : item.labelEn}
                </p>
                <p className="text-[10px] font-bold text-slate-400 tabular-nums">
                  Owned: {stats.powerups[item.id]}
                </p>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyPowerUp(item.id, item.cost)}
                  className="game-btn-3d mt-2 flex w-full items-center justify-center gap-1 rounded-xl border-2 border-amber-200 bg-amber-400 py-1.5 text-[11px] font-extrabold text-amber-950 shadow-[0_3px_0_#B45309] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Coins className="h-3 w-3" />
                  <span className="tabular-nums">{item.cost}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Slapstick Stunts */}
      <div>
        <h3 className="font-display text-sm font-extrabold text-slate-800 mb-2.5">
          {uiLang === 'bi' ? 'ទណ្ឌកម្មកំប្លែង · Reward Stunts' : 'Slapstick Stunts'}
        </h3>
        <div className="grid grid-cols-1 gap-2">
          {PUNISHMENTS.map((p) => {
            const unlocked = stats.unlockedPunishments.includes(p.id);
            const equipped = stats.selectedPunishment === p.id;
            const canAfford = stats.coins >= p.coinCost;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-[11px] font-extrabold text-white shadow"
                    style={{ backgroundColor: p.accentHex }}
                  >
                    {p.sfxTag.replace('!', '')}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-slate-900 truncate">
                      {uiLang === 'bi' ? `${p.labelKh} · ${p.labelEn}` : p.labelEn}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {uiLang === 'bi' ? p.shortDescKh : p.shortDescEn}
                    </p>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectPunishment(p.id)}
                    className={`game-btn-3d shrink-0 flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                      equipped
                        ? 'border-emerald-300 bg-emerald-500 text-white shadow-[0_3px_0_#047857]'
                        : 'border-slate-300 bg-slate-100 text-slate-700 shadow-[0_3px_0_#CBD5E1]'
                    }`}
                  >
                    {equipped && <Check className="h-3.5 w-3.5" />}
                    <span>{equipped ? 'ON' : 'USE'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUnlockPunishment(p.id, p.coinCost)}
                    className="game-btn-3d shrink-0 flex items-center gap-1 rounded-xl border-2 border-amber-200 bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-[0_3px_0_#B45309] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Lock className="h-3 w-3" />
                    <span className="tabular-nums">{p.coinCost}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Rival Characters */}
      <div>
        <h3 className="font-display text-sm font-extrabold text-slate-800 mb-2.5">
          {uiLang === 'bi' ? 'តួអង្គប្រកួត · Rival Cast' : 'Rival Characters'}
        </h3>
        <div className="grid grid-cols-1 gap-2 pb-2">
          {RIVALS.map((r) => {
            const unlocked = stats.unlockedRivals.includes(r.id);
            const equipped = stats.selectedRival === r.id;
            const canAfford = stats.coins >= r.coinCost;
            return (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-200 bg-white p-2.5 shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-white shadow"
                    style={{ backgroundColor: r.bgTint }}
                  >
                    <img
                      src={r.image}
                      alt={r.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold text-slate-900 truncate">{r.name}</p>
                    <p className="text-[11px] font-medium text-slate-500 truncate">
                      {uiLang === 'bi' ? r.titleKh : r.titleEn}
                    </p>
                  </div>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectRival(r.id)}
                    className={`game-btn-3d shrink-0 flex items-center gap-1 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold cursor-pointer ${
                      equipped
                        ? 'border-blue-300 bg-blue-500 text-white shadow-[0_3px_0_#1D4ED8]'
                        : 'border-slate-300 bg-slate-100 text-slate-700 shadow-[0_3px_0_#CBD5E1]'
                    }`}
                  >
                    {equipped && <Check className="h-3.5 w-3.5" />}
                    <span>{equipped ? 'ON' : 'PICK'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onUnlockRival(r.id, r.coinCost)}
                    className="game-btn-3d shrink-0 flex items-center gap-1 rounded-xl border-2 border-amber-200 bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-amber-950 shadow-[0_3px_0_#B45309] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <Lock className="h-3 w-3" />
                    <span className="tabular-nums">{r.coinCost}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
