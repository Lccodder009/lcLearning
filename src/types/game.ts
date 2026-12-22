export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type PuzzleKind =
  | 'multiple-choice'
  | 'sentence-builder'
  | 'error-spotter'
  | 'match-pairs';

export type PunishmentId = 'dunk' | 'slap' | 'pie' | 'slime' | 'spring';

export type RivalId = 'barnaby' | 'clara' | 'toby';

export type AppView = 'arcade' | 'map' | 'play' | 'voice' | 'shop';

export type UiLang = 'bi' | 'en';

export interface RivalCharacter {
  id: RivalId;
  name: string;
  titleEn: string;
  titleKh: string;
  image: string;
  accentHex: string;
  bgTint: string;
  coinCost: number;
  introLine: string;
  taunts: Array<{ en: string; kh: string }>;
  defeatedLines: Array<{ en: string; kh: string }>;
  voicePitch: number;
  voiceRate: number;
}

export interface PunishmentDef {
  id: PunishmentId;
  labelEn: string;
  labelKh: string;
  sfxTag: string;
  accentHex: string;
  comicWord: string;
  coinCost: number;
  shortDescEn: string;
  shortDescKh: string;
}

export interface MultipleChoiceTask {
  id: string;
  kind: 'multiple-choice';
  prompt: string;
  promptKh: string;
  listenText?: string;
  options: string[];
  answerIndex: number;
  hint: string;
  explanationEn: string;
  explanationKh: string;
}

export interface SentenceBuilderTask {
  id: string;
  kind: 'sentence-builder';
  prompt: string;
  promptKh: string;
  tiles: string[];
  correctOrder: string[];
  hint: string;
  explanationEn: string;
  explanationKh: string;
}

export interface ErrorSpotterTask {
  id: string;
  kind: 'error-spotter';
  prompt: string;
  promptKh: string;
  tokens: string[];
  errorIndex: number;
  corrections: string[];
  correctFixIndex: number;
  hint: string;
  explanationEn: string;
  explanationKh: string;
}

export interface MatchPairItem {
  id: string;
  left: string;
  right: string;
}

export interface MatchPairsTask {
  id: string;
  kind: 'match-pairs';
  prompt: string;
  promptKh: string;
  pairs: MatchPairItem[];
  hint: string;
  explanationEn: string;
  explanationKh: string;
}

export type PuzzleTask =
  | MultipleChoiceTask
  | SentenceBuilderTask
  | ErrorSpotterTask
  | MatchPairsTask;

export interface GameStage {
  id: string;
  level: CefrLevel;
  stageNumber: number;
  title: string;
  titleKh: string;
  topic: string;
  difficulty: number;
  xpReward: number;
  primaryMode: PuzzleKind;
  tasks: PuzzleTask[];
}

export interface StageProgress {
  completed: boolean;
  stars: number;
  bestScore: number;
  attempts: number;
}

export interface PowerUps {
  fiftyFifty: number;
  freeze: number;
  hint: number;
}

export interface PlayerStats {
  totalScore: number;
  highScore: number;
  coins: number;
  totalCorrect: number;
  totalAttempted: number;
  currentStreak: number;
  bestStreak: number;
  punishmentsDelivered: number;
  voiceTurns: number;
  selectedRival: RivalId;
  selectedPunishment: PunishmentId | 'random';
  unlockedRivals: RivalId[];
  unlockedPunishments: PunishmentId[];
  powerups: PowerUps;
  stageProgress: Record<string, StageProgress>;
}

export interface VoiceScenario {
  id: string;
  level: CefrLevel;
  title: string;
  titleKh: string;
  goal: string;
  goalKh: string;
  opener: string;
  openerKh: string;
  starterChips: string[];
}

export interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  khmerHint?: string;
  correction?: string;
  score?: number;
  rivalReaction?: 'punish' | 'taunt';
  reactionLine?: string;
  reactionKhmer?: string;
  timestamp: number;
}

export type ArenaMood =
  | 'idle'
  | 'taunt'
  | 'dunk'
  | 'slap'
  | 'pie'
  | 'slime'
  | 'spring';
