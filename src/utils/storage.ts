import {
  AppSettings,
  AvatarId,
  ExamItem,
  GenderOption,
  StudentProfile,
  StudySession,
  WeekdayId,
  WeeklyPlanItem,
} from '../types/study';
import { addDaysToDateString, getTodayDateString, parseLocalDate } from './date';

const SESSIONS_KEY = 'studysprint_sessions_v1';
const EXAMS_KEY = 'studysprint_exams_v1';
const SETTINGS_KEY = 'studysprint_settings_v1';
const PROFILE_KEY = 'studysprint_profile_v1';
const PLANNER_KEY = 'studysprint_weekly_planner_v1';

const VALID_WEEKDAYS: WeekdayId[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DEFAULT_SETTINGS: AppSettings = {
  weeklyGoalHours: 20,
};

export const DEFAULT_PROFILE: StudentProfile = {
  displayName: 'Alex',
  age: '',
  gender: 'prefer_not_to_say',
  avatarId: 'neutral-classic',
};

const VALID_AVATAR_IDS: AvatarId[] = [
  'male-scholar',
  'male-focused',
  'male-casual',
  'female-scholar',
  'female-focused',
  'female-creative',
  'neutral-classic',
  'neutral-mint',
];

const VALID_GENDERS: GenderOption[] = ['male', 'female', 'prefer_not_to_say'];

export function getRepresentativeAvatarForGender(gender: GenderOption): AvatarId {
  if (gender === 'male') return 'male-scholar';
  if (gender === 'female') return 'female-scholar';
  return 'neutral-classic';
}

export interface StorageReadResult<T> {
  data: T;
  error?: string;
}

function isStorageAvailable(): boolean {
  try {
    const testKey = '__studysprint_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export function loadSessions(): StorageReadResult<StudySession[]> {
  if (!isStorageAvailable()) {
    return { data: [], error: 'Browser localStorage is unavailable.' };
  }
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return { data: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { data: [] };
    const sanitized: StudySession[] = parsed.filter(
      (item): item is StudySession =>
        item &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        parseLocalDate(item.date) !== null &&
        typeof item.subject === 'string' &&
        item.subject.trim().length > 0 &&
        typeof item.durationMinutes === 'number' &&
        Number.isFinite(item.durationMinutes) &&
        item.durationMinutes > 0 &&
        typeof item.confidence === 'number' &&
        item.confidence >= 1 &&
        item.confidence <= 5
    );
    return { data: sanitized };
  } catch {
    return { data: [], error: 'Could not read saved study sessions from localStorage.' };
  }
}

export function saveSessions(sessions: StudySession[]): { ok: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { ok: false, error: 'Browser localStorage is unavailable.' };
  }
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save study sessions to localStorage.' };
  }
}

export function loadExams(): StorageReadResult<ExamItem[]> {
  if (!isStorageAvailable()) {
    return { data: [], error: 'Browser localStorage is unavailable.' };
  }
  try {
    const raw = window.localStorage.getItem(EXAMS_KEY);
    if (!raw) return { data: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { data: [] };
    const sanitized: ExamItem[] = parsed.filter(
      (item): item is ExamItem =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        item.name.trim().length > 0 &&
        typeof item.date === 'string' &&
        parseLocalDate(item.date) !== null
    );
    return { data: sanitized };
  } catch {
    return { data: [], error: 'Could not read exams from localStorage.' };
  }
}

export function saveExams(exams: ExamItem[]): { ok: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { ok: false, error: 'Browser localStorage is unavailable.' };
  }
  try {
    window.localStorage.setItem(EXAMS_KEY, JSON.stringify(exams));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save exams to localStorage.' };
  }
}

export function loadSettings(): StorageReadResult<AppSettings> {
  if (!isStorageAvailable()) {
    return { data: DEFAULT_SETTINGS, error: 'Browser localStorage is unavailable.' };
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { data: DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const goal = Number(parsed?.weeklyGoalHours);
    if (!Number.isFinite(goal) || goal <= 0 || goal > 168) {
      return { data: DEFAULT_SETTINGS };
    }
    return { data: { weeklyGoalHours: goal } };
  } catch {
    return { data: DEFAULT_SETTINGS, error: 'Could not read settings from localStorage.' };
  }
}

export function saveSettings(settings: AppSettings): { ok: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { ok: false, error: 'Browser localStorage is unavailable.' };
  }
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save settings to localStorage.' };
  }
}

