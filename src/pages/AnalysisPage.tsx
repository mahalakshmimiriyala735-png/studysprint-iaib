import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpenCheck,
  BrainCircuit,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Info,
  Layers,
  Lightbulb,
  Minus,
  Plus,
  Sparkles,
  Swords,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import neutralStudyHeroImg from '../assets/images/neutral_study_hero_1797432347447.jpg';
import { MobileSubheaderConfig } from '../components/Layout';
import { useIsCompactScreen } from '../hooks/useIsCompactScreen';
import {
  PageId,
  StudyIntelligence,
  StudySession,
  StudySuggestion,
  SubjectStats,
} from '../types/study';
import { formatDisplayDate, formatDuration, formatHoursDecimal, parseLocalDate } from '../utils/date';
import { normalizeSubjectKey } from '../utils/analytics';

const SUBJECT_CHART_COLORS = ['#4F46E5', '#0F766E', '#2563EB', '#6366F1', '#14B8A6', '#B45309'];

const SUBJECT_SHORT_ALIASES: Record<string, string> = {
  mathematics: 'Maths',
  math: 'Maths',
  maths: 'Maths',
  physics: 'Physics',
  chemistry: 'Chem',
  history: 'History',
  'computer science': 'Comp Sci',
  'comp sci': 'Comp Sci',
  cs: 'Comp Sci',
  literature: 'Lit',
  'english literature': 'Eng Lit',
  biology: 'Bio',
  economics: 'Econ',
  geography: 'Geog',
  psychology: 'Psych',
  philosophy: 'Phil',
  statistics: 'Stats',
  calculus: 'Calc',
  algebra: 'Alg',
  geometry: 'Geom',
  english: 'Eng',
  spanish: 'Span',
  french: 'French',
  german: 'German',
  accounting: 'Acct',
  business: 'Biz',
  'business studies': 'Biz Stud',
  sociology: 'Soc',
  'political science': 'Pol Sci',
  'environmental science': 'Env Sci',
  'data structures': 'DSA',
  algorithms: 'Algo',
  'operating systems': 'OS',
  databases: 'DB',
  'database systems': 'DB Sys',
  'linear algebra': 'Lin Alg',
  'organic chemistry': 'Org Chm',
  'inorganic chemistry': 'Inorg Ch',
  'physical chemistry': 'Phys Chm',
  'software engineering': 'SWE',
  'machine learning': 'ML',
  'artificial intelligence': 'AI',
};

const WORD_SHORT_ALIASES: Record<string, string> = {
  mathematics: 'Math',
  science: 'Sci',
  computer: 'Comp',
  engineering: 'Eng',
  chemistry: 'Chem',
  physics: 'Phys',
  biology: 'Bio',
  history: 'Hist',
  literature: 'Lit',
  economics: 'Econ',
  psychology: 'Psych',
  philosophy: 'Phil',
  statistics: 'Stat',
  programming: 'Prog',
  networks: 'Net',
  systems: 'Sys',
  management: 'Mgmt',
  studies: 'Stud',
  introduction: 'Intro',
  advanced: 'Adv',
  modern: 'Mod',
  organic: 'Org',
  applied: 'App',
  linear: 'Lin',
  calculus: 'Calc',
};

function shortenSingleSubject(subject: string): string {
  const cleaned = subject.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  const lower = cleaned.toLowerCase();
  if (SUBJECT_SHORT_ALIASES[lower]) {
    return SUBJECT_SHORT_ALIASES[lower];
  }

  for (const [key, alias] of Object.entries(SUBJECT_SHORT_ALIASES)) {
    if (lower.startsWith(`${key} `)) {
      const suffix = cleaned.slice(key.length).trim();
      const candidate = `${alias} ${suffix}`;
      if (candidate.length <= 10) return candidate;
    }
  }

  if (cleaned.length <= 9) return cleaned;

  const words = cleaned.split(' ');
  if (words.length >= 2) {
    const firstLower = words[0].toLowerCase();
    const firstShort =
      WORD_SHORT_ALIASES[firstLower] ??
      (words[0].length > 4 ? words[0].slice(0, 4) : words[0]);

    const secondWord = words[1];
    const secondLower = secondWord.toLowerCase();
    const secondShort =
      WORD_SHORT_ALIASES[secondLower] ??
      (/^\d+$|^[ivx]+$/i.test(secondWord)
        ? secondWord
        : secondWord.length > 4
          ? secondWord.slice(0, 3)
          : secondWord);

    const combined = `${firstShort} ${secondShort}`;
    return combined.length <= 10 ? combined : combined.slice(0, 10).trim();
  }

  return `${cleaned.slice(0, 7)}…`;
}

/**
 * Display-only mobile chart label builder: keeps subject labels horizontal,
 * readable, and collision-free without altering actual stored subject names.
 */
function buildMobileSubjectLabelMap(subjects: string[]): Map<string, string> {
  const labelMap = new Map<string, string>();
  const used = new Map<string, number>();

  for (const rawSubject of subjects) {
    const base = shortenSingleSubject(rawSubject) || rawSubject;
    const key = base.toLowerCase();

    if (!used.has(key)) {
      used.set(key, 1);
      labelMap.set(rawSubject, base);
      continue;
    }

    const words = rawSubject.trim().split(/\s+/);
    let candidate = base;
    if (words.length >= 2) {
      const lastToken = words[words.length - 1];
      const suffix = /^\d+$|^[ivx]+$/i.test(lastToken)
        ? lastToken
        : lastToken.slice(0, 3);
      const prefix = words[0].slice(0, 4);
      candidate = `${prefix} ${suffix}`.slice(0, 10).trim();
    }

    if (used.has(candidate.toLowerCase())) {
      const count = (used.get(key) ?? 1) + 1;
      used.set(key, count);
      const trimmed = base.replace(/…$/, '').slice(0, 7).trim();
      candidate = `${trimmed} ${count}`;
    } else {
      used.set(candidate.toLowerCase(), 1);
    }

    labelMap.set(rawSubject, candidate);
  }

  return labelMap;
}

interface AnalysisPageProps {
  sessions: StudySession[];
  subjectStats: SubjectStats[];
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
  studyIntelligence: StudyIntelligence;
  suggestions: StudySuggestion[];
  onOpenAddSession: (subject?: string) => void;
  onNavigate: (page: PageId) => void;
  onLoadDemoData: () => void;
  onMobileSubheaderChange?: (config: MobileSubheaderConfig | null) => void;
}

type MobileAnalysisView =
  | 'overview'
  | 'graphs'
  | 'graph-detail'
  | 'recommendations'
  | 'confidence'
  | 'priority';

type MobileGraphId = 'subject-time' | 'habit-trend' | 'confidence';

