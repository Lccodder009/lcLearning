import { useEffect, useRef, useState } from 'react';
import {
  CEFR_META,
  DEFAULT_STATS,
  GAME_STAGES,
  KHMER_LOSE_TAUNT,
  MAP_BACKDROP,
  PUNISHMENTS,
  RIVALS,
} from './data/curriculum';
import type {
  AppView,
  ArenaMood,
  CefrLevel,
  GameStage,
  PlayerStats,
  PowerUps,
  PunishmentId,
  RivalId,
  UiLang,
} from './types/game';
import { soundEngine } from './utils/sound';
import { preloadKhmerTaunt, speakEnglish, speakKhmerTaunt, stopSpeech } from './utils/speech';
import { GameHud } from './components/GameHud';
import { GameBottomNav } from './components/GameBottomNav';
import { IslandMap } from './components/IslandMap';
import { BattleArena } from './components/BattleArena';
import { VoiceDuel } from './components/VoiceDuel';
import { ShopView } from './components/ShopView';
import { KnockoutOverlay } from './components/KnockoutOverlay';
import { WordCannonGame } from './components/WordCannonGame';

const STORAGE_KEY = 'lc_learning_game_v1';

function loadStats(): PlayerStats {
  if (typeof window === 'undefined') return DEFAULT_STATS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...DEFAULT_STATS,
      ...parsed,
      powerups: { ...DEFAULT_STATS.powerups, ...(parsed.powerups ?? {}) },
      unlockedRivals: parsed.unlockedRivals?.length ? parsed.unlockedRivals : DEFAULT_STATS.unlockedRivals,
      unlockedPunishments: parsed.unlockedPunishments?.length
        ? parsed.unlockedPunishments
        : DEFAULT_STATS.unlockedPunishments,
      stageProgress: parsed.stageProgress ?? {},
    };
  } catch {
    return DEFAULT_STATS;
  }
}

function getInitialRoute(): { view: AppView; stage: GameStage } {
  if (typeof window === 'undefined') return { view: 'arcade', stage: GAME_STAGES[0] };
  const params = new URLSearchParams(window.location.search);
  const stageParam = params.get('stage');
  const levelParam = params.get('level')?.toUpperCase() as CefrLevel | undefined;
  const viewParam = params.get('view') as AppView | null;

  const matchedStage =
    (stageParam && GAME_STAGES.find((s) => s.id === stageParam)) ||
    (levelParam && GAME_STAGES.find((s) => s.level === levelParam)) ||
    GAME_STAGES[0];

  if (stageParam) {
    return { view: 'play', stage: matchedStage };
  }
  if (viewParam && ['arcade', 'map', 'play', 'voice', 'shop'].includes(viewParam)) {
    return { view: viewParam, stage: matchedStage };
  }
  return { view: 'arcade', stage: matchedStage };
}

