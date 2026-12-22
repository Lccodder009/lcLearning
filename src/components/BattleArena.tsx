import { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  Volume2,
  Bomb,
  Snowflake,
  Lightbulb,
  ArrowRight,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
} from 'lucide-react';
import { ARENA_BACKDROP, CEFR_META, KHMER_LOSE_TAUNT, PUNISHMENTS } from '../data/curriculum';
import type {
  ArenaMood,
  GameStage,
  PowerUps,
  PunishmentId,
  PuzzleTask,
  RivalCharacter,
  UiLang,
} from '../types/game';
import { speakEnglish, speakKhmerTaunt } from '../utils/speech';
import { soundEngine } from '../utils/sound';
import { AnimatedRival } from './AnimatedRival';

interface BattleArenaProps {
  stage: GameStage;
  task: PuzzleTask;
  taskIndex: number;
  totalTasks: number;
  hearts: number;
  rival: RivalCharacter;
  mood: ArenaMood;
  effectKey: number;
  bubbleEn: string;
  bubbleKh: string;
  lastRewardPopup: string;
  streak: number;
  powerups: PowerUps;
  uiLang: UiLang;
  muted: boolean;
  unlockedPunishments: PunishmentId[];
  selectedPunishment: PunishmentId | 'random';
  onUsePowerUp: (type: keyof PowerUps) => boolean;
  onSelectPunishment: (id: PunishmentId | 'random') => void;
  onResult: (correct: boolean, usedHint: boolean) => void;
  onNext: () => void;
  onBackToMap: () => void;
}

const MCQ_STYLES = [
  'bg-gradient-to-b from-blue-500 to-blue-600 border-blue-300 shadow-[0_4px_0_#1E40AF] text-white',
  'bg-gradient-to-b from-amber-400 to-amber-500 border-amber-200 shadow-[0_4px_0_#B45309] text-slate-950',
  'bg-gradient-to-b from-violet-500 to-violet-600 border-violet-300 shadow-[0_4px_0_#5B21B6] text-white',
  'bg-gradient-to-b from-teal-500 to-teal-600 border-teal-300 shadow-[0_4px_0_#0F766E] text-white',
];

