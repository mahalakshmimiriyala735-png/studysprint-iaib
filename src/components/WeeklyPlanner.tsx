import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  NotebookPen,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { WeekdayId, WeeklyPlanItem } from '../types/study';
import { formatDuration } from '../utils/date';

const WEEKDAYS: { id: WeekdayId; label: string; short: string }[] = [
  { id: 'mon', label: 'Monday', short: 'Mon' },
  { id: 'tue', label: 'Tuesday', short: 'Tue' },
  { id: 'wed', label: 'Wednesday', short: 'Wed' },
  { id: 'thu', label: 'Thursday', short: 'Thu' },
  { id: 'fri', label: 'Friday', short: 'Fri' },
  { id: 'sat', label: 'Saturday', short: 'Sat' },
  { id: 'sun', label: 'Sunday', short: 'Sun' },
];

const QUICK_MINUTES = [25, 45, 60, 90];

export function getTodayWeekdayId(): WeekdayId {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon, ...
  const map: WeekdayId[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay] ?? 'mon';
}

interface WeeklyPlannerProps {
  items: WeeklyPlanItem[];
  existingSubjects: string[];
  onAddPlanItem: (data: {
    day: WeekdayId;
    subject: string;
    topic?: string;
    targetMinutes: number;
  }) => void;
  onTogglePlanItem: (id: string) => void;
  onDeletePlanItem: (id: string) => void;
  onClearCompletedPlanItems: () => void;
  onStartInTimer: (item: WeeklyPlanItem) => void;
  onLogPlanItem: (item: WeeklyPlanItem) => void;
}

