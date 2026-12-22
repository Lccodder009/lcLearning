export function speakEnglish(
  text: string,
  options?: { rate?: number; pitch?: number; muted?: boolean; onEnd?: () => void },
): boolean {
  if (options?.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options?.onEnd?.();
    return false;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = options?.rate ?? 1;
  utter.pitch = options?.pitch ?? 1;

  const voices = synth.getVoices();
  const preferred =
    voices.find((v) => v.lang.startsWith('en-US') && /Google|Samantha|Natural|Aria|Guy/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith('en'));
  if (preferred) {
    utter.voice = preferred;
  }

  if (options?.onEnd) {
    utter.onend = () => options.onEnd?.();
    utter.onerror = () => options.onEnd?.();
  }

  synth.speak(utter);
  return true;
}

const tauntUrlCache = new Map<string, string>();
const tauntFetchPromises = new Map<string, Promise<string | null>>();
let activeTauntAudio: HTMLAudioElement | null = null;

async function fetchTauntUrl(rivalId: string): Promise<string | null> {
  const existing = tauntUrlCache.get(rivalId);
  if (existing) return existing;

  const inflight = tauntFetchPromises.get(rivalId);
  if (inflight) return inflight;

  const promise = (async () => {
    try {
      const resp = await fetch('/api/taunt-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rivalId }),
      });
      if (!resp.ok) return null;
      const blob = await resp.blob();
      if (!blob.size) return null;
      const url = URL.createObjectURL(blob);
      tauntUrlCache.set(rivalId, url);
      return url;
    } catch {
      return null;
    } finally {
      tauntFetchPromises.delete(rivalId);
    }
  })();

  tauntFetchPromises.set(rivalId, promise);
  return promise;
}

export function preloadKhmerTaunt(rivalId: string) {
  if (typeof window === 'undefined') return;
  void fetchTauntUrl(rivalId);
}

export function speakKhmerTaunt(
  rivalId: string,
  text = 'ហាសហាហាសហា អន់ម្លេះ!',
  options?: { muted?: boolean; pitch?: number },
) {
  if (options?.muted || typeof window === 'undefined') return;
  stopSpeech();

  const cachedUrl = tauntUrlCache.get(rivalId);
  if (cachedUrl) {
    const audio = new Audio(cachedUrl);
    activeTauntAudio = audio;
    void audio.play().catch(() => {
      fallbackKhmerSpeech(text, options?.pitch);
    });
    return;
  }

  void fetchTauntUrl(rivalId).then((url) => {
    if (options?.muted) return;
    if (url) {
      const audio = new Audio(url);
      activeTauntAudio = audio;
      void audio.play().catch(() => {
        fallbackKhmerSpeech(text, options?.pitch);
      });
    } else {
      fallbackKhmerSpeech(text, options?.pitch);
    }
  });
}

function fallbackKhmerSpeech(text: string, pitch = 1.05) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const synth = window.speechSynthesis;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'km-KH';
  utter.rate = 1.05;
  utter.pitch = pitch;
  const kmVoice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('km'));
  if (kmVoice) {
    utter.voice = kmVoice;
    synth.speak(utter);
  }
}

export function stopSpeech() {
  if (activeTauntAudio) {
    activeTauntAudio.pause();
    activeTauntAudio.currentTime = 0;
    activeTauntAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeechRecognitionResultLike {
  transcript: string;
}

export interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionResultLike>>;
}

export interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}
