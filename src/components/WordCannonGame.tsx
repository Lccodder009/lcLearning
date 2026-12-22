import { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, Volume2, Music, Music2, Zap, Coins, Flame } from 'lucide-react';
import { ARCADE_WAVES, type ArcadeWave } from '../data/arcadeWords';
import { ARENA_BACKDROP, CEFR_LEVELS, CEFR_META, KHMER_LOSE_TAUNT, PUNISHMENTS } from '../data/curriculum';
import type { ArenaMood, CefrLevel, PunishmentId, RivalCharacter, UiLang } from '../types/game';
import { AnimatedRival } from './AnimatedRival';
import { soundEngine } from '../utils/sound';
import { speakEnglish, speakKhmerTaunt } from '../utils/speech';

interface WordCannonGameProps {
  rival: RivalCharacter;
  uiLang: UiLang;
  muted: boolean;
  unlockedPunishments: PunishmentId[];
  selectedPunishment: PunishmentId | 'random';
  onScoreEarned: (xp: number, coins: number, hit: boolean) => void;
}

interface FloatingTarget {
  id: string;
  text: string;
  isAnswer: boolean;
  x: number; // % 12..88
  y: number; // % 0..100
  speed: number;
  swayOffset: number;
  color: string;
  popped: boolean;
}

interface Projectile {
  id: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  progress: number;
  targetId: string;
  hitAnswer: boolean;
  color: string;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

const TARGET_COLORS = ['#2563EB', '#F59E0B', '#EC4899', '#10B981', '#8B5CF6'];

function buildTargetsForWave(
  wave: ArcadeWave,
  level: CefrLevel,
  speedMult = 1,
): FloatingTarget[] {
  const all = [wave.answer, ...wave.distractors];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  // Smooth, readable drift: ~11-13s at A1 down to ~8-10s at C2
  const baseSpeed = (0.0052 + CEFR_LEVELS.indexOf(level) * 0.0007) * speedMult;
  // Staggered 2-column layout so bubbles never overlap on narrow phones
  const positions: Array<[number, number]> = [
    [27, 8],
    [73, 18],
    [27, 31],
    [73, 41],
  ];

  return all.map((word, idx) => ({
    id: `${wave.id}-${idx}-${Math.random()}`,
    text: word,
    isAnswer: word === wave.answer,
    x: positions[idx][0],
    y: positions[idx][1],
    speed: baseSpeed + idx * 0.0003,
    swayOffset: Math.random() * Math.PI * 2,
    color: TARGET_COLORS[idx % TARGET_COLORS.length],
    popped: false,
  }));
}

export function WordCannonGame({
  rival,
  uiLang,
  muted,
  unlockedPunishments,
  selectedPunishment,
  onScoreEarned,
}: WordCannonGameProps) {
  const [level, setLevel] = useState<CefrLevel>('A1');
  const [playing, setPlaying] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [musicOn, setMusicOn] = useState(false);

  const [score, setScore] = useState(0);
  const [coinsRun, setCoinsRun] = useState(0);
  const [combo, setCombo] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [speedMode, setSpeedMode] = useState<'easy' | 'normal'>('easy');
  const [waveIdx, setWaveIdx] = useState(0);

  const [rivalMood, setRivalMood] = useState<ArenaMood | 'panic' | 'ko'>('idle');
  const [comicWord, setComicWord] = useState('');
  const [tauntText, setTauntText] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [cannonAngle, setCannonAngle] = useState(0);
  const [cannonRecoil, setCannonRecoil] = useState(false);
  const [rewardPop, setRewardPop] = useState('');

  const [targets, setTargets] = useState<FloatingTarget[]>([]);
  const [projectiles, setProjectiles] = useState<Projectile[]>([]);
  const [particles, setParticles] = useState<Particle[]>([]);

  const poolRef = useRef<ArcadeWave[]>([]);
  const projIdRef = useRef(0);
  const partIdRef = useRef(0);
  const animTimeRef = useRef(0);
  const moodTimerRef = useRef<number | null>(null);
  const waveLockedRef = useRef(false);

  const levelWaves = ARCADE_WAVES.filter((w) => w.level === level);
  const currentWave = poolRef.current[waveIdx % Math.max(1, poolRef.current.length)] ?? levelWaves[0];
  const fever = combo >= 3;

  const speedMult = speedMode === 'easy' ? 0.65 : 1.15;

  const spawnWave = useCallback(
    (wave: ArcadeWave, lvl: CefrLevel, mult: number = speedMult) => {
      waveLockedRef.current = false;
      setTargets(buildTargetsForWave(wave, lvl, mult));
    },
    [speedMult],
  );

  const startGame = useCallback(
    (targetLevel: CefrLevel = level, mode: 'easy' | 'normal' = speedMode) => {
      soundEngine.playClick();
      const filtered = ARCADE_WAVES.filter((w) => w.level === targetLevel);
      poolRef.current = [...filtered].sort(() => Math.random() - 0.5);
      setLevel(targetLevel);
      setSpeedMode(mode);
      setScore(0);
      setCoinsRun(0);
      setCombo(0);
      setHearts(5);
      setWaveIdx(0);
      setGameOver(false);
      setPlaying(true);
      setRivalMood('idle');
      setComicWord('');
      setTauntText('');
      setProjectiles([]);
      setParticles([]);
      spawnWave(poolRef.current[0], targetLevel, mode === 'easy' ? 0.65 : 1.15);
    },
    [level, speedMode, spawnWave],
  );

  useEffect(() => {
    return () => {
      soundEngine.stopMusic();
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    };
  }, []);

  const triggerRival = useCallback(
    (mood: ArenaMood | 'panic' | 'ko', comic: string, lineEn: string, speak = true) => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      setRivalMood(mood);
      setComicWord(comic);
      setTauntText(lineEn);
      setShakeKey((k) => k + 1);
      if (speak) {
        speakEnglish(lineEn, { muted, pitch: rival.voicePitch, rate: 1.08 });
      }
      moodTimerRef.current = window.setTimeout(() => {
        setRivalMood((prev) => (prev === 'ko' ? 'ko' : 'idle'));
        setComicWord('');
        setRewardPop('');
      }, 1250);
    },
    [muted, rival.voicePitch],
  );

