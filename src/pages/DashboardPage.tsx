import { useEffect, useMemo, useState } from 'react';
import {
  AlarmClock,
  ArrowRight,
  BookOpenCheck,
  Calendar,
  CalendarCheck2,
  Flame,
  Gauge,
  Hourglass,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import femaleStudyHeroImg from '../assets/images/student_study_hero_1797426111202.jpg';
import maleStudyHeroImg from '../assets/images/male_study_hero_1797432347106.jpg';
import neutralStudyHeroImg from '../assets/images/neutral_study_hero_1797432347447.jpg';
import {
  DashboardNotification,
  NotificationsBell,
} from '../components/NotificationsBell';
import { StudentAvatar } from '../components/StudentAvatar';
import {
  ExamItem,
  PageId,
  RevisionAlert,
  StudentProfile,
  StudyIntelligence,
  StudySession,
  SubjectStats,
  WeeklyGoalAlert,
} from '../types/study';
import { normalizeSubjectKey } from '../utils/analytics';
import {
  diffCalendarDays,
  formatDisplayDate,
  formatDuration,
  formatHoursDecimal,
  getTodayDateString,
} from '../utils/date';

interface DashboardPageProps {
  profile: StudentProfile;
  sessions: StudySession[];
  exams: ExamItem[];
  subjectStats: SubjectStats[];
  weakestSubject: SubjectStats | null;
  weeklyMetrics: {
    weeklySessionsCount: number;
    totalSessionsCount: number;
    weeklyMinutes: number;
    weeklyHours: number;
    activeStudyDays: number;
    dailyBreakdown: { date: string; label: string; minutes: number; hours: number }[];
    goalMinutes: number;
    remainingMinutes: number;
    progressPercent: number;
  };
  weeklyGoalHours: number;
  revisionAlerts: RevisionAlert[];
  weeklyAlert: WeeklyGoalAlert;
  streak: { currentStreak: number; longestStreak: number };
  studyIntelligence: StudyIntelligence;
  readNotificationIds?: string[];
  notificationsOpen?: boolean;
  onNotificationsOpenChange?: (open: boolean) => void;
  onUnreadCountChange?: (count: number) => void;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: (ids: string[]) => void;
  onNavigate: (page: PageId) => void;
  onOpenExamCountdowns?: () => void;
  onOpenAddSession: (subject?: string) => void;
  onUpdateWeeklyGoal: (hours: number) => void;
  onLoadDemoData: () => void;
}

const SUBJECT_DONUT_COLORS = ['#2563EB', '#4F46E5', '#0F766E', '#D97706', '#0EA5E9', '#64748B'];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage({
  profile,
  sessions,
  exams,
  subjectStats,
  weakestSubject,
  weeklyMetrics,
  weeklyGoalHours,
  revisionAlerts,
  weeklyAlert,
  streak,
  studyIntelligence,
  readNotificationIds = [],
  notificationsOpen: controlledNotificationsOpen,
  onNotificationsOpenChange,
  onUnreadCountChange,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onNavigate,
  onOpenExamCountdowns,
  onOpenAddSession,
  onUpdateWeeklyGoal,
  onLoadDemoData,
}: DashboardPageProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);
  const [internalNotificationsOpen, setInternalNotificationsOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const notificationsOpen =
    controlledNotificationsOpen !== undefined
      ? controlledNotificationsOpen
      : internalNotificationsOpen;
  const setNotificationsOpen = (next: boolean) => {
    if (controlledNotificationsOpen === undefined) {
      setInternalNotificationsOpen(next);
    }
    onNotificationsOpenChange?.(next);
  };

  useEffect(() => {
    if (!editingGoal) {
      setGoalInput(String(weeklyGoalHours));
    }
  }, [weeklyGoalHours, editingGoal]);

  useEffect(() => {
    setHeroImgFailed(false);
  }, [profile.gender]);

  const heroIllustration =
    profile.gender === 'female'
      ? {
          src: femaleStudyHeroImg,
          alt: 'Female student working on a laptop at a study desk',
        }
      : profile.gender === 'male'
        ? {
            src: maleStudyHeroImg,
            alt: 'Male student working on a laptop at a study desk',
          }
        : {
            src: neutralStudyHeroImg,
            alt: 'Student working on a laptop at a study desk',
          };

  const todayStr = getTodayDateString();
  const todayFormatted = formatDisplayDate(todayStr);
  const greeting = getTimeGreeting();
  const displayName = profile.displayName.trim() || 'Alex';

  const handleGoalSave = () => {
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 168) {
      setGoalError('Enter a goal between 1 and 168 hours.');
      return;
    }
    onUpdateWeeklyGoal(Number(parsed.toFixed(1)));
    setGoalError(null);
    setEditingGoal(false);
  };

  const openGoalEditor = () => {
    setGoalInput(String(weeklyGoalHours));
    setGoalError(null);
    setEditingGoal(true);
  };

  const nextExam = useMemo(() => {
    const upcoming = exams
      .map((exam) => ({
        exam,
        daysLeft: diffCalendarDays(todayStr, exam.date),
      }))
      .filter((item) => !Number.isNaN(item.daysLeft) && item.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);
    return upcoming[0] ?? null;
  }, [exams, todayStr]);

  const notifications = useMemo<DashboardNotification[]>(() => {
    const list: DashboardNotification[] = [];
    const revisionSubjectKeys = new Set(
      revisionAlerts.map((a) => normalizeSubjectKey(a.subject))
    );

    const upcomingSoon = exams
      .map((exam) => ({
        exam,
        daysLeft: diffCalendarDays(todayStr, exam.date),
      }))
      .filter((item) => !Number.isNaN(item.daysLeft) && item.daysLeft >= 0 && item.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    for (const item of upcomingSoon) {
      const when =
        item.daysLeft === 0
          ? 'today'
          : item.daysLeft === 1
            ? 'tomorrow'
            : `in ${item.daysLeft} days`;
      const timeLabel =
        item.daysLeft === 0
          ? 'Today'
          : item.daysLeft === 1
            ? 'Tomorrow'
            : `In ${item.daysLeft}d`;

      list.push({
        id: `notif-exam-${item.exam.id}`,
        category: 'Exam',
        timeLabel,
        tone: 'amber',
        iconType: 'exam',
        title: `Upcoming Exam: ${item.exam.name}`,
        message: item.exam.subject
          ? `Scheduled ${when}. Plan a targeted ${item.exam.subject} review.`
          : `Scheduled ${when}. Review key topics before exam day.`,
        actionLabel: item.exam.subject ? `Study ${item.exam.subject}` : 'View Exams',
        onAction: () =>
          item.exam.subject
            ? onOpenAddSession(item.exam.subject)
            : onOpenExamCountdowns
              ? onOpenExamCountdowns()
              : onNavigate('timer'),
      });
    }

    for (const alert of revisionAlerts) {
      list.push({
        id: `notif-${alert.id}`,
        category: 'Revision',
        timeLabel: `${alert.daysSince}d ago`,
        tone: 'amber',
        iconType: 'revision',
        title: `Revision Due: ${alert.subject}`,
        message: alert.message,
        actionLabel: `Revise ${alert.subject}`,
        onAction: () => onOpenAddSession(alert.subject),
      });
    }

    for (const priority of studyIntelligence.priorities) {
      if (
        priority.averageConfidence < 3 &&
        !revisionSubjectKeys.has(normalizeSubjectKey(priority.subject))
      ) {
        list.push({
          id: `notif-conf-${normalizeSubjectKey(priority.subject)}`,
          category: 'Confidence',
          timeLabel: `${priority.averageConfidence.toFixed(1)}/5 avg`,
          tone: 'amber',
          iconType: 'confidence',
          title: `Confidence Check: ${priority.subject}`,
          message: `${priority.subject} averages ${priority.averageConfidence.toFixed(
            1
          )}/5 across ${priority.sessionCount} ${
            priority.sessionCount === 1 ? 'session' : 'sessions'
          }.`,
          actionLabel: `Revise ${priority.subject}`,
          onAction: () => onOpenAddSession(priority.subject),
        });
      }
    }

    if (sessions.length > 0) {
      if (weeklyAlert.status === 'short') {
        list.push({
          id: 'notif-weekly-short',
          category: 'Weekly Goal',
          timeLabel: `${weeklyMetrics.progressPercent}%`,
          tone: 'indigo',
          iconType: 'goal',
          title: 'Weekly Goal Pace',
          message: weeklyAlert.message,
          actionLabel: 'Update Goal',
          onAction: () => {
            openGoalEditor();
            if (typeof document !== 'undefined') {
              document
                .getElementById('weekly-goal-card')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          },
        });
      } else if (weeklyAlert.status === 'achieved') {
        list.push({
          id: 'notif-weekly-achieved',
          category: 'Weekly Goal',
          timeLabel: '100%',
          tone: 'teal',
          iconType: 'goal',
          title: 'Weekly Goal Reached',
          message: weeklyAlert.message,
          actionLabel: 'Start Timer',
          onAction: () => onNavigate('timer'),
        });
      } else {
        list.push({
          id: 'notif-weekly-empty',
          category: 'Weekly Goal',
          timeLabel: 'Setup',
          tone: 'indigo',
          iconType: 'goal',
          title: 'Set Weekly Target',
          message: weeklyAlert.message,
          actionLabel: 'Go to Profile',
          onAction: () => onNavigate('profile'),
        });
      }
    }

    if (streak.currentStreak >= 3) {
      list.push({
        id: `notif-streak-${streak.currentStreak}`,
        category: 'Streak',
        timeLabel: `${streak.currentStreak}d active`,
        tone: 'teal',
        iconType: 'streak',
        title: `${streak.currentStreak}-Day Study Streak`,
        message: `You have studied ${streak.currentStreak} consecutive days. Keep your momentum going!`,
        actionLabel: 'View Analysis',
        onAction: () => onNavigate('analysis'),
      });
    }

    if (sessions.length === 0 && list.length === 0) {
      list.push({
        id: 'notif-welcome-start',
        category: 'Getting Started',
        timeLabel: 'Now',
        tone: 'indigo',
        iconType: 'welcome',
        title: 'Log your first study session',
        message:
          'Add a study session or load sample data to unlock revision reminders and weekly goal alerts.',
        actionLabel: 'Add Session',
        onAction: () => onOpenAddSession(),
      });
    }

    return list;
  }, [
    exams,
    todayStr,
    revisionAlerts,
    studyIntelligence.priorities,
    sessions.length,
    weeklyAlert,
    weeklyMetrics.progressPercent,
    streak.currentStreak,
    onOpenAddSession,
    onNavigate,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
    [notifications, readNotificationIds]
  );

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  const weakestNeedsAttention =
    Boolean(weakestSubject) &&
    (weakestSubject!.averageConfidence < 3 || weakestSubject!.needsRevision);
  const hasValidGoal = Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0;
  const remainingMinutes = hasValidGoal ? weeklyMetrics.remainingMinutes : 0;

  const subjectDonutData = useMemo(() => {
    const active = subjectStats.filter((s) => s.totalMinutes > 0);
    const totalMins = active.reduce((sum, s) => sum + s.totalMinutes, 0);
    if (totalMins === 0) return { items: [], totalMinutes: 0 };

    const top = active.slice(0, 5);
    const rest = active.slice(5);
    const items = top.map((s, idx) => ({
      name: s.subject,
      minutes: s.totalMinutes,
      hours: Number((s.totalMinutes / 60).toFixed(1)),
      percent: Math.round((s.totalMinutes / totalMins) * 100),
      color: SUBJECT_DONUT_COLORS[idx % SUBJECT_DONUT_COLORS.length],
    }));

    if (rest.length > 0) {
      const restMinutes = rest.reduce((sum, s) => sum + s.totalMinutes, 0);
      items.push({
        name: `Other (${rest.length})`,
        minutes: restMinutes,
        hours: Number((restMinutes / 60).toFixed(1)),
        percent: Math.round((restMinutes / totalMins) * 100),
        color: SUBJECT_DONUT_COLORS[5],
      });
    }

    return { items, totalMinutes: totalMins };
  }, [subjectStats]);

  const heroSubtitle =
    sessions.length === 0
      ? 'Stay focused, log your first study session below'
      : weeklyAlert.status === 'achieved'
        ? 'Weekly target reached — keep your momentum steady'
        : 'Stay focused, build steady study habits every day';

  const statusHeadline =
    weeklyAlert.status === 'achieved'
      ? 'Weekly goal reached!'
      : weeklyMetrics.progressPercent >= 50
        ? "You're on track!"
        : 'Keep building momentum!';

  const kpiCards = (
    <section
      aria-label="Study overview metrics"
      className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3 items-stretch"
    >
      {/* Card 1: Study Hours — Last 7 Days */}
      <div className="h-full min-w-0 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] hover:shadow-[0_8px_20px_rgba(23,37,84,0.06)] transition-all duration-150 p-3 sm:p-3.5 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-[#64748B] leading-snug break-words">
            Study Hours · 7d
          </span>
          <span className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
            <Hourglass className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
        </div>
        <div className="min-w-0">
          <div className="text-[18px] sm:text-[22px] leading-tight font-bold font-mono tabular-nums tracking-[-0.02em] text-[#172033] break-words">
            {formatHoursDecimal(weeklyMetrics.weeklyMinutes)} hrs
          </div>
          <div className="mt-0.5 text-[11px] text-[#0F766E] font-mono font-medium tabular-nums break-words">
            {weeklyMetrics.weeklyMinutes}m · {weeklyMetrics.weeklySessionsCount}{' '}
            {weeklyMetrics.weeklySessionsCount === 1 ? 'session' : 'sessions'}
          </div>
        </div>
      </div>

      {/* Card 2: Total Study Sessions */}
      <div className="h-full min-w-0 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] hover:shadow-[0_8px_20px_rgba(23,37,84,0.06)] transition-all duration-150 p-3 sm:p-3.5 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-[#64748B] leading-snug break-words">
            Total Sessions
          </span>
          <span className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
        </div>
        <div className="min-w-0">
          <div className="text-[18px] sm:text-[22px] leading-tight font-bold font-mono tabular-nums tracking-[-0.02em] text-[#172033] break-words">
            {weeklyMetrics.totalSessionsCount}
          </div>
          <div className="mt-0.5 text-[11px] text-[#0F766E] font-medium break-words">
            {subjectStats.length} active {subjectStats.length === 1 ? 'subject' : 'subjects'}
          </div>
        </div>
      </div>

      {/* Card 3: Active Study Days — Last 7 Days (with mini progress bar matching reference) */}
      <div className="h-full min-w-0 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] hover:shadow-[0_8px_20px_rgba(23,37,84,0.06)] transition-all duration-150 p-3 sm:p-3.5 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-[#64748B] leading-snug break-words">
            Active Days · 7d
          </span>
          <span className="w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <CalendarCheck2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
        </div>
        <div className="min-w-0">
          <div className="text-[18px] sm:text-[22px] leading-tight font-bold font-mono tabular-nums tracking-[-0.02em] text-[#172033] break-words">
            {weeklyMetrics.activeStudyDays} / 7
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="flex-1 h-1.5 rounded-full bg-[#E8ECF5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                style={{ width: `${studyIntelligence.consistencyLast7Days.percent}%` }}
              />
            </div>
            <span className="text-[10.5px] font-mono tabular-nums text-[#64748B] shrink-0">
              {studyIntelligence.consistencyLast7Days.percent}%
            </span>
          </div>
        </div>
      </div>

      {/* Card 4: Weakest Subject */}
      <div className="h-full min-w-0 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] hover:shadow-[0_8px_20px_rgba(23,37,84,0.06)] transition-all duration-150 p-3 sm:p-3.5 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-1.5">
          <span className="text-[11px] sm:text-xs font-semibold text-[#64748B] leading-snug break-words">
            Weakest Subject
          </span>
          <span
            className={`w-7.5 h-7.5 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center shrink-0 ${
              weakestNeedsAttention
                ? 'bg-[#FFFBEB] text-[#B45309]'
                : 'bg-[#FFFBEB] text-[#D97706]'
            }`}
          >
            <Gauge className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </span>
        </div>
        <div className="min-w-0">
          <div className="text-[15px] sm:text-[18px] leading-snug font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {weakestSubject ? weakestSubject.subject : '—'}
          </div>
          <div
            className={`mt-0.5 text-[11px] font-mono tabular-nums break-words ${
              weakestNeedsAttention ? 'text-[#B45309] font-medium' : 'text-[#64748B]'
            }`}
          >
            {weakestSubject
              ? studyIntelligence.weakestByConfidence?.hasTie
                ? `Tied · ${weakestSubject.averageConfidence.toFixed(1)}/5`
                : `Avg ${weakestSubject.averageConfidence.toFixed(1)} / 5`
              : 'No confidence data'}
          </div>
        </div>
      </div>
    </section>
  );

  const weeklyGoalCard = (
    <section
      id="weekly-goal-card"
      className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 flex flex-col justify-between gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#FFF5F7] border border-[#FBCFE8]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/image_d77d1a2c.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-full"
            />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
              Weekly Goal Progress
            </h2>
            <p className="text-[11px] sm:text-xs text-[#64748B]">
              {hasValidGoal && weeklyMetrics.progressPercent >= 100
                ? 'Target achieved for this 7-day window!'
                : 'Keep up the steady work!'}
            </p>
          </div>
        </div>

        {!editingGoal ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm sm:text-base font-mono tabular-nums font-bold text-[#172033]">
              {formatHoursDecimal(weeklyMetrics.weeklyMinutes)} / {hasValidGoal ? `${weeklyGoalHours}` : '0'} hrs
            </span>
            <button
              type="button"
              onClick={openGoalEditor}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors min-h-[34px]"
            >
              <Pencil className="w-3 h-3" />
              Update
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleGoalSave();
            }}
            className="flex flex-wrap items-center gap-1.5"
          >
            <label htmlFor="dashboard-goal-input" className="sr-only">
              Weekly study hours target
            </label>
            <input
              id="dashboard-goal-input"
              type="number"
              min={1}
              max={168}
              step={0.5}
              value={goalInput}
              onChange={(e) => setGoalInput(e.target.value)}
              className="w-20 px-2.5 py-1.5 text-xs sm:text-sm font-mono tabular-nums border border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white rounded-lg text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] min-h-[36px]"
            />
            <span className="text-xs text-[#64748B]">h</span>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-lg min-h-[36px]"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingGoal(false);
                setGoalError(null);
              }}
              className="px-2 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#172033] min-h-[36px]"
            >
              Cancel
            </button>
          </form>
        )}
      </div>

      {goalError ? <p className="text-xs text-[#DC2626]" role="alert">{goalError}</p> : null}

      {/* Progress Bar + Right % Badge matching reference */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <div
          className={`relative flex-1 h-3 sm:h-3.5 rounded-full overflow-hidden ${
            hasValidGoal && weeklyMetrics.progressPercent >= 100
              ? 'bg-[#DCFCE7]'
              : 'bg-[#E8ECF5]'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              hasValidGoal && weeklyMetrics.progressPercent >= 100
                ? 'bg-[#0F766E]'
                : 'bg-[#0F766E] lg:bg-[#172554]'
            }`}
            style={{ width: `${weeklyMetrics.progressPercent}%` }}
            role="progressbar"
            aria-valuenow={weeklyMetrics.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Weekly study goal progress"
          />
        </div>
        <span
          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold tabular-nums shrink-0 border ${
            hasValidGoal && weeklyMetrics.progressPercent >= 100
              ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
              : 'bg-[#F5F7FC] border-[#E8ECF5] text-[#172033]'
          }`}
        >
          {weeklyMetrics.progressPercent}%
        </span>
      </div>

      <div className="pt-2 border-t border-[#E8ECF5] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <span className="font-mono tabular-nums">
          Avg confidence:{' '}
          <strong className="text-[#172033]">
            {studyIntelligence.overallAverageConfidence !== null
              ? `${studyIntelligence.overallAverageConfidence.toFixed(1)}/5`
              : '—'}
          </strong>
        </span>
        <span className="font-mono tabular-nums">
          {!hasValidGoal
            ? 'No weekly goal set'
            : weeklyMetrics.weeklyMinutes === 0
              ? 'No sessions in last 7 days'
              : remainingMinutes > 0
                ? `${formatDuration(remainingMinutes)} remaining`
                : 'Target achieved'}
        </span>
      </div>
    </section>
  );

  return (
    <div className="space-y-3.5 sm:space-y-4">
      {/* Top Desktop Utility Bar matching reference */}
      <div className="hidden lg:flex items-center justify-between gap-3 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] px-4 py-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#64748B]">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{todayFormatted}</span>
          </span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold tabular-nums text-[#B45309]"
            title="Current consecutive study streak"
          >
            <Flame className="w-3.5 h-3.5 text-[#B45309] shrink-0" />
            <span>{streak.currentStreak}d streak</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {sessions.length === 0 ? (
            <button
              type="button"
              onClick={onLoadDemoData}
              className="inline-flex items-center justify-center px-3 py-1.5 text-xs font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F5F7FC] hover:border-[#CBD5E1] transition-colors whitespace-nowrap min-h-[38px]"
            >
              Load Demo Data
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => onOpenAddSession()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 whitespace-nowrap min-h-[38px]"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add Study Session
          </button>

          <NotificationsBell
            triggerOnly
            notifications={notifications}
            readIds={readNotificationIds}
            isOpen={notificationsOpen}
            onOpenChange={setNotificationsOpen}
            onMarkRead={(id) => onMarkNotificationRead?.(id)}
            onMarkAllRead={() =>
              onMarkAllNotificationsRead?.(notifications.map((n) => n.id))
            }
          />

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Edit student profile and avatar"
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] transition-transform hover:scale-[1.03] shrink-0"
          >
            <StudentAvatar avatarId={profile.avatarId} size="sm" className="!w-9 !h-9" />
          </button>
        </div>
      </div>

      {/* Hero Welcome Container + Embedded Desktop 4 KPI Grid (matches reference collage) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#DCE4F7] bg-[#EEF2FF]/75 shadow-[0_2px_10px_rgba(23,37,84,0.04)] p-3.5 sm:p-5">
        {/* Mobile Hero Layout (< lg) */}
        <div className="lg:hidden space-y-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                <Calendar className="w-3 h-3 text-[#2563EB] shrink-0" />
                <span>{todayFormatted}</span>
              </div>
              <h1 className="mt-0.5 text-[18px] min-[375px]:text-[20px] font-bold tracking-[-0.02em] text-[#172033] leading-tight break-words">
                {greeting}, {displayName}!
              </h1>
              <p className="mt-1 text-xs text-[#64748B] leading-snug break-words">
                {heroSubtitle}
              </p>
            </div>

            <div className="w-24 min-[375px]:w-28 aspect-[4/3] rounded-xl overflow-hidden bg-[#DBEAFE]/60 border border-[#DCE6F9] shrink-0 flex items-center justify-center shadow-[0_2px_8px_rgba(37,99,235,0.08)]">
              {!heroImgFailed ? (
                <img
                  src={heroIllustration.src}
                  alt={heroIllustration.alt}
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <Sparkles className="w-7 h-7 text-[#2563EB]" aria-hidden="true" />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => onOpenAddSession()}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 min-h-[44px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              Add Study Session
            </button>

            {sessions.length === 0 ? (
              <button
                type="button"
                onClick={onLoadDemoData}
                className="inline-flex items-center justify-center px-3.5 py-2.5 text-xs font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F5F7FC] transition-colors min-h-[44px]"
              >
                Load Demo
              </button>
            ) : null}
          </div>
        </div>

        {/* Desktop Hero Layout (>= lg): Left Illustration + Right Greeting & 4 KPI Cards */}
        <div className="hidden lg:flex items-stretch gap-5">
          <div className="w-44 xl:w-52 shrink-0 rounded-2xl overflow-hidden bg-[#E0ECFF] border border-[#DCE6F9] self-stretch flex items-center justify-center">
            {!heroImgFailed ? (
              <img
                src={heroIllustration.src}
                alt={heroIllustration.alt}
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <Sparkles className="w-10 h-10 text-[#2563EB]" aria-hidden="true" />
            )}
          </div>

          <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[#172033] leading-tight">
                  {greeting}, {displayName}!
                </h1>
                <p className="mt-1 text-sm text-[#64748B] leading-snug">
                  {heroSubtitle}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/90 border border-[#DCE6F9] text-xs font-mono tabular-nums font-medium text-[#172033] shrink-0 shadow-[0_1px_2px_rgba(23,37,84,0.03)]">
                <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{todayFormatted}</span>
              </div>
            </div>

            {sessions.length > 0 ? kpiCards : null}
          </div>
        </div>
      </section>

      {/* Empty State Onboarding OR Main Dashboard Content */}
      {sessions.length === 0 ? (
        <>
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-5 sm:p-10 text-center max-w-2xl mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
              <BookOpenCheck className="w-6 h-6" />
            </div>
            <h2 className="mt-4 text-lg sm:text-xl font-bold tracking-[-0.015em] text-[#172033]">
              No study sessions recorded yet
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">
              Log a manual study session or complete a Focus Timer sprint to unlock weekly progress, smart reminders, and deep analysis — or load sample data to preview right away.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onOpenAddSession()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all duration-150 min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                Log First Study Session
              </button>
              <button
                type="button"
                onClick={onLoadDemoData}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F5F7FC] hover:border-[#CBD5E1] transition-all duration-150 min-h-[44px]"
              >
                <Sparkles className="w-4 h-4 text-[#0F766E]" />
                Load Demo Data
              </button>
            </div>
          </section>
          {weeklyGoalCard}
        </>
      ) : (
        <>
          {/* Mobile 2x2 KPI Grid */}
          <div className="lg:hidden">{kpiCards}</div>

          {/* Weekly Goal Progress Card */}
          {weeklyGoalCard}

          {/* Bottom 2-Column Insights & Activity Grid (matches reference collage) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 items-start">
            {/* Left Column: Subject-wise Study Time */}
            <div className="lg:col-span-7 space-y-3.5 sm:space-y-4 min-w-0">
              {/* Subject-wise Study Time Donut Chart */}
              <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 min-w-0 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8.5 h-8.5 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
                        Study Time by Subject
                      </h2>
                      <p className="text-[11px] text-[#64748B]">
                        Cumulative distribution across {subjectStats.length}{' '}
                        {subjectStats.length === 1 ? 'subject' : 'subjects'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('analysis')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline whitespace-nowrap min-h-[32px] shrink-0"
                  >
                    <span>Full Analysis</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {subjectDonutData.items.length === 0 ? (
                  <p className="text-xs text-[#64748B] py-4 text-center">
                    Log study sessions to view your subject-wise time split.
                  </p>
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={subjectDonutData.items}
                            dataKey="minutes"
                            nameKey="name"
                            innerRadius={44}
                            outerRadius={66}
                            paddingAngle={2.5}
                            stroke="none"
                          >
                            {subjectDonutData.items.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(
                              _val: unknown,
                              _name: unknown,
                              props: { payload?: { name?: string; minutes?: number; percent?: number } }
                            ) => {
                              const mins = props?.payload?.minutes ?? 0;
                              const pct = props?.payload?.percent ?? 0;
                              return [
                                `${formatDuration(mins)} (${pct}%)`,
                                props?.payload?.name ?? 'Subject',
                              ];
                            }}
                            contentStyle={{
                              borderRadius: '12px',
                              border: '1px solid #E8ECF5',
                              boxShadow: '0 8px 24px rgba(23, 37, 84, 0.09)',
                              fontSize: '12px',
                              padding: '8px 10px',
                              backgroundColor: '#FFFFFF',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#172033] leading-tight">
                          {formatHoursDecimal(subjectDonutData.totalMinutes)}h
                        </span>
                        <span className="text-[10px] font-medium text-[#64748B]">
                          Total logged
                        </span>
                      </div>
                    </div>

                    <div className="w-full flex-1 min-w-0 space-y-2">
                      {subjectDonutData.items.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between gap-2 text-xs min-w-0"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-[#172033] truncate">
                              {item.name}
                            </span>
                          </span>
                          <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                            <strong className="text-[#172033]">{formatDuration(item.minutes)}</strong> · {item.percent}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Right Column: Teal Goal Status Banner + Recent Sessions */}
            <div className="lg:col-span-5 space-y-3.5 sm:space-y-4 min-w-0">
              {/* Teal Goal Status Banner matching reference */}
              <section className="relative overflow-hidden rounded-2xl bg-[#0F766E] text-white shadow-[0_8px_24px_rgba(15,118,110,0.22)] p-4 sm:p-5">
                <div className="relative z-10 max-w-[82%] sm:max-w-[76%] space-y-2.5">
                  <div className="flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-white/15 text-[#FDE68A] flex items-center justify-center shrink-0">
                      <Trophy className="w-4 h-4" />
                    </span>
                    <h2 className="text-base sm:text-lg font-bold tracking-[-0.015em] leading-snug">
                      {statusHeadline}
                    </h2>
                  </div>

                  <p className="text-xs sm:text-[13px] text-[#CCFBF1] leading-relaxed">
                    {weeklyAlert.message}
                  </p>

                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('analysis')}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#0F766E] hover:bg-[#F0FDFA] text-xs font-bold shadow-sm transition-colors min-h-[36px]"
                    >
                      <span>View Analysis</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Decorative concentric target graphic matching reference */}
                <svg
                  viewBox="0 0 110 110"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-3 -bottom-3 w-28 h-28 sm:w-32 sm:h-32 opacity-90"
                >
                  <circle cx="58" cy="58" r="40" fill="#FFFFFF" fillOpacity="0.14" />
                  <circle cx="58" cy="58" r="30" stroke="#FFFFFF" strokeWidth="6" strokeOpacity="0.88" />
                  <circle cx="58" cy="58" r="18" stroke="#99F6E4" strokeWidth="6" />
                  <circle cx="58" cy="58" r="7" fill="#FDE047" />
                  <path d="M88 22L60 56" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
                  <path d="M82 18L92 18L92 28" stroke="#FDE047" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </section>

              {/* Compact Next Exam Card */}
              <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_2px_8px_rgba(23,37,84,0.04)] px-3.5 py-3 sm:px-5 sm:py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-start gap-2 text-[#64748B] min-w-0 flex-1">
                  <AlarmClock className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
                  <span className="break-words [overflow-wrap:anywhere]">
                    {nextExam
                      ? `Next exam: ${nextExam.exam.name} (${
                          nextExam.daysLeft === 0 ? 'Today' : `${nextExam.daysLeft}d`
                        })`
                      : 'No upcoming exams scheduled'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenExamCountdowns ? onOpenExamCountdowns() : onNavigate('timer')
                  }
                  className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 min-h-[32px] inline-flex items-center"
                >
                  Manage Exams
                </button>
              </section>
            </div>
          </div>
        </>
      )}
      <NotificationsBell
        dialogOnly
        notifications={notifications}
        readIds={readNotificationIds}
        isOpen={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        onMarkRead={(id) => onMarkNotificationRead?.(id)}
        onMarkAllRead={() =>
          onMarkAllNotificationsRead?.(notifications.map((n) => n.id))
        }
      />
    </div>
  );
}
