import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, AlertCircle, RotateCcw } from 'lucide-react';
import { ARENA_BACKDROP, CEFR_LEVELS, CEFR_META, KHMER_LOSE_TAUNT, PUNISHMENTS, VOICE_SCENARIOS } from '../data/curriculum';
import type {
  ArenaMood,
  CefrLevel,
  PunishmentId,
  RivalCharacter,
  UiLang,
  VoiceMessage,
} from '../types/game';
import {
  getSpeechRecognitionCtor,
  speakEnglish,
  speakKhmerTaunt,
  stopSpeech,
  type SpeechRecognitionInstance,
} from '../utils/speech';
import { soundEngine } from '../utils/sound';
import { AnimatedRival } from './AnimatedRival';

interface VoiceDuelProps {
  rival: RivalCharacter;
  uiLang: UiLang;
  muted: boolean;
  unlockedPunishments: PunishmentId[];
  selectedPunishment: PunishmentId | 'random';
  onVoiceScored: (points: number, coins: number, triggeredPunish: boolean) => void;
}

export function VoiceDuel({
  rival,
  uiLang,
  muted,
  unlockedPunishments,
  selectedPunishment,
  onVoiceScored,
}: VoiceDuelProps) {
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel>('A1');
  const scenario = VOICE_SCENARIOS.find((s) => s.level === selectedLevel) ?? VOICE_SCENARIOS[0];

  const [messages, setMessages] = useState<VoiceMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [arenaMood, setArenaMood] = useState<ArenaMood>('idle');
  const [effectKey, setEffectKey] = useState(0);

  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const moodTimerRef = useRef<number | null>(null);

  useEffect(() => {
    stopSpeech();
    recRef.current?.stop();
    setIsListening(false);
    setMessages([
      {
        id: `op-${scenario.id}`,
        role: 'assistant',
        text: scenario.opener,
        khmerHint: scenario.openerKh,
        timestamp: Date.now(),
      },
    ]);
    setErrorMsg('');
    setDraft('');
  }, [scenario.id, scenario.opener, scenario.openerKh]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
      recRef.current?.stop();
      stopSpeech();
    };
  }, []);

  const triggerMood = (mood: ArenaMood) => {
    if (moodTimerRef.current) window.clearTimeout(moodTimerRef.current);
    setArenaMood(mood);
    setEffectKey((k) => k + 1);
    moodTimerRef.current = window.setTimeout(() => setArenaMood('idle'), 1450);
  };

  const sendMessage = async (input: string) => {
    const clean = input.trim();
    if (!clean || isLoading) return;
    setErrorMsg('');
    setDraft('');
    soundEngine.playClick();

    const userMsg: VoiceMessage = { id: `u-${Date.now()}`, role: 'user', text: clean, timestamp: Date.now() };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsLoading(true);

    try {
      const resp = await fetch('/api/voice-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          level: selectedLevel,
          scenario: scenario.title,
          scenarioGoal: scenario.goal,
          rivalName: rival.name,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = (await resp.json()) as {
        reply?: string;
        khmerHint?: string;
        correction?: string;
        score?: number;
        rivalReaction?: 'punish' | 'taunt';
        error?: string;
      };
      if (!resp.ok || data.error) {
        setErrorMsg(data.error || 'Voice tutor error. Please try again.');
        return;
      }

      const aiScore = typeof data.score === 'number' ? data.score : 0;
      const didPunish = data.rivalReaction === 'punish';
      const replyText = data.reply || 'Tell me more!';

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          khmerHint: data.khmerHint || '',
          correction: data.correction || '',
          score: aiScore,
          rivalReaction: didPunish ? 'punish' : 'taunt',
          timestamp: Date.now(),
        },
      ]);

      if (didPunish) {
        const pool = unlockedPunishments.length > 0 ? unlockedPunishments : (['dunk', 'slap'] as PunishmentId[]);
        const stunt =
          selectedPunishment === 'random' || !pool.includes(selectedPunishment)
            ? pool[Math.floor(Math.random() * pool.length)]
            : selectedPunishment;
        soundEngine.playCorrect();
        soundEngine.playPunishment(stunt);
        triggerMood(stunt);
        onVoiceScored(Math.round(aiScore * CEFR_META[selectedLevel].multiplier), 25, true);
        speakEnglish(replyText, { muted, pitch: rival.voicePitch });
      } else {
        soundEngine.playWrongTaunt();
        triggerMood('taunt');
        onVoiceScored(10, 5, false);
        speakKhmerTaunt(rival.id, KHMER_LOSE_TAUNT, { muted, pitch: rival.voicePitch });
      }
    } catch {
      setErrorMsg('Network issue. Check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMic = () => {
    if (isListening) {
      recRef.current?.stop();
      setIsListening(false);
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMsg('Speech recognition is unavailable here — type your reply below!');
      return;
    }
    stopSpeech();
    setErrorMsg('');
    const rec = new Ctor();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript || '';
      if (txt.trim()) void sendMessage(txt);
    };
    rec.onerror = () => {
      setIsListening(false);
      setErrorMsg('Could not hear clearly. Try again or type below.');
    };
    rec.onend = () => setIsListening(false);
    recRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const charAnim =
    arenaMood === 'dunk' ? 'anim-dunk'
    : arenaMood === 'slap' ? 'anim-bonk'
    : arenaMood === 'pie' ? 'anim-pie-recoil'
    : arenaMood === 'slime' ? 'anim-slime-squish'
    : arenaMood === 'spring' ? 'anim-spring'
    : arenaMood === 'taunt' ? 'anim-taunt'
    : 'anim-float';

  const activeStunt = PUNISHMENTS.find((p) => p.id === arenaMood);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-900">
      {/* Compact Rival Stage */}
      <div className="relative h-[165px] shrink-0 overflow-hidden">
        <img src={ARENA_BACKDROP} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/55 to-slate-950/35" />

        {/* Level strip */}
        <div className="absolute top-2 inset-x-2.5 z-20 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {CEFR_LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold cursor-pointer ${
                  selectedLevel === lvl
                    ? 'bg-white text-slate-900 shadow'
                    : 'bg-slate-900/60 text-white/80'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setMessages([
                { id: `op-${Date.now()}`, role: 'assistant', text: scenario.opener, khmerHint: scenario.openerKh, timestamp: Date.now() },
              ])
            }
            aria-label="Restart duel"
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900/60 text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="absolute inset-0 z-10 flex items-end justify-center pb-2">
          <div key={`vd-${effectKey}`} className={charAnim}>
            <AnimatedRival
              rivalId={rival.id}
              mood={isListening ? 'listen' : isLoading ? 'talk' : arenaMood}
              speaking={isLoading || arenaMood === 'taunt'}
              size={92}
            />
          </div>
          {arenaMood !== 'idle' && (
            <span
              key={`vb-${effectKey}`}
              className="anim-comic-pop absolute right-4 bottom-8 rounded-xl border-2 border-slate-900 px-2.5 py-1 font-display text-xs font-extrabold text-white shadow"
              style={{ backgroundColor: activeStunt ? activeStunt.accentHex : '#E11D48' }}
            >
              {activeStunt ? activeStunt.comicWord : KHMER_LOSE_TAUNT}
            </span>
          )}
        </div>
      </div>

      {/* Rounded Chat Deck */}
      <div className="relative -mt-3 z-20 flex-1 flex flex-col rounded-t-3xl bg-white overflow-hidden shadow-[0_-6px_24px_rgba(0,0,0,0.2)]">
        <div className="px-4 py-2 border-b border-slate-100 bg-sky-50/70">
          <p className="text-xs font-extrabold text-slate-900">{scenario.title}</p>
          <p className="text-[11px] font-medium text-slate-500">
            {uiLang === 'bi' ? scenario.goalKh : scenario.goal} · Score ≥70 to dunk!
          </p>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-3.5 py-3 space-y-2.5 bg-slate-50/60">
          {messages.map((m) => (
            <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'border-2 border-slate-200 bg-white text-slate-900 font-semibold'
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="flex-1">{m.text}</span>
                  {m.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => speakEnglish(m.text, { muted, pitch: rival.voicePitch })}
                      className="text-slate-500 cursor-pointer hover:text-blue-600"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                {uiLang === 'bi' && m.khmerHint && (
                  <p className="mt-1 pt-1 border-t border-slate-100 text-[11px] font-medium text-slate-500">
                    {m.khmerHint}
                  </p>
                )}
              </div>
              {m.role === 'assistant' && typeof m.score === 'number' && (
                <p className="mt-0.5 px-1 text-[10px] font-extrabold text-slate-600">
                  <span className={m.score >= 70 ? 'text-emerald-600' : 'text-rose-600'}>
                    {m.score}/100
                  </span>
                  {m.correction ? ` · Tip: ${m.correction}` : ''}
                </p>
              )}
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 px-2">
              <div className="flex items-end gap-0.5 h-3">
                <span className="anim-wave w-1 h-full rounded bg-blue-500" />
                <span className="anim-wave w-1 h-full rounded bg-blue-500" style={{ animationDelay: '100ms' }} />
                <span className="anim-wave w-1 h-full rounded bg-blue-500" style={{ animationDelay: '200ms' }} />
              </div>
              <span>Thinking...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Starter chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-1.5 border-t border-slate-100 bg-white">
          {scenario.starterChips.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isLoading}
              onClick={() => void sendMessage(chip)}
              className="shrink-0 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 cursor-pointer hover:bg-blue-100"
            >
              “{chip.length > 26 ? `${chip.slice(0, 26)}…` : chip}”
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="flex items-center gap-1.5 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700 border-t border-rose-200">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{errorMsg}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(draft);
          }}
          className="flex items-center gap-2 p-2.5 border-t border-slate-100 bg-white"
        >
          <button
            type="button"
            onClick={toggleMic}
            disabled={isLoading}
            className={`game-btn-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 text-white cursor-pointer ${
              isListening
                ? 'border-rose-300 bg-rose-600 shadow-[0_3px_0_#9F1239]'
                : 'border-rose-300 bg-rose-500 shadow-[0_3px_0_#BE123C]'
            }`}
          >
            {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isListening ? 'Listening...' : 'Speak or type English...'}
            className="h-11 flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={isLoading || !draft.trim()}
            className="game-btn-3d flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-blue-300 bg-blue-500 text-white shadow-[0_3px_0_#1D4ED8] cursor-pointer disabled:opacity-45"
          >
            <Send className="h-4.5 w-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
