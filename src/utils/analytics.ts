import {
  AchievementBadge,
  ConfidenceProgressItem,
  ConfidenceTrendDirection,
  ExamItem,
  RevisionAlert,
  RevisionPriorityLevel,
  StudyIntelligence,
  StudySession,
  StudySuggestion,
  SubjectPriorityItem,
  SubjectStats,
  WeeklyGoalAlert,
} from '../types/study';
import {
  addDaysToDateString,
  diffCalendarDays,
  formatDisplayDate,
  formatDuration,
  formatHoursDecimal,
  formatShortWeekday,
  getTodayDateString,
  isWithinLast7Days,
  parseLocalDate,
} from './date';

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    if (a.date !== b.date) {
      return a.date < b.date ? 1 : -1;
    }
    const aCreated = a.createdAt ?? '';
    const bCreated = b.createdAt ?? '';
    if (aCreated !== bCreated) {
      return aCreated < bCreated ? 1 : -1;
    }
    return 0;
  });
}

export function normalizeSubjectKey(subject: string): string {
  return subject.trim().toLowerCase();
}

export function getGoalMinutes(weeklyGoalHours: number): number {
  if (!Number.isFinite(weeklyGoalHours) || weeklyGoalHours <= 0) {
    return 0;
  }
  return Math.max(0, Math.round(weeklyGoalHours * 60));
}

function getValidUniqueSessions(sessions: StudySession[]): StudySession[] {
  const seenIds = new Set<string>();
  const valid: StudySession[] = [];

  for (const session of sessions) {
    if (!session || typeof session.id !== 'string' || seenIds.has(session.id)) {
      continue;
    }
    if (typeof session.subject !== 'string' || session.subject.trim().length === 0) {
      continue;
    }
    if (typeof session.date !== 'string' || parseLocalDate(session.date) === null) {
      continue;
    }
    if (
      typeof session.durationMinutes !== 'number' ||
      !Number.isFinite(session.durationMinutes) ||
      session.durationMinutes <= 0
    ) {
      continue;
    }
    if (
      typeof session.confidence !== 'number' ||
      !Number.isFinite(session.confidence) ||
      session.confidence < 1 ||
      session.confidence > 5
    ) {
      continue;
    }
    seenIds.add(session.id);
    const trimmedDate = session.date.trim();
    valid.push(trimmedDate === session.date ? session : { ...session, date: trimmedDate });
  }

  return valid;
}

export function computeSubjectStats(
  sessions: StudySession[],
  todayStr: string = getTodayDateString()
): SubjectStats[] {
  const validSessions = getValidUniqueSessions(sessions);
  if (validSessions.length === 0) return [];

  const map = new Map<
    string,
    {
      displayName: string;
      totalMinutes: number;
      weeklyMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lastStudiedDate: string;
    }
  >();

  // Preserve most recent subject casing
  const sorted = sortSessionsNewestFirst(validSessions);

  for (const session of sorted) {
    const key = normalizeSubjectKey(session.subject);
    if (!key) continue;

    const existing = map.get(key);
    const inWeek = isWithinLast7Days(session.date, todayStr);
    const weekAdd = inWeek ? session.durationMinutes : 0;

    if (!existing) {
      map.set(key, {
        displayName: session.subject.trim(),
        totalMinutes: session.durationMinutes,
        weeklyMinutes: weekAdd,
        sessionCount: 1,
        confidenceSum: session.confidence,
        lastStudiedDate: session.date,
      });
    } else {
      existing.totalMinutes += session.durationMinutes;
      existing.weeklyMinutes += weekAdd;
      existing.sessionCount += 1;
      existing.confidenceSum += session.confidence;
      if (session.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = session.date;
      }
    }
  }

  const stats: SubjectStats[] = [];
  for (const entry of map.values()) {
    const daysSince = Math.max(0, diffCalendarDays(entry.lastStudiedDate, todayStr));
    stats.push({
      subject: entry.displayName,
      totalMinutes: entry.totalMinutes,
      weeklyMinutes: entry.weeklyMinutes,
      sessionCount: entry.sessionCount,
      averageConfidence: Number((entry.confidenceSum / entry.sessionCount).toFixed(2)),
      lastStudiedDate: entry.lastStudiedDate,
      daysSinceLastStudied: daysSince,
      needsRevision: daysSince >= 3,
    });
  }

  return stats.sort((a, b) => b.totalMinutes - a.totalMinutes);
}

