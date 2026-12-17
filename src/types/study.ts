export type PageId =
  | 'dashboard'
  | 'analysis'
  | 'timer'
  | 'history'
  | 'profile';

export type SessionSource = 'manual' | 'timer';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD local calendar date
  subject: string;
  topic?: string;
  durationMinutes: number;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes: string;
  createdAt: string; // ISO timestamp
  updatedAt?: string;
  isDemo?: boolean;
  source?: SessionSource; // undefined treated as 'manual' for backward compatibility
  timerType?: string; // e.g., '25m Focus', '50m Deep Work', '15m Sprint', 'Custom 30m'
  timerRunId?: string; // unique ID per completed timer run to prevent duplicate saves
}

export type WeekdayId = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface WeeklyPlanItem {
  id: string;
  day: WeekdayId;
  subject: string;
  topic?: string;
  targetMinutes: number;
  completed: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface ExamItem {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD local calendar date
  subject?: string;
  notes?: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface AppSettings {
  weeklyGoalHours: number;
}

export type GenderOption = 'male' | 'female' | 'prefer_not_to_say';

export type AvatarId =
  | 'male-scholar'
  | 'male-focused'
  | 'male-casual'
  | 'female-scholar'
  | 'female-focused'
  | 'female-creative'
  | 'neutral-classic'
  | 'neutral-mint';

export interface StudentProfile {
  displayName: string;
  age: string; // optional string ('', or e.g. '19')
  gender: GenderOption;
  avatarId: AvatarId;
}

export interface SubjectStats {
  subject: string;
  totalMinutes: number;
  weeklyMinutes: number;
  sessionCount: number;
  averageConfidence: number;
  lastStudiedDate: string;
  daysSinceLastStudied: number;
  needsRevision: boolean;
}

export interface RevisionAlert {
  id: string;
  subject: string;
  daysSince: number;
  message: string;
}

export interface WeeklyGoalAlert {
  status: 'short' | 'achieved' | 'empty';
  remainingMinutes: number;
  studiedMinutes: number;
  goalMinutes: number;
  message: string;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface StudySuggestion {
  id: string;
  title: string;
  detail: string;
  reason?: string;
  priority: 'high' | 'medium' | 'info';
  targetSubject?: string;
  actionLabel?: string;
  actionPage?: PageId;
}

export type RevisionPriorityLevel = 'high' | 'medium' | 'on-track';

export type ConfidenceTrendDirection =
  | 'improving'
  | 'declining'
  | 'unchanged'
  | 'insufficient';

export interface ConfidenceProgressItem {
  subject: string;
  sessionCount: number;
  direction: ConfidenceTrendDirection;
  label: string;
  earlierAverage: number | null;
  recentAverage: number | null;
  delta: number | null;
  explanation: string;
  ratingsHistory: { date: string; confidence: number }[];
}

export interface SubjectPriorityItem {
  subject: string;
  level: RevisionPriorityLevel;
  categoryLabel: string;
  explanation: string;
  averageConfidence: number;
  daysSinceLastStudied: number;
  sessionCount: number;
  totalMinutes: number;
}

export interface StudyIntelligence {
  hasData: boolean;
  totalSessions: number;
  overallAverageConfidence: number | null;
  weakestByConfidence: {
    subjects: string[];
    averageConfidence: number;
    hasTie: boolean;
    summary: string;
  } | null;
  highestStudyTime: {
    subjects: string[];
    totalMinutes: number;
    hasTie: boolean;
    summary: string;
  } | null;
  leastStudiedByTime: {
    subjects: string[];
    totalMinutes: number;
    hasTie: boolean;
    summary: string;
  } | null;
  leastRecentlyStudied: {
    subjects: string[];
    daysSinceLastStudied: number;
    hasTie: boolean;
    summary: string;
  } | null;
  bestStudyDayLast7: {
    date: string;
    label: string;
    minutes: number;
  } | null;
  averageDailyMinutesLast7: number;
  consistencyLast7Days: {
    activeDays: number;
    totalDays: number;
    percent: number;
    currentStreak: number;
  };
  weeklyProgress: {
    loggedHours: number;
    goalHours: number;
    percent: number;
    remainingMinutes: number;
    hasValidGoal: boolean;
  };
  priorities: SubjectPriorityItem[];
  priorityCounts: {
    high: number;
    medium: number;
    onTrack: number;
  };
  confidenceProgress: ConfidenceProgressItem[];
}

export interface SessionFormValues {
  date: string;
  subject: string;
  topic?: string;
  durationMinutes: string;
  confidence: number;
  notes: string;
}