export function WeeklyPlanner({
  items,
  existingSubjects,
  onAddPlanItem,
  onTogglePlanItem,
  onDeletePlanItem,
  onClearCompletedPlanItems,
  onStartInTimer,
  onLogPlanItem,
}: WeeklyPlannerProps) {
  const todayDay = getTodayWeekdayId();

  const [selectedDayFilter, setSelectedDayFilter] = useState<'all' | WeekdayId>('all');
  const [day, setDay] = useState<WeekdayId>(todayDay);
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [targetMinutes, setTargetMinutes] = useState('45');
  const [errors, setErrors] = useState<{ subject?: string; targetMinutes?: string }>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const subjectChips = useMemo(
    () =>
      Array.from(
        new Set([
          ...existingSubjects,
          'Mathematics',
          'Science',
          'Computer Science',
          'History',
          'Literature',
        ])
      ).slice(0, 6),
    [existingSubjects]
  );

  const summary = useMemo(() => {
    const total = items.length;
    const completed = items.filter((i) => i.completed).length;
    const totalMinutes = items.reduce((sum, i) => sum + i.targetMinutes, 0);
    const completedMinutes = items
      .filter((i) => i.completed)
      .reduce((sum, i) => sum + i.targetMinutes, 0);
    return { total, completed, totalMinutes, completedMinutes };
  }, [items]);

  const itemsByDay = useMemo(() => {
    const grouped = new Map<WeekdayId, WeeklyPlanItem[]>();
    for (const wd of WEEKDAYS) {
      grouped.set(wd.id, []);
    }
    for (const item of items) {
      const list = grouped.get(item.day) ?? [];
      list.push(item);
      grouped.set(item.day, list);
    }
    return grouped;
  }, [items]);

  const visibleDays = useMemo(() => {
    if (selectedDayFilter !== 'all') {
      return WEEKDAYS.filter((wd) => wd.id === selectedDayFilter);
    }
    return WEEKDAYS.filter((wd) => (itemsByDay.get(wd.id)?.length ?? 0) > 0);
  }, [selectedDayFilter, itemsByDay]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { subject?: string; targetMinutes?: string } = {};

    const cleanSubject = subject.trim();
    if (!cleanSubject) {
      nextErrors.subject = 'Subject is required.';
    } else if (cleanSubject.length > 80) {
      nextErrors.subject = 'Subject must be 80 characters or fewer.';
    }

    const parsedMins = Number(targetMinutes.trim());
    if (!targetMinutes.trim() || !Number.isFinite(parsedMins) || parsedMins < 5 || parsedMins > 600) {
      nextErrors.targetMinutes = 'Enter planned minutes between 5 and 600.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const cleanMins = Math.round(parsedMins);
    const cleanTopic = topic.trim();

    onAddPlanItem({
      day,
      subject: cleanSubject,
      topic: cleanTopic || undefined,
      targetMinutes: cleanMins,
    });

    const dayLabel = WEEKDAYS.find((w) => w.id === day)?.label ?? 'day';
    setFeedback(`Planned ${cleanMins}m of ${cleanSubject} for ${dayLabel}.`);
    setSubject('');
    setTopic('');
    setTargetMinutes('45');
    setErrors({});
  };

  return (
    <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E8ECF5]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-white border border-[#99F6E4]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/image_1b79c1d5.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-[-0.01em] text-[#172033]">
              Weekly Study Planner
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Schedule study blocks across Monday–Sunday and launch them in Focus Timer or log them.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#64748B]">
          <span className="px-2.5 py-1 rounded-lg bg-[#F5F7FC] border border-[#E8ECF5] text-[#172033] font-semibold">
            {summary.completed}/{summary.total} done
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#F0FDFA] border border-[#99F6E4] text-[#0F766E] font-semibold">
            {formatDuration(summary.totalMinutes)} planned
          </span>
        </div>
      </div>

      {feedback ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#172033] text-xs sm:text-sm"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <span className="font-medium break-words [overflow-wrap:anywhere]">{feedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold text-[#15803D] hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Add Study Block Form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label
              htmlFor="planner-day"
              className="block text-xs font-semibold text-[#172033] mb-1"
            >
              Day of week
            </label>
            <select
              id="planner-day"
              value={day}
              onChange={(e) => setDay(e.target.value as WeekdayId)}
              className="w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
            >
              {WEEKDAYS.map((wd) => (
                <option key={wd.id} value={wd.id}>
                  {wd.label}
                  {wd.id === todayDay ? ' (Today)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="planner-minutes"
              className="block text-xs font-semibold text-[#172033] mb-1"
            >
              Planned minutes <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="planner-minutes"
              type="number"
              min={5}
              max={600}
              step={5}
              value={targetMinutes}
              onChange={(e) => {
                setTargetMinutes(e.target.value);
                if (errors.targetMinutes) {
                  setErrors((prev) => ({ ...prev, targetMinutes: undefined }));
                }
              }}
              className={`w-full min-w-0 px-3 py-2 min-h-[42px] text-sm font-mono tabular-nums rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                errors.targetMinutes ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
              }`}
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {QUICK_MINUTES.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    setTargetMinutes(String(mins));
                    if (errors.targetMinutes) {
                      setErrors((prev) => ({ ...prev, targetMinutes: undefined }));
                    }
                  }}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded-lg border transition-colors min-h-[30px] ${
                    Number(targetMinutes) === mins
                      ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5] font-semibold'
                      : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {mins}m
                </button>
              ))}
            </div>
            {errors.targetMinutes ? (
              <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.targetMinutes}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="min-w-0">
            <label
              htmlFor="planner-subject"
              className="block text-xs font-semibold text-[#172033] mb-1"
            >
              Subject <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="planner-subject"
              type="text"
              maxLength={80}
              list="planner-subject-list"
              placeholder="e.g. Science, Mathematics"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              className={`w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                errors.subject ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
              }`}
            />
            <datalist id="planner-subject-list">
              {existingSubjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {subjectChips.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setSubject(item);
                    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  className={`px-2.5 py-1 text-[11px] rounded-lg border transition-colors min-h-[30px] ${
                    subject.trim().toLowerCase() === item.toLowerCase()
                      ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E] font-semibold'
                      : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            {errors.subject ? (
              <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.subject}
              </p>
            ) : null}
          </div>

          <div className="min-w-0">
            <label
              htmlFor="planner-topic"
              className="block text-xs font-semibold text-[#172033] mb-1"
            >
              Topic <span className="text-[#64748B] font-normal">(optional)</span>
            </label>
            <input
              id="planner-topic"
              type="text"
              maxLength={120}
              placeholder="e.g. Equilibrium drills, Chapter 5"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-[0_2px_10px_rgba(15,118,110,0.24)] rounded-xl transition-all min-h-[42px]"
        >
          <Plus className="w-4 h-4" />
          Add to Weekly Plan
        </button>
      </form>

      {/* Weekday Filter Strip */}
      <div className="pt-2 border-t border-[#E8ECF5] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter weekly plan by day">
            <button
              type="button"
              onClick={() => setSelectedDayFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors min-h-[34px] ${
                selectedDayFilter === 'all'
                  ? 'bg-[#4F46E5] border-[#4338CA] text-white'
                  : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:text-[#172033]'
              }`}
            >
              All ({items.length})
            </button>
            {WEEKDAYS.map((wd) => {
              const count = itemsByDay.get(wd.id)?.length ?? 0;
              const isToday = wd.id === todayDay;
              const active = selectedDayFilter === wd.id;
              return (
                <button
                  key={wd.id}
                  type="button"
                  onClick={() => setSelectedDayFilter(wd.id)}
                  className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors min-h-[34px] font-medium ${
                    active
                      ? 'bg-[#4F46E5] border-[#4338CA] text-white font-semibold'
                      : isToday
                        ? 'bg-[#EEF2FF]/70 border-[#C7D2FE] text-[#4F46E5]'
                        : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  {wd.short}
                  {count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>

          {summary.completed > 0 ? (
            <button
              type="button"
              onClick={onClearCompletedPlanItems}
              className="text-xs font-semibold text-[#64748B] hover:text-[#DC2626] transition-colors min-h-[32px]"
            >
              Clear completed ({summary.completed})
            </button>
          ) : null}
        </div>

        {/* Planned Schedule List */}
        {visibleDays.length === 0 ? (
          <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-5 text-center text-xs sm:text-sm text-[#64748B]">
            {selectedDayFilter === 'all'
              ? 'No study blocks planned yet. Add your first study block above to organize your week.'
              : `No study blocks scheduled for ${WEEKDAYS.find((w) => w.id === selectedDayFilter)?.label ?? 'this day'}.`}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleDays.map((wd) => {
              const dayItems = itemsByDay.get(wd.id) ?? [];
              const dayMinutes = dayItems.reduce((sum, i) => sum + i.targetMinutes, 0);
              return (
                <div
                  key={wd.id}
                  className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC]/70 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs sm:text-sm font-bold text-[#172033]">
                        {wd.label}
                      </span>
                      {wd.id === todayDay ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#EEF2FF] border border-[#C7D2FE] text-[#4F46E5] text-[10px] font-semibold">
                          Today
                        </span>
                      ) : null}
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#64748B]">
                      {dayItems.length} {dayItems.length === 1 ? 'block' : 'blocks'} ·{' '}
                      {formatDuration(dayMinutes)}
                    </span>
                  </div>

                  {dayItems.length === 0 ? (
                    <p className="text-xs text-[#64748B]">Nothing scheduled.</p>
                  ) : (
                    <div className="space-y-2">
                      {dayItems.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-xl border p-2.5 sm:p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 transition-colors ${
                            item.completed
                              ? 'bg-[#F0FDF4]/70 border-[#BBF7D0]'
                              : 'bg-white border-[#E8ECF5]'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => onTogglePlanItem(item.id)}
                              aria-pressed={item.completed}
                              aria-label={
                                item.completed
                                  ? `Mark ${item.subject} block incomplete`
                                  : `Mark ${item.subject} block completed`
                              }
                              className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                                item.completed
                                  ? 'bg-[#0F766E] border-[#0F766E] text-white'
                                  : 'bg-white border-[#CBD5E1] text-transparent hover:border-[#4F46E5]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span
                                  className={`text-sm font-bold break-words [overflow-wrap:anywhere] ${
                                    item.completed
                                      ? 'line-through text-[#64748B]'
                                      : 'text-[#172033]'
                                  }`}
                                >
                                  {item.subject}
                                </span>
                                <span className="text-[#CBD5E1]" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-xs font-mono tabular-nums font-semibold text-[#0F766E]">
                                  {formatDuration(item.targetMinutes)}
                                </span>
                              </div>
                              {item.topic ? (
                                <p className="mt-0.5 text-xs text-[#64748B] break-words [overflow-wrap:anywhere]">
                                  Topic: {item.topic}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onStartInTimer(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors min-h-[34px]"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              Timer
                            </button>
                            <button
                              type="button"
                              onClick={() => onLogPlanItem(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] hover:bg-[#CCFBF1]/60 border border-[#99F6E4] rounded-lg transition-colors min-h-[34px]"
                            >
                              <NotebookPen className="w-3 h-3" />
                              Log
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeletePlanItem(item.id)}
                              aria-label={`Delete ${item.subject} plan item`}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