export function computeWeakestSubject(subjectStats: SubjectStats[]): SubjectStats | null {
  if (subjectStats.length === 0) return null;
  return [...subjectStats].sort((a, b) => {
    if (a.averageConfidence !== b.averageConfidence) {
      return a.averageConfidence - b.averageConfidence;
    }
    if (b.daysSinceLastStudied !== a.daysSinceLastStudied) {
      return b.daysSinceLastStudied - a.daysSinceLastStudied;
    }
    if (a.sessionCount !== b.sessionCount) {
      return a.sessionCount - b.sessionCount;
    }
    return a.subject.localeCompare(b.subject);
  })[0];
}

export function computeWeeklyMetrics(
  sessions: StudySession[],
  weeklyGoalHours: number,
  todayStr: string = getTodayDateString()
) {
  const validSessions = getValidUniqueSessions(sessions);
  const weeklySessions = validSessions.filter((s) => isWithinLast7Days(s.date, todayStr));
  const weeklyMinutes = weeklySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const activeDaysSet = new Set(weeklySessions.map((s) => s.date));

  const dailyBreakdown = Array.from({ length: 7 }, (_, idx) => {
    const offset = idx - 6; // -6, -5, ..., 0 (today)
    const date = addDaysToDateString(todayStr, offset);
    const minutes = weeklySessions
      .filter((s) => s.date === date)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      date,
      label: formatShortWeekday(date),
      minutes,
      hours: Number((minutes / 60).toFixed(2)),
    };
  });

  const hasValidGoal = Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0;
  const goalMinutes = getGoalMinutes(weeklyGoalHours);
  const weeklyStudyHoursExact = weeklyMinutes / 60;
  const remainingMinutes = hasValidGoal ? Math.max(0, goalMinutes - weeklyMinutes) : 0;
  const rawProgressPercent =
    hasValidGoal && goalMinutes > 0 ? (weeklyMinutes / goalMinutes) * 100 : 0;
  const roundedPercent = Math.round(rawProgressPercent);
  const progressPercent = hasValidGoal
    ? remainingMinutes > 0
      ? Math.min(99, Math.max(0, roundedPercent))
      : 100
    : 0;

  return {
    weeklySessionsCount: weeklySessions.length,
    totalSessionsCount: validSessions.length,
    weeklyMinutes,
    weeklyHours: Number(weeklyStudyHoursExact.toFixed(2)),
    activeStudyDays: activeDaysSet.size,
    dailyBreakdown,
    goalMinutes,
    remainingMinutes,
    progressPercent,
  };
}

export function computeRevisionAlerts(
  subjectStats: SubjectStats[]
): RevisionAlert[] {
  return subjectStats
    .filter((s) => s.sessionCount > 0 && s.daysSinceLastStudied >= 3)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied)
    .map((s) => ({
      id: `rev-${normalizeSubjectKey(s.subject)}`,
      subject: s.subject,
      daysSince: s.daysSinceLastStudied,
      message: `You haven't studied ${s.subject} for ${s.daysSinceLastStudied} days. Time to revise it!`,
    }));
}

export function computeWeeklyGoalAlert(
  weeklyMinutes: number,
  weeklyGoalHours: number
): WeeklyGoalAlert {
  const goalMinutes = getGoalMinutes(weeklyGoalHours);
  if (goalMinutes === 0) {
    return {
      status: 'empty',
      remainingMinutes: 0,
      studiedMinutes: weeklyMinutes,
      goalMinutes: 0,
      message: 'Set a weekly study goal in Settings to track your target.',
    };
  }

  const remainingMinutes = goalMinutes - weeklyMinutes;
  if (remainingMinutes <= 0) {
    return {
      status: 'achieved',
      remainingMinutes: 0,
      studiedMinutes: weeklyMinutes,
      goalMinutes,
      message: `Weekly goal achieved! You studied ${formatHoursDecimal(weeklyMinutes)}h out of your ${weeklyGoalHours}h target.`,
    };
  }

  let formattedRemaining: string;
  if (remainingMinutes < 60) {
    formattedRemaining = `${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`;
  } else {
    const rounded = formatHoursDecimal(remainingMinutes);
    formattedRemaining = `${rounded} hour${rounded === '1' ? '' : 's'}`;
  }

  return {
    status: 'short',
    remainingMinutes,
    studiedMinutes: weeklyMinutes,
    goalMinutes,
    message: `You're ${formattedRemaining} short of this week's target.`,
  };
}

