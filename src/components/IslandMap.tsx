import { useEffect, useRef, useState } from 'react';
import { Star, Lock, Play, X, Coins, Sparkles } from 'lucide-react';
import { CEFR_LEVELS, CEFR_META, GAME_STAGES, MAP_BACKDROP } from '../data/curriculum';
import type { CefrLevel, GameStage, PlayerStats, RivalCharacter, UiLang } from '../types/game';

interface IslandMapProps {
  stats: PlayerStats;
  rival: RivalCharacter;
  uiLang: UiLang;
  onStartStage: (stage: GameStage) => void;
}

// Smooth winding horizontal % positions across the island map (works for any stage count)
function getNodeX(index: number): number {
  return 50 + Math.sin(index * 1.08 + 0.4) * 23;
}

function getNodeY(index: number, total: number): number {
  if (total <= 1) return 50;
  return 95 - (index / (total - 1)) * 88;
}

export function IslandMap({ stats, rival, uiLang, onStartStage }: IslandMapProps) {
  const [selectedStage, setSelectedStage] = useState<GameStage | null>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const [freePlay, setFreePlay] = useState(true);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const totalStages = GAME_STAGES.length;

  // Determine the next recommended stage (first uncompleted)
  const currentStageIdx = (() => {
    const idx = GAME_STAGES.findIndex((s) => !stats.stageProgress[s.id]?.completed);
    return idx === -1 ? Math.max(0, totalStages - 1) : idx;
  })();

  const scrollToStageIndex = (idx: number, behavior: ScrollBehavior = 'smooth') => {
    const el = scrollRef.current;
    if (!el) return;
    const yPct = getNodeY(idx, totalStages) / 100;
    const targetTop = Math.max(0, el.scrollHeight * yPct - el.clientHeight * 0.5);
    el.scrollTo({ top: targetTop, behavior });
  };

  // Auto-scroll to current stage on mount
  useEffect(() => {
    scrollToStageIndex(currentStageIdx, 'auto');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStageIdx, totalStages]);

  const jumpToLevel = (lvl: CefrLevel) => {
    const firstIdx = GAME_STAGES.findIndex((s) => s.level === lvl);
    if (firstIdx >= 0) scrollToStageIndex(firstIdx, 'smooth');
  };

  const completedCount = GAME_STAGES.filter((s) => stats.stageProgress[s.id]?.completed).length;
  const totalStars = GAME_STAGES.reduce((sum, s) => sum + (stats.stageProgress[s.id]?.stars ?? 0), 0);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Scrollable full-bleed island adventure map */}
      <div ref={scrollRef} className="h-full w-full overflow-y-auto no-scrollbar relative">
        <div className="relative w-full min-h-full" style={{ height: `${Math.max(1480, totalStages * 76)}px` }}>
          {/* Illustrated World Map Backdrop */}
          {!bgFailed ? (
            <img
              src={MAP_BACKDROP}
              alt="LC Learning tropical adventure island map"
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-b from-sky-400 via-cyan-300 to-emerald-400" />
          )}

          {/* Soft atmosphere overlay so nodes pop with strong contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-sky-900/15 via-transparent to-sky-950/25"
          />

          {/* Winding dotted adventure path SVG */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              d={GAME_STAGES.map((_, i) => {
                const x = getNodeX(i);
                const y = getNodeY(i, totalStages);
                return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
              }).join(' ')}
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="0.95"
              strokeDasharray="1.3 1.3"
              strokeLinecap="round"
            />
          </svg>

          {/* Top Floating Title Banner + Quick CEFR Level Jump */}
          <div className="sticky top-2 z-20 flex flex-col gap-1.5 px-3 pointer-events-none">
            <div className="flex items-center justify-between">
              <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-white/80 bg-slate-900/75 px-3 py-1.5 text-white backdrop-blur-md shadow-md">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                <span className="text-xs font-extrabold tabular-nums">
                  {completedCount}/{totalStages}
                </span>
                <span className="text-white/40">·</span>
                <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                <span className="text-xs font-extrabold tabular-nums">{totalStars}</span>
              </div>

              <button
                type="button"
                onClick={() => setFreePlay((v) => !v)}
                className="pointer-events-auto rounded-2xl border-2 border-white/80 bg-slate-900/75 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md shadow-md cursor-pointer active:scale-95 transition-transform"
              >
                {freePlay
                  ? uiLang === 'bi'
                    ? 'បើកគ្រប់វគ្គ'
                    : 'All Unlocked'
                  : uiLang === 'bi'
                    ? 'លេងតាមលំដាប់'
                    : 'Locked Mode'}
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto no-scrollbar">
              {CEFR_LEVELS.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => jumpToLevel(lvl)}
                  className="shrink-0 rounded-full border border-white/60 px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow cursor-pointer active:scale-95"
                  style={{ backgroundColor: CEFR_META[lvl].color }}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          {/* 36 Chunky 3D Stage Nodes winding from bottom (A1) to top (C2) */}
          {GAME_STAGES.map((stage, i) => {
            const prog = stats.stageProgress[stage.id];
            const prevStage = i > 0 ? GAME_STAGES[i - 1] : null;
            const isLocked =
              !freePlay && prevStage !== null && !stats.stageProgress[prevStage.id]?.completed;
            const isCurrent = i === currentStageIdx;
            const meta = CEFR_META[stage.level];
            const xPct = getNodeX(i);
            const yPct = getNodeY(i, totalStages);

            return (
              <div
                key={stage.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${xPct}%`, top: `${yPct}%`, zIndex: isCurrent ? 18 : 10 }}
              >
                {/* Floating mini rival avatar waving above active stage */}
                {isCurrent && (
                  <div className="anim-float mb-1 flex flex-col items-center pointer-events-none">
                    <div
                      className="h-9 w-9 overflow-hidden rounded-full border-2 border-white shadow-md"
                      style={{ backgroundColor: rival.bgTint }}
                    >
                      <img
                        src={rival.image}
                        alt={rival.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top"
                      />
                    </div>
                  </div>
                )}

                {/* Pulsing halo on active stage */}
                <div className="relative">
                  {isCurrent && !isLocked && (
                    <span
                      aria-hidden="true"
                      className="anim-ring-expand pointer-events-none absolute inset-0 rounded-full border-4 border-white"
                    />
                  )}
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => setSelectedStage(stage)}
                    className={`game-btn-3d relative flex h-14 w-14 flex-col items-center justify-center rounded-full border-[3px] font-display font-extrabold text-white cursor-pointer ${
                      isLocked
                        ? 'bg-slate-500 border-slate-300 shadow-[0_5px_0_#334155] cursor-not-allowed opacity-90'
                        : prog?.completed
                          ? 'border-amber-200 shadow-[0_5px_0_rgba(15,23,42,0.45)]'
                          : isCurrent
                            ? 'anim-node-pulse border-white shadow-[0_6px_0_rgba(15,23,42,0.5)]'
                            : 'border-white/90 shadow-[0_5px_0_rgba(15,23,42,0.45)]'
                    }`}
                    style={!isLocked ? { backgroundColor: meta.color } : undefined}
                  >
                    {isLocked ? (
                      <Lock className="h-5 w-5 text-slate-200" />
                    ) : (
                      <>
                        <span className="text-[11px] leading-none opacity-95">{stage.level}</span>
                        <span className="text-base leading-none mt-0.5 tabular-nums">{stage.stageNumber}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Star pips under node */}
                <div className="mt-1.5 flex items-center gap-0.5 rounded-full bg-slate-900/65 px-2 py-0.5 backdrop-blur-xs">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${
                        (prog?.stars ?? 0) >= s
                          ? 'fill-amber-300 text-amber-400'
                          : 'text-white/30'
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Big Green PLAY CTA at bottom of map */}
      {!selectedStage && (
        <div className="absolute inset-x-0 bottom-3 z-30 flex justify-center px-4 pointer-events-none">
          <button
            type="button"
            onClick={() => onStartStage(GAME_STAGES[currentStageIdx])}
            className="game-btn-3d pointer-events-auto flex w-full max-w-[290px] items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-3.5 font-display text-lg font-extrabold tracking-wide text-white shadow-[0_6px_0_#047857] cursor-pointer hover:brightness-105"
          >
            <Play className="h-5 w-5 fill-white" />
            <span>
              PLAY {GAME_STAGES[currentStageIdx].level}-{GAME_STAGES[currentStageIdx].stageNumber}
            </span>
          </button>
        </div>
      )}

      {/* Stage Launch Sheet Modal */}
      {selectedStage && (
        <div className="absolute inset-0 z-40 flex items-end sm:items-center justify-center bg-slate-950/55 p-3 backdrop-blur-xs">
          <div className="anim-pop-in w-full max-w-sm rounded-3xl border-4 border-white bg-gradient-to-b from-sky-50 to-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className="inline-block rounded-lg px-2.5 py-0.5 text-xs font-extrabold text-white"
                  style={{ backgroundColor: CEFR_META[selectedStage.level].color }}
                >
                  {selectedStage.level} · STAGE {selectedStage.stageNumber}
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
                  {selectedStage.title}
                </h2>
                {uiLang === 'bi' && (
                  <p className="text-xs font-semibold text-slate-500">{selectedStage.titleKh}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedStage(null)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 cursor-pointer hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-100 px-4 py-3 text-xs font-bold text-slate-700">
              <div className="flex items-center gap-2">
                <div
                  className="h-10 w-10 overflow-hidden rounded-xl border-2 border-white shadow-xs"
                  style={{ backgroundColor: rival.bgTint }}
                >
                  <img
                    src={rival.image}
                    alt={rival.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div>
                  <p className="text-slate-900">{rival.name}</p>
                  <p className="text-[11px] font-medium text-slate-500">{selectedStage.tasks.length} puzzle rounds</p>
                </div>
              </div>
              <div className="flex items-center gap-1 text-amber-600">
                <Coins className="h-4 w-4 fill-amber-400 text-amber-600" />
                <span className="text-sm font-extrabold tabular-nums">+{selectedStage.tasks.length * 20}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                const st = selectedStage;
                setSelectedStage(null);
                onStartStage(st);
              }}
              className="game-btn-3d mt-5 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 py-3.5 font-display text-lg font-extrabold text-white shadow-[0_5px_0_#047857] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-white" />
              <span>{uiLang === 'bi' ? 'ចាប់ផ្តើមប្រកួត!' : 'START BATTLE!'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