  const spawnExplosion = useCallback((x: number, y: number, color: string) => {
    const newParts: Particle[] = Array.from({ length: 14 }).map(() => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.2;
      partIdRef.current += 1;
      return {
        id: partIdRef.current,
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.6,
        color,
        size: 6 + Math.random() * 8,
        life: 1,
      };
    });
    setParticles((prev) => [...prev.slice(-30), ...newParts]);
  }, []);

  const advanceWave = useCallback(() => {
    window.setTimeout(() => {
      setWaveIdx((prev) => {
        const nextIdx = prev + 1;
        const nextWave = poolRef.current[nextIdx % poolRef.current.length];
        if (nextWave) spawnWave(nextWave, level);
        return nextIdx;
      });
    }, 680);
  }, [level, spawnWave]);

  const handleMiss = useCallback(
    (msg: string) => {
      setCombo(0);
      soundEngine.playWrongTaunt();
      speakKhmerTaunt(rival.id, KHMER_LOSE_TAUNT, { muted, pitch: rival.voicePitch });
      triggerRival('taunt', 'ហាសហា!', KHMER_LOSE_TAUNT, false);
      setRewardPop(msg);
      onScoreEarned(0, 0, false);

      setHearts((h) => {
        const next = Math.max(0, h - 1);
        if (next <= 0) {
          setPlaying(false);
          setGameOver(true);
        } else {
          advanceWave();
        }
        return next;
      });
    },
    [advanceWave, muted, onScoreEarned, rival.id, rival.voicePitch, triggerRival],
  );

  // Main 60fps arcade game loop
  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(40, now - last);
      last = now;
      animTimeRef.current += dt * 0.001;

      // Move targets down gently — pause movement while celebrating a hit!
      let droppedAnswer = false;
      if (!waveLockedRef.current) {
        setTargets((prev) =>
          prev.map((t) => {
            if (t.popped) return t;
            const nextY = t.y + t.speed * dt * (fever ? 0.8 : 1);
            if (nextY > 74 && t.isAnswer && !waveLockedRef.current) {
              droppedAnswer = true;
            }
            return { ...t, y: Math.min(76, nextY) };
          }),
        );
      }

      if (droppedAnswer && !waveLockedRef.current) {
        waveLockedRef.current = true;
        handleMiss('DROPPED!');
      }

      // Move projectiles smoothly toward tapped target
      setProjectiles((prev) => {
        const stillFlying: Projectile[] = [];
        prev.forEach((p) => {
          const nextP = p.progress + dt * 0.0052;
          if (nextP >= 1) {
            spawnExplosion(p.endX, p.endY, p.color);
            if (p.hitAnswer) {
              setTargets((cur) =>
                cur.map((t) => (t.id === p.targetId ? { ...t, popped: true } : t)),
              );
            }
          } else {
            stillFlying.push({ ...p, progress: nextP });
          }
        });
        return stillFlying;
      });

      // Update splash particles
      setParticles((prev) =>
        prev
          .map((pt) => ({
            ...pt,
            x: pt.x + pt.vx,
            y: pt.y + pt.vy,
            vy: pt.vy + 0.08,
            life: pt.life - dt * 0.0024,
          }))
          .filter((pt) => pt.life > 0),
      );

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [playing, fever, handleMiss, spawnExplosion]);

  const fireAtTarget = (target: FloatingTarget) => {
    if (!playing || waveLockedRef.current || target.popped) return;
    waveLockedRef.current = target.isAnswer;

    // Aim cannon toward target!
    const dx = target.x - 50;
    const dy = target.y - 92;
    const angle = (Math.atan2(dx, -dy) * 180) / Math.PI;
    setCannonAngle(Math.max(-55, Math.min(55, angle)));
    setCannonRecoil(true);
    window.setTimeout(() => setCannonRecoil(false), 150);

    soundEngine.playCannonFire();

    projIdRef.current += 1;
    const proj: Projectile = {
      id: projIdRef.current,
      startX: 50,
      startY: 88,
      endX: target.x,
      endY: target.y,
      progress: 0,
      targetId: target.id,
      hitAnswer: target.isAnswer,
      color: target.isAnswer ? '#38BDF8' : '#FB7185',
    };
    setProjectiles((prev) => [...prev, proj]);

    window.setTimeout(() => {
      if (target.isAnswer) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        const isFeverHit = nextCombo >= 3;
        if (nextCombo === 3) {
          soundEngine.playFeverFanfare();
        } else {
          soundEngine.playBubblePop(nextCombo);
        }

        const xp = Math.round((80 + nextCombo * 20) * CEFR_META[level].multiplier * (isFeverHit ? 1.5 : 1));
        const earnedCoins = isFeverHit ? 25 : 15;
        setScore((s) => s + xp);
        setCoinsRun((c) => c + earnedCoins);
        setRewardPop(isFeverHit ? `FEVER! +${xp} XP` : `+${xp} XP · +${earnedCoins}🪙`);
        onScoreEarned(xp, earnedCoins, true);

        const pool = unlockedPunishments.length ? unlockedPunishments : (['dunk', 'slap'] as PunishmentId[]);
        const stunt =
          selectedPunishment === 'random' || !pool.includes(selectedPunishment)
            ? pool[Math.floor(Math.random() * pool.length)]
            : selectedPunishment;
        const def = PUNISHMENTS.find((p) => p.id === stunt) ?? PUNISHMENTS[0];
        const line = rival.defeatedLines[Math.floor(Math.random() * rival.defeatedLines.length)];
        soundEngine.playPunishment(stunt);
        triggerRival(stunt, def.comicWord, line.en, nextCombo % 2 === 1);
        advanceWave();
      } else {
        spawnExplosion(target.x, target.y, '#F43F5E');
        setTargets((cur) => cur.map((t) => (t.id === target.id ? { ...t, popped: true } : t)));
        handleMiss('WRONG!');
      }
    }, 185);
  };

  const toggleMusic = () => {
    if (musicOn) {
      soundEngine.stopMusic();
      setMusicOn(false);
    } else {
      soundEngine.startMusic();
      setMusicOn(true);
    }
  };

  const rivalAnimClass =
    rivalMood === 'dunk' ? 'anim-dunk'
    : rivalMood === 'slap' ? 'anim-bonk'
    : rivalMood === 'pie' ? 'anim-pie-recoil'
    : rivalMood === 'slime' ? 'anim-slime-squish'
    : rivalMood === 'spring' ? 'anim-spring'
    : rivalMood === 'taunt' ? 'anim-taunt'
    : 'anim-float';

  return (
    <div
      key={shakeKey}
      className={`relative flex h-full w-full flex-col overflow-hidden bg-sky-500 ${
        rivalMood !== 'idle' && rivalMood !== 'taunt' ? 'anim-shake' : ''
      }`}
    >
      {/* Full-bleed sky & carnival arena backdrop */}
      <img
        src={ARENA_BACKDROP}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
          fever
            ? 'bg-gradient-to-b from-amber-400/25 via-sky-500/10 to-rose-500/25'
            : 'bg-gradient-to-b from-sky-900/40 via-transparent to-sky-950/50'
        }`}
      />

      {/* Top Arcade Bar: Level Switcher + Hearts + Music */}
      <div className="relative z-30 flex items-center justify-between gap-2 px-2.5 pt-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {CEFR_LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => startGame(lvl)}
              className={`rounded-lg px-2 py-1 text-[11px] font-extrabold cursor-pointer transition-all ${
                level === lvl
                  ? 'bg-white text-slate-900 shadow-[0_2px_0_rgba(15,23,42,0.3)]'
                  : 'bg-slate-900/55 text-white/85 hover:bg-slate-900/75'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextMode = speedMode === 'easy' ? 'normal' : 'easy';
              setSpeedMode(nextMode);
              if (playing) {
                setTargets((prev) =>
                  prev.map((t) => ({
                    ...t,
                    speed: nextMode === 'easy' ? t.speed * 0.6 : t.speed * 1.6,
                  })),
                );
              }
            }}
            className={`rounded-lg px-2 py-1 text-[10px] font-extrabold border border-white/30 text-white cursor-pointer ${
              speedMode === 'easy' ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          >
            {speedMode === 'easy' ? 'SLOW' : 'FAST'}
          </button>
          <div className="flex items-center gap-0.5 rounded-xl bg-slate-900/65 px-2 py-1 border border-white/25">
            {[1, 2, 3, 4, 5].map((h) => (
              <Heart
                key={h}
                className={`h-3 w-3 ${
                  hearts >= h ? 'fill-rose-500 text-rose-400' : 'text-white/25'
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={toggleMusic}
            aria-label="Toggle music"
            className={`flex h-7 w-7 items-center justify-center rounded-lg border border-white/30 text-white cursor-pointer ${
              musicOn ? 'bg-emerald-500' : 'bg-slate-900/65'
            }`}
          >
            {musicOn ? <Music2 className="h-3.5 w-3.5" /> : <Music className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Live Clue Target Banner */}
      {playing && (
        <div className="relative z-30 mx-3 mt-2 flex items-center justify-between gap-2 rounded-2xl border-3 border-white bg-slate-900/85 px-3.5 py-2 text-white shadow-lg backdrop-blur-xs">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              {fever && (
                <span className="flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                  <Flame className="h-3 w-3 fill-rose-600 text-rose-700" />
                  FEVER ×{combo}
                </span>
              )}
              <p className="font-display text-sm sm:text-base font-extrabold leading-tight truncate">
                {currentWave.clueEn}
              </p>
            </div>
            {uiLang === 'bi' && (
              <p className="text-[11px] font-medium text-sky-200 truncate">{currentWave.clueKh}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => speakEnglish(currentWave.listenWord || currentWave.clueEn, { muted })}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white cursor-pointer active:scale-95"
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* LIVE ARCADE PLAYFIELD */}
      <div className="relative flex-1 overflow-hidden">
        {/* Danger Splash Line */}
        {playing && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[16%] h-0.5 border-t-2 border-dashed border-white/60"
          />
        )}

        {/* Falling Interactive Word Bubbles (with gentle glow hint if answer drops past 54%) */}
        {playing &&
          targets.map((t) => {
            if (t.popped) return null;
            const sway = Math.sin(animTimeRef.current * 1.4 + t.swayOffset) * 1.4;
            const showRescueHint = t.isAnswer && t.y > 54 && speedMode === 'easy';
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => fireAtTarget(t)}
                className={`game-btn-3d absolute z-20 -translate-x-1/2 -translate-y-1/2 min-h-[46px] min-w-[104px] max-w-[44%] rounded-2xl border-3 px-3.5 py-2 font-display text-sm font-extrabold text-white shadow-[0_6px_0_rgba(15,23,42,0.45)] cursor-pointer hover:scale-105 active:scale-95 ${
                  showRescueHint ? 'border-yellow-200 ring-4 ring-yellow-300/80' : 'border-white'
                }`}
                style={{
                  left: `${t.x + sway}%`,
                  top: `${t.y}%`,
                  backgroundColor: t.color,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1.5 top-1 h-2 w-4 rounded-full bg-white/40"
                />
                <span className="block truncate">{t.text}</span>
              </button>
            );
          })}

        {/* Flying Cannon Projectiles */}
        {projectiles.map((p) => {
          const x = p.startX + (p.endX - p.startX) * p.progress;
          const arcLift = Math.sin(p.progress * Math.PI) * 14;
          const y = p.startY + (p.endY - p.startY) * p.progress - arcLift;
          return (
            <div
              key={p.id}
              aria-hidden="true"
              className="pointer-events-none absolute z-30 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-3 border-white shadow-lg"
              style={{ left: `${x}%`, top: `${y}%`, backgroundColor: p.color }}
            />
          );
        })}

        {/* Exploding Splash Particles */}
        {particles.map((pt) => (
          <div
            key={pt.id}
            aria-hidden="true"
            className="pointer-events-none absolute z-30 rounded-full"
            style={{
              left: `${pt.x}%`,
              top: `${pt.y}%`,
              width: pt.size,
              height: pt.size,
              backgroundColor: pt.color,
              opacity: Math.max(0, pt.life),
              transform: 'translate(-50%, -50%)',
            }}
          />
        ))}

        {/* Reward Floating Text */}
        {rewardPop && (
          <div
            key={`rp-${shakeKey}`}
            className="anim-reward-float pointer-events-none absolute left-1/2 top-[30%] z-40 -translate-x-1/2 font-display text-2xl font-extrabold text-amber-300 drop-shadow-[0_3px_0_#0F172A] whitespace-nowrap"
          >
            {rewardPop}
          </div>
        )}

        {/* Comic Burst */}
        {comicWord && (
          <div
            key={`cw-${shakeKey}`}
            className="anim-comic-pop pointer-events-none absolute right-5 bottom-[24%] z-40 rounded-xl border-3 border-slate-900 bg-rose-500 px-3 py-1 font-display text-lg font-extrabold text-white shadow-[4px_4px_0_#0F172A]"
          >
            {comicWord}
          </div>
        )}

        {/* Live Articulated Animated Rival standing on Dunk Perch (right side) */}
        <div className="pointer-events-none absolute right-2 bottom-2 z-20 flex flex-col items-center">
          {tauntText && (
            <div className="anim-pop-in mb-1 max-w-[140px] rounded-xl border-2 border-slate-900 bg-white px-2.5 py-1 text-[10px] font-extrabold text-slate-900 shadow">
              {tauntText}
            </div>
          )}
          <div className={rivalAnimClass}>
            <AnimatedRival
              rivalId={rival.id}
              mood={rivalMood}
              fever={fever}
              size={104}
            />
          </div>
          <div
            className={`-mt-2 h-2.5 w-24 rounded-sm border border-amber-900 bg-amber-400 shadow transition-transform origin-left ${
              rivalMood === 'dunk' ? 'rotate-45 translate-y-2' : ''
            }`}
          />
        </div>

        {/* Swiveling Arcade Water-Balloon Cannon (bottom center) */}
        <div className="pointer-events-none absolute bottom-1 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center">
          <div
            className="transition-transform duration-150 origin-bottom"
            style={{
              transform: `rotate(${cannonAngle}deg) ${cannonRecoil ? 'translateY(8px) scale(1.08, 0.88)' : ''}`,
            }}
          >
            <svg width="64" height="72" viewBox="0 0 64 72">
              {/* Cannon Barrel */}
              <rect x="18" y="4" width="28" height="44" rx="10" fill={fever ? '#F59E0B' : '#0EA5E9'} stroke="#0F172A" strokeWidth="4" />
              <rect x="14" y="2" width="36" height="12" rx="6" fill={fever ? '#FDE047' : '#38BDF8'} stroke="#0F172A" strokeWidth="3.5" />
              <circle cx="32" cy="30" r="6" fill="#FFFFFF" opacity="0.45" />
            </svg>
          </div>
          <div className="-mt-4 h-7 w-20 rounded-t-2xl border-3 border-slate-900 bg-slate-800 shadow-lg" />
        </div>

        {/* Score / Combo badge (bottom left) */}
        <div className="absolute left-3 bottom-3 z-20 flex flex-col gap-1">
          <div className="flex items-center gap-1 rounded-xl bg-slate-900/75 border border-white/25 px-2.5 py-1 text-xs font-extrabold text-amber-300 tabular-nums">
            <Zap className="h-3.5 w-3.5" />
            <span>{score}</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-slate-900/75 border border-white/25 px-2.5 py-1 text-xs font-extrabold text-white tabular-nums">
            <Coins className="h-3.5 w-3.5 text-amber-300" />
            <span>+{coinsRun}</span>
          </div>
        </div>

        {/* Start / Game Over Overlay */}
        {!playing && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
            <div className="anim-pop-in w-full max-w-[310px] rounded-3xl border-4 border-white bg-gradient-to-b from-sky-50 to-white p-5 text-center shadow-2xl">
              <div className="mx-auto flex justify-center -mt-14 mb-1">
                <AnimatedRival
                  rivalId={rival.id}
                  mood={gameOver ? 'taunt' : 'idle'}
                  size={112}
                />
              </div>

              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {gameOver ? 'GAME OVER!' : 'WORD CANNON'}
              </h2>
              {gameOver && (
                <p className="mt-1 text-sm font-extrabold text-rose-600">
                  “{KHMER_LOSE_TAUNT}”
                </p>
              )}
              <p className="mt-1 text-xs font-semibold text-slate-600">
                {gameOver
                  ? uiLang === 'bi'
                    ? `អ្នកទទួលបាន ${score} XP & +${coinsRun} កាក់!`
                    : `You scored ${score} XP & +${coinsRun} coins!`
                  : uiLang === 'bi'
                    ? 'តម្រង់ និងបាញ់ពពុះពាក្យត្រូវ ដើម្បីទម្លាក់តួអង្គ!'
                    : 'Tap falling English targets to blast the rival off the perch!'}
              </p>

              <button
                type="button"
                onClick={() => startGame(level)}
                className="game-btn-3d mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-emerald-400 to-emerald-600 py-3.5 font-display text-lg font-extrabold text-white shadow-[0_6px_0_#047857] cursor-pointer"
              >
                <span>{gameOver ? 'PLAY AGAIN!' : `BLAST ${level}!`}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
