export type TeachingLanguage = "en" | "hi";

export type SanskritLevel = "Prarambhika" | "Madhyama" | "Praveshika";

export type AiProviderMode = "auto" | "openrouter" | "gemini" | "openai" | "offline";

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  preferredLanguage: TeachingLanguage;
  dailyReminderTime: string; // HH:mm in 24h local time
  notificationsEnabled: boolean;
  level: SanskritLevel;
  aiProvider: AiProviderMode;
  aiApiKey?: string;
  aiModel?: string;
  createdAt: string;
}

export type PublicUser = Omit<UserAccount, "passwordHash" | "aiApiKey"> & {
  hasCustomAiKey: boolean;
};

export interface SessionRecord {
  id: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export type ChapterSourceType = "photo" | "pdf" | "sample";

export interface VocabularyItem {
  word: string;
  meaningEn: string;
  meaningHi: string;
  grammar: string;
}

export interface ShlokaExplanation {
  id: string;
  sanskritDevanagari: string;
  transliteration: string;
  padachheda: string;
  anvaya: string;
  vocabulary: VocabularyItem[];
  grammarNotesEn: string;
  grammarNotesHi: string;
  explanationEn: string;
  explanationHi: string;
}

export interface PronunciationDrill {
  sanskrit: string;
  transliteration: string;
  tipEn: string;
  tipHi: string;
}

export interface ChapterLesson {
  id: string;
  chapterId: string;
  order: number;
  titleEn: string;
  titleHi: string;
  objectiveEn: string;
  objectiveHi: string;
  contentEn: string;
  contentHi: string;
  keyPointsEn: string[];
  keyPointsHi: string[];
  pronunciationDrills: PronunciationDrill[];
  completed: boolean;
  completedAt?: string;
}

export interface ChapterSummary {
  language: TeachingLanguage;
  overview: string;
  keyThemes: string[];
  vocabularyHighlights: Array<{ sanskrit: string; meaning: string }>;
  grammarTakeaways: string[];
  moralOrMessage: string;
  generatedAt: string;
}

export interface ChapterExample {
  titleEn: string;
  titleHi: string;
  sanskritExample: string;
  transliteration?: string;
  explanationEn: string;
  explanationHi: string;
  realLifeExampleEn: string;
  realLifeExampleHi: string;
}

export interface FullChapterGuide {
  completeExplanationEn: string;
  completeExplanationHi: string;
  examples: ChapterExample[];
}

export interface Chapter {
  id: string;
  userId: string;
  title: string;
  sanskritTitle?: string;
  bookTitle?: string;
  chapterNumber?: number;
  sourceType: ChapterSourceType;
  fileName: string;
  fileUrl?: string;
  mimeType?: string;
  extractedText: string;
  preferredLanguage: TeachingLanguage;
  summaries: Partial<Record<TeachingLanguage, ChapterSummary>>;
  fullChapterGuide?: FullChapterGuide;
  shlokas: ShlokaExplanation[];
  lessons: ChapterLesson[];
  aiEngineUsed: string;
  createdAt: string;
}

export type SkillTag =
  | "Vocabulary"
  | "Sandhi & Grammar"
  | "Translation"
  | "Comprehension";

export type TestMode = "mcq" | "written_paper" | "oral_duolingo";

export interface TestQuestion {
  id: string;
  type: "mcq" | "translation" | "sandhi" | "grammar" | "written" | "oral";
  promptEn: string;
  promptHi: string;
  sanskritSnippet?: string;
  options?: string[];
  correctAnswer: string;
  maxMarks?: number;
  oralTaskKind?: "recite" | "translate" | "answer";
  explanationEn: string;
  explanationHi: string;
  skillTag: SkillTag;
}

export interface QuestionEvaluation {
  questionId: string;
  isCorrect: boolean;
  marksAwarded?: number;
  maxMarks?: number;
  studentResponseDetected?: string;
  accuracyPct?: number;
  feedbackEn: string;
  feedbackHi: string;
}

export interface TestAttempt {
  id: string;
  userId: string;
  chapterId?: string;
  chapterTitle: string;
  title: string;
  mode?: TestMode;
  language: TeachingLanguage;
  questions: TestQuestion[];
  answers: Record<string, string>;
  paperPhotoUrl?: string;
  paperSummaryEn?: string;
  paperSummaryHi?: string;
  evaluations?: QuestionEvaluation[];
  score?: number;
  status: "pending" | "completed";
  markedDone: boolean;
  createdAt: string;
  completedAt?: string;
}

export interface HomeworkItemCheck {
  questionPrompt: string;
  studentWorkDetected: string;
  verdict: "correct" | "partial" | "incorrect";
  correctionEn: string;
  correctionHi: string;
}

export interface HomeworkCrossCheck {
  overallScore: number;
  status: "approved" | "needs_revision";
  summaryEn: string;
  summaryHi: string;
  itemChecks: HomeworkItemCheck[];
  checkedAt: string;
}

export interface HomeworkAssignment {
  id: string;
  userId: string;
  chapterId?: string;
  chapterTitle: string;
  title: string;
  dueDate: string;
  tasksEn: string[];
  tasksHi: string[];
  status: "assigned" | "submitted" | "checked";
  markedDone: boolean;
  submissionPhotoUrl?: string;
  submissionNotes?: string;
  crossCheck?: HomeworkCrossCheck;
  createdAt: string;
}

export type TrackerCategory = "class_attended" | "test_done" | "homework_done";

export interface TrackerEntry {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  category: TrackerCategory;
  title: string;
  relatedId?: string;
  chapterTitle?: string;
  completed: boolean;
  durationMinutes?: number;
  notes?: string;
  createdAt: string;
}

export interface LessonNotification {
  id: string;
  userId: string;
  type: "lesson_reminder" | "homework_due" | "test_ready" | "streak";
  titleEn: string;
  titleHi: string;
  messageEn: string;
  messageHi: string;
  actionHref: string;
  read: boolean;
  scheduledFor: string;
  createdAt: string;
}

export interface VoiceTurn {
  id: string;
  role: "user" | "acharya";
  text: string;
  sanskritQuote?: string;
  transliteration?: string;
  language: TeachingLanguage;
  createdAt: string;
}

export interface VoiceSession {
  id: string;
  userId: string;
  chapterId?: string;
  chapterTitle?: string;
  language: TeachingLanguage;
  turns: VoiceTurn[];
  updatedAt: string;
}

export interface ProgressAnalytics {
  totalChapters: number;
  completedLessons: number;
  totalLessons: number;
  testsCompleted: number;
  averageTestScore: number;
  homeworkChecked: number;
  averageHomeworkScore: number;
  classesAttended: number;
  studyStreakDays: number;
  scoreTrend: Array<{ date: string; label: string; score: number; kind: "test" | "homework" }>;
  skillBreakdown: Array<{ skill: SkillTag; accuracy: number; attempts: number }>;
  chapterMastery: Array<{ chapterId: string; title: string; progressPct: number; averageScore: number | null }>;
  diagnosticReportEn: {
    strengths: string[];
    weakAreas: string[];
    recommendations: string[];
  };
  diagnosticReportHi: {
    strengths: string[];
    weakAreas: string[];
    recommendations: string[];
  };
}

export interface SanskritDbSchema {
  users: UserAccount[];
  sessions: SessionRecord[];
  chapters: Chapter[];
  tests: TestAttempt[];
  homework: HomeworkAssignment[];
  tracker: TrackerEntry[];
  notifications: LessonNotification[];
  voiceSessions: VoiceSession[];
}