export function computeStudyStreak(
  sessions: StudySession[],
  todayStr: string = getTodayDateString()
): { currentStreak: number; longestStreak: number } {
  const validSessions = getValidUniqueSessions(sessions);
  if (validSessions.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  const uniqueDates = Array.from(new Set(validSessions.map((s) => s.date))).sort();
  const dateSet = new Set(uniqueDates);

  // Current streak: check today; if not studied today, check yesterday (streak still alive until end of today)
  let currentStreak = 0;
  let cursor = dateSet.has(todayStr)
    ? todayStr
    : dateSet.has(addDaysToDateString(todayStr, -1))
      ? addDaysToDateString(todayStr, -1)
      : '';

  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }

  // Longest streak across all recorded dates
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < uniqueDates.length; i++) {
    if (i === 0) {
      run = 1;
    } else {
      const diff = diffCalendarDays(uniqueDates[i - 1], uniqueDates[i]);
      run = diff === 1 ? run + 1 : 1;
    }
    if (run > longestStreak) {
      longestStreak = run;
    }
  }

  return { currentStreak, longestStreak };
}

export function computeBadges(
  sessions: StudySession[],
  subjectStats: SubjectStats[],
  weeklyMetrics: ReturnType<typeof computeWeeklyMetrics>,
  streak: { currentStreak: number; longestStreak: number }
): AchievementBadge[] {
  const validSessions = getValidUniqueSessions(sessions);
  const totalMinutes = validSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const highConfidenceCount = validSessions.filter((s) => s.confidence >= 4).length;

  return [
    {
      id: 'first-sprint',
      title: 'First Sprint',
      description: 'Log your first recorded study session.',
      unlocked: validSessions.length >= 1,
      progressLabel: `${Math.min(validSessions.length, 1)} / 1 session`,
    },
    {
      id: 'consistent-3',
      title: '3-Day Momentum',
      description: 'Maintain a 3-day consecutive study streak.',
      unlocked: streak.longestStreak >= 3,
      progressLabel: `${Math.min(streak.longestStreak, 3)} / 3 days`,
    },
    {
      id: 'ten-hours',
      title: '10-Hour Milestone',
      description: 'Accumulate 10 total hours of focused study.',
      unlocked: totalMinutes >= 600,
      progressLabel: `${formatHoursDecimal(Math.min(totalMinutes, 600))} / 10 hrs`,
    },
    {
      id: 'multi-subject',
      title: 'Balanced Scholar',
      description: 'Record sessions across at least 3 distinct subjects.',
      unlocked: subjectStats.length >= 3,
      progressLabel: `${Math.min(subjectStats.length, 3)} / 3 subjects`,
    },
    {
      id: 'weekly-champion',
      title: 'Weekly Target Hit',
      description: 'Reach 100% of your weekly study-hours goal.',
      unlocked: weeklyMetrics.goalMinutes > 0 && weeklyMetrics.weeklyMinutes >= weeklyMetrics.goalMinutes,
      progressLabel: `${weeklyMetrics.progressPercent}% of goal`,
    },
    {
      id: 'mastery-builder',
      title: 'Confidence Builder',
      description: 'Complete 5 sessions with confidence rated 4 or 5.',
      unlocked: highConfidenceCount >= 5,
      progressLabel: `${Math.min(highConfidenceCount, 5)} / 5 sessions`,
    },
  ];
}

