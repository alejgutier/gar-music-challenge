export type Round = 1 | 2 | 3 | 4 | 5;
export type Mode = "Clásica" | "Extendida" | "Completa";
export type Phase =
  | "welcome"
  | "draw"
  | "intro"
  | "bets"
  | "ready"
  | "playing"
  | "answer"
  | "locked"
  | "reveal"
  | "validate"
  | "scored"
  | "break"
  | "podium"
  | "tie";
export type Team = {
  id: string;
  name: string;
  color: string;
  members: string[];
  captain: string;
};
export type Song = {
  id: string;
  title: string;
  artist: string;
  round: Round;
  extra: boolean;
  active: boolean;
  year?: number;
  verified: boolean;
  yearScored: boolean;
  yearCatalogApplied?: boolean;
  aliases: string;
  artistAliases: string;
  source: string;
  version: string;
  genre: string;
  difficulty: string;
  start: number;
  length: number;
  cut: number | null;
  reveal: number | null;
  revealLength?: number;
  levelStarts: (number | null)[];
  levelLengths?: readonly [number, number, number];
  reference: string;
  lyricAnswer?: string;
  notes: string;
  youtubeUrl?: string;
  recordingCatalogApplied?: boolean;
  asset: string;
  filename: string;
  duration: number;
  volume: number;
  fade: boolean;
  cover: string;
};
export type Answer = {
  title: boolean;
  artist: boolean;
  year: string;
  correct: boolean;
  level: number;
  reviewed: boolean;
};
export type ScoreEvent = {
  id: string;
  question: string;
  team: string;
  round: Round;
  points: number;
  kind: "answer" | "adjust" | "bonus" | "tie";
  reason: string;
  at: number;
  hit: boolean;
};
export type Game = {
  schema: 1;
  id: string;
  mode: Mode;
  phase: Phase;
  resumePhase: Phase | null;
  teams: Team[];
  people: string[];
  songs: Song[];
  round: Round;
  queue: string[];
  index: number;
  answers: Record<string, Answer>;
  bets: Record<string, number>;
  betsLocked: boolean;
  events: ScoreEvent[];
  played: string[];
  skipped: string[];
  overlay: boolean;
  compact: boolean;
  rankingAt: number;
  previous: Record<string, number>;
  previousScores: Record<string, number>;
  level: number;
  deadline: number | null;
  remaining: number;
  settings: {
    motion: boolean;
    sound: boolean;
    youtubeInStudio?: boolean;
    fragmentMode?: "manual" | "auto";
    volume: number;
    update: "question" | "round";
    poster: string;
    meme: string;
    ambient: string;
    shortcuts: Record<string, string>;
  };
  special: string;
  started: number;
  roundStart: number;
  elapsedRounds: Partial<Record<Round, number>>;
  ended: number;
  logs: { at: number; text: string }[];
  manual: boolean;
  tieIds: string[];
  tieSong: string;
  tieUsed: string[];
  singing?: {
    index: number;
    step: "ready" | "thinking" | "sing";
    deadline: number | null;
    kind: "bonus" | "tiebreak";
    completed?: number[];
  };
  // Read only when restoring sessions from the previous round five.
  rhythm?: {
    index: number;
    step: "ready" | "listening" | "respond";
    kind: "bonus" | "tiebreak";
  };
};
export const rounds: Record<Round, string> = {
  1: "Diciembre de toda la vida",
  2: "La máquina del tiempo",
  3: "No olvides la letra",
  4: "Esto me suena",
  5: "Palabra cantada",
};
export const teamNames = [
  "Los Cañonazos",
  "Los Parranderos",
  "Los Corraleros",
  "Los Joselitos",
  "Los Hispanos",
  "Los Graduados",
  "Los Guayacanes",
  "Los Tropicales",
  "Los Aguardientoskys",
  "Los Sabanales",
];
export const colors = [
  "#b72c31",
  "#186957",
  "#ca9630",
  "#446c91",
  "#976088",
  "#c26a39",
  "#577c46",
  "#83634f",
  "#477f7a",
  "#77739e",
];
export const emptyAnswer = (): Answer => ({
  title: false,
  artist: false,
  year: "",
  correct: false,
  level: 0,
  reviewed: false,
});