export function loadProfile(): StorageReadResult<StudentProfile> {
  if (!isStorageAvailable()) {
    return { data: DEFAULT_PROFILE };
  }
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    if (!raw) return { data: DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    const displayName =
      typeof parsed?.displayName === 'string' && parsed.displayName.trim().length > 0
        ? parsed.displayName.trim().slice(0, 40)
        : DEFAULT_PROFILE.displayName;
    const age =
      typeof parsed?.age === 'string' ? parsed.age.trim().slice(0, 3) : '';
    const gender: GenderOption = VALID_GENDERS.includes(parsed?.gender)
      ? parsed.gender
      : DEFAULT_PROFILE.gender;
    const avatarId: AvatarId = VALID_AVATAR_IDS.includes(parsed?.avatarId)
      ? parsed.avatarId
      : getRepresentativeAvatarForGender(gender);

    return {
      data: {
        displayName,
        age,
        gender,
        avatarId,
      },
    };
  } catch {
    return { data: DEFAULT_PROFILE, error: 'Could not read profile from localStorage.' };
  }
}

export function saveProfile(profile: StudentProfile): { ok: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { ok: false, error: 'Browser localStorage is unavailable.' };
  }
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save profile to localStorage.' };
  }
}

export function loadPlannerItems(): StorageReadResult<WeeklyPlanItem[]> {
  if (!isStorageAvailable()) {
    return { data: [], error: 'Browser localStorage is unavailable.' };
  }
  try {
    const raw = window.localStorage.getItem(PLANNER_KEY);
    if (!raw) return { data: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { data: [] };
    const sanitized: WeeklyPlanItem[] = parsed.filter(
      (item): item is WeeklyPlanItem =>
        item &&
        typeof item.id === 'string' &&
        VALID_WEEKDAYS.includes(item.day) &&
        typeof item.subject === 'string' &&
        item.subject.trim().length > 0 &&
        typeof item.targetMinutes === 'number' &&
        Number.isFinite(item.targetMinutes) &&
        item.targetMinutes > 0 &&
        typeof item.completed === 'boolean'
    );
    return { data: sanitized };
  } catch {
    return { data: [], error: 'Could not read weekly planner items from localStorage.' };
  }
}

export function savePlannerItems(items: WeeklyPlanItem[]): { ok: boolean; error?: string } {
  if (!isStorageAvailable()) {
    return { ok: false, error: 'Browser localStorage is unavailable.' };
  }
  try {
    window.localStorage.setItem(PLANNER_KEY, JSON.stringify(items));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Failed to save weekly planner items to localStorage.' };
  }
}

export function createDemoData(todayStr: string = getTodayDateString()): {
  sessions: StudySession[];
  exams: ExamItem[];
  plannerItems: WeeklyPlanItem[];
  settings: AppSettings;
} {
  // Weekly total = 780 minutes (13 hours) against 20-hour goal -> 7 hours short!
  // Science last studied 4 days ago -> triggers revision reminder!
  // History last studied 5 days ago -> triggers revision reminder!
  const sessions: StudySession[] = [
    {
      id: 'demo-sess-1',
      date: todayStr,
      subject: 'Mathematics',
      topic: 'Integration by Parts & Partial Fractions',
      durationMinutes: 120,
      confidence: 4,
      notes: 'Completed integration by parts and partial fractions problem sets.',
      createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      isDemo: true,
      source: 'manual',
    },
    {
      id: 'demo-sess-2',
      date: todayStr,
      subject: 'Computer Science',
      topic: 'Dijkstra & Binary Heap Priority Queue',
      durationMinutes: 50,
      confidence: 5,
      notes: 'Implemented Dijkstra shortest path and binary heap priority queue.',
      createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
      isDemo: true,
      source: 'timer',
      timerType: '50m Deep Work',
    },
    {
      id: 'demo-sess-3',
      date: addDaysToDateString(todayStr, -1),
      subject: 'Mathematics',
      topic: 'Differential Equations',
      durationMinutes: 90,
      confidence: 4,
      notes: 'Reviewed differential equations and boundary value examples.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      isDemo: true,
      source: 'manual',
    },
    {
      id: 'demo-sess-4',
      date: addDaysToDateString(todayStr, -2),
      subject: 'Literature',
      topic: 'Modernist Narrative Essay Outline',
      durationMinutes: 120,
      confidence: 3,
      notes: 'Outlined comparative essay on modernist narrative structure.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
      isDemo: true,
      source: 'manual',
    },
    {
      id: 'demo-sess-5',
      date: addDaysToDateString(todayStr, -2),
      subject: 'Computer Science',
      topic: 'Dynamic Programming Memoization',
      durationMinutes: 25,
      confidence: 4,
      notes: 'Dynamic programming memoization vs tabulation sprint.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 52).toISOString(),
      isDemo: true,
      source: 'timer',
      timerType: '25m Focus',
    },
    {
      id: 'demo-sess-6',
      date: addDaysToDateString(todayStr, -4),
      subject: 'Science',
      topic: 'Thermodynamics & Equilibrium',
      durationMinutes: 150,
      confidence: 2,
      notes: 'Thermodynamics entropy cycles and chemical equilibrium derivations — need more practice.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
      isDemo: true,
      source: 'manual',
    },
    {
      id: 'demo-sess-7',
      date: addDaysToDateString(todayStr, -5),
      subject: 'History',
      topic: '20th-Century Economic Policy',
      durationMinutes: 120,
      confidence: 3,
      notes: 'Summarized primary sources on 20th-century economic policy shifts.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
      isDemo: true,
      source: 'manual',
    },
    {
      id: 'demo-sess-8',
      date: addDaysToDateString(todayStr, -9),
      subject: 'Science',
      topic: 'Organic Reaction Mechanisms',
      durationMinutes: 90,
      confidence: 2,
      notes: 'Organic reaction mechanisms flashcards — still confusing stereochemistry.',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 216).toISOString(),
      isDemo: true,
      source: 'manual',
    },
  ];

  const exams: ExamItem[] = [
    {
      id: 'demo-exam-1',
      name: 'Science Midterm Exam',
      date: addDaysToDateString(todayStr, 6),
      subject: 'Science',
      notes: 'Covers thermodynamics, kinetics, and equilibrium.',
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
    {
      id: 'demo-exam-2',
      name: 'Calculus & Linear Algebra Final',
      date: addDaysToDateString(todayStr, 14),
      subject: 'Mathematics',
      notes: 'Past papers 2023–2025.',
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
    {
      id: 'demo-exam-3',
      name: 'Algorithms & Data Structures Lab Test',
      date: addDaysToDateString(todayStr, 21),
      subject: 'Computer Science',
      notes: 'Graph traversal, greedy algorithms, and DP.',
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
  ];

  const plannerItems: WeeklyPlanItem[] = [
    {
      id: 'demo-plan-1',
      day: 'mon',
      subject: 'Science',
      topic: 'Thermodynamics Problem Sets',
      targetMinutes: 60,
      completed: false,
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
    {
      id: 'demo-plan-2',
      day: 'wed',
      subject: 'History',
      topic: 'Primary Source Essay Review',
      targetMinutes: 45,
      completed: false,
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
    {
      id: 'demo-plan-3',
      day: 'fri',
      subject: 'Mathematics',
      topic: 'Mock Calculus Past Paper',
      targetMinutes: 90,
      completed: true,
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
    {
      id: 'demo-plan-4',
      day: 'sat',
      subject: 'Computer Science',
      topic: 'Graph Traversal & DP Drills',
      targetMinutes: 50,
      completed: false,
      createdAt: new Date().toISOString(),
      isDemo: true,
    },
  ];

  return {
    sessions,
    exams,
    plannerItems,
    settings: { weeklyGoalHours: 20 },
  };
}

export function generateId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