function formatDaysAgoPhrase(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days} days ago`;
}

/**
 * Transparent Revision Priority based on average confidence, days since last studied,
 * and number of recorded sessions (never penalizing a subject solely for fewer minutes).
 */
export function computeSubjectPriorities(
  subjectStats: SubjectStats[]
): SubjectPriorityItem[] {
  const priorityOrder: Record<RevisionPriorityLevel, number> = {
    high: 0,
    medium: 1,
    'on-track': 2,
  };

  const items: SubjectPriorityItem[] = subjectStats.map((stat) => {
    const {
      subject,
      averageConfidence,
      daysSinceLastStudied,
      sessionCount,
      totalMinutes,
    } = stat;

    let level: RevisionPriorityLevel;
    let categoryLabel: string;
    let explanation: string;

    const isLowConfidence = averageConfidence < 3.0;
    const isStale = daysSinceLastStudied >= 4;
    const isStaleModerate = daysSinceLastStudied >= 3 && averageConfidence < 3.5;

    if (isLowConfidence || isStale || isStaleModerate) {
      level = 'high';
      categoryLabel = 'High Priority – needs attention soon';
      if (isLowConfidence && daysSinceLastStudied >= 3) {
        explanation = `Average confidence is ${averageConfidence.toFixed(1)}/5 and last studied ${formatDaysAgoPhrase(daysSinceLastStudied)} (${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}).`;
      } else if (isLowConfidence) {
        explanation = `Low average confidence (${averageConfidence.toFixed(1)}/5) across ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}.`;
      } else {
        explanation = `Not studied for ${daysSinceLastStudied} days (${averageConfidence.toFixed(1)}/5 confidence across ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}).`;
      }
    } else if (averageConfidence < 4.0 || daysSinceLastStudied >= 2 || sessionCount < 2) {
      level = 'medium';
      categoryLabel = 'Medium Priority – needs more practice';
      if (sessionCount < 2) {
        explanation = `Only 1 session logged so far (${averageConfidence.toFixed(1)}/5 confidence) — add another practice block to confirm retention.`;
      } else if (averageConfidence < 4.0 && daysSinceLastStudied >= 2) {
        explanation = `Moderate confidence (${averageConfidence.toFixed(1)}/5) and last studied ${formatDaysAgoPhrase(daysSinceLastStudied)} across ${sessionCount} sessions.`;
      } else if (averageConfidence < 4.0) {
        explanation = `Moderate confidence (${averageConfidence.toFixed(1)}/5) across ${sessionCount} sessions — reinforce with targeted practice.`;
      } else {
        explanation = `Strong confidence (${averageConfidence.toFixed(1)}/5), last studied ${formatDaysAgoPhrase(daysSinceLastStudied)} across ${sessionCount} sessions.`;
      }
    } else {
      level = 'on-track';
      categoryLabel = 'On Track – currently progressing well';
      explanation = `Strong confidence (${averageConfidence.toFixed(1)}/5) across ${sessionCount} sessions, studied ${formatDaysAgoPhrase(daysSinceLastStudied)}.`;
    }

    return {
      subject,
      level,
      categoryLabel,
      explanation,
      averageConfidence,
      daysSinceLastStudied,
      sessionCount,
      totalMinutes,
    };
  });

  return items.sort((a, b) => {
    if (priorityOrder[a.level] !== priorityOrder[b.level]) {
      return priorityOrder[a.level] - priorityOrder[b.level];
    }
    if (a.averageConfidence !== b.averageConfidence) {
      return a.averageConfidence - b.averageConfidence;
    }
    if (b.daysSinceLastStudied !== a.daysSinceLastStudied) {
      return b.daysSinceLastStudied - a.daysSinceLastStudied;
    }
    return a.subject.localeCompare(b.subject);
  });
}

/**
 * Compares earlier vs. recent chronological confidence ratings per subject.
 * Avoids drawing conclusions when fewer than 2 valid sessions exist.
 */
export function computeConfidenceProgress(
  sessions: StudySession[],
  subjectStats: SubjectStats[]
): ConfidenceProgressItem[] {
  const validSessions = getValidUniqueSessions(sessions);
  const bySubject = new Map<string, StudySession[]>();

  for (const session of validSessions) {
    const key = normalizeSubjectKey(session.subject);
    if (!key) continue;
    const list = bySubject.get(key) ?? [];
    list.push(session);
    bySubject.set(key, list);
  }

  return subjectStats.map((stat) => {
    const key = normalizeSubjectKey(stat.subject);
    const list = [...(bySubject.get(key) ?? [])].sort((a, b) => {
      if (a.date !== b.date) {
        return a.date < b.date ? -1 : 1;
      }
      const aCreated = a.createdAt ?? '';
      const bCreated = b.createdAt ?? '';
      if (aCreated !== bCreated) {
        return aCreated < bCreated ? -1 : 1;
      }
      return 0;
    });

    const ratingsHistory = list.map((s) => ({
      date: s.date,
      confidence: s.confidence,
    }));

    if (list.length < 2) {
      return {
        subject: stat.subject,
        sessionCount: list.length,
        direction: 'insufficient' as ConfidenceTrendDirection,
        label: 'Not enough data yet',
        earlierAverage: null,
        recentAverage: null,
        delta: null,
        explanation:
          'Not enough data yet — log at least 2 sessions in this subject to compare earlier and recent confidence.',
        ratingsHistory,
      };
    }

    const splitIndex = Math.floor(list.length / 2);
    const earlier = list.slice(0, splitIndex);
    const recent = list.slice(splitIndex);

    const earlierAvg = Number(
      (earlier.reduce((sum, s) => sum + s.confidence, 0) / earlier.length).toFixed(2)
    );
    const recentAvg = Number(
      (recent.reduce((sum, s) => sum + s.confidence, 0) / recent.length).toFixed(2)
    );
    const delta = Number((recentAvg - earlierAvg).toFixed(2));

    let direction: ConfidenceTrendDirection;
    let label: string;
    let explanation: string;

    if (delta >= 0.25) {
      direction = 'improving';
      label = 'Improving';
      explanation = `Confidence rose from ${earlierAvg.toFixed(1)}/5 in earlier sessions to ${recentAvg.toFixed(1)}/5 recently (+${delta.toFixed(1)}).`;
    } else if (delta <= -0.25) {
      direction = 'declining';
      label = 'Declining';
      explanation = `Confidence dipped from ${earlierAvg.toFixed(1)}/5 in earlier sessions to ${recentAvg.toFixed(1)}/5 recently (${delta.toFixed(1)}).`;
    } else {
      direction = 'unchanged';
      label = 'Unchanged';
      explanation = `Confidence stayed steady (${earlierAvg.toFixed(1)}/5 earlier vs. ${recentAvg.toFixed(1)}/5 recently).`;
    }

    return {
      subject: stat.subject,
      sessionCount: list.length,
      direction,
      label,
      earlierAverage: earlierAvg,
      recentAverage: recentAvg,
      delta,
      explanation,
      ratingsHistory,
    };
  });
}

function formatSubjectGroupSummary(names: string[], metricLabel: string): string {
  if (names.length === 1) {
    return `${names[0]} (${metricLabel})`;
  }
  if (names.length === 2) {
    return `${names[0]} & ${names[1]} (${metricLabel})`;
  }
  return `${names[0]} + ${names.length - 1} more (${metricLabel})`;
}

export function computeStudyIntelligence(
  sessions: StudySession[],
  subjectStats: SubjectStats[],
  weeklyMetrics: ReturnType<typeof computeWeeklyMetrics>,
  weeklyGoalHours: number,
  streak: { currentStreak: number; longestStreak: number }
): StudyIntelligence {
  const validSessions = getValidUniqueSessions(sessions);
  const priorities = computeSubjectPriorities(subjectStats);
  const confidenceProgress = computeConfidenceProgress(validSessions, subjectStats);

  const priorityCounts = {
    high: priorities.filter((p) => p.level === 'high').length,
    medium: priorities.filter((p) => p.level === 'medium').length,
    onTrack: priorities.filter((p) => p.level === 'on-track').length,
  };

  const hasValidGoal = Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0;
  const consistencyPercent = Math.round((weeklyMetrics.activeStudyDays / 7) * 100);

  if (validSessions.length === 0 || subjectStats.length === 0) {
    return {
      hasData: false,
      totalSessions: 0,
      overallAverageConfidence: null,
      weakestByConfidence: null,
      highestStudyTime: null,
      leastStudiedByTime: null,
      leastRecentlyStudied: null,
      bestStudyDayLast7: null,
      averageDailyMinutesLast7: 0,
      consistencyLast7Days: {
        activeDays: 0,
        totalDays: 7,
        percent: 0,
        currentStreak: 0,
      },
      weeklyProgress: {
        loggedHours: 0,
        goalHours: hasValidGoal ? weeklyGoalHours : 0,
        percent: 0,
        remainingMinutes: weeklyMetrics.remainingMinutes,
        hasValidGoal,
      },
      priorities: [],
      priorityCounts: { high: 0, medium: 0, onTrack: 0 },
      confidenceProgress: [],
    };
  }

  const totalConfidence = validSessions.reduce((sum, s) => sum + s.confidence, 0);
  const overallAverageConfidence = Number((totalConfidence / validSessions.length).toFixed(2));

  // Weakest by average confidence (fair tie-awareness)
  const minConfidence = Math.min(...subjectStats.map((s) => s.averageConfidence));
  const weakestNames = subjectStats
    .filter((s) => s.averageConfidence === minConfidence)
    .sort((a, b) => b.daysSinceLastStudied - a.daysSinceLastStudied || a.subject.localeCompare(b.subject))
    .map((s) => s.subject);

  // Highest study time
  const maxMinutes = Math.max(...subjectStats.map((s) => s.totalMinutes));
  const highestNames = subjectStats
    .filter((s) => s.totalMinutes === maxMinutes)
    .map((s) => s.subject);

  // Least studied by total time (explicitly distinct from weakest by confidence)
  const minMinutes = Math.min(...subjectStats.map((s) => s.totalMinutes));
  const leastStudiedNames = subjectStats
    .filter((s) => s.totalMinutes === minMinutes)
    .sort((a, b) => a.subject.localeCompare(b.subject))
    .map((s) => s.subject);

  // Best study day in last 7 days
  const activeBreakdownDays = weeklyMetrics.dailyBreakdown.filter((d) => d.minutes > 0);
  const bestDay =
    activeBreakdownDays.length > 0
      ? [...activeBreakdownDays].sort((a, b) =>
          b.minutes !== a.minutes ? b.minutes - a.minutes : b.date.localeCompare(a.date)
        )[0]
      : null;

  const averageDailyMinutesLast7 = Number((weeklyMetrics.weeklyMinutes / 7).toFixed(1));

  // Least recently studied
  const maxDaysSince = Math.max(...subjectStats.map((s) => s.daysSinceLastStudied));
  const staleNames = subjectStats
    .filter((s) => s.daysSinceLastStudied === maxDaysSince)
    .sort((a, b) => a.averageConfidence - b.averageConfidence || a.subject.localeCompare(b.subject))
    .map((s) => s.subject);

  const recencyText =
    maxDaysSince === 0 ? 'Today' : maxDaysSince === 1 ? '1 day ago' : `${maxDaysSince} days ago`;

  return {
    hasData: true,
    totalSessions: validSessions.length,
    overallAverageConfidence,
    weakestByConfidence: {
      subjects: weakestNames,
      averageConfidence: minConfidence,
      hasTie: weakestNames.length > 1,
      summary: formatSubjectGroupSummary(weakestNames, `${minConfidence.toFixed(1)}/5`),
    },
    highestStudyTime: {
      subjects: highestNames,
      totalMinutes: maxMinutes,
      hasTie: highestNames.length > 1,
      summary: formatSubjectGroupSummary(highestNames, formatDuration(maxMinutes)),
    },
    leastStudiedByTime: {
      subjects: leastStudiedNames,
      totalMinutes: minMinutes,
      hasTie: leastStudiedNames.length > 1,
      summary: formatSubjectGroupSummary(leastStudiedNames, formatDuration(minMinutes)),
    },
    leastRecentlyStudied: {
      subjects: staleNames,
      daysSinceLastStudied: maxDaysSince,
      hasTie: staleNames.length > 1,
      summary: formatSubjectGroupSummary(staleNames, recencyText),
    },
    bestStudyDayLast7: bestDay
      ? {
          date: bestDay.date,
          label: bestDay.label,
          minutes: bestDay.minutes,
        }
      : null,
    averageDailyMinutesLast7,
    consistencyLast7Days: {
      activeDays: weeklyMetrics.activeStudyDays,
      totalDays: 7,
      percent: consistencyPercent,
      currentStreak: streak.currentStreak,
    },
    weeklyProgress: {
      loggedHours: weeklyMetrics.weeklyHours,
      goalHours: hasValidGoal ? weeklyGoalHours : 0,
      percent: weeklyMetrics.progressPercent,
      remainingMinutes: weeklyMetrics.remainingMinutes,
      hasValidGoal,
    },
    priorities,
    priorityCounts,
    confidenceProgress,
  };
}

/**
 * Generates up to 3 actionable, data-backed study recommendations with transparent reasons.
 */
export function computeStudySuggestions(
  sessions: StudySession[],
  subjectStats: SubjectStats[],
  weakestSubject: SubjectStats | null,
  revisionAlerts: RevisionAlert[],
  weeklyAlert: WeeklyGoalAlert,
  exams: ExamItem[],
  todayStr: string = getTodayDateString()
): StudySuggestion[] {
  const validSessions = getValidUniqueSessions(sessions);
  if (validSessions.length === 0 || subjectStats.length === 0) {
    return [];
  }

  const recommendations: StudySuggestion[] = [];
  const usedSubjects = new Set<string>();

  // 1. Lowest average confidence subject (if < 3.5, or tied lowest)
  if (weakestSubject && weakestSubject.averageConfidence < 3.5) {
    const tiedCount = subjectStats.filter(
      (s) => s.averageConfidence === weakestSubject.averageConfidence
    ).length;
    usedSubjects.add(normalizeSubjectKey(weakestSubject.subject));

    recommendations.push({
      id: 'rec-weakest-confidence',
      title: `${weakestSubject.subject} has your lowest average confidence (${weakestSubject.averageConfidence.toFixed(1)}/5). Consider revising it today.`,
      detail: 'Focus on active recall and worked practice problems rather than passive rereading.',
      reason: `${
        tiedCount > 1 ? `Tied for lowest confidence across ${tiedCount} subjects` : 'Lowest average confidence'
      } (${weakestSubject.averageConfidence.toFixed(1)}/5 across ${weakestSubject.sessionCount} ${
        weakestSubject.sessionCount === 1 ? 'session' : 'sessions'
      }, last studied ${formatDaysAgoPhrase(weakestSubject.daysSinceLastStudied)}).`,
      priority: 'high',
      targetSubject: weakestSubject.subject,
      actionLabel: `Revise ${weakestSubject.subject}`,
      actionPage: 'dashboard',
    });
  }

  // 2. Subject not studied recently (>= 3 days) — prefer one not already featured
  const overdueAlert =
    revisionAlerts.find((a) => !usedSubjects.has(normalizeSubjectKey(a.subject))) ??
    revisionAlerts[0];

  if (overdueAlert && recommendations.length < 3) {
    const stat = subjectStats.find(
      (s) => normalizeSubjectKey(s.subject) === normalizeSubjectKey(overdueAlert.subject)
    );
    const alreadyFeatured = usedSubjects.has(normalizeSubjectKey(overdueAlert.subject));
    if (!alreadyFeatured) {
      usedSubjects.add(normalizeSubjectKey(overdueAlert.subject));
      recommendations.push({
        id: `rec-overdue-${overdueAlert.id}`,
        title: `You haven't studied ${overdueAlert.subject} for ${overdueAlert.daysSince} days. Schedule a revision session.`,
        detail: 'A focused 25–45 minute review refreshes key concepts before retention drops.',
        reason: `Last session was ${formatDisplayDate(stat?.lastStudiedDate ?? '')} (${overdueAlert.daysSince} days ago${
          stat ? `, avg confidence ${stat.averageConfidence.toFixed(1)}/5` : ''
        }).`,
        priority: overdueAlert.daysSince >= 4 ? 'high' : 'medium',
        targetSubject: overdueAlert.subject,
        actionLabel: `Revise ${overdueAlert.subject}`,
        actionPage: 'dashboard',
      });
    }
  }

  // 3. Upcoming exam within 7 days
  const upcomingSoon = exams
    .map((exam) => ({
      exam,
      daysLeft: diffCalendarDays(todayStr, exam.date),
    }))
    .filter((item) => !Number.isNaN(item.daysLeft) && item.daysLeft >= 0 && item.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);

  if (upcomingSoon.length > 0 && recommendations.length < 3) {
    const next = upcomingSoon[0];
    const when =
      next.daysLeft === 0
        ? 'today'
        : `in ${next.daysLeft} day${next.daysLeft === 1 ? '' : 's'}`;
    recommendations.push({
      id: `rec-exam-${next.exam.id}`,
      title: `${next.exam.name} is ${when}. Plan a targeted exam review.`,
      detail: 'Prioritize timed practice questions and weak topics before exam day.',
      reason: `Upcoming exam date is ${formatDisplayDate(next.exam.date)} (${next.daysLeft} ${
        next.daysLeft === 1 ? 'day' : 'days'
      } remaining).`,
      priority: 'high',
      targetSubject: next.exam.subject,
      actionLabel: next.exam.subject ? `Revise ${next.exam.subject}` : 'View Exams',
      actionPage: next.exam.subject ? 'dashboard' : 'timer',
    });
  }

  // 4. Weekly goal progress recommendation
  if (recommendations.length < 3 && weeklyAlert.goalMinutes > 0) {
    const rawPercent = Math.round((weeklyAlert.studiedMinutes / weeklyAlert.goalMinutes) * 100);
    const percent =
      weeklyAlert.status === 'short'
        ? Math.min(99, Math.max(0, rawPercent))
        : 100;
    const loggedLabel = formatHoursDecimal(weeklyAlert.studiedMinutes);
    const goalLabel = formatHoursDecimal(weeklyAlert.goalMinutes);

    if (weeklyAlert.status === 'short') {
      recommendations.push({
        id: 'rec-weekly-goal',
        title: `You have completed ${percent}% of your weekly study goal. Keep going!`,
        detail: `${formatDuration(weeklyAlert.remainingMinutes)} left to reach your ${goalLabel}h target — start a sprint to close the gap.`,
        reason: `${loggedLabel}h logged out of your ${goalLabel}h weekly goal across the last 7 days.`,
        priority: 'info',
        actionLabel: 'Start Focus Sprint',
        actionPage: 'timer',
      });
    } else if (weeklyAlert.status === 'achieved') {
      recommendations.push({
        id: 'rec-weekly-achieved',
        title: `You have completed 100% of your weekly study goal (${loggedLabel}h / ${goalLabel}h).`,
        detail: 'Great consistency this week — use extra sessions for revision or upcoming exams.',
        reason: `Weekly logged hours (${loggedLabel}h) have met your ${goalLabel}h target.`,
        priority: 'info',
        actionLabel: 'Open Focus Timer',
        actionPage: 'timer',
      });
    }
  }

  // 5. Subject balance check if one subject dominates >= 55% of total time across 2+ subjects
  if (recommendations.length < 3 && subjectStats.length >= 2) {
    const totalAllMinutes = subjectStats.reduce((sum, s) => sum + s.totalMinutes, 0);
    const topSubject = subjectStats[0];
    const leastSubject = [...subjectStats].sort((a, b) => a.totalMinutes - b.totalMinutes)[0];
    if (
      totalAllMinutes > 0 &&
      topSubject &&
      leastSubject &&
      topSubject.subject !== leastSubject.subject &&
      topSubject.totalMinutes / totalAllMinutes >= 0.55
    ) {
      const sharePct = Math.round((topSubject.totalMinutes / totalAllMinutes) * 100);
      recommendations.push({
        id: 'rec-subject-balance',
        title: `Try distributing your study time more evenly across subjects.`,
        detail: `${topSubject.subject} currently takes ${sharePct}% of your logged study time, while ${leastSubject.subject} has ${formatDuration(leastSubject.totalMinutes)}.`,
        reason: `${topSubject.subject}: ${formatHoursDecimal(topSubject.totalMinutes)}h vs. ${leastSubject.subject}: ${formatHoursDecimal(leastSubject.totalMinutes)}h across ${subjectStats.length} subjects.`,
        priority: 'medium',
        targetSubject: leastSubject.subject,
        actionLabel: `Study ${leastSubject.subject}`,
        actionPage: 'dashboard',
      });
    }
  }

  // 6. Practice consolidation if slots remain and a subject only has 1 session
  if (recommendations.length < 3) {
    const singleSessionSubject = subjectStats.find(
      (s) => s.sessionCount === 1 && !usedSubjects.has(normalizeSubjectKey(s.subject))
    );
    if (singleSessionSubject) {
      recommendations.push({
        id: `rec-practice-${normalizeSubjectKey(singleSessionSubject.subject)}`,
        title: `Log a follow-up session for ${singleSessionSubject.subject} to track confidence progress.`,
        detail: 'A second session unlocks confidence trend comparison for this subject.',
        reason: `Only 1 session recorded in ${singleSessionSubject.subject} (${singleSessionSubject.averageConfidence.toFixed(1)}/5 confidence).`,
        priority: 'medium',
        targetSubject: singleSessionSubject.subject,
        actionLabel: `Log ${singleSessionSubject.subject}`,
        actionPage: 'dashboard',
      });
    }
  }

  return recommendations.slice(0, 3);
}