export function AnalysisPage({
  sessions,
  subjectStats,
  weeklyMetrics,
  studyIntelligence,
  suggestions,
  onOpenAddSession,
  onNavigate,
  onLoadDemoData,
  onMobileSubheaderChange,
}: AnalysisPageProps) {
  const isCompact = useIsCompactScreen();
  const [chartRange, setChartRange] = useState<'week' | 'all'>('week');
  const [sortBy, setSortBy] = useState<'priority' | 'time'>('priority');
  const [mobileView, setMobileView] = useState<MobileAnalysisView>('overview');
  const [selectedGraph, setSelectedGraph] = useState<MobileGraphId>('subject-time');
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const [showDeepDetails, setShowDeepDetails] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const historyDepthRef = useRef(0);
  const ignoreNextPopRef = useRef(false);

  const openMobileView = useCallback(
    (nextView: MobileAnalysisView, graphId?: MobileGraphId) => {
      if (graphId) {
        setSelectedGraph(graphId);
      }
      setMobileView(nextView);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
        if (window.history && typeof window.history.pushState === 'function') {
          try {
            window.history.pushState(
              {
                studySprintAnalysisView: nextView,
                studySprintGraph: graphId ?? selectedGraph,
              },
              ''
            );
            historyDepthRef.current += 1;
          } catch {
            // Ignore history push errors in restricted contexts
          }
        }
      }
    },
    [selectedGraph]
  );

  const handleMobileBack = useCallback(() => {
    const parentView: MobileAnalysisView =
      mobileView === 'graph-detail' ? 'graphs' : 'overview';
    setMobileView(parentView);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (
        historyDepthRef.current > 0 &&
        window.history &&
        typeof window.history.back === 'function'
      ) {
        try {
          historyDepthRef.current -= 1;
          ignoreNextPopRef.current = true;
          window.history.back();
          window.setTimeout(() => {
            ignoreNextPopRef.current = false;
          }, 80);
        } catch {
          ignoreNextPopRef.current = false;
        }
      }
    }
  }, [mobileView]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = (event: PopStateEvent) => {
      if (ignoreNextPopRef.current) {
        ignoreNextPopRef.current = false;
        return;
      }
      const state = event.state as {
        studySprintAnalysisView?: MobileAnalysisView;
        studySprintGraph?: MobileGraphId;
      } | null;
      if (state?.studySprintAnalysisView) {
        setMobileView(state.studySprintAnalysisView);
        if (state.studySprintGraph) {
          setSelectedGraph(state.studySprintGraph);
        }
        historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);
      } else {
        setMobileView('overview');
        historyDepthRef.current = 0;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!isCompact && mobileView !== 'overview') {
      setMobileView('overview');
      historyDepthRef.current = 0;
    }
  }, [isCompact, mobileView]);

  useEffect(() => {
    if (!onMobileSubheaderChange) return;
    if (!isCompact || mobileView === 'overview' || sessions.length === 0 || subjectStats.length === 0) {
      onMobileSubheaderChange(null);
      return;
    }

    const title =
      mobileView === 'graphs'
        ? 'Progress & Graphs'
        : mobileView === 'recommendations'
          ? 'Actionable Recommendations'
          : mobileView === 'confidence'
            ? 'Subject Confidence'
            : mobileView === 'priority'
              ? 'Revision Priority'
              : selectedGraph === 'subject-time'
                ? 'Study Time by Subject'
                : selectedGraph === 'habit-trend'
                  ? '7-Day Study Habit Trend'
                  : 'Average Confidence';

    onMobileSubheaderChange({
      title,
      backLabel:
        mobileView === 'graph-detail'
          ? 'Back to Progress & Graphs'
          : 'Back to Study Analysis',
      onBack: handleMobileBack,
    });
  }, [
    isCompact,
    mobileView,
    selectedGraph,
    sessions.length,
    subjectStats.length,
    handleMobileBack,
    onMobileSubheaderChange,
  ]);

  useEffect(() => {
    return () => {
      onMobileSubheaderChange?.(null);
    };
  }, [onMobileSubheaderChange]);

  const toggleSubjectExpanded = (subjectKey: string) => {
    setExpandedSubjects((prev) => ({
      ...prev,
      [subjectKey]: !prev[subjectKey],
    }));
  };

  const subjectChartData = useMemo(() => {
    return subjectStats
      .map((stat) => {
        const minutes = chartRange === 'week' ? stat.weeklyMinutes : stat.totalMinutes;
        return {
          subject: stat.subject,
          hours: Number((minutes / 60).toFixed(2)),
          minutes,
          confidence: stat.averageConfidence,
        };
      })
      .filter((item) => item.minutes > 0 || chartRange === 'all');
  }, [subjectStats, chartRange]);

  const confidenceChartData = useMemo(() => {
    return subjectStats.map((s) => ({
      subject: s.subject,
      confidence: s.averageConfidence,
      hours: Number((s.totalMinutes / 60).toFixed(1)),
    }));
  }, [subjectStats]);

  const formatSubjectTick = (value: string, count: number) => {
    if (!isCompact) return value.length > 14 ? `${value.slice(0, 13)}…` : value;
    const limit = count > 3 ? 11 : 12;
    return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
  };

  // Top weekly subject highlight for data-backed insight strip
  const topWeeklySubject = useMemo(() => {
    const withWeekly = subjectStats.filter((s) => s.weeklyMinutes > 0);
    if (withWeekly.length === 0) return null;
    return [...withWeekly].sort((a, b) => b.weeklyMinutes - a.weeklyMinutes)[0];
  }, [subjectStats]);

  // Subject requiring attention from transparent priority list (high or lowest confidence)
  const attentionSubject = useMemo(() => {
    if (studyIntelligence.priorities.length === 0) return null;
    return studyIntelligence.priorities[0];
  }, [studyIntelligence.priorities]);

  const priorityMap = useMemo(
    () => new Map(studyIntelligence.priorities.map((p) => [normalizeSubjectKey(p.subject), p])),
    [studyIntelligence.priorities]
  );
  const progressMap = useMemo(
    () =>
      new Map(
        studyIntelligence.confidenceProgress.map((c) => [normalizeSubjectKey(c.subject), c])
      ),
    [studyIntelligence.confidenceProgress]
  );

  const orderedStats = useMemo(() => {
    if (sortBy === 'time') return subjectStats;
    return [...subjectStats].sort((a, b) => {
      const pA = priorityMap.get(normalizeSubjectKey(a.subject));
      const pB = priorityMap.get(normalizeSubjectKey(b.subject));
      const rank = (lvl?: string) => (lvl === 'high' ? 0 : lvl === 'medium' ? 1 : 2);
      const diff = rank(pA?.level) - rank(pB?.level);
      if (diff !== 0) return diff;
      return (pA?.averageConfidence ?? 0) - (pB?.averageConfidence ?? 0);
    });
  }, [subjectStats, sortBy, priorityMap]);

  // Deduplicated per-subject manual vs completed timer counts (matches computeSubjectStats strictly)
  const subjectSourceCounts = useMemo(() => {
    const counts = new Map<string, { manual: number; timer: number }>();
    const seenIds = new Set<string>();

    for (const s of sessions) {
      if (!s || typeof s.id !== 'string' || seenIds.has(s.id)) continue;
      if (typeof s.subject !== 'string' || s.subject.trim().length === 0) continue;
      if (typeof s.date !== 'string' || parseLocalDate(s.date) === null) continue;
      if (typeof s.durationMinutes !== 'number' || !Number.isFinite(s.durationMinutes) || s.durationMinutes <= 0) continue;
      if (typeof s.confidence !== 'number' || !Number.isFinite(s.confidence) || s.confidence < 1 || s.confidence > 5) continue;

      seenIds.add(s.id);
      const key = normalizeSubjectKey(s.subject);
      if (!key) continue;
      const entry = counts.get(key) ?? { manual: 0, timer: 0 };
      if (s.source === 'timer') {
        entry.timer += 1;
      } else {
        entry.manual += 1;
      }
      counts.set(key, entry);
    }

    return counts;
  }, [sessions]);

  const renderStudyTimeChartCard = (isMobileFocused = false) => (
    <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 min-w-0 overflow-hidden flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
              Study Time by Subject
            </h2>
            <p className="text-[11px] sm:text-xs text-[#64748B]">
              {chartRange === 'week' ? 'Last 7 calendar days' : 'All recorded sessions'} ·{' '}
              {subjectChartData.length} {subjectChartData.length === 1 ? 'subject' : 'subjects'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#F5F7FC] border border-[#E8ECF5] rounded-xl">
          <button
            type="button"
            onClick={() => setChartRange('week')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all duration-150 min-h-[34px] ${
              chartRange === 'week'
                ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => setChartRange('all')}
            className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-all duration-150 min-h-[34px] ${
              chartRange === 'all'
                ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {subjectChartData.length === 0 ? (
        <div className="h-52 flex flex-col items-center justify-center text-center px-4">
          <p className="text-xs sm:text-sm font-medium text-[#64748B]">
            No sessions recorded in the last 7 days.
          </p>
          <button
            type="button"
            onClick={() => setChartRange('all')}
            className="mt-2 text-xs font-semibold text-[#4F46E5] hover:underline min-h-[36px]"
          >
            Switch to All Time
          </button>
        </div>
      ) : (
        <div className={`${isMobileFocused ? 'h-64' : 'h-56'} w-full min-w-0 overflow-hidden`}>
          <ResponsiveContainer key={isMobileFocused ? 'mobile-subj-time' : 'desktop-subj-time'} width="100%" height="100%">
            <BarChart
              data={subjectChartData}
              margin={
                isCompact
                  ? { top: 8, right: 6, left: -14, bottom: subjectChartData.length > 3 ? 16 : 4 }
                  : { top: 8, right: 10, left: -6, bottom: 4 }
              }
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" vertical={false} />
              <XAxis
                dataKey="subject"
                interval={0}
                angle={isCompact && subjectChartData.length > 3 ? -26 : 0}
                textAnchor={isCompact && subjectChartData.length > 3 ? 'end' : 'middle'}
                height={isCompact && subjectChartData.length > 3 ? 52 : 30}
                tickFormatter={(val: string) =>
                  formatSubjectTick(val, subjectChartData.length)
                }
                tick={{
                  fontSize: isCompact ? 10 : 12,
                  fill: '#64748B',
                  fontWeight: 500,
                }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                width={isCompact ? 36 : 42}
                tick={{ fontSize: isCompact ? 11 : 12, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) => `${val}h`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                formatter={(
                  value: unknown,
                  _name: unknown,
                  props: { payload?: { minutes?: number } }
                ) => {
                  const mins = props?.payload?.minutes ?? 0;
                  return [`${value} hrs (${formatDuration(mins)})`, 'Study Time'];
                }}
                labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
                itemStyle={{ color: '#4F46E5', fontWeight: 600 }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E8ECF5',
                  boxShadow: '0 8px 24px rgba(23, 37, 84, 0.09)',
                  fontSize: '12px',
                  padding: '10px 12px',
                  backgroundColor: '#FFFFFF',
                }}
              />
              <Bar dataKey="hours" radius={[8, 8, 0, 0]} maxBarSize={42}>
                {subjectChartData.map((_, idx) => (
                  <Cell
                    key={`analysis-subj-${idx}`}
                    fill={SUBJECT_CHART_COLORS[idx % SUBJECT_CHART_COLORS.length]}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );

  const renderHabitTrendChartCard = (isMobileFocused = false) => (
    <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 min-w-0 overflow-hidden flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
              7-Day Study Habit Trend
            </h2>
            <p className="text-[11px] sm:text-xs text-[#64748B]">
              Daily study time across the rolling 7-day window
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 text-xs font-medium text-[#172033]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#4F46E5]" aria-hidden="true" />
            Today
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" aria-hidden="true" />
            Prior 6 days
          </span>
        </div>
      </div>

      <div className={`${isMobileFocused ? 'h-64' : 'h-52 sm:h-56'} w-full min-w-0 overflow-hidden`}>
        <ResponsiveContainer key={isMobileFocused ? 'mobile-habit' : 'desktop-habit'} width="100%" height="100%">
          <BarChart
            data={weeklyMetrics.dailyBreakdown}
            margin={
              isCompact
                ? { top: 8, right: 6, left: -16, bottom: 4 }
                : { top: 8, right: 10, left: -6, bottom: 4 }
            }
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" vertical={false} />
            <XAxis
              dataKey="label"
              interval={0}
              tick={{
                fontSize: isCompact ? 10 : 12,
                fill: '#64748B',
                fontWeight: 500,
              }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              width={isCompact ? 36 : 42}
              tick={{ fontSize: isCompact ? 11 : 12, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(val: number) => `${val}h`}
            />
            <Tooltip
              cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
              labelFormatter={(
                label: unknown,
                payload: ReadonlyArray<{ payload?: { date?: string } }>
              ) => {
                const dateStr = payload?.[0]?.payload?.date;
                return dateStr
                  ? `${String(label)} · ${formatDisplayDate(dateStr)}`
                  : String(label);
              }}
              formatter={(
                value: unknown,
                _name: unknown,
                props: { payload?: { minutes?: number } }
              ) => {
                const mins = props?.payload?.minutes ?? 0;
                return [`${value} hrs (${formatDuration(mins)})`, 'Study Time'];
              }}
              labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
              itemStyle={{ color: '#0F766E', fontWeight: 600 }}
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #E8ECF5',
                boxShadow: '0 8px 24px rgba(23, 37, 84, 0.09)',
                fontSize: '12px',
                padding: '10px 12px',
                backgroundColor: '#FFFFFF',
              }}
            />
            <Bar dataKey="hours" radius={[8, 8, 0, 0]} maxBarSize={38}>
              {weeklyMetrics.dailyBreakdown.map((_, idx) => (
                <Cell
                  key={`analysis-day-${idx}`}
                  fill={
                    idx === weeklyMetrics.dailyBreakdown.length - 1
                      ? '#4F46E5'
                      : '#0F766E'
                  }
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderConfidenceChartCard = (isMobileFocused = false) => (
    <div
      className={`${
        isMobileFocused ? '' : 'lg:col-span-5'
      } bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 min-w-0 overflow-hidden flex flex-col justify-between`}
    >
      <div className="flex items-center gap-2.5 mb-3">
        <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
          <Award className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
            Average Confidence by Subject
          </h2>
          <p className="text-[11px] sm:text-xs text-[#64748B]">
            Scale from 1 (needs review) to 5 (mastered)
          </p>
        </div>
      </div>

      <div className={`${isMobileFocused ? 'h-64' : 'h-56'} w-full min-w-0 overflow-hidden`}>
        <ResponsiveContainer key={isMobileFocused ? 'mobile-conf' : 'desktop-conf'} width="100%" height="100%">
          <BarChart
            data={confidenceChartData}
            margin={
              isCompact
                ? { top: 8, right: 6, left: -16, bottom: confidenceChartData.length > 3 ? 16 : 4 }
                : { top: 8, right: 12, left: -8, bottom: 4 }
            }
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" vertical={false} />
            <XAxis
              dataKey="subject"
              interval={0}
              angle={isCompact && confidenceChartData.length > 3 ? -26 : 0}
              textAnchor={isCompact && confidenceChartData.length > 3 ? 'end' : 'middle'}
              height={isCompact && confidenceChartData.length > 3 ? 52 : 30}
              tickFormatter={(val: string) =>
                formatSubjectTick(val, confidenceChartData.length)
              }
              tick={{
                fontSize: isCompact ? 10 : 12,
                fill: '#64748B',
                fontWeight: 500,
              }}
              axisLine={{ stroke: '#CBD5E1' }}
              tickLine={false}
            />
            <YAxis
              width={isCompact ? 34 : 40}
              domain={[0, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tick={{ fontSize: isCompact ? 11 : 12, fill: '#64748B' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
              formatter={(
                value: unknown,
                _name: unknown,
                props: { payload?: { hours?: number } }
              ) => {
                const hrs = props?.payload?.hours ?? 0;
                return [`${value} / 5 (${hrs}h logged)`, 'Avg Confidence'];
              }}
              labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
              itemStyle={{ color: '#4F46E5', fontWeight: 600 }}
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #E8ECF5',
                boxShadow: '0 8px 24px rgba(23, 37, 84, 0.09)',
                fontSize: '12px',
                padding: '10px 12px',
                backgroundColor: '#FFFFFF',
              }}
            />
            <Bar dataKey="confidence" radius={[8, 8, 0, 0]} maxBarSize={40}>
              {confidenceChartData.map((_, idx) => (
                <Cell
                  key={`conf-cell-${idx}`}
                  fill={SUBJECT_CHART_COLORS[idx % SUBJECT_CHART_COLORS.length]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderDeepAnalysisSummaryBox = (includeColSpan = true) => (
    <div
      className={`${
        includeColSpan ? 'lg:col-span-7' : ''
      } bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 flex flex-col justify-between gap-4 min-w-0`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
            <BrainCircuit className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
              Study Deep Analysis
            </h2>
            <p className="text-[11px] sm:text-xs text-[#64748B]">
              Calculated directly from your {sessions.length} saved{' '}
              {sessions.length === 1 ? 'session' : 'sessions'}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
        {/* 1. Most Studied Subject */}
        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#64748B] leading-snug">
            Most Studied Subject
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {studyIntelligence.highestStudyTime
              ? studyIntelligence.highestStudyTime.subjects.join(' & ')
              : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#4F46E5] break-words">
            {studyIntelligence.highestStudyTime
              ? `${formatDuration(studyIntelligence.highestStudyTime.totalMinutes)} total`
              : 'No data'}
          </div>
        </div>

        {/* 2. Least Studied Subject (by time, distinct from confidence) */}
        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#64748B] leading-snug">
            Least Studied (by Time)
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {studyIntelligence.leastStudiedByTime
              ? studyIntelligence.leastStudiedByTime.subjects.join(' & ')
              : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B] break-words">
            {studyIntelligence.leastStudiedByTime
              ? `${formatDuration(studyIntelligence.leastStudiedByTime.totalMinutes)} logged`
              : 'No data'}
          </div>
        </div>

        {/* 3. Average Daily Study Time (7d) */}
        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#64748B] leading-snug">
            Avg Daily Time (7d)
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold font-mono tabular-nums text-[#172033] break-words">
            {formatDuration(studyIntelligence.averageDailyMinutesLast7)} / day
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#0F766E] break-words">
            {formatHoursDecimal(weeklyMetrics.weeklyMinutes)}h across 7 days
          </div>
        </div>

        {/* 4. Subject Requiring Attention */}
        <div className="min-w-0 rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/75 p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#B45309] leading-snug">
            Needs Attention
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {attentionSubject ? attentionSubject.subject : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#92400E] break-words">
            {attentionSubject
              ? `${attentionSubject.averageConfidence.toFixed(1)}/5 conf · ${attentionSubject.daysSinceLastStudied}d ago`
              : 'No data'}
          </div>
        </div>

        {/* 5. Best Study Day (7d) */}
        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#64748B] leading-snug">
            Best Study Day (7d)
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold text-[#172033] break-words">
            {studyIntelligence.bestStudyDayLast7
              ? `${studyIntelligence.bestStudyDayLast7.label} · ${formatDisplayDate(
                  studyIntelligence.bestStudyDayLast7.date
                )}`
              : 'No sessions in 7d'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#2563EB] break-words">
            {studyIntelligence.bestStudyDayLast7
              ? formatDuration(studyIntelligence.bestStudyDayLast7.minutes)
              : '0m logged this week'}
          </div>
        </div>

        {/* 6. Study Consistency */}
        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 sm:p-3">
          <div className="text-[11px] font-semibold text-[#64748B] leading-snug">
            Study Consistency (7d)
          </div>
          <div className="mt-1 text-xs sm:text-sm font-bold font-mono tabular-nums text-[#172033] break-words">
            {studyIntelligence.consistencyLast7Days.percent}% (
            {studyIntelligence.consistencyLast7Days.activeDays}/7 days)
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B] break-words">
            Overall confidence:{' '}
            {studyIntelligence.overallAverageConfidence !== null
              ? `${studyIntelligence.overallAverageConfidence.toFixed(1)}/5`
              : '—'}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 pt-2.5 border-t border-[#E8ECF5] text-[11px] text-[#64748B] leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[#4F46E5] shrink-0 mt-0.5" />
        <span>
          <strong className="text-[#172033]">How metrics work:</strong> Least Studied tracks lowest total minutes, while Weakest / Attention evaluates lowest average confidence (1–5) and days since your last review.
        </span>
      </div>
    </div>
  );

  const renderRecommendationsSection = () => (
    <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
              Actionable Recommendations
            </h2>
            <p className="text-[11px] sm:text-xs text-[#64748B]">
              Personalized next steps derived from your confidence scores, recency, and weekly pace
            </p>
          </div>
        </div>
        {topWeeklySubject ? (
          <span className="text-xs font-mono tabular-nums text-[#64748B] break-words">
            Top this week: <strong className="text-[#172033]">{topWeeklySubject.subject}</strong> (
            {formatHoursDecimal(topWeeklySubject.weeklyMinutes)}h)
          </span>
        ) : null}
      </div>

      {suggestions.length === 0 ? (
        <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-4 text-xs sm:text-sm text-[#64748B]">
          Keep logging sessions across your subjects to generate personalized pacing and confidence guidance.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {suggestions.map((sug) => {
            const handleAction = () => {
              if (sug.targetSubject) {
                onOpenAddSession(sug.targetSubject);
              } else if (sug.actionPage) {
                onNavigate(sug.actionPage);
              } else {
                onOpenAddSession();
              }
            };
            return (
              <div
                key={sug.id}
                className={`min-w-0 rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                  sug.priority === 'high'
                    ? 'bg-[#FFFBEB]/75 border-[#FDE68A]'
                    : sug.priority === 'medium'
                      ? 'bg-[#EEF2FF]/65 border-[#C7D2FE]'
                      : 'bg-[#F0FDFA]/75 border-[#99F6E4]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-semibold text-[#172033] leading-snug break-words [overflow-wrap:anywhere]">
                    {sug.title}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#64748B] leading-relaxed break-words">
                    {sug.detail}
                  </p>
                  {sug.reason ? (
                    <p className="mt-2 text-[11px] font-mono text-[#64748B] leading-snug break-words [overflow-wrap:anywhere]">
                      Basis: {sug.reason}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#172554]/8">
                  <button
                    type="button"
                    onClick={handleAction}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] bg-white border border-[#C7D2FE] hover:bg-[#EEF2FF] rounded-lg transition-colors min-h-[38px]"
                  >
                    {sug.actionLabel ?? 'Take Action'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('timer')}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] hover:text-[#172033] min-h-[36px]"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Focus Timer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );

  const renderSortToggle = () => (
    <div className="flex items-center gap-1 p-1 bg-[#F5F7FC] border border-[#E8ECF5] rounded-xl">
      <button
        type="button"
        onClick={() => setSortBy('priority')}
        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 min-h-[34px] ${
          sortBy === 'priority'
            ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
            : 'text-[#64748B] hover:text-[#172033]'
        }`}
      >
        By Priority
      </button>
      <button
        type="button"
        onClick={() => setSortBy('time')}
        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 min-h-[34px] ${
          sortBy === 'time'
            ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
            : 'text-[#64748B] hover:text-[#172033]'
        }`}
      >
        By Study Time
      </button>
    </div>
  );

  const totalLoggedMinutes = useMemo(
    () => subjectStats.reduce((sum, s) => sum + s.totalMinutes, 0),
    [subjectStats]
  );

  const confidenceBuckets = useMemo(() => {
    const strong = subjectStats.filter((s) => s.averageConfidence >= 4).length;
    const needsWork = subjectStats.filter((s) => s.averageConfidence < 3).length;
    return { strong, needsWork };
  }, [subjectStats]);

  const mobileStudyTimeLabelMap = useMemo(
    () => buildMobileSubjectLabelMap(subjectChartData.map((d) => d.subject)),
    [subjectChartData]
  );

  const mobileStudyTimeChartData = useMemo(
    () =>
      subjectChartData.map((item) => ({
        ...item,
        fullSubject: item.subject,
        shortLabel: mobileStudyTimeLabelMap.get(item.subject) ?? item.subject,
      })),
    [subjectChartData, mobileStudyTimeLabelMap]
  );

  const mobileConfidenceLabelMap = useMemo(
    () => buildMobileSubjectLabelMap(confidenceChartData.map((d) => d.subject)),
    [confidenceChartData]
  );

  const mobileConfidenceChartData = useMemo(
    () =>
      confidenceChartData.map((item) => ({
        ...item,
        fullSubject: item.subject,
        shortLabel: mobileConfidenceLabelMap.get(item.subject) ?? item.subject,
      })),
    [confidenceChartData, mobileConfidenceLabelMap]
  );

  const renderMobileStudyTimeChartCard = () => {
    const chartHeight = Math.max(210, mobileStudyTimeChartData.length * 44 + 28);
    const totalRangeMinutes = mobileStudyTimeChartData.reduce((sum, d) => sum + d.minutes, 0);

    return (
      <div className="bg-gradient-to-b from-[#F7F9FF]/80 via-white to-white border border-[#DCE4FA] rounded-[20px] shadow-[0_4px_14px_rgba(79,70,229,0.06)] p-4 min-w-0 overflow-hidden space-y-3.5">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white border border-[#C7D2FE]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(79,70,229,0.08)]">
                <img
                  src="/assets/aistudio/image_2cd2ee43.png"
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain rounded-lg"
                />
              </span>
              <div className="min-w-0">
                <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#172033]">
                  Study Time by Subject
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  {chartRange === 'week' ? 'Last 7 days' : 'All recorded sessions'} ·{' '}
                  {formatDuration(totalRangeMinutes)} total
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F5F7FC] border border-[#E8ECF5] rounded-xl">
            <button
              type="button"
              onClick={() => setChartRange('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 min-h-[36px] ${
                chartRange === 'week'
                  ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => setChartRange('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 min-h-[36px] ${
                chartRange === 'all'
                  ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              All Time
            </button>
          </div>
        </div>

        {mobileStudyTimeChartData.length === 0 ? (
          <div className="h-48 flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5]">
            <p className="text-xs font-medium text-[#64748B]">
              No sessions recorded in the last 7 days.
            </p>
            <button
              type="button"
              onClick={() => setChartRange('all')}
              className="mt-2 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] rounded-lg min-h-[36px]"
            >
              Switch to All Time
            </button>
          </div>
        ) : (
          <>
            <div style={{ height: `${chartHeight}px` }} className="w-full min-w-0 overflow-hidden">
              <ResponsiveContainer key="mobile-subj-time-horizontal" width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={mobileStudyTimeChartData}
                  margin={{ top: 4, right: 14, left: 2, bottom: 2 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748B', fontWeight: 500 }}
                    axisLine={{ stroke: '#CBD5E1' }}
                    tickLine={false}
                    tickFormatter={(val: number) => `${val}h`}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortLabel"
                    width={76}
                    interval={0}
                    tick={{ fontSize: 11.5, fill: '#172033', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                    labelFormatter={(_label: unknown, payload: ReadonlyArray<{ payload?: { fullSubject?: string } }>) =>
                      payload?.[0]?.payload?.fullSubject ?? String(_label)
                    }
                    formatter={(
                      value: unknown,
                      _name: unknown,
                      props: { payload?: { minutes?: number } }
                    ) => {
                      const mins = props?.payload?.minutes ?? 0;
                      return [`${value} hrs (${formatDuration(mins)})`, 'Study Time'];
                    }}
                    labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
                    itemStyle={{ color: '#4F46E5', fontWeight: 600 }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E8ECF5',
                      boxShadow: '0 8px 24px rgba(23, 37, 84, 0.1)',
                      fontSize: '12px',
                      padding: '10px 12px',
                      backgroundColor: '#FFFFFF',
                    }}
                  />
                  <Bar
                    dataKey="hours"
                    radius={[0, 8, 8, 0]}
                    barSize={20}
                    background={{ fill: '#F1F5F9', radius: 8 }}
                  >
                    {mobileStudyTimeChartData.map((_, idx) => (
                      <Cell
                        key={`mobile-subj-bar-${idx}`}
                        fill={SUBJECT_CHART_COLORS[idx % SUBJECT_CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Full original subject names + exact durations legend */}
            <div className="pt-3 border-t border-[#E8ECF5] space-y-2">
              <div className="text-[11px] font-semibold text-[#64748B]">
                Subject Breakdown (Full Names)
              </div>
              <div className="space-y-1.5">
                {mobileStudyTimeChartData.map((item, idx) => {
                  const color = SUBJECT_CHART_COLORS[idx % SUBJECT_CHART_COLORS.length];
                  const isShortened = item.shortLabel !== item.fullSubject;
                  return (
                    <div
                      key={`legend-time-${item.fullSubject}`}
                      className="flex items-center justify-between gap-2 text-xs py-1 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: color }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-[#172033] break-words [overflow-wrap:anywhere]">
                          {item.fullSubject}
                        </span>
                        {isShortened ? (
                          <span className="text-[10.5px] font-mono text-[#64748B] shrink-0">
                            ({item.shortLabel})
                          </span>
                        ) : null}
                      </div>
                      <span className="font-mono font-bold tabular-nums text-[#172033] shrink-0">
                        {formatDuration(item.minutes)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderMobileHabitTrendChartCard = () => {
    const todayEntry = weeklyMetrics.dailyBreakdown[weeklyMetrics.dailyBreakdown.length - 1];
    return (
      <div className="bg-gradient-to-b from-[#FFF8F9]/80 via-white to-[#F0FDFA]/30 border border-[#FCE7F3] rounded-[20px] shadow-[0_4px_14px_rgba(23,37,84,0.06)] p-4 min-w-0 overflow-hidden space-y-3.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-white border border-[#FBCFE8]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(23,37,84,0.06)]">
              <img
                src="/assets/aistudio/image_79877779.png"
                alt=""
                aria-hidden="true"
                className="w-full h-full object-contain rounded-lg"
              />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#172033]">
                7-Day Study Habit Trend
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Daily study hours across the last 7 days
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-[#172033] px-0.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#4F46E5]" aria-hidden="true" />
            Today ({todayEntry?.label ?? 'Today'})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" aria-hidden="true" />
            Prior 6 days
          </span>
        </div>

        <div className="h-56 w-full min-w-0 overflow-hidden">
          <ResponsiveContainer key="mobile-habit-horizontal-days" width="100%" height="100%">
            <BarChart
              data={weeklyMetrics.dailyBreakdown}
              margin={{ top: 8, right: 6, left: -16, bottom: 2 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" vertical={false} />
              <XAxis
                dataKey="label"
                interval={0}
                angle={0}
                tick={{ fontSize: 11, fill: '#172033', fontWeight: 500 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                width={38}
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val: number) => `${val}h`}
              />
              <Tooltip
                cursor={{ fill: 'rgba(15, 118, 110, 0.06)' }}
                labelFormatter={(
                  label: unknown,
                  payload: ReadonlyArray<{ payload?: { date?: string } }>
                ) => {
                  const dateStr = payload?.[0]?.payload?.date;
                  return dateStr
                    ? `${String(label)} · ${formatDisplayDate(dateStr)}`
                    : String(label);
                }}
                formatter={(
                  value: unknown,
                  _name: unknown,
                  props: { payload?: { minutes?: number } }
                ) => {
                  const mins = props?.payload?.minutes ?? 0;
                  return [`${value} hrs (${formatDuration(mins)})`, 'Study Time'];
                }}
                labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
                itemStyle={{ color: '#4F46E5', fontWeight: 600 }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E8ECF5',
                  boxShadow: '0 8px 24px rgba(23, 37, 84, 0.1)',
                  fontSize: '12px',
                  padding: '10px 12px',
                  backgroundColor: '#FFFFFF',
                }}
              />
              <Bar dataKey="hours" radius={[8, 8, 0, 0]} maxBarSize={32}>
                {weeklyMetrics.dailyBreakdown.map((_, idx) => (
                  <Cell
                    key={`mobile-habit-day-${idx}`}
                    fill={
                      idx === weeklyMetrics.dailyBreakdown.length - 1
                        ? '#4F46E5'
                        : '#0F766E'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E8ECF5]">
          <div className="rounded-xl bg-[#EEF2FF]/70 border border-[#C7D2FE]/80 p-2.5">
            <div className="text-[11px] font-medium text-[#4F46E5]">Today</div>
            <div className="text-sm font-bold font-mono tabular-nums text-[#172033]">
              {formatDuration(todayEntry?.minutes ?? 0)}
            </div>
          </div>
          <div className="rounded-xl bg-[#F0FDFA]/80 border border-[#99F6E4]/80 p-2.5">
            <div className="text-[11px] font-medium text-[#0F766E]">7-Day Total</div>
            <div className="text-sm font-bold font-mono tabular-nums text-[#172033]">
              {formatHoursDecimal(weeklyMetrics.weeklyMinutes)}h · {weeklyMetrics.activeStudyDays}/7d
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderMobileConfidenceChartCard = () => {
    const chartHeight = Math.max(210, mobileConfidenceChartData.length * 44 + 28);
    const getConfidenceColor = (score: number) =>
      score >= 4 ? '#0F766E' : score >= 3 ? '#4F46E5' : '#D97706';

    return (
      <div className="bg-gradient-to-b from-[#F5FAFF]/85 via-white to-[#FFFDF4]/35 border border-[#BAE6FD]/85 rounded-[20px] shadow-[0_4px_14px_rgba(37,99,235,0.06)] p-4 min-w-0 overflow-hidden space-y-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-white border border-[#BAE6FD]/85 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(37,99,235,0.08)]">
            <img
              src="/assets/aistudio/image_d5dfac5e.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-full"
            />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#172033]">
              Average Confidence by Subject
            </h2>
            <p className="text-[11px] text-[#64748B]">
              1–5 mastery scale · Green 4+, Indigo 3–3.9, Amber &lt;3
            </p>
          </div>
        </div>

        <div style={{ height: `${chartHeight}px` }} className="w-full min-w-0 overflow-hidden">
          <ResponsiveContainer key="mobile-conf-horizontal" width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={mobileConfidenceChartData}
              margin={{ top: 4, right: 14, left: 2, bottom: 2 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E8ECF5" horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fontSize: 11, fill: '#64748B', fontWeight: 500 }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="shortLabel"
                width={76}
                interval={0}
                tick={{ fontSize: 11.5, fill: '#172033', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                labelFormatter={(_label: unknown, payload: ReadonlyArray<{ payload?: { fullSubject?: string } }>) =>
                  payload?.[0]?.payload?.fullSubject ?? String(_label)
                }
                formatter={(
                  value: unknown,
                  _name: unknown,
                  props: { payload?: { hours?: number } }
                ) => {
                  const hrs = props?.payload?.hours ?? 0;
                  return [`${value} / 5 (${hrs}h logged)`, 'Avg Confidence'];
                }}
                labelStyle={{ fontWeight: 700, color: '#172033', marginBottom: '4px' }}
                itemStyle={{ color: '#4F46E5', fontWeight: 600 }}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #E8ECF5',
                  boxShadow: '0 8px 24px rgba(23, 37, 84, 0.1)',
                  fontSize: '12px',
                  padding: '10px 12px',
                  backgroundColor: '#FFFFFF',
                }}
              />
              <Bar
                dataKey="confidence"
                radius={[0, 8, 8, 0]}
                barSize={20}
                background={{ fill: '#F1F5F9', radius: 8 }}
              >
                {mobileConfidenceChartData.map((entry, idx) => (
                  <Cell
                    key={`mobile-conf-bar-${idx}`}
                    fill={getConfidenceColor(entry.confidence)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Full original subject names + 1-5 scores legend */}
        <div className="pt-3 border-t border-[#E8ECF5] space-y-2">
          <div className="text-[11px] font-semibold text-[#64748B]">
            Subject Ratings (Full Names)
          </div>
          <div className="space-y-1.5">
            {mobileConfidenceChartData.map((item) => {
              const color = getConfidenceColor(item.confidence);
              const isShortened = item.shortLabel !== item.fullSubject;
              return (
                <div
                  key={`legend-conf-${item.fullSubject}`}
                  className="flex items-center justify-between gap-2 text-xs py-1 px-2.5 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[#172033] break-words [overflow-wrap:anywhere]">
                      {item.fullSubject}
                    </span>
                    {isShortened ? (
                      <span className="text-[10.5px] font-mono text-[#64748B] shrink-0">
                        ({item.shortLabel})
                      </span>
                    ) : null}
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#172033] shrink-0">
                    {item.confidence.toFixed(1)} / 5
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderMobileDeepDetailsGrid = () => (
    <div className="pt-1 space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-xl border border-[#C7D2FE]/70 bg-[#EEF2FF]/55 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#4F46E5]">
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Most Studied</span>
          </div>
          <div className="mt-1 text-xs font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {studyIntelligence.highestStudyTime
              ? studyIntelligence.highestStudyTime.subjects.join(' & ')
              : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#4F46E5]">
            {studyIntelligence.highestStudyTime
              ? `${formatDuration(studyIntelligence.highestStudyTime.totalMinutes)} total`
              : 'No data'}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B]">
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Least Studied</span>
          </div>
          <div className="mt-1 text-xs font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {studyIntelligence.leastStudiedByTime
              ? studyIntelligence.leastStudiedByTime.subjects.join(' & ')
              : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B]">
            {studyIntelligence.leastStudiedByTime
              ? `${formatDuration(studyIntelligence.leastStudiedByTime.totalMinutes)} logged`
              : 'No data'}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#99F6E4]/80 bg-[#F0FDFA]/65 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F766E]">
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Avg Daily (7d)</span>
          </div>
          <div className="mt-1 text-xs font-bold font-mono tabular-nums text-[#172033]">
            {formatDuration(studyIntelligence.averageDailyMinutesLast7)} / day
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#0F766E]">
            {formatHoursDecimal(weeklyMetrics.weeklyMinutes)}h across 7d
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#FDE68A]/85 bg-[#FFFBEB]/75 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D97706]">
            <img
              src="/assets/aistudio/image_d77d1a2c.png"
              alt=""
              aria-hidden="true"
              className="w-3.5 h-3.5 object-contain shrink-0 rounded-full"
            />
            <span className="truncate">Needs Attention</span>
          </div>
          <div className="mt-1 text-xs font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
            {attentionSubject ? attentionSubject.subject : '—'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#92400E]">
            {attentionSubject
              ? `${attentionSubject.averageConfidence.toFixed(1)}/5 · ${attentionSubject.daysSinceLastStudied}d ago`
              : 'No data'}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#2563EB]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Best Day (7d)</span>
          </div>
          <div className="mt-1 text-xs font-bold text-[#172033] break-words">
            {studyIntelligence.bestStudyDayLast7
              ? `${studyIntelligence.bestStudyDayLast7.label} · ${formatDisplayDate(
                  studyIntelligence.bestStudyDayLast7.date
                )}`
              : 'No sessions in 7d'}
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#2563EB]">
            {studyIntelligence.bestStudyDayLast7
              ? formatDuration(studyIntelligence.bestStudyDayLast7.minutes)
              : '0m this week'}
          </div>
        </div>

        <div className="min-w-0 rounded-xl border border-[#99F6E4]/80 bg-[#F0FDFA]/65 p-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#0F766E]">
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Consistency</span>
          </div>
          <div className="mt-1 text-xs font-bold font-mono tabular-nums text-[#172033]">
            {studyIntelligence.consistencyLast7Days.percent}% (
            {studyIntelligence.consistencyLast7Days.activeDays}/7d)
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[#64748B]">
            Conf:{' '}
            {studyIntelligence.overallAverageConfidence !== null
              ? `${studyIntelligence.overallAverageConfidence.toFixed(1)}/5`
              : '—'}
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5] p-2.5 text-[11px] text-[#64748B] leading-relaxed">
        <Info className="w-3.5 h-3.5 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#172033]">How metrics work:</strong> Least Studied tracks lowest total minutes, while Needs Attention evaluates lowest average confidence (1–5) and days since your last review.
        </span>
      </div>
    </div>
  );

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Desktop Header (>= 640px, 100% preserved) OR Mobile Compact Overview Hero (< 640px) */}
      {!isCompact ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-[20px] sm:text-[24px] font-bold tracking-[-0.02em] text-[#172033] leading-tight">
              Study Analysis
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#64748B]">
              Visual trends, subject balance, confidence progress, and personalized study recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAddSession()}
            className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 whitespace-nowrap min-h-[44px] sm:min-h-[40px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Study Session
          </button>
        </div>
      ) : mobileView === 'overview' ? (
        <section
          aria-label="Study Analysis overview"
          className="rounded-[20px] border border-[#DCE4F7] bg-gradient-to-br from-[#EEF2FF]/90 via-white to-[#EFF6FF]/90 shadow-[0_2px_10px_rgba(23,37,84,0.05)] p-3.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <h1 className="text-[18px] min-[375px]:text-[19px] font-bold tracking-[-0.02em] text-[#172033] leading-tight">
              Study Analysis
            </h1>
            <p className="mt-1 text-[12px] text-[#64748B] leading-snug">
              Get detailed insights, track your progress and improve your study habits.
            </p>
          </div>
          <div className="w-20 min-[375px]:w-24 aspect-[4/3] rounded-xl overflow-hidden bg-[#DBEAFE]/70 border border-[#DCE6F9] shrink-0 flex items-center justify-center shadow-[0_2px_8px_rgba(37,99,235,0.08)]">
            {!heroImgFailed ? (
              <img
                src={neutralStudyHeroImg}
                alt="Study progress analytics illustration"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <BrainCircuit className="w-6 h-6 text-[#4F46E5]" aria-hidden="true" />
            )}
          </div>
        </section>
      ) : null}

      {sessions.length === 0 || subjectStats.length === 0 ? (
        <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-6 sm:p-10 text-center max-w-xl mx-auto">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center mx-auto">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-base sm:text-lg font-bold tracking-[-0.015em] text-[#172033]">
            Not enough study data for analysis yet
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#64748B]">
            Log manual study sessions or complete Focus Timer sprints to unlock subject breakdowns, 7-day trends, and personalized recommendations.
          </p>
          <div className="mt-5 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onOpenAddSession()}
              className="w-full sm:w-auto px-4.5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all duration-150 min-h-[44px]"
            >
              Add First Session
            </button>
            <button
              type="button"
              onClick={onLoadDemoData}
              className="w-full sm:w-auto px-4.5 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F5F7FC] hover:border-[#CBD5E1] transition-all duration-150 min-h-[44px]"
            >
              Load Demo Data
            </button>
          </div>
        </div>
      ) : isCompact ? (
        /* ==================== ANDROID MOBILE ANALYSIS UI (< 640px) ==================== */
        <>
          {mobileView === 'overview' ? (
            <div className="space-y-4">
              {/* Four Coordinated Pastel-Accented White Analysis Cards in 2-Column Grid */}
              <section aria-label="Analysis sections" className="grid grid-cols-2 gap-2.5 items-stretch">
                <button
                  type="button"
                  onClick={() => openMobileView('graphs')}
                  className="h-full min-h-[148px] min-w-0 text-left bg-gradient-to-br from-[#F6F8FF] via-white to-[#EEF2FF]/90 border border-[#DCE4FA] hover:border-[#A5B4FC] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(79,70,229,0.08)] p-3 min-[375px]:p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#C7D2FE]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(79,70,229,0.08)]">
                      <img
                        src="/assets/aistudio/image_30b2001a.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#6366F1]/75 shrink-0 mt-1" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[12.5px] min-[375px]:text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] leading-snug break-words">
                      Progress &amp; Graphs
                    </h2>
                    <p className="mt-1 text-[11px] text-[#64748B] leading-snug break-words">
                      View your study progress with charts.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMobileView('recommendations')}
                  className="h-full min-h-[148px] min-w-0 text-left bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFFBEB] border border-[#FDE68A]/85 hover:border-[#FCD34D] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(217,119,6,0.08)] p-3 min-[375px]:p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#FCD34D]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(217,119,6,0.08)]">
                      <img
                        src="/assets/aistudio/image_8bda7791.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#D97706]/75 shrink-0 mt-1" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[12.5px] min-[375px]:text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] leading-snug break-words">
                      Actionable Recommendations
                    </h2>
                    <p className="mt-1 text-[11px] text-[#64748B] leading-snug break-words">
                      Get personalized study tips.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMobileView('confidence')}
                  className="h-full min-h-[148px] min-w-0 text-left bg-gradient-to-br from-[#F4FDFE] via-white to-[#F0FDFA] border border-[#99F6E4]/85 hover:border-[#5EEAD4] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(15,118,110,0.08)] p-3 min-[375px]:p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#5EEAD4]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(15,118,110,0.08)]">
                      <img
                        src="/assets/aistudio/image_0221e01b.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#0F766E]/75 shrink-0 mt-1" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[12.5px] min-[375px]:text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] leading-snug break-words">
                      Subject Confidence
                    </h2>
                    <p className="mt-1 text-[11px] text-[#64748B] leading-snug break-words">
                      Know your strengths and weaknesses.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openMobileView('priority')}
                  className="h-full min-h-[148px] min-w-0 text-left bg-gradient-to-br from-[#FFF9FA] via-white to-[#FFF1F2] border border-[#FECDD3]/90 hover:border-[#FDA4AF] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(225,29,72,0.08)] p-3 min-[375px]:p-3.5 flex flex-col justify-between gap-2.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5]"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#FDA4AF]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(225,29,72,0.08)]">
                      <img
                        src="/assets/aistudio/image_2d715e54.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#E11D48]/75 shrink-0 mt-1" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-[12.5px] min-[375px]:text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] leading-snug break-words">
                      Revision Priority
                    </h2>
                    <p className="mt-1 text-[11px] text-[#64748B] leading-snug break-words">
                      Focus on what needs revision.
                    </p>
                  </div>
                </button>
              </section>

              {/* Study Deep Analysis Full-Width Premium Card */}
              <section
                aria-label="Study Deep Analysis"
                className="bg-gradient-to-br from-[#FDF8FF] via-white to-[#EEF2FF]/75 border border-[#DDD6FE]/75 rounded-[20px] shadow-[0_4px_14px_rgba(79,70,229,0.06)] p-3.5 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white border border-[#C7D2FE]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(79,70,229,0.08)]">
                      <img
                        src="/assets/aistudio/image_e3c4d0a8.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-bold tracking-[-0.015em] text-[#172033] leading-snug">
                        Study Deep Analysis
                      </h2>
                      <p className="text-[11px] text-[#64748B] leading-snug mt-0.5">
                        Calculated from {sessions.length} saved{' '}
                        {sessions.length === 1 ? 'session' : 'sessions'} across{' '}
                        {subjectStats.length}{' '}
                        {subjectStats.length === 1 ? 'subject' : 'subjects'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-expanded={showDeepDetails}
                    onClick={() => setShowDeepDetails((prev) => !prev)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE]/70 text-[#4F46E5] text-[11px] font-semibold min-h-[38px] shrink-0 transition-colors"
                  >
                    <span>{showDeepDetails ? 'Hide Details' : 'View Details'}</span>
                    {showDeepDetails ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>

                {/* Compact Deep Summary Strip */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#99F6E4]/80 bg-[#F0FDFA]/55 p-2.5 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-[#64748B]">Total Study Time</span>
                      <TrendingUp className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
                    </div>
                    <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-[#172033]">
                      {formatDuration(totalLoggedMinutes)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#0F766E]">
                      {studyIntelligence.consistencyLast7Days.percent}% consistency (7d)
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#C7D2FE]/80 bg-[#EEF2FF]/55 p-2.5 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-[#64748B]">Top Studied</span>
                      <Trophy className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" aria-hidden="true" />
                    </div>
                    <div className="mt-0.5 text-sm font-bold text-[#172033] truncate">
                      {studyIntelligence.highestStudyTime
                        ? studyIntelligence.highestStudyTime.subjects.join(' & ')
                        : '—'}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#4F46E5]">
                      {studyIntelligence.overallAverageConfidence !== null
                        ? `Avg ${studyIntelligence.overallAverageConfidence.toFixed(1)}/5 conf`
                        : 'No ratings'}
                    </div>
                  </div>
                </div>

                {/* Expanded 6-Card Deep Intelligence Metrics when View Details clicked */}
                {showDeepDetails ? renderMobileDeepDetailsGrid() : null}

                {/* Subject-wise Performance Breakdown */}
                <div className="pt-2.5 border-t border-[#E8ECF5] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-xs font-bold tracking-tight text-[#172033]">
                        Subject Performance
                      </h3>
                    </div>
                    {renderSortToggle()}
                  </div>

                  {orderedStats.length === 0 ? (
                    <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-4 text-center text-xs text-[#64748B]">
                      No subject sessions recorded yet. Log a manual or timer session to inspect subject breakdown.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {orderedStats.map((stat) => {
                        const key = normalizeSubjectKey(stat.subject);
                        const isExpanded = Boolean(expandedSubjects[key]);
                        const priority = priorityMap.get(key);
                        const progress = progressMap.get(key);
                        const counts = subjectSourceCounts.get(key) ?? {
                          manual: stat.sessionCount,
                          timer: 0,
                        };
                        const isHigh = priority?.level === 'high';
                        const isMedium = priority?.level === 'medium';
                        const confidencePercent = Math.min(
                          100,
                          Math.round((stat.averageConfidence / 5) * 100)
                        );

                        return (
                          <div
                            key={stat.subject}
                            className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC]/70 overflow-hidden"
                          >
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() => toggleSubjectExpanded(key)}
                              className="w-full min-h-[64px] p-3 text-left flex items-start justify-between gap-2.5 active:bg-[#EEF2FF]/60 transition-colors"
                            >
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                  <span className="text-[13.5px] font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
                                    {stat.subject}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-full ${
                                      isHigh
                                        ? 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]'
                                        : isMedium
                                          ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]'
                                          : 'bg-[#F0FDFA] text-[#0F766E] border border-[#99F6E4]'
                                    }`}
                                  >
                                    {isHigh ? (
                                      <img
                                        src="/assets/aistudio/image_d77d1a2c.png"
                                        alt=""
                                        aria-hidden="true"
                                        className="w-3.5 h-3.5 object-contain shrink-0 rounded-full"
                                      />
                                    ) : isMedium ? (
                                      <TrendingUp className="w-3 h-3" aria-hidden="true" />
                                    ) : (
                                      <Trophy className="w-3 h-3" aria-hidden="true" />
                                    )}
                                    {isHigh
                                      ? 'High Priority'
                                      : isMedium
                                        ? 'Medium Priority'
                                        : 'On Track'}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                                  <span>
                                    {stat.sessionCount}{' '}
                                    {stat.sessionCount === 1 ? 'session' : 'sessions'}
                                  </span>
                                  <span className="text-[#CBD5E1]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="font-semibold text-[#172033]">
                                    {formatDuration(stat.totalMinutes)}
                                  </span>
                                  <span className="text-[#CBD5E1]" aria-hidden="true">
                                    ·
                                  </span>
                                  <span>{stat.averageConfidence.toFixed(1)}/5 conf</span>
                                </div>

                                <div className="w-full h-2 rounded-full bg-[#E8ECF5] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      stat.averageConfidence < 3
                                        ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
                                        : stat.averageConfidence >= 4
                                          ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6]'
                                          : 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1]'
                                    }`}
                                    style={{ width: `${confidencePercent}%` }}
                                  />
                                </div>
                              </div>

                              <span className="w-8 h-8 rounded-lg bg-white border border-[#E8ECF5] text-[#64748B] flex items-center justify-center shrink-0 mt-0.5">
                                {isExpanded ? (
                                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                                )}
                              </span>
                            </button>

                            {isExpanded ? (
                              <div className="px-3 pb-3 pt-2.5 border-t border-[#E8ECF5] bg-white space-y-2.5 text-xs">
                                <div className="grid grid-cols-3 gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[11px] text-[#64748B]">Last 7 Days</div>
                                    <div className="font-mono font-bold tabular-nums text-[#4F46E5]">
                                      {formatDuration(stat.weeklyMinutes)}
                                    </div>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11px] text-[#64748B]">Manual</div>
                                    <div className="font-mono font-bold tabular-nums text-[#172033]">
                                      {counts.manual}
                                    </div>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11px] text-[#64748B]">Timer</div>
                                    <div className="font-mono font-bold tabular-nums text-[#0F766E]">
                                      {counts.timer}
                                    </div>
                                  </div>
                                </div>

                                <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-2.5 space-y-1">
                                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                                    <span className="text-[11px] font-semibold text-[#64748B]">
                                      Confidence Trend
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#172033]">
                                      {progress?.label ?? 'Not enough data yet'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#64748B] leading-relaxed">
                                    {progress?.explanation ??
                                      'Log at least 2 sessions in this subject to compare earlier and recent confidence.'}
                                  </p>
                                </div>

                                {priority ? (
                                  <div
                                    className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
                                      isHigh
                                        ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                                        : isMedium
                                          ? 'bg-[#EEF2FF]/75 border-[#C7D2FE] text-[#172033]'
                                          : 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                                    }`}
                                  >
                                    <div className="font-semibold">{priority.categoryLabel}</div>
                                    <div className="mt-0.5">{priority.explanation}</div>
                                  </div>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() => onOpenAddSession(stat.subject)}
                                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors min-h-[42px]"
                                >
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  Log {stat.subject} Session
                                </button>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : null}

          {/* 2. PROGRESS & GRAPHS SUBVIEW (Screen 3: 3 white selectable cards) */}
          {mobileView === 'graphs' ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-r from-[#EEF2FF] via-white to-[#F0FDFA] border border-[#DCE4FA] p-3 flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-lg bg-white border border-[#C7D2FE] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src="/assets/aistudio/image_30b2001a.png"
                    alt=""
                    aria-hidden="true"
                    className="w-full h-full object-contain rounded"
                  />
                </span>
                <p className="text-xs font-medium text-[#172033] leading-snug">
                  Select a chart to view horizontal, readable metrics from your sessions.
                </p>
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => openMobileView('graph-detail', 'subject-time')}
                  className="w-full min-h-[82px] text-left bg-gradient-to-br from-[#F6F8FF] via-white to-[#EEF2FF]/90 border border-[#DCE4FA] hover:border-[#A5B4FC] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(79,70,229,0.08)] p-4 flex items-center justify-between gap-3 transition-all duration-150"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-white/95 border border-[#C7D2FE]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(79,70,229,0.08)]">
                      <img
                        src="/assets/aistudio/image_2cd2ee43.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-[#172033] break-words leading-snug">
                        Study Time by Subject
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 break-words">
                        Compare hours across {subjectStats.length}{' '}
                        {subjectStats.length === 1 ? 'subject' : 'subjects'} ({chartRange === 'week' ? 'Last 7 days' : 'All time'})
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#4F46E5]/70 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => openMobileView('graph-detail', 'habit-trend')}
                  className="w-full min-h-[82px] text-left bg-gradient-to-br from-[#FFF7F8] via-white to-[#F0FDFA]/90 border border-[#FCE7F3] hover:border-[#99F6E4] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(15,118,110,0.07)] p-4 flex items-center justify-between gap-3 transition-all duration-150"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-white/95 border border-[#FBCFE8]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(23,37,84,0.06)]">
                      <img
                        src="/assets/aistudio/image_79877779.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-[#172033] break-words leading-snug">
                        7-Day Study Habit Trend
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 break-words">
                        {formatHoursDecimal(weeklyMetrics.weeklyMinutes)}h across {weeklyMetrics.activeStudyDays}/7 active days
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#0F766E]/70 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => openMobileView('graph-detail', 'confidence')}
                  className="w-full min-h-[82px] text-left bg-gradient-to-br from-[#F4FAFF] via-white to-[#FFFDF3] border border-[#BAE6FD]/85 hover:border-[#7DD3FC] active:scale-[0.98] rounded-[20px] shadow-[0_4px_14px_rgba(37,99,235,0.07)] p-4 flex items-center justify-between gap-3 transition-all duration-150"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-11 h-11 rounded-xl bg-white/95 border border-[#BAE6FD]/85 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-[0_1px_4px_rgba(37,99,235,0.08)]">
                      <img
                        src="/assets/aistudio/image_d5dfac5e.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-full"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-[#172033] break-words leading-snug">
                        Average Confidence by Subject
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 break-words">
                        Compare mastery ratings (1–5) across subjects
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D97706]/70 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}

          {/* 2b. SELECTED GRAPH DETAIL VIEW (one horizontal-readable chart at a time) */}
          {mobileView === 'graph-detail' ? (
            <div className="space-y-3">
              {selectedGraph === 'subject-time' ? renderMobileStudyTimeChartCard() : null}
              {selectedGraph === 'habit-trend' ? renderMobileHabitTrendChartCard() : null}
              {selectedGraph === 'confidence' ? renderMobileConfidenceChartCard() : null}
            </div>
          ) : null}

          {/* 3a. ACTIONABLE RECOMMENDATIONS SUBVIEW */}
          {mobileView === 'recommendations' ? (
            <div className="space-y-3">
              <div className="bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFFBEB] border border-[#FDE68A]/85 rounded-[20px] shadow-[0_4px_14px_rgba(217,119,6,0.07)] p-3.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#FCD34D]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src="/assets/aistudio/image_8bda7791.png"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#172033]">
                      Personalized Tips
                    </div>
                    <p className="text-[11px] text-[#64748B] leading-snug">
                      {suggestions.length} data-backed{' '}
                      {suggestions.length === 1 ? 'recommendation' : 'recommendations'} from your history
                    </p>
                  </div>
                </div>
                {topWeeklySubject ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4F46E5] text-[11px] font-semibold shrink-0 max-w-[120px] truncate">
                    <Trophy className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{topWeeklySubject.subject}</span>
                  </span>
                ) : null}
              </div>

              {suggestions.length === 0 ? (
                <div className="bg-white border border-[#E8ECF5] rounded-[20px] p-5 text-center text-xs text-[#64748B]">
                  Keep logging sessions across your subjects to generate personalized pacing and confidence guidance.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {suggestions.map((sug) => {
                    const handleAction = () => {
                      if (sug.targetSubject) {
                        onOpenAddSession(sug.targetSubject);
                      } else if (sug.actionPage) {
                        onNavigate(sug.actionPage);
                      } else {
                        onOpenAddSession();
                      }
                    };
                    const priorityLabel =
                      sug.priority === 'high'
                        ? 'High Priority'
                        : sug.priority === 'medium'
                          ? 'Medium Priority'
                          : 'On Track';

                    return (
                      <article
                        key={sug.id}
                        className="bg-white border border-[#E8ECF5] rounded-[20px] shadow-[0_4px_14px_rgba(23,37,84,0.05)] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                              sug.priority === 'high'
                                ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                                : sug.priority === 'medium'
                                  ? 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]'
                                  : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                            }`}
                          >
                            {sug.priority === 'high' ? (
                              <img
                                src="/assets/aistudio/image_d77d1a2c.png"
                                alt=""
                                aria-hidden="true"
                                className="w-3.5 h-3.5 object-contain shrink-0 rounded-full"
                              />
                            ) : sug.priority === 'medium' ? (
                              <TrendingUp className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            )}
                            {priorityLabel}
                          </span>
                          {sug.targetSubject ? (
                            <span className="text-[11px] font-semibold text-[#64748B] truncate">
                              {sug.targetSubject}
                            </span>
                          ) : null}
                        </div>

                        <div className="min-w-0">
                          <h2 className="text-[14.5px] font-bold text-[#172033] leading-snug break-words [overflow-wrap:anywhere]">
                            {sug.title}
                          </h2>
                          <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed break-words">
                            {sug.detail}
                          </p>
                          {sug.reason ? (
                            <div className="mt-2 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5] px-2.5 py-2 text-[11px] font-mono text-[#64748B] leading-snug break-words [overflow-wrap:anywhere]">
                              Basis: {sug.reason}
                            </div>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E8ECF5]">
                          <button
                            type="button"
                            onClick={handleAction}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-[0_2px_8px_rgba(79,70,229,0.24)] transition-colors min-h-[40px]"
                          >
                            {sug.actionLabel ?? 'Take Action'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigate('timer')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1]/60 border border-[#99F6E4]/80 rounded-xl min-h-[40px] transition-colors"
                          >
                            <Swords className="w-3.5 h-3.5" aria-hidden="true" />
                            Focus Timer
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {/* 3b. SUBJECT CONFIDENCE SUBVIEW */}
          {mobileView === 'confidence' ? (
            <div className="space-y-3">
              <div className="bg-gradient-to-br from-[#F4FDFE] via-white to-[#F0FDFA] border border-[#99F6E4]/85 rounded-[20px] shadow-[0_4px_14px_rgba(15,118,110,0.07)] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#5EEAD4]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                      <img
                        src="/assets/aistudio/image_0221e01b.png"
                        alt=""
                        aria-hidden="true"
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#172033]">
                        Overall Confidence
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        <strong className="font-mono tabular-nums text-[#172033]">
                          {studyIntelligence.overallAverageConfidence !== null
                            ? `${studyIntelligence.overallAverageConfidence.toFixed(1)} / 5`
                            : '—'}
                        </strong>{' '}
                        across {subjectStats.length}{' '}
                        {subjectStats.length === 1 ? 'subject' : 'subjects'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#99F6E4] bg-white/90 p-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#0F766E]">
                      <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Strong (4.0+)</span>
                    </div>
                    <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#172033]">
                      {confidenceBuckets.strong}{' '}
                      <span className="text-[11px] font-normal text-[#64748B]">
                        {confidenceBuckets.strong === 1 ? 'subject' : 'subjects'}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/85 p-2.5">
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-[#B45309]">
                      <img
                        src="/assets/aistudio/image_d77d1a2c.png"
                        alt=""
                        aria-hidden="true"
                        className="w-3.5 h-3.5 object-contain shrink-0 rounded-full"
                      />
                      <span>Needs Review (&lt;3.0)</span>
                    </div>
                    <div className="mt-0.5 text-base font-bold font-mono tabular-nums text-[#172033]">
                      {confidenceBuckets.needsWork}{' '}
                      <span className="text-[11px] font-normal text-[#64748B]">
                        {confidenceBuckets.needsWork === 1 ? 'subject' : 'subjects'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8ECF5]">
                  <span className="text-[11px] font-medium text-[#64748B]">Order by</span>
                  {renderSortToggle()}
                </div>
              </div>

              <div className="space-y-2.5">
                {orderedStats.map((stat) => {
                  const key = normalizeSubjectKey(stat.subject);
                  const progress = progressMap.get(key);
                  const confidencePercent = Math.min(
                    100,
                    Math.round((stat.averageConfidence / 5) * 100)
                  );
                  const recentRatings = progress?.ratingsHistory.slice(-6) ?? [];
                  const isStrong = stat.averageConfidence >= 4;
                  const isWeak = stat.averageConfidence < 3;
                  const masteryLabel = isStrong
                    ? 'Strong Subject'
                    : isWeak
                      ? 'Needs Improvement'
                      : 'Developing';

                  return (
                    <div
                      key={stat.subject}
                      className="bg-white border border-[#E8ECF5] rounded-[20px] shadow-[0_4px_14px_rgba(23,37,84,0.05)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h2 className="text-[15px] font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
                              {stat.subject}
                            </h2>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border ${
                                isStrong
                                  ? 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                                  : isWeak
                                    ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                                    : 'bg-[#EEF2FF] text-[#4F46E5] border-[#C7D2FE]'
                              }`}
                            >
                              {isStrong ? (
                                <Trophy className="w-3 h-3" aria-hidden="true" />
                              ) : isWeak ? (
                                <img
                                  src="/assets/aistudio/image_d77d1a2c.png"
                                  alt=""
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 object-contain shrink-0 rounded-full"
                                />
                              ) : (
                                <TrendingUp className="w-3 h-3" aria-hidden="true" />
                              )}
                              {masteryLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono tabular-nums text-[#64748B] mt-1">
                            {stat.sessionCount} {stat.sessionCount === 1 ? 'session' : 'sessions'} · Avg{' '}
                            <strong className="text-[#172033]">
                              {stat.averageConfidence.toFixed(1)}/5
                            </strong>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenAddSession(stat.subject)}
                          className="px-3 py-2 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                        >
                          Log Session
                        </button>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-[#E8ECF5] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isWeak
                              ? 'bg-gradient-to-r from-[#D97706] to-[#F59E0B]'
                              : isStrong
                                ? 'bg-gradient-to-r from-[#0F766E] to-[#14B8A6]'
                                : 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1]'
                          }`}
                          style={{ width: `${confidencePercent}%` }}
                        />
                      </div>

                      <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            Confidence Progress
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              progress?.direction === 'improving'
                                ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]'
                                : progress?.direction === 'declining'
                                  ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                                  : progress?.direction === 'unchanged'
                                    ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]'
                                    : 'bg-white text-[#64748B] border border-[#E8ECF5]'
                            }`}
                          >
                            {progress?.direction === 'improving' ? (
                              <TrendingUp className="w-3 h-3" aria-hidden="true" />
                            ) : progress?.direction === 'declining' ? (
                              <TrendingDown className="w-3 h-3" aria-hidden="true" />
                            ) : progress?.direction === 'unchanged' ? (
                              <Minus className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Clock className="w-3 h-3" aria-hidden="true" />
                            )}
                            {progress?.label ?? 'Not enough data yet'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed">
                          {progress?.explanation ??
                            'Not enough data yet — log at least 2 sessions to compare confidence over time.'}
                        </p>
                        {recentRatings.length > 0 ? (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                            <span className="text-[#64748B]">History:</span>
                            {recentRatings.map((r, rIdx) => (
                              <span key={`${r.date}-${rIdx}`} className="inline-flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded bg-white border border-[#E8ECF5] text-[#172033] font-semibold">
                                  {r.confidence}/5
                                </span>
                                {rIdx < recentRatings.length - 1 ? (
                                  <span className="text-[#64748B]" aria-hidden="true">
                                    →
                                  </span>
                                ) : null}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 3c. REVISION PRIORITY SUBVIEW */}
          {mobileView === 'priority' ? (
            <div className="space-y-3">
              <div className="bg-gradient-to-br from-[#FFF9FA] via-white to-[#FFF1F2] border border-[#FECDD3]/90 rounded-[20px] shadow-[0_4px_14px_rgba(225,29,72,0.07)] p-3.5 space-y-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-white/95 border border-[#FDA4AF]/60 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src="/assets/aistudio/image_2d715e54.png"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#172033]">
                      Revision Queue
                    </div>
                    <p className="text-[11px] text-[#64748B]">
                      Ranked by average confidence, recency, and session count
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/90 p-2 text-center">
                    <div className="text-base font-bold font-mono tabular-nums text-[#172033]">
                      {studyIntelligence.priorityCounts.high}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#B45309]">High</div>
                  </div>
                  <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/85 p-2 text-center">
                    <div className="text-base font-bold font-mono tabular-nums text-[#172033]">
                      {studyIntelligence.priorityCounts.medium}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#4F46E5]">Medium</div>
                  </div>
                  <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA]/90 p-2 text-center">
                    <div className="text-base font-bold font-mono tabular-nums text-[#172033]">
                      {studyIntelligence.priorityCounts.onTrack}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#0F766E]">On Track</div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E8ECF5]">
                  <span className="text-[11px] font-medium text-[#64748B]">Order by</span>
                  {renderSortToggle()}
                </div>
              </div>

              <div className="space-y-2.5">
                {orderedStats.map((stat) => {
                  const priority = priorityMap.get(normalizeSubjectKey(stat.subject));
                  const isHigh = priority?.level === 'high';
                  const isMedium = priority?.level === 'medium';

                  return (
                    <div
                      key={stat.subject}
                      className="bg-white border border-[#E8ECF5] rounded-[20px] shadow-[0_4px_14px_rgba(23,37,84,0.05)] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <h2 className="text-[15px] font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
                            {stat.subject}
                          </h2>
                          <p className="text-[11px] font-mono tabular-nums text-[#64748B] mt-0.5">
                            Last studied {formatDisplayDate(stat.lastStudiedDate)} ·{' '}
                            {stat.daysSinceLastStudied === 0
                              ? 'Today'
                              : `${stat.daysSinceLastStudied}d ago`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenAddSession(stat.subject)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-[0_2px_8px_rgba(79,70,229,0.22)] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                        >
                          Revise
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[#E8ECF5] text-xs">
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#64748B]">Confidence</div>
                          <div className="font-mono font-bold tabular-nums text-[#172033]">
                            {stat.averageConfidence.toFixed(1)}/5
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#64748B]">Sessions</div>
                          <div className="font-mono font-bold tabular-nums text-[#172033]">
                            {stat.sessionCount}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#64748B]">All Time</div>
                          <div className="font-mono font-bold tabular-nums text-[#4F46E5]">
                            {formatDuration(stat.totalMinutes)}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`px-3 py-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                          isHigh
                            ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                            : isMedium
                              ? 'bg-[#EEF2FF]/75 border-[#C7D2FE] text-[#172033]'
                              : 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                        }`}
                      >
                        {isHigh ? (
                          <Target className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" aria-hidden="true" />
                        ) : isMedium ? (
                          <TrendingUp className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold">
                            {priority?.categoryLabel ?? 'On Track – currently progressing well'}
                          </div>
                          {priority?.explanation ? (
                            <div className="mt-0.5 text-[11px] opacity-90 leading-snug">
                              {priority.explanation}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      ) : (
        /* ==================== DESKTOP ANALYSIS LAYOUT (PRESERVED >= 640px) ==================== */
        <>
          {/* A & B. Primary Charts Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {renderStudyTimeChartCard(false)}
            {renderHabitTrendChartCard(false)}
          </section>

          {/* C. Study Deep Analysis + Average Confidence Chart */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {renderDeepAnalysisSummaryBox(true)}
            {renderConfidenceChartCard(false)}
          </section>

          {/* D. Actionable Recommendations */}
          {renderRecommendationsSection()}

          {/* Subject Confidence Progress & Revision Priority Breakdown */}
          <section className="space-y-3.5">
            <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                    <Layers className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] sm:text-base font-bold tracking-[-0.015em] text-[#172033]">
                      Subject Confidence &amp; Revision Priority
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Combines confidence score, days since last review, and session count
                    </p>
                  </div>
                </div>

                {renderSortToggle()}
              </div>

              <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB]/80 p-2.5 sm:p-3 flex items-center justify-between gap-2 sm:block">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[11px] font-semibold text-[#B45309]">High Priority</div>
                    <div className="text-[11px] text-[#92400E] sm:hidden">Needs attention soon</div>
                  </div>
                  <div className="sm:mt-0.5 text-base sm:text-lg font-bold font-mono tabular-nums text-[#172033] shrink-0">
                    {studyIntelligence.priorityCounts.high}
                  </div>
                  <div className="hidden sm:block text-[11px] text-[#92400E]">Needs attention soon</div>
                </div>
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF]/75 p-2.5 sm:p-3 flex items-center justify-between gap-2 sm:block">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[11px] font-semibold text-[#4F46E5]">Medium Priority</div>
                    <div className="text-[11px] text-[#64748B] sm:hidden">Needs more practice</div>
                  </div>
                  <div className="sm:mt-0.5 text-base sm:text-lg font-bold font-mono tabular-nums text-[#172033] shrink-0">
                    {studyIntelligence.priorityCounts.medium}
                  </div>
                  <div className="hidden sm:block text-[11px] text-[#64748B]">Needs more practice</div>
                </div>
                <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA]/80 p-2.5 sm:p-3 flex items-center justify-between gap-2 sm:block">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[11px] font-semibold text-[#0F766E]">On Track</div>
                    <div className="text-[11px] text-[#0F766E] sm:hidden">Progressing well</div>
                  </div>
                  <div className="sm:mt-0.5 text-base sm:text-lg font-bold font-mono tabular-nums text-[#172033] shrink-0">
                    {studyIntelligence.priorityCounts.onTrack}
                  </div>
                  <div className="hidden sm:block text-[11px] text-[#0F766E]">Progressing well</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
              {orderedStats.map((stat) => {
                const priority = priorityMap.get(normalizeSubjectKey(stat.subject));
                const progress = progressMap.get(normalizeSubjectKey(stat.subject));
                const isHigh = priority?.level === 'high';
                const isMedium = priority?.level === 'medium';
                const confidencePercent = Math.min(
                  100,
                  Math.round((stat.averageConfidence / 5) * 100)
                );
                const recentRatings = progress?.ratingsHistory.slice(-6) ?? [];

                return (
                  <div
                    key={stat.subject}
                    className="min-w-0 bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 flex flex-col justify-between gap-3.5 sm:gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                              isHigh
                                ? 'bg-[#FFFBEB] text-[#B45309]'
                                : isMedium
                                  ? 'bg-[#EEF2FF] text-[#4F46E5]'
                                  : 'bg-[#F0FDFA] text-[#0F766E]'
                            }`}
                          >
                            <BookOpenCheck className="w-[18px] h-[18px]" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-base sm:text-lg font-bold tracking-[-0.015em] text-[#172033] break-words [overflow-wrap:anywhere]">
                              {stat.subject}
                            </h3>
                            <p className="text-xs text-[#64748B] mt-0.5 font-mono tabular-nums break-words">
                              {stat.sessionCount} {stat.sessionCount === 1 ? 'session' : 'sessions'} · Last studied{' '}
                              {formatDisplayDate(stat.lastStudiedDate)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenAddSession(stat.subject)}
                          className="px-3 py-2 text-xs font-semibold text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-xl transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                        >
                          Log Session
                        </button>
                      </div>

                      <div className="mt-3.5 sm:mt-4 grid grid-cols-3 gap-2 sm:gap-3 pt-3.5 sm:pt-4 border-t border-[#E8ECF5]">
                        <div className="min-w-0">
                          <div className="text-[11px] sm:text-xs text-[#64748B]">All Time</div>
                          <div className="mt-0.5 text-xs sm:text-sm font-bold font-mono tabular-nums text-[#172033] break-words">
                            {formatDuration(stat.totalMinutes)}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] sm:text-xs text-[#64748B]">Last 7 Days</div>
                          <div className="mt-0.5 text-xs sm:text-sm font-bold font-mono tabular-nums text-[#4F46E5] break-words">
                            {formatDuration(stat.weeklyMinutes)}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] sm:text-xs text-[#64748B]">Confidence</div>
                          <div className="mt-0.5 text-xs sm:text-sm font-bold font-mono tabular-nums text-[#172033] break-words">
                            {stat.averageConfidence.toFixed(1)} / 5
                          </div>
                        </div>
                      </div>

                      <div className="mt-3">
                        <div className="w-full h-1.5 rounded-full bg-[#E8ECF5] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              stat.averageConfidence < 3
                                ? 'bg-[#B45309]'
                                : stat.averageConfidence >= 4
                                  ? 'bg-[#0F766E]'
                                  : 'bg-[#4F46E5]'
                            }`}
                            style={{ width: `${confidencePercent}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-3.5 rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-[#64748B]">
                            Confidence Progress
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                              progress?.direction === 'improving'
                                ? 'bg-[#F0FDF4] text-[#15803D] border border-[#BBF7D0]'
                                : progress?.direction === 'declining'
                                  ? 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]'
                                  : progress?.direction === 'unchanged'
                                    ? 'bg-[#EEF2FF] text-[#4F46E5] border border-[#C7D2FE]'
                                    : 'bg-white text-[#64748B] border border-[#E8ECF5]'
                            }`}
                          >
                            {progress?.direction === 'improving' ? (
                              <TrendingUp className="w-3 h-3" />
                            ) : progress?.direction === 'declining' ? (
                              <TrendingDown className="w-3 h-3" />
                            ) : progress?.direction === 'unchanged' ? (
                              <Minus className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            {progress?.label ?? 'Not enough data yet'}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11px] sm:text-xs text-[#64748B] leading-relaxed">
                          {progress?.explanation ??
                            'Not enough data yet — log at least 2 sessions to compare confidence over time.'}
                        </p>
                        {recentRatings.length > 0 ? (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#64748B]">
                            <span className="text-[#64748B]">History:</span>
                            {recentRatings.map((r, rIdx) => (
                              <span key={`${r.date}-${rIdx}`} className="inline-flex items-center gap-1">
                                <span className="px-1.5 py-0.5 rounded bg-white border border-[#E8ECF5] text-[#172033] font-semibold">
                                  {r.confidence}/5
                                </span>
                                {rIdx < recentRatings.length - 1 ? (
                                  <span className="text-[#64748B]" aria-hidden="true">
                                    →
                                  </span>
                                ) : null}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div
                      className={`px-3.5 py-2.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                        isHigh
                          ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                          : isMedium
                            ? 'bg-[#EEF2FF]/75 border-[#C7D2FE] text-[#172033]'
                            : 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]'
                      }`}
                    >
                      {isHigh ? (
                        <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
                      ) : isMedium ? (
                        <Sparkles className="w-4 h-4 text-[#4F46E5] shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold">
                          {priority?.categoryLabel ?? 'On Track – currently progressing well'}
                        </div>
                        {priority?.explanation ? (
                          <div className="mt-0.5 text-[11px] opacity-90 leading-snug">
                            {priority.explanation}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