function shuffleDeterministic<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    hash = (hash * 1664525 + 1013904223) | 0;
    const j = Math.abs(hash) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function BattleArena({
  stage,
  task,
  taskIndex,
  totalTasks,
  hearts,
  rival,
  mood,
  effectKey,
  bubbleEn,
  bubbleKh,
  lastRewardPopup,
  streak,
  powerups,
  uiLang,
  muted,
  unlockedPunishments,
  selectedPunishment,
  onUsePowerUp,
  onSelectPunishment,
  onResult,
  onNext,
  onBackToMap,
}: BattleArenaProps) {
  const [status, setStatus] = useState<'answering' | 'correct' | 'wrong'>('answering');
  const [showHint, setShowHint] = useState(false);
  const [eliminatedMcq, setEliminatedMcq] = useState<number[]>([]);
  const [selectedMcq, setSelectedMcq] = useState<number | null>(null);
  const [placedIndices, setPlacedIndices] = useState<number[]>([]);
  const [pickedTokenIdx, setPickedTokenIdx] = useState<number | null>(null);
  const [pickedFixIdx, setPickedFixIdx] = useState<number | null>(null);
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchMissCount, setMatchMissCount] = useState(0);
  const [wrongPairFlash, setWrongPairFlash] = useState<string | null>(null);

  // Arcade timer (generous 60s so learning feels fun, not stressful)
  const MAX_TIME = 60;
  const [timeLeft, setTimeLeft] = useState(MAX_TIME);
  const [frozen, setFrozen] = useState(false);

  // Reset per task
  useEffect(() => {
    setStatus('answering');
    setShowHint(false);
    setEliminatedMcq([]);
    setSelectedMcq(null);
    setPlacedIndices([]);
    setPickedTokenIdx(null);
    setPickedFixIdx(null);
    setSelectedLeftId(null);
    setMatchedIds([]);
    setMatchMissCount(0);
    setWrongPairFlash(null);
    setTimeLeft(MAX_TIME);
    setFrozen(false);
  }, [task.id]);

  // Timer tick
  useEffect(() => {
    if (status !== 'answering' || frozen) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [status, frozen, task.id]);

  useEffect(() => {
    if (timeLeft === 0 && status === 'answering') {
      setStatus('wrong');
      onResult(false, showHint);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const shuffledRightPairs = useMemo(() => {
    if (task.kind !== 'match-pairs') return [];
    return shuffleDeterministic(
      task.pairs.map((p) => ({ id: p.id, text: p.right })),
      task.id,
    );
  }, [task]);

  const rivalHpPct = Math.max(
    0,
    Math.round(((totalTasks - taskIndex - (status === 'correct' ? 1 : 0)) / totalTasks) * 100),
  );

  const isPunishing = mood !== 'idle' && mood !== 'taunt';
  const activePunishment = PUNISHMENTS.find((p) => p.id === mood);

  const charAnimClass =
    mood === 'dunk'
      ? 'anim-dunk'
      : mood === 'slap'
        ? 'anim-bonk'
        : mood === 'pie'
          ? 'anim-pie-recoil'
          : mood === 'slime'
            ? 'anim-slime-squish'
            : mood === 'spring'
              ? 'anim-spring'
              : mood === 'taunt'
                ? 'anim-taunt'
                : 'anim-float';

  const handleMcqSelect = (idx: number) => {
    if (status !== 'answering' || task.kind !== 'multiple-choice' || eliminatedMcq.includes(idx)) return;
    soundEngine.playClick();
    setSelectedMcq(idx);
    const ok = idx === task.answerIndex;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok, showHint);
  };

  const handleCheckSentence = () => {
    if (status !== 'answering' || task.kind !== 'sentence-builder') return;
    const built = placedIndices.map((idx) => task.tiles[idx]);
    const ok =
      built.length === task.correctOrder.length &&
      built.every((w, i) => w === task.correctOrder[i]);
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok, showHint);
  };

  const handleTokenClick = (idx: number) => {
    if (status !== 'answering' || task.kind !== 'error-spotter') return;
    soundEngine.playClick();
    setPickedTokenIdx(idx);
    if (idx !== task.errorIndex) {
      setStatus('wrong');
      onResult(false, showHint);
    }
  };

  const handleFixClick = (fixIdx: number) => {
    if (status !== 'answering' || task.kind !== 'error-spotter') return;
    soundEngine.playClick();
    setPickedFixIdx(fixIdx);
    const ok = fixIdx === task.correctFixIndex;
    setStatus(ok ? 'correct' : 'wrong');
    onResult(ok, showHint);
  };

  const handleRightPairClick = (rightId: string) => {
    if (status !== 'answering' || task.kind !== 'match-pairs') return;
    if (!selectedLeftId || matchedIds.includes(rightId)) return;
    soundEngine.playClick();

    if (selectedLeftId === rightId) {
      const next = [...matchedIds, rightId];
      setMatchedIds(next);
      setSelectedLeftId(null);
      if (next.length === task.pairs.length) {
        setStatus('correct');
        onResult(true, showHint || matchMissCount > 1);
      }
    } else {
      setMatchMissCount((c) => c + 1);
      setWrongPairFlash(rightId);
      setSelectedLeftId(null);
      soundEngine.playWrongTaunt();
      window.setTimeout(() => setWrongPairFlash(null), 450);
      if (matchMissCount >= 2) {
        setStatus('wrong');
        onResult(false, showHint);
      }
    }
  };

  const useFiftyFifty = () => {
    if (task.kind !== 'multiple-choice' || status !== 'answering' || eliminatedMcq.length > 0) return;
    if (!onUsePowerUp('fiftyFifty')) return;
    soundEngine.playClick();
    const wrongIndices = task.options
      .map((_, i) => i)
      .filter((i) => i !== task.answerIndex);
    setEliminatedMcq(wrongIndices.slice(0, 2));
  };

  const useFreeze = () => {
    if (status !== 'answering' || frozen) return;
    if (!onUsePowerUp('freeze')) return;
    soundEngine.playClick();
    setFrozen(true);
  };

  const useHint = () => {
    if (status !== 'answering' || showHint) return;
    if (!onUsePowerUp('hint')) return;
    soundEngine.playClick();
    setShowHint(true);
  };

  const listenText = task.kind === 'multiple-choice' && task.listenText ? task.listenText : task.prompt;
  const stageColor = CEFR_META[stage.level].color;

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-900">
      {/* TOP 40%: Live Illustrated Rival Battle Stage */}
      <div
        key={isPunishing ? `shake-${effectKey}` : 'static'}
        className={`relative h-[38%] min-h-[210px] shrink-0 w-full overflow-hidden ${isPunishing ? 'anim-shake' : ''}`}
      >
        <img
          src={ARENA_BACKDROP}
          alt="LC Learning battle arena"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/45"
        />

        {/* Top Battle Bar: Back to Map + Rival HP + Player Hearts */}
        <div className="absolute inset-x-2.5 top-2 z-30 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToMap}
            aria-label="Back to map"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-900/75 border border-white/30 text-white cursor-pointer active:scale-95"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>

          {/* Rival HP bar */}
          <div className="flex-1 max-w-[190px]">
            <div className="flex items-center justify-between text-[10px] font-extrabold text-white drop-shadow px-0.5 mb-0.5">
              <span className="truncate">{rival.name}</span>
              <span className="tabular-nums">{rivalHpPct}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full border-2 border-white/90 bg-slate-950/75 shadow">
              <div
                className="h-full bg-gradient-to-r from-rose-500 via-orange-400 to-amber-300 transition-all duration-300"
                style={{ width: `${rivalHpPct}%` }}
              />
            </div>
          </div>

          {/* Player Hearts */}
          <div className="flex items-center gap-0.5 rounded-xl bg-slate-900/75 border border-white/25 px-2 py-1">
            {[1, 2, 3, 4, 5].map((h) => (
              <Heart
                key={h}
                className={`h-3 w-3 ${
                  hearts >= h ? 'fill-rose-500 text-rose-400' : 'text-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Speech Bubble */}
        <div className="absolute inset-x-3 top-12 z-20 flex justify-center pointer-events-none">
          <div
            key={`bbl-${effectKey}`}
            className="anim-pop-in flex max-w-[290px] items-center gap-1.5 rounded-2xl border-2 border-slate-900 bg-white px-3 py-1.5 shadow-[0_3px_0_rgba(15,23,42,0.5)]"
          >
            <p className={`leading-tight line-clamp-2 ${mood === 'taunt' ? 'text-xs font-extrabold text-rose-600' : 'text-[11px] font-extrabold text-slate-900'}`}>
              {mood === 'taunt' ? (bubbleKh || KHMER_LOSE_TAUNT) : bubbleEn}
            </p>
            <button
              type="button"
              onClick={() =>
                mood === 'taunt'
                  ? speakKhmerTaunt(rival.id, bubbleKh || KHMER_LOSE_TAUNT, { muted, pitch: rival.voicePitch })
                  : speakEnglish(bubbleEn, { muted, pitch: rival.voicePitch })
              }
              className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
            >
              <Volume2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Floating +XP / +Coins reward burst */}
        {lastRewardPopup && (
          <div
            key={`rew-${effectKey}`}
            className="anim-reward-float pointer-events-none absolute left-4 top-20 z-30 font-display text-lg font-extrabold text-amber-300 drop-shadow-[0_2px_0_#0F172A]"
          >
            {lastRewardPopup}
          </div>
        )}

        {/* Rival Character & Slapstick Stunt Effects */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-end pb-5">
          {isPunishing && (
            <div key={`cf-${effectKey}`} className="pointer-events-none absolute inset-0 overflow-hidden">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="anim-confetti absolute top-8 h-2.5 w-2.5 rounded-sm"
                  style={{
                    left: `${10 + i * 7}%`,
                    backgroundColor: ['#F43F5E', '#F59E0B', '#10B981', '#2563EB', '#A855F7'][i % 5],
                    animationDelay: `${(i % 4) * 40}ms`,
                  }}
                />
              ))}
            </div>
          )}

          <div
            key={`ch-${rival.id}-${effectKey}`}
            className={`relative ${charAnimClass}`}
          >
            <AnimatedRival
              rivalId={rival.id}
              mood={mood}
              speaking={mood === 'taunt'}
              fever={streak >= 3}
              size={112}
            />
          </div>

          <div
            className={`mt-0.5 h-2.5 w-28 rounded-sm border border-amber-900/60 bg-amber-400 shadow transition-transform origin-left ${
              mood === 'dunk' ? 'rotate-45 translate-y-2' : ''
            }`}
          />

          {mood === 'dunk' && (
            <div key={`spl-${effectKey}`} className="anim-splash pointer-events-none absolute bottom-0 z-30">
              <svg width="210" height="84" viewBox="0 0 290 120" fill="none">
                <path d="M20 110 Q48 25 84 82 Q108 10 145 78 Q182 8 206 82 Q242 25 270 110 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="4" />
              </svg>
            </div>
          )}

          {mood !== 'idle' && (
            <div key={`cb-${effectKey}`} className="anim-comic-pop pointer-events-none absolute right-3 bottom-8 z-30">
              <span
                className="rounded-xl border-2 border-slate-900 px-3 py-1 font-display text-base font-extrabold text-white shadow-[3px_3px_0_#0F172A]"
                style={{ backgroundColor: activePunishment ? activePunishment.accentHex : '#E11D48' }}
              >
                {activePunishment ? activePunishment.comicWord : 'NOPE!'}
              </span>
            </div>
          )}
        </div>

        {/* Tiny equipped stunt selector dots at bottom-left */}
        <div className="absolute bottom-2 left-2 z-20 flex items-center gap-1">
          {PUNISHMENTS.filter((p) => unlockedPunishments.includes(p.id)).map((p) => {
            const active = selectedPunishment === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPunishment(p.id)}
                title={p.labelEn}
                className={`rounded-lg px-2 py-0.5 text-[10px] font-extrabold text-white border cursor-pointer transition-transform ${
                  active ? 'border-white scale-105 shadow' : 'border-white/30 opacity-75'
                }`}
                style={{ backgroundColor: p.accentHex }}
              >
                {p.labelKh}
              </button>
            );
          })}
        </div>

        {streak >= 2 && (
          <div className="absolute bottom-2 right-2 z-20 rounded-lg bg-amber-400 border-2 border-amber-900 px-2 py-0.5 text-[10px] font-extrabold text-amber-950 shadow">
            COMBO ×{streak}
          </div>
        )}
      </div>

      {/* BOTTOM 62%: Rounded Play Store Puzzle Command Tray */}
      <div className="relative -mt-3 z-20 flex-1 flex flex-col rounded-t-3xl bg-white px-4 pt-3.5 pb-3 shadow-[0_-6px_24px_rgba(0,0,0,0.2)] overflow-y-auto no-scrollbar">
        {/* Stage Tag + Countdown Timer */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="rounded-lg px-2 py-0.5 text-[11px] font-extrabold text-white shrink-0"
              style={{ backgroundColor: stageColor }}
            >
              {stage.level}-{stage.stageNumber}
            </span>
            <span className="text-xs font-bold text-slate-500 tabular-nums shrink-0">
              Q{taskIndex + 1}/{totalTasks}
            </span>
          </div>

          <div
            className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums ${
              frozen
                ? 'bg-sky-100 text-sky-700'
                : timeLeft <= 8
                  ? 'bg-rose-100 text-rose-700'
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>{frozen ? 'ICE' : `${timeLeft}s`}</span>
          </div>
        </div>

        {/* Thin Animated Timer Bar */}
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              frozen ? 'bg-sky-400' : timeLeft <= 8 ? 'bg-rose-500' : 'bg-emerald-500'
            }`}
            style={{ width: `${(timeLeft / MAX_TIME) * 100}%` }}
          />
        </div>

        {/* Question Prompt */}
        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg font-extrabold leading-snug text-slate-900">
              {task.prompt}
            </h2>
            {uiLang === 'bi' && (
              <p className="mt-0.5 text-xs font-semibold text-slate-500">{task.promptKh}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => speakEnglish(listenText, { muted })}
            aria-label="Listen"
            className="game-btn-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-blue-200 bg-blue-50 text-blue-600 shadow-[0_3px_0_#BFDBFE] cursor-pointer"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        {/* Hint Box */}
        {showHint && (
          <div className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900">
            Tip: {task.hint}
          </div>
        )}

        {/* Interactive Puzzle Controls */}
        <div className="mt-3 flex-1">
          {task.kind === 'multiple-choice' && (
            <div className="grid grid-cols-1 gap-2.5">
              {task.options.map((opt, idx) => {
                const isElim = eliminatedMcq.includes(idx);
                const isAnswer = idx === task.answerIndex;
                const isPicked = selectedMcq === idx;

                let cls = MCQ_STYLES[idx % 4];
                if (isElim) {
                  cls = 'bg-slate-100 border-slate-200 text-slate-300 line-through shadow-none cursor-default';
                } else if (status !== 'answering') {
                  if (isAnswer) cls = 'bg-emerald-500 border-emerald-300 shadow-[0_4px_0_#047857] text-white';
                  else if (isPicked) cls = 'bg-rose-500 border-rose-300 shadow-[0_4px_0_#BE123C] text-white';
                  else cls = 'bg-slate-100 border-slate-200 text-slate-400 opacity-60 shadow-none';
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={status !== 'answering' || isElim}
                    onClick={() => handleMcqSelect(idx)}
                    className={`game-btn-3d flex min-h-[48px] items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-extrabold cursor-pointer disabled:cursor-default ${cls}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-black/15 text-xs">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1 leading-snug">{opt}</span>
                    {status !== 'answering' && isAnswer && <CheckCircle2 className="h-5 w-5 shrink-0" />}
                    {status === 'wrong' && isPicked && !isAnswer && <XCircle className="h-5 w-5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {task.kind === 'sentence-builder' && (
            <div className="flex flex-col gap-3">
              <div className="min-h-[68px] rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/70 p-2.5 flex flex-wrap gap-1.5 items-center">
                {placedIndices.length === 0 ? (
                  <span className="text-xs font-semibold text-sky-600/70 px-1">
                    {uiLang === 'bi' ? 'ចុចពាក្យខាងក្រោមដើម្បីតម្រៀប...' : 'Tap tiles to build the sentence...'}
                  </span>
                ) : (
                  placedIndices.map((tIdx) => (
                    <button
                      key={`pl-${tIdx}`}
                      type="button"
                      disabled={status !== 'answering'}
                      onClick={() => {
                        soundEngine.playClick();
                        setPlacedIndices((p) => p.filter((x) => x !== tIdx));
                      }}
                      className="game-btn-3d rounded-xl border-2 border-blue-300 bg-blue-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-[0_3px_0_#1D4ED8] cursor-pointer"
                    >
                      {task.tiles[tIdx]}
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {task.tiles.map((word, idx) => {
                  const used = placedIndices.includes(idx);
                  return (
                    <button
                      key={`bk-${idx}-${word}`}
                      type="button"
                      disabled={used || status !== 'answering'}
                      onClick={() => {
                        soundEngine.playClick();
                        setPlacedIndices((p) => [...p, idx]);
                      }}
                      className={`game-btn-3d rounded-xl border-2 px-3 py-2 text-xs font-extrabold cursor-pointer ${
                        used
                          ? 'border-slate-100 bg-slate-100 text-slate-300 shadow-none cursor-default'
                          : 'border-slate-300 bg-white text-slate-900 shadow-[0_3px_0_#CBD5E1] hover:bg-amber-50'
                      }`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>

              {status === 'answering' && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={placedIndices.length === 0}
                    onClick={handleCheckSentence}
                    className="game-btn-3d flex-1 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#047857] cursor-pointer disabled:opacity-40"
                  >
                    CHECK
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlacedIndices([])}
                    className="game-btn-3d flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 bg-slate-50 text-slate-600 shadow-[0_3px_0_#CBD5E1] cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                </div>
              )}

              {status === 'wrong' && (
                <p className="text-xs font-bold text-emerald-700">
                  Answer: {task.correctOrder.join(' ')}
                </p>
              )}
            </div>
          )}

          {task.kind === 'error-spotter' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-1.5 rounded-2xl border-2 border-slate-200 bg-slate-50 p-3">
                {task.tokens.map((tok, idx) => {
                  const isFound = pickedTokenIdx === task.errorIndex && idx === task.errorIndex;
                  const isWrong = status === 'wrong' && pickedTokenIdx === idx && idx !== task.errorIndex;
                  const reveal = status === 'wrong' && idx === task.errorIndex;
                  return (
                    <button
                      key={`${idx}-${tok}`}
                      type="button"
                      disabled={status !== 'answering' || pickedTokenIdx === task.errorIndex}
                      onClick={() => handleTokenClick(idx)}
                      className={`game-btn-3d rounded-xl border-2 px-3 py-1.5 text-sm font-extrabold cursor-pointer ${
                        isFound || reveal
                          ? 'border-amber-400 bg-amber-300 text-slate-950 shadow-[0_3px_0_#B45309]'
                          : isWrong
                            ? 'border-rose-400 bg-rose-500 text-white shadow-[0_3px_0_#BE123C]'
                            : 'border-slate-300 bg-white text-slate-900 shadow-[0_3px_0_#CBD5E1]'
                      }`}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>

              {(pickedTokenIdx === task.errorIndex || status !== 'answering') && (
                <div className="grid grid-cols-3 gap-2">
                  {task.corrections.map((fix, fIdx) => {
                    const isGood = fIdx === task.correctFixIndex;
                    const isPick = pickedFixIdx === fIdx;
                    let cls = 'bg-blue-500 border-blue-300 text-white shadow-[0_4px_0_#1D4ED8]';
                    if (status !== 'answering') {
                      if (isGood) cls = 'bg-emerald-500 border-emerald-300 text-white shadow-[0_4px_0_#047857]';
                      else if (isPick) cls = 'bg-rose-500 border-rose-300 text-white shadow-[0_4px_0_#BE123C]';
                      else cls = 'bg-slate-100 border-slate-200 text-slate-400 shadow-none';
                    }
                    return (
                      <button
                        key={fix}
                        type="button"
                        disabled={status !== 'answering'}
                        onClick={() => handleFixClick(fIdx)}
                        className={`game-btn-3d rounded-xl border-2 py-2.5 text-sm font-extrabold cursor-pointer ${cls}`}
                      >
                        {fix}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {task.kind === 'match-pairs' && (
            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-2">
                {task.pairs.map((p) => {
                  const matched = matchedIds.includes(p.id);
                  const active = selectedLeftId === p.id;
                  return (
                    <button
                      key={`l-${p.id}`}
                      type="button"
                      disabled={matched || status !== 'answering'}
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedLeftId(active ? null : p.id);
                      }}
                      className={`game-btn-3d rounded-xl border-2 px-2.5 py-2.5 text-xs font-extrabold text-left cursor-pointer ${
                        matched
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800 shadow-none'
                          : active
                            ? 'border-blue-300 bg-blue-500 text-white shadow-[0_3px_0_#1D4ED8]'
                            : 'border-slate-300 bg-white text-slate-900 shadow-[0_3px_0_#CBD5E1]'
                      }`}
                    >
                      {p.left}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col gap-2">
                {shuffledRightPairs.map((r) => {
                  const matched = matchedIds.includes(r.id);
                  const flash = wrongPairFlash === r.id;
                  return (
                    <button
                      key={`r-${r.id}`}
                      type="button"
                      disabled={matched || status !== 'answering'}
                      onClick={() => handleRightPairClick(r.id)}
                      className={`game-btn-3d rounded-xl border-2 px-2.5 py-2.5 text-xs font-extrabold text-left cursor-pointer ${
                        matched
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800 shadow-none'
                          : flash
                            ? 'border-rose-400 bg-rose-500 text-white shadow-[0_3px_0_#BE123C]'
                            : 'border-amber-200 bg-amber-50 text-slate-900 shadow-[0_3px_0_#FDE68A]'
                      }`}
                    >
                      {r.text}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Dock: Power-ups OR Instant Next Button */}
        <div className="mt-3 pt-2 border-t border-slate-100">
          {status === 'answering' ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={task.kind !== 'multiple-choice' || powerups.fiftyFifty <= 0 || eliminatedMcq.length > 0}
                onClick={useFiftyFifty}
                className="game-btn-3d flex items-center justify-center gap-1.5 rounded-xl border-2 border-violet-200 bg-violet-50 py-2 text-xs font-extrabold text-violet-800 shadow-[0_3px_0_#DDD6FE] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Bomb className="h-3.5 w-3.5 text-violet-600" />
                <span>50/50</span>
                <span className="rounded bg-violet-600 px-1.5 py-0.5 text-[10px] text-white tabular-nums">
                  {powerups.fiftyFifty}
                </span>
              </button>

              <button
                type="button"
                disabled={powerups.freeze <= 0 || frozen}
                onClick={useFreeze}
                className="game-btn-3d flex items-center justify-center gap-1.5 rounded-xl border-2 border-sky-200 bg-sky-50 py-2 text-xs font-extrabold text-sky-800 shadow-[0_3px_0_#BAE6FD] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Snowflake className="h-3.5 w-3.5 text-sky-600" />
                <span>Freeze</span>
                <span className="rounded bg-sky-600 px-1.5 py-0.5 text-[10px] text-white tabular-nums">
                  {powerups.freeze}
                </span>
              </button>

              <button
                type="button"
                disabled={powerups.hint <= 0 || showHint}
                onClick={useHint}
                className="game-btn-3d flex items-center justify-center gap-1.5 rounded-xl border-2 border-amber-200 bg-amber-50 py-2 text-xs font-extrabold text-amber-800 shadow-[0_3px_0_#FDE68A] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                <span>Hint</span>
                <span className="rounded bg-amber-500 px-1.5 py-0.5 text-[10px] text-white tabular-nums">
                  {powerups.hint}
                </span>
              </button>
            </div>
          ) : (
            <div className="anim-pop-in flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p
                  className={`text-xs font-extrabold ${
                    status === 'correct' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {status === 'correct'
                    ? uiLang === 'bi'
                      ? 'ត្រូវហើយ! ដាក់ទណ្ឌកម្មតួអង្គ!'
                      : 'Direct Hit!'
                    : uiLang === 'bi'
                      ? 'ខុស! តួអង្គកំពុងឌឺ!'
                      : 'Missed! Rival laughs!'}
                </p>
                <p className="text-[11px] font-medium text-slate-600 truncate">
                  {uiLang === 'bi' ? task.explanationKh : task.explanationEn}
                </p>
              </div>
              <button
                type="button"
                onClick={onNext}
                className={`game-btn-3d flex shrink-0 items-center gap-1.5 rounded-2xl border-2 px-5 py-2.5 font-display text-sm font-extrabold text-white cursor-pointer ${
                  status === 'correct'
                    ? 'border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-[0_4px_0_#047857]'
                    : 'border-rose-200 bg-gradient-to-b from-rose-400 to-rose-600 shadow-[0_4px_0_#BE123C]'
                }`}
              >
                <span>{taskIndex + 1 === totalTasks ? 'FINISH' : 'NEXT'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
