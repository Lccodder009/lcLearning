import { Star, Coins, Zap, ArrowRight, RotateCcw, Share2, Map } from 'lucide-react';
import type { GameStage, RivalCharacter, UiLang } from '../types/game';

interface KnockoutOverlayProps {
  stage: GameStage;
  rival: RivalCharacter;
  correctCount: number;
  totalTasks: number;
  stageScore: number;
  coinsEarned: number;
  starsEarned: number;
  hasNextStage: boolean;
  uiLang: UiLang;
  onReplay: () => void;
  onNextStage: () => void;
  onOpenMap: () => void;
  onShare: () => void;
}

export function KnockoutOverlay({
  stage,
  rival,
  correctCount,
  totalTasks,
  stageScore,
  coinsEarned,
  starsEarned,
  hasNextStage,
  uiLang,
  onReplay,
  onNextStage,
  onOpenMap,
  onShare,
}: KnockoutOverlayProps) {
  const victory = starsEarned >= 1;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs overflow-hidden">
      {/* Spinning Golden Sunburst Rays behind card */}
      {victory && (
        <div
          aria-hidden="true"
          className="anim-sunburst pointer-events-none absolute h-[560px] w-[560px] rounded-full opacity-25"
          style={{
            background:
              'repeating-conic-gradient(from 0deg, #FACC15 0deg 15deg, transparent 15deg 30deg)',
          }}
        />
      )}

      <div className="anim-pop-in relative w-full max-w-sm rounded-3xl border-4 border-white bg-gradient-to-b from-sky-50 via-white to-amber-50 p-6 text-center shadow-2xl">
        {/* Victory Banner */}
        <div
          className={`mx-auto -mt-10 mb-3 inline-block rounded-2xl border-3 border-white px-5 py-1.5 font-display text-xl font-extrabold tracking-wide text-white shadow-lg ${
            victory
              ? 'bg-gradient-to-b from-amber-400 to-orange-500'
              : 'bg-gradient-to-b from-rose-500 to-rose-700'
          }`}
        >
          {victory ? 'KNOCKOUT!' : 'TRY AGAIN!'}
        </div>

        <p className="text-xs font-extrabold text-blue-600">
          {stage.level} · Stage {stage.stageNumber} · {stage.title}
        </p>

        {/* Defeated rival snapshot */}
        <div className="mt-3 flex justify-center">
          <div
            className="h-16 w-16 overflow-hidden rounded-2xl border-3 border-white shadow-md"
            style={{ backgroundColor: rival.bgTint }}
          >
            <img
              src={rival.image}
              alt={rival.name}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover object-top ${victory ? 'opacity-85 rotate-6' : ''}`}
            />
          </div>
        </div>

        {/* Popping 3D Stars */}
        <div className="mt-4 flex items-center justify-center gap-2">
          {[1, 2, 3].map((s, idx) => (
            <div
              key={s}
              className="anim-star-pop"
              style={{ animationDelay: `${idx * 140}ms` }}
            >
              <Star
                className={`h-11 w-11 drop-shadow ${
                  starsEarned >= s
                    ? 'fill-amber-400 text-amber-600'
                    : 'fill-slate-200 text-slate-300'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Reward Tally */}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-blue-50 border border-blue-100 py-2.5">
            <Zap className="mx-auto h-4 w-4 text-blue-600" />
            <p className="mt-0.5 font-display text-lg font-extrabold text-blue-900 tabular-nums">
              +{stageScore}
            </p>
            <p className="text-[10px] font-bold text-blue-600">XP</p>
          </div>
          <div className="rounded-2xl bg-amber-50 border border-amber-100 py-2.5">
            <Coins className="mx-auto h-4 w-4 text-amber-600" />
            <p className="mt-0.5 font-display text-lg font-extrabold text-amber-900 tabular-nums">
              +{coinsEarned}
            </p>
            <p className="text-[10px] font-bold text-amber-600">COINS</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 border border-emerald-100 py-2.5">
            <Star className="mx-auto h-4 w-4 text-emerald-600" />
            <p className="mt-0.5 font-display text-lg font-extrabold text-emerald-900 tabular-nums">
              {correctCount}/{totalTasks}
            </p>
            <p className="text-[10px] font-bold text-emerald-600">SCORE</p>
          </div>
        </div>

        {/* Juicy 3D Action Buttons */}
        <div className="mt-5 flex flex-col gap-2.5">
          {hasNextStage && (
            <button
              type="button"
              onClick={onNextStage}
              className="game-btn-3d flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 py-3 font-display text-base font-extrabold text-white shadow-[0_5px_0_#047857] cursor-pointer"
            >
              <span>{uiLang === 'bi' ? 'វគ្គបន្ទាប់!' : 'NEXT LEVEL!'}</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          )}

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="game-btn-3d flex items-center justify-center gap-1 rounded-xl border-2 border-slate-200 bg-white py-2.5 text-xs font-extrabold text-slate-700 shadow-[0_3px_0_#CBD5E1] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="game-btn-3d flex items-center justify-center gap-1 rounded-xl border-2 border-sky-200 bg-sky-50 py-2.5 text-xs font-extrabold text-sky-700 shadow-[0_3px_0_#BAE6FD] cursor-pointer"
            >
              <Map className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={onShare}
              className="game-btn-3d flex items-center justify-center gap-1 rounded-xl border-2 border-blue-200 bg-blue-50 py-2.5 text-xs font-extrabold text-blue-700 shadow-[0_3px_0_#BFDBFE] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>Share</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
