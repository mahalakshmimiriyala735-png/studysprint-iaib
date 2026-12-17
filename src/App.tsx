import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AddSessionModal } from './components/AddSessionModal';
import { EditSessionModal } from './components/EditSessionModal';
import { Layout, MobileSubheaderConfig } from './components/Layout';
import { AnalysisPage } from './pages/AnalysisPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage, HistoryTab } from './pages/HistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { ArenaTab, StudyArenaPage } from './pages/StudyArenaPage';
import {
  AppSettings,
  ExamItem,
  PageId,
  StudentProfile,
  StudySession,
  WeekdayId,
  WeeklyPlanItem,
} from './types/study';
import {
  computeBadges,
  computeRevisionAlerts,
  computeStudyIntelligence,
  computeStudyStreak,
  computeStudySuggestions,
  computeSubjectStats,
  computeWeakestSubject,
  computeWeeklyGoalAlert,
  computeWeeklyMetrics,
  sortSessionsNewestFirst,
} from './utils/analytics';
import { getTodayDateString } from './utils/date';
import {
  createDemoData,
  DEFAULT_SETTINGS,
  generateId,
  loadExams,
  loadPlannerItems,
  loadProfile,
  loadSessions,
  loadSettings,
  saveExams,
  savePlannerItems,
  saveProfile,
  saveSessions,
  saveSettings,
} from './utils/storage';

function playCompletionChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.36);
    });
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('dashboard');
  const [historyInitialTab, setHistoryInitialTab] = useState<HistoryTab>('manual');
  const [arenaInitialTab, setArenaInitialTab] = useState<ArenaTab>('timer');

  const [sessions, setSessions] = useState<StudySession[]>(() =>
    sortSessionsNewestFirst(loadSessions().data)
  );
  const [exams, setExams] = useState<ExamItem[]>(() => loadExams().data);
  const [plannerItems, setPlannerItems] = useState<WeeklyPlanItem[]>(
    () => loadPlannerItems().data
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings().data);
  const [profile, setProfile] = useState<StudentProfile>(() => loadProfile().data);

  const [storageWarning, setStorageWarning] = useState<string | null>(() => {
    return (
      loadSessions().error ||
      loadExams().error ||
      loadPlannerItems().error ||
      loadSettings().error ||
      loadProfile().error ||
      null
    );
  });

  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addPrefill, setAddPrefill] = useState<{
    subject?: string;
    duration?: number;
  }>({});
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [mobileSubheader, setMobileSubheader] = useState<MobileSubheaderConfig | null>(null);

  // Focus Timer State (persists across page navigation)
  const [timerTotalSeconds, setTimerTotalSeconds] = useState(25 * 60);
  const [timerSecondsLeft, setTimerSecondsLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerHasStarted, setTimerHasStarted] = useState(false);
  const [timerSoundEnabled, setTimerSoundEnabled] = useState(true);
  const [timerSubject, setTimerSubject] = useState('');
  const [timerModeLabel, setTimerModeLabel] = useState('25m Focus');
  const [timerIsBreak, setTimerIsBreak] = useState(false);
  const [activeTimerRunId, setActiveTimerRunId] = useState<string>(() => generateId('run'));
  const [savedTimerRunIds, setSavedTimerRunIds] = useState<string[]>([]);

  const endTimestampRef = useRef<number | null>(null);
  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const examsRef = useRef(exams);
  examsRef.current = exams;
  const plannerItemsRef = useRef(plannerItems);
  plannerItemsRef.current = plannerItems;

  // Save helpers
  const persistSessions = useCallback((next: StudySession[]) => {
    const sorted = sortSessionsNewestFirst(next);
    sessionsRef.current = sorted;
    setSessions(sorted);
    const res = saveSessions(sorted);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, []);

  const persistExams = useCallback((next: ExamItem[]) => {
    examsRef.current = next;
    setExams(next);
    const res = saveExams(next);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, []);

  const persistPlannerItems = useCallback((next: WeeklyPlanItem[]) => {
    plannerItemsRef.current = next;
    setPlannerItems(next);
    const res = savePlannerItems(next);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, []);

  const persistSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    const res = saveSettings(next);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, []);

  const persistProfile = useCallback((next: StudentProfile) => {
    setProfile(next);
    const res = saveProfile(next);
    if (!res.ok && res.error) setStorageWarning(res.error);
  }, []);

  // Focus Timer Tick Effect
  useEffect(() => {
    if (!timerRunning) {
      endTimestampRef.current = null;
      return;
    }

    endTimestampRef.current = Date.now() + timerSecondsLeft * 1000;

    const interval = window.setInterval(() => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(
        0,
        Math.ceil((endTimestampRef.current - Date.now()) / 1000)
      );
      setTimerSecondsLeft(remaining);
      if (remaining <= 0) {
        setTimerRunning(false);
        endTimestampRef.current = null;
        if (timerSoundEnabled) {
          playCompletionChime();
        }
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [timerRunning, timerSoundEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update tab title while timer runs
  useEffect(() => {
    if (timerRunning) {
      const m = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
      const s = String(timerSecondsLeft % 60).padStart(2, '0');
      document.title = `${m}:${s} — StudySprint`;
    } else {
      document.title = 'StudySprint — Plan. Study. Achieve.';
    }
  }, [timerRunning, timerSecondsLeft]);

  const timerRunningLabel = useMemo(() => {
    if (!timerRunning) return null;
    const m = String(Math.floor(timerSecondsLeft / 60)).padStart(2, '0');
    const s = String(timerSecondsLeft % 60).padStart(2, '0');
    return `${m}:${s}`;
  }, [timerRunning, timerSecondsLeft]);

  // Keep current local calendar date synced across midnight or tab reactivation
  const [todayStr, setTodayStr] = useState<string>(() => getTodayDateString());
  useEffect(() => {
    const syncToday = () => {
      const current = getTodayDateString();
      setTodayStr((prev) => (prev === current ? prev : current));
    };
    const interval = window.setInterval(syncToday, 60_000);
    window.addEventListener('focus', syncToday);
    document.addEventListener('visibilitychange', syncToday);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncToday);
      document.removeEventListener('visibilitychange', syncToday);
    };
  }, []);

  // Derived Analytics (single source of truth across manual + timer sessions)
  const subjectStats = useMemo(
    () => computeSubjectStats(sessions, todayStr),
    [sessions, todayStr]
  );
  const existingSubjects = useMemo(
    () => subjectStats.map((s) => s.subject),
    [subjectStats]
  );
  const weakestSubject = useMemo(
    () => computeWeakestSubject(subjectStats),
    [subjectStats]
  );
  const weeklyMetrics = useMemo(
    () => computeWeeklyMetrics(sessions, settings.weeklyGoalHours, todayStr),
    [sessions, settings.weeklyGoalHours, todayStr]
  );
  const revisionAlerts = useMemo(
    () => computeRevisionAlerts(subjectStats),
    [subjectStats]
  );
  const weeklyAlert = useMemo(
    () => computeWeeklyGoalAlert(weeklyMetrics.weeklyMinutes, settings.weeklyGoalHours),
    [weeklyMetrics.weeklyMinutes, settings.weeklyGoalHours]
  );
  const streak = useMemo(
    () => computeStudyStreak(sessions, todayStr),
    [sessions, todayStr]
  );
  const badges = useMemo(
    () => computeBadges(sessions, subjectStats, weeklyMetrics, streak),
    [sessions, subjectStats, weeklyMetrics, streak]
  );
  const suggestions = useMemo(
    () =>
      computeStudySuggestions(
        sessions,
        subjectStats,
        weakestSubject,
        revisionAlerts,
        weeklyAlert,
        exams,
        todayStr
      ),
    [sessions, subjectStats, weakestSubject, revisionAlerts, weeklyAlert, exams, todayStr]
  );
  const studyIntelligence = useMemo(
    () =>
      computeStudyIntelligence(
        sessions,
        subjectStats,
        weeklyMetrics,
        settings.weeklyGoalHours,
        streak
      ),
    [sessions, subjectStats, weeklyMetrics, settings.weeklyGoalHours, streak]
  );

  // Handlers
  const handleAddManualSession = (data: {
    date: string;
    subject: string;
    topic?: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes: string;
  }) => {
    const newSession: StudySession = {
      id: generateId('sess'),
      date: data.date.trim(),
      subject: data.subject.trim(),
      topic: data.topic?.trim() || undefined,
      durationMinutes: data.durationMinutes,
      confidence: data.confidence,
      notes: data.notes,
      createdAt: new Date().toISOString(),
      isDemo: false,
      source: 'manual',
    };
    persistSessions([newSession, ...sessionsRef.current]);
    setAddPrefill({});
  };

  // Duplicate-safe completion logger for completed Focus Timer sessions
  const handleSaveCompletedTimerSession = (data: {
    subject: string;
    minutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    timerType: string;
  }): boolean => {
    if (timerIsBreak) return false;
    if (timerSecondsLeft > 0 || !timerHasStarted) return false;
    const cleanSubject = data.subject.trim();
    if (!cleanSubject || data.minutes <= 0) return false;

    const alreadySaved =
      savedTimerRunIds.includes(activeTimerRunId) ||
      sessionsRef.current.some((s) => s.timerRunId === activeTimerRunId);
    if (alreadySaved) return false;

    const timerSession: StudySession = {
      id: generateId('timer'),
      date: getTodayDateString(),
      subject: cleanSubject,
      durationMinutes: Math.max(1, Math.round(data.minutes)),
      confidence: data.confidence,
      notes: `${data.timerType} completed via Focus Timer.`,
      createdAt: new Date().toISOString(),
      isDemo: false,
      source: 'timer',
      timerType: data.timerType,
      timerRunId: activeTimerRunId,
    };

    persistSessions([timerSession, ...sessionsRef.current]);
    setSavedTimerRunIds((prev) => [...prev, activeTimerRunId]);
    return true;
  };

  const handleEditSave = (
    id: string,
    updates: {
      date: string;
      subject: string;
      topic?: string;
      durationMinutes: number;
      confidence: 1 | 2 | 3 | 4 | 5;
      notes: string;
    }
  ) => {
    const updated = sessionsRef.current.map((s) =>
      s.id === id
        ? {
            ...s,
            ...updates,
            date: updates.date.trim(),
            subject: updates.subject.trim(),
            topic: updates.topic?.trim() || undefined,
            updatedAt: new Date().toISOString(),
          }
        : s
    );
    persistSessions(updated);
  };

  const handleDeleteSession = (id: string) => {
    persistSessions(sessionsRef.current.filter((s) => s.id !== id));
  };

  const handleAddExam = (data: {
    name: string;
    date: string;
    subject?: string;
    notes?: string;
  }) => {
    const newExam: ExamItem = {
      id: generateId('exam'),
      name: data.name,
      date: data.date,
      subject: data.subject,
      notes: data.notes,
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    persistExams([...examsRef.current, newExam]);
  };

  const handleDeleteExam = (id: string) => {
    persistExams(examsRef.current.filter((e) => e.id !== id));
  };

  const handleAddPlanItem = (data: {
    day: WeekdayId;
    subject: string;
    topic?: string;
    targetMinutes: number;
  }) => {
    const newItem: WeeklyPlanItem = {
      id: generateId('plan'),
      day: data.day,
      subject: data.subject.trim(),
      topic: data.topic?.trim() || undefined,
      targetMinutes: data.targetMinutes,
      completed: false,
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    persistPlannerItems([...plannerItemsRef.current, newItem]);
  };

  const handleTogglePlanItem = (id: string) => {
    persistPlannerItems(
      plannerItemsRef.current.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleDeletePlanItem = (id: string) => {
    persistPlannerItems(plannerItemsRef.current.filter((item) => item.id !== id));
  };

  const handleClearCompletedPlanItems = () => {
    persistPlannerItems(plannerItemsRef.current.filter((item) => !item.completed));
  };

  const handleUpdateWeeklyGoal = (hours: number) => {
    persistSettings({ ...settings, weeklyGoalHours: hours });
  };

  const handleLoadDemoData = () => {
    const demo = createDemoData(getTodayDateString());
    const userSessions = sessionsRef.current.filter((s) => !s.isDemo);
    const userExams = examsRef.current.filter((e) => !e.isDemo);
    const userPlans = plannerItemsRef.current.filter((p) => !p.isDemo);
    persistSessions([...userSessions, ...demo.sessions]);
    persistExams([...userExams, ...demo.exams]);
    persistPlannerItems([...userPlans, ...demo.plannerItems]);
    persistSettings(demo.settings);
    setReadNotificationIds([]);
  };

  const handleResetDemoData = () => {
    const demo = createDemoData(getTodayDateString());
    const userSessions = sessionsRef.current.filter((s) => !s.isDemo);
    const userExams = examsRef.current.filter((e) => !e.isDemo);
    const userPlans = plannerItemsRef.current.filter((p) => !p.isDemo);
    persistSessions([...userSessions, ...demo.sessions]);
    persistExams([...userExams, ...demo.exams]);
    persistPlannerItems([...userPlans, ...demo.plannerItems]);
    persistSettings(demo.settings);
    setReadNotificationIds([]);
  };

  const handleClearAllData = () => {
    persistSessions([]);
    persistExams([]);
    persistPlannerItems([]);
    persistSettings(DEFAULT_SETTINGS);
    setReadNotificationIds([]);
  };

  const handleNavigate = (page: PageId) => {
    if (page === 'timer') {
      setArenaInitialTab('timer');
    }
    setActivePage(page);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const handleOpenAddSession = (subject?: string, duration?: number) => {
    setAddPrefill({
      subject: subject?.trim() || undefined,
      duration,
    });
    setAddModalOpen(true);
  };

  const demoSessionCount = sessions.filter((s) => s.isDemo).length;
  const userSessionCount = sessions.length - demoSessionCount;

  const isCompletedSaved =
    savedTimerRunIds.includes(activeTimerRunId) ||
    sessions.some((s) => s.timerRunId === activeTimerRunId);

  return (
    <Layout
      activePage={activePage}
      onNavigate={handleNavigate}
      currentStreak={streak.currentStreak}
      hasDemoData={demoSessionCount > 0}
      profile={profile}
      timerRunningLabel={timerRunningLabel}
      mobileSubheader={mobileSubheader}
      unreadNotificationsCount={unreadNotificationsCount}
      onOpenNotifications={() => setNotificationsOpen(true)}
      onOpenAddSession={() => handleOpenAddSession()}
      timerSoundEnabled={timerSoundEnabled}
      onToggleTimerSound={() => setTimerSoundEnabled((prev) => !prev)}
    >
      {storageWarning ? (
        <div
          role="alert"
          className="mb-4 p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#172033] text-sm flex items-center justify-between gap-3 shadow-[0_1px_3px_rgba(23,37,84,0.04)]"
        >
          <span>{storageWarning}</span>
          <button
            type="button"
            onClick={() => setStorageWarning(null)}
            className="text-xs font-semibold text-[#B45309] hover:text-[#92400E] underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {activePage === 'dashboard' ? (
        <DashboardPage
          profile={profile}
          sessions={sessions}
          exams={exams}
          subjectStats={subjectStats}
          weakestSubject={weakestSubject}
          weeklyMetrics={weeklyMetrics}
          weeklyGoalHours={settings.weeklyGoalHours}
          revisionAlerts={revisionAlerts}
          weeklyAlert={weeklyAlert}
          streak={streak}
          studyIntelligence={studyIntelligence}
          readNotificationIds={readNotificationIds}
          notificationsOpen={notificationsOpen}
          onNotificationsOpenChange={setNotificationsOpen}
          onUnreadCountChange={setUnreadNotificationsCount}
          onMarkNotificationRead={(id) =>
            setReadNotificationIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
          }
          onMarkAllNotificationsRead={(ids) =>
            setReadNotificationIds((prev) => Array.from(new Set([...prev, ...ids])))
          }
          onNavigate={handleNavigate}
          onOpenExamCountdowns={() => {
            setArenaInitialTab('exam');
            setActivePage('timer');
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
          onOpenAddSession={(subject) => handleOpenAddSession(subject)}
          onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
          onLoadDemoData={handleLoadDemoData}
        />
      ) : null}

      {activePage === 'analysis' ? (
        <AnalysisPage
          sessions={sessions}
          subjectStats={subjectStats}
          weeklyMetrics={weeklyMetrics}
          studyIntelligence={studyIntelligence}
          suggestions={suggestions}
          onOpenAddSession={(subject) => handleOpenAddSession(subject)}
          onNavigate={handleNavigate}
          onLoadDemoData={handleLoadDemoData}
          onMobileSubheaderChange={setMobileSubheader}
        />
      ) : null}

      {activePage === 'timer' ? (
        <StudyArenaPage
          initialTab={arenaInitialTab}
          totalSeconds={timerTotalSeconds}
          secondsLeft={timerSecondsLeft}
          isRunning={timerRunning}
          hasStarted={timerHasStarted}
          soundEnabled={timerSoundEnabled}
          subject={timerSubject}
          modeLabel={timerModeLabel}
          isBreakMode={timerIsBreak}
          isCompletedSaved={isCompletedSaved}
          existingSubjects={existingSubjects}
          exams={exams}
          plannerItems={plannerItems}
          onStart={() => {
            setTimerHasStarted(true);
            setTimerRunning(true);
          }}
          onPause={() => setTimerRunning(false)}
          onResume={() => setTimerRunning(true)}
          onReset={() => {
            setTimerRunning(false);
            setTimerHasStarted(false);
            setTimerSecondsLeft(timerTotalSeconds);
            setActiveTimerRunId(generateId('run'));
          }}
          onSelectMode={(minutes, label, isBreak = false) => {
            const nextSec = minutes * 60;
            setTimerRunning(false);
            setTimerHasStarted(false);
            setTimerTotalSeconds(nextSec);
            setTimerSecondsLeft(nextSec);
            setTimerModeLabel(label);
            setTimerIsBreak(isBreak);
            setActiveTimerRunId(generateId('run'));
          }}
          onChangeSubject={setTimerSubject}
          onToggleSound={() => setTimerSoundEnabled((prev) => !prev)}
          onSaveCompletedTimerSession={handleSaveCompletedTimerSession}
          onAddSession={handleAddManualSession}
          onAddExam={handleAddExam}
          onDeleteExam={handleDeleteExam}
          onAddPlanItem={handleAddPlanItem}
          onTogglePlanItem={handleTogglePlanItem}
          onDeletePlanItem={handleDeletePlanItem}
          onClearCompletedPlanItems={handleClearCompletedPlanItems}
          onViewTimerHistory={() => {
            setHistoryInitialTab('timer');
            handleNavigate('history');
          }}
          onViewManualHistory={() => {
            setHistoryInitialTab('manual');
            handleNavigate('history');
          }}
        />
      ) : null}

      {activePage === 'history' ? (
        <HistoryPage
          sessions={sessions}
          existingSubjects={existingSubjects}
          initialTab={historyInitialTab}
          onTabChange={setHistoryInitialTab}
          onEditSession={(session) => setEditingSession(session)}
          onDeleteSession={handleDeleteSession}
          onOpenAddSession={() => handleOpenAddSession()}
          onNavigate={handleNavigate}
          onLoadDemoData={handleLoadDemoData}
        />
      ) : null}

      {activePage === 'profile' ? (
        <ProfilePage
          profile={profile}
          weeklyGoalHours={settings.weeklyGoalHours}
          hasExams={exams.length > 0 || plannerItems.length > 0}
          badges={badges}
          sessionCount={sessions.length}
          demoSessionCount={demoSessionCount}
          userSessionCount={userSessionCount}
          onUpdateProfile={persistProfile}
          onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
          onOpenAddSession={() => handleOpenAddSession()}
          onLoadDemoData={handleLoadDemoData}
          onResetDemoData={handleResetDemoData}
          onClearAllData={handleClearAllData}
        />
      ) : null}

      <AddSessionModal
        open={addModalOpen}
        existingSubjects={existingSubjects}
        prefillSubject={addPrefill.subject}
        prefillDuration={addPrefill.duration}
        onAddSession={handleAddManualSession}
        onClose={() => {
          setAddModalOpen(false);
          setAddPrefill({});
        }}
      />

      <EditSessionModal
        session={editingSession}
        existingSubjects={existingSubjects}
        onSave={handleEditSave}
        onClose={() => setEditingSession(null)}
      />
    </Layout>
  );
}