export default function App() {
  const initial = useRef(getInitialRoute()).current;

  const [stats, setStats] = useState<PlayerStats>(loadStats);
  const [activeView, setActiveView] = useState<AppView>(initial.view);
  const [uiLang, setUiLang] = useState<UiLang>('bi');
  const [muted, setMuted] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Active battle state
  const [activeStage, setActiveStage] = useState<GameStage>(initial.stage);
  const [taskIndex, setTaskIndex] = useState(0);
  const [stageCorrect, setStageCorrect] = useState(0);
  const [stageScore, setStageScore] = useState(0);
  const [stageCoins, setStageCoins] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [showKnockout, setShowKnockout] = useState(false);

  // Live rival animation state
  const [arenaMood, setArenaMood] = useState<ArenaMood>('idle');
  const [effectKey, setEffectKey] = useState(0);
  const [bubbleEn, setBubbleEn] = useState('Beat me to pull the lever!');
  const [bubbleKh, setBubbleKh] = useState('ឈ្នះខ្ញុំដើម្បីទាញដងទណ្ឌកម្ម!');
  const [lastRewardPopup, setLastRewardPopup] = useState('');

  const moodTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const rival = RIVALS.find((r) => r.id === stats.selectedRival) ?? RIVALS[0];

  useEffect(() => {
    soundEngine.muted = muted;
    if (muted) stopSpeech();
  }, [muted]);

  useEffect(() => {
    preloadKhmerTaunt(rival.id);
  }, [rival.id]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore quota errors
    }
  }, [stats]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      stopSpeech();
    };
  }, []);

  const shareGame = async (customText?: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('stage', activeStage.id);
    const shareUrl = url.toString();
    const text = customText || `Play LC Learning (${activeStage.level} English Puzzle Game) on your phone!`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'LC Learning', text, url: shareUrl });
        return;
      }
    } catch {
      // Fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const inp = document.createElement('input');
      inp.value = shareUrl;
      document.body.appendChild(inp);
      inp.select();
      document.execCommand('copy');
      document.body.removeChild(inp);
    }
    soundEngine.playClick();
    setCopiedLink(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const triggerArena = (mood: ArenaMood, lineEn: string, lineKh: string, rewardText = '', speak = false) => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setArenaMood(mood);
    setBubbleEn(lineEn);
    setBubbleKh(lineKh);
    setLastRewardPopup(rewardText);
    setEffectKey((k) => k + 1);
    if (speak) {
      speakEnglish(lineEn, { muted, rate: rival.voiceRate, pitch: rival.voicePitch });
    }
    moodTimerRef.current = window.setTimeout(() => {
      setArenaMood('idle');
      setLastRewardPopup('');
    }, 1450);
  };

  const startStage = (stage: GameStage) => {
    soundEngine.playClick();
    stopSpeech();
    setActiveStage(stage);
    setTaskIndex(0);
    setStageCorrect(0);
    setStageScore(0);
    setStageCoins(0);
    setHearts(5);
    setShowKnockout(false);
    setArenaMood('idle');
    setBubbleEn(`${stage.level}-${stage.stageNumber}: ${stage.title}!`);
    setBubbleKh(stage.titleKh);
    setLastRewardPopup('');
    setEffectKey((k) => k + 1);
    setActiveView('play');
  };

  const handleUsePowerUp = (type: keyof PowerUps): boolean => {
    if (stats.powerups[type] <= 0) return false;
    setStats((prev) => ({
      ...prev,
      powerups: { ...prev.powerups, [type]: Math.max(0, prev.powerups[type] - 1) },
    }));
    return true;
  };

  const handleTaskResult = (correct: boolean, usedHint: boolean) => {
    const mult = CEFR_META[activeStage.level].multiplier;
    if (correct) {
      const pool = stats.unlockedPunishments.length ? stats.unlockedPunishments : (['dunk', 'slap'] as PunishmentId[]);
      const stunt: PunishmentId =
        stats.selectedPunishment === 'random' || !pool.includes(stats.selectedPunishment)
          ? pool[Math.floor(Math.random() * pool.length)]
          : stats.selectedPunishment;

      const nextStreak = stats.currentStreak + 1;
      const earnedXp = Math.max(40, Math.round(100 * mult) + Math.min(nextStreak * 15, 75) - (usedHint ? 15 : 0));
      const earnedCoins = 20 + Math.min(nextStreak * 5, 20);

      setStageCorrect((c) => c + 1);
      setStageScore((s) => s + earnedXp);
      setStageCoins((c) => c + earnedCoins);

      setStats((prev) => {
        const nextTotal = prev.totalScore + earnedXp;
        return {
          ...prev,
          totalScore: nextTotal,
          highScore: Math.max(prev.highScore, nextTotal),
          coins: prev.coins + earnedCoins,
          totalCorrect: prev.totalCorrect + 1,
          totalAttempted: prev.totalAttempted + 1,
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
          punishmentsDelivered: prev.punishmentsDelivered + 1,
        };
      });

      const line = rival.defeatedLines[Math.floor(Math.random() * rival.defeatedLines.length)];
      soundEngine.playCorrect();
      window.setTimeout(() => soundEngine.playPunishment(stunt), 130);
      triggerArena(stunt, line.en, line.kh, `+${earnedXp} XP · +${earnedCoins}🪙`, true);
    } else {
      setHearts((h) => Math.max(0, h - 1));
      setStats((prev) => ({
        ...prev,
        totalAttempted: prev.totalAttempted + 1,
        currentStreak: 0,
      }));
      const taunt = rival.taunts[Math.floor(Math.random() * rival.taunts.length)];
      soundEngine.playWrongTaunt();
      speakKhmerTaunt(rival.id, KHMER_LOSE_TAUNT, { muted, pitch: rival.voicePitch });
      triggerArena('taunt', taunt.en, KHMER_LOSE_TAUNT, 'MISS!', false);
    }
  };

  const handleNextTask = () => {
    soundEngine.playClick();
    if (taskIndex + 1 < activeStage.tasks.length) {
      setTaskIndex((i) => i + 1);
      return;
    }

    const total = activeStage.tasks.length;
    const ratio = total > 0 ? stageCorrect / total : 0;
    const stars = ratio >= 0.99 ? 3 : ratio >= 0.66 ? 2 : ratio > 0 ? 1 : 0;
    const bonusCoins = stars * 10;

    setStageCoins((c) => c + bonusCoins);
    setStats((prev) => {
      const existing = prev.stageProgress[activeStage.id];
      return {
        ...prev,
        coins: prev.coins + bonusCoins,
        stageProgress: {
          ...prev.stageProgress,
          [activeStage.id]: {
            completed: stars >= 1 || Boolean(existing?.completed),
            stars: Math.max(existing?.stars ?? 0, stars),
            bestScore: Math.max(existing?.bestScore ?? 0, stageScore),
            attempts: (existing?.attempts ?? 0) + 1,
          },
        },
      };
    });

    soundEngine.playVictory();
    setShowKnockout(true);
  };

  const stageGlobalIdx = GAME_STAGES.findIndex((s) => s.id === activeStage.id);
  const nextStage =
    stageGlobalIdx >= 0 && stageGlobalIdx + 1 < GAME_STAGES.length
      ? GAME_STAGES[stageGlobalIdx + 1]
      : null;
  const currentTask = activeStage.tasks[taskIndex] ?? activeStage.tasks[0];
  const earnedStars = (() => {
    const ratio = activeStage.tasks.length > 0 ? stageCorrect / activeStage.tasks.length : 0;
    return ratio >= 0.99 ? 3 : ratio >= 0.66 ? 2 : ratio > 0 ? 1 : 0;
  })();

  return (
    <div className="relative h-dvh w-full overflow-hidden flex items-center justify-center bg-[#0B3B68]">
      {/* Blurred scenic background on wide desktop screens */}
      <img
        src={MAP_BACKDROP}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover blur-2xl scale-110 opacity-45"
      />

      {/* Play Store Full-Viewport Portrait Game Shell */}
      <div className="relative z-10 flex h-dvh w-full max-w-[480px] flex-col overflow-hidden bg-slate-900 sm:rounded-[28px] sm:h-[min(100dvh-20px,880px)] sm:border-4 sm:border-white/30 sm:shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
        <GameHud
          totalScore={stats.totalScore}
          coins={stats.coins}
          streak={stats.currentStreak}
          uiLang={uiLang}
          muted={muted}
          copied={copiedLink}
          onToggleLang={() => setUiLang((l) => (l === 'bi' ? 'en' : 'bi'))}
          onToggleMute={() => setMuted((m) => !m)}
          onShare={() => void shareGame()}
          onTapLogo={() => {
            soundEngine.playClick();
            setActiveView('map');
          }}
        />

        <main className="relative flex-1 overflow-hidden">
          {activeView === 'arcade' && (
            <WordCannonGame
              rival={rival}
              uiLang={uiLang}
              muted={muted}
              unlockedPunishments={stats.unlockedPunishments}
              selectedPunishment={stats.selectedPunishment}
              onScoreEarned={(xp, earnedCoins, hit) => {
                setStats((prev) => {
                  const nextTotal = prev.totalScore + xp;
                  const nextStreak = hit ? prev.currentStreak + 1 : 0;
                  return {
                    ...prev,
                    totalScore: nextTotal,
                    highScore: Math.max(prev.highScore, nextTotal),
                    coins: prev.coins + earnedCoins,
                    totalCorrect: prev.totalCorrect + (hit ? 1 : 0),
                    totalAttempted: prev.totalAttempted + 1,
                    currentStreak: nextStreak,
                    bestStreak: Math.max(prev.bestStreak, nextStreak),
                    punishmentsDelivered: prev.punishmentsDelivered + (hit ? 1 : 0),
                  };
                });
              }}
            />
          )}

          {activeView === 'map' && (
            <IslandMap
              stats={stats}
              rival={rival}
              uiLang={uiLang}
              onStartStage={startStage}
            />
          )}

          {activeView === 'play' && (
            <BattleArena
              stage={activeStage}
              task={currentTask}
              taskIndex={taskIndex}
              totalTasks={activeStage.tasks.length}
              hearts={hearts}
              rival={rival}
              mood={arenaMood}
              effectKey={effectKey}
              bubbleEn={bubbleEn}
              bubbleKh={bubbleKh}
              lastRewardPopup={lastRewardPopup}
              streak={stats.currentStreak}
              powerups={stats.powerups}
              uiLang={uiLang}
              muted={muted}
              unlockedPunishments={stats.unlockedPunishments}
              selectedPunishment={stats.selectedPunishment}
              onUsePowerUp={handleUsePowerUp}
              onSelectPunishment={(id) => {
                soundEngine.playClick();
                setStats((prev) => ({ ...prev, selectedPunishment: id }));
              }}
              onResult={handleTaskResult}
              onNext={handleNextTask}
              onBackToMap={() => {
                soundEngine.playClick();
                stopSpeech();
                setActiveView('map');
              }}
            />
          )}

          {activeView === 'voice' && (
            <VoiceDuel
              rival={rival}
              uiLang={uiLang}
              muted={muted}
              unlockedPunishments={stats.unlockedPunishments}
              selectedPunishment={stats.selectedPunishment}
              onVoiceScored={(pts, coinsEarned, punished) => {
                setStats((prev) => {
                  const nextTotal = prev.totalScore + pts;
                  return {
                    ...prev,
                    totalScore: nextTotal,
                    highScore: Math.max(prev.highScore, nextTotal),
                    coins: prev.coins + coinsEarned,
                    voiceTurns: prev.voiceTurns + 1,
                    punishmentsDelivered: prev.punishmentsDelivered + (punished ? 1 : 0),
                    currentStreak: punished ? prev.currentStreak + 1 : 0,
                    bestStreak: punished
                      ? Math.max(prev.bestStreak, prev.currentStreak + 1)
                      : prev.bestStreak,
                  };
                });
              }}
            />
          )}

          {activeView === 'shop' && (
            <ShopView
              stats={stats}
              uiLang={uiLang}
              onBuyPowerUp={(type, cost) => {
                if (stats.coins < cost) return;
                soundEngine.playCorrect();
                setStats((prev) => ({
                  ...prev,
                  coins: prev.coins - cost,
                  powerups: { ...prev.powerups, [type]: prev.powerups[type] + 1 },
                }));
              }}
              onUnlockRival={(id: RivalId, cost: number) => {
                if (stats.coins < cost) return;
                soundEngine.playVictory();
                setStats((prev) => ({
                  ...prev,
                  coins: prev.coins - cost,
                  unlockedRivals: [...new Set([...prev.unlockedRivals, id])],
                  selectedRival: id,
                }));
              }}
              onSelectRival={(id: RivalId) => {
                soundEngine.playClick();
                setStats((prev) => ({ ...prev, selectedRival: id }));
              }}
              onUnlockPunishment={(id: PunishmentId, cost: number) => {
                if (stats.coins < cost) return;
                soundEngine.playVictory();
                setStats((prev) => ({
                  ...prev,
                  coins: prev.coins - cost,
                  unlockedPunishments: [...new Set([...prev.unlockedPunishments, id])],
                  selectedPunishment: id,
                }));
              }}
              onSelectPunishment={(id: PunishmentId) => {
                soundEngine.playClick();
                setStats((prev) => ({ ...prev, selectedPunishment: id }));
              }}
            />
          )}

          {showKnockout && (
            <KnockoutOverlay
              stage={activeStage}
              rival={rival}
              correctCount={stageCorrect}
              totalTasks={activeStage.tasks.length}
              stageScore={stageScore}
              coinsEarned={stageCoins}
              starsEarned={earnedStars}
              hasNextStage={Boolean(nextStage)}
              uiLang={uiLang}
              onReplay={() => startStage(activeStage)}
              onNextStage={() => {
                if (nextStage) startStage(nextStage);
              }}
              onOpenMap={() => {
                setShowKnockout(false);
                setActiveView('map');
              }}
              onShare={() =>
                void shareGame(
                  `I knocked out ${rival.name} with ${earnedStars}/3 stars (+${stageScore} XP) in LC Learning ${activeStage.level}-${activeStage.stageNumber}!`,
                )
              }
            />
          )}

          {copiedLink && (
            <div className="anim-pop-in absolute bottom-3 left-1/2 -translate-x-1/2 z-50 rounded-full bg-emerald-600 border-2 border-white px-4 py-1.5 text-xs font-extrabold text-white shadow-lg whitespace-nowrap">
              Link copied! Share to students!
            </div>
          )}
        </main>

        <GameBottomNav
          activeView={activeView}
          uiLang={uiLang}
          onNavigate={(view) => {
            soundEngine.playClick();
            stopSpeech();
            setShowKnockout(false);
            setActiveView(view);
          }}
        />
      </div>
    </div>
  );
}
