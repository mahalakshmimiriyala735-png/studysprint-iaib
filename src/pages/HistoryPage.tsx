import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  History,
  Hourglass,
  NotebookPen,
  Pencil,
  Plus,
  Search,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageId, StudySession } from '../types/study';
import {
  addDaysToDateString,
  formatDisplayDate,
  formatDuration,
  getTodayDateString,
} from '../utils/date';

export type HistoryTab = 'manual' | 'timer';

interface HistoryPageProps {
  sessions: StudySession[];
  existingSubjects: string[];
  initialTab?: HistoryTab;
  onTabChange?: (tab: HistoryTab) => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (id: string) => void;
  onOpenAddSession: () => void;
  onNavigate: (page: PageId) => void;
  onLoadDemoData: () => void;
}

export function HistoryPage({
  sessions,
  existingSubjects,
  initialTab = 'manual',
  onTabChange,
  onEditSession,
  onDeleteSession,
  onOpenAddSession,
  onNavigate,
  onLoadDemoData,
}: HistoryPageProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [sessionToDelete, setSessionToDelete] = useState<StudySession | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (
      subjectFilter !== 'all' &&
      !existingSubjects.some((s) => s.toLowerCase() === subjectFilter.toLowerCase())
    ) {
      setSubjectFilter('all');
    }
  }, [existingSubjects, subjectFilter]);

  const handleSelectTab = (next: HistoryTab) => {
    setActiveTab(next);
    onTabChange?.(next);
  };

  const todayStr = getTodayDateString();

  // Strictly separate Manual Sessions (default / source !== 'timer') vs Timer Sessions (source === 'timer')
  const manualSessions = useMemo(
    () => sessions.filter((s) => s.source !== 'timer'),
    [sessions]
  );
  const timerSessions = useMemo(
    () => sessions.filter((s) => s.source === 'timer'),
    [sessions]
  );

  const tabSessions = activeTab === 'manual' ? manualSessions : timerSessions;

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    startDate !== '' ||
    endDate !== '' ||
    subjectFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setSubjectFilter('all');
  };

  const applyRangePreset = (days: 7 | 30) => {
    setStartDate(addDaysToDateString(todayStr, -(days - 1)));
    setEndDate(todayStr);
  };

  const hasInvertedDateRange = Boolean(startDate && endDate && startDate > endDate);

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tabSessions.filter((session) => {
      if (query) {
        const matchesSubject = session.subject.toLowerCase().includes(query);
        const matchesTopic = (session.topic ?? '').toLowerCase().includes(query);
        const matchesNotes = (session.notes ?? '').toLowerCase().includes(query);
        const matchesTimerType = (session.timerType ?? '').toLowerCase().includes(query);
        if (!matchesSubject && !matchesTopic && !matchesNotes && !matchesTimerType) return false;
      }
      if (subjectFilter !== 'all') {
        if (session.subject.trim().toLowerCase() !== subjectFilter.toLowerCase()) {
          return false;
        }
      }
      if (startDate && session.date < startDate) {
        return false;
      }
      if (endDate && session.date > endDate) {
        return false;
      }
      return true;
    });
  }, [tabSessions, searchQuery, subjectFilter, startDate, endDate]);

  const filteredTotalMinutes = filteredSessions.reduce(
    (acc, s) => acc + s.durationMinutes,
    0
  );

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Desktop Header (mobile uses top navy Study History bar) */}
      <div className="space-y-1">
        <div className="hidden sm:flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#172033] leading-tight">
            Study History
          </h1>
          <div className="flex items-center gap-2">
            {activeTab === 'timer' ? (
              <button
                type="button"
                onClick={() => onNavigate('timer')}
                className="justify-center inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] shadow-[0_2px_10px_rgba(15,118,110,0.24)] rounded-xl transition-all duration-150 whitespace-nowrap min-h-[40px]"
              >
                <Swords className="w-4 h-4 shrink-0" />
                Open Focus Timer
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAddSession}
                className="justify-center inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 whitespace-nowrap min-h-[40px]"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Add Study Session
              </button>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm text-[#64748B]">
            Browse manual logs and completed focus timer sessions separately, newest first.
          </p>
          {activeTab === 'timer' ? (
            <button
              type="button"
              onClick={() => onNavigate('timer')}
              className="sm:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#0F766E] rounded-lg whitespace-nowrap min-h-[34px] shrink-0"
            >
              <Swords className="w-3.5 h-3.5 shrink-0" />
              Timer
            </button>
          ) : null}
        </div>
      </div>

      {/* Category Switcher Tabs */}
      <div
        className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 bg-[#E8ECF5]/80 border border-[#E8ECF5] rounded-2xl"
        role="tablist"
        aria-label="History session categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'manual'}
          onClick={() => handleSelectTab('manual')}
          className={`min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-[11px] sm:text-sm rounded-xl transition-all duration-150 leading-tight text-center min-h-[40px] ${
            activeTab === 'manual'
              ? 'bg-white text-[#4F46E5] sm:text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
              : 'text-[#64748B] font-medium hover:text-[#172033]'
          }`}
        >
          <NotebookPen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#4F46E5] shrink-0" />
          <span>Manual Sessions</span>
          <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[#64748B] shrink-0">
            ({manualSessions.length})
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'timer'}
          onClick={() => handleSelectTab('timer')}
          className={`min-w-0 inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 text-[11px] sm:text-sm rounded-xl transition-all duration-150 leading-tight text-center min-h-[40px] ${
            activeTab === 'timer'
              ? 'bg-white text-[#172033] font-semibold shadow-[0_1px_3px_rgba(23,37,84,0.08)]'
              : 'text-[#64748B] font-medium hover:text-[#172033]'
          }`}
        >
          <Hourglass className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0F766E] shrink-0" />
          <span>Timer Sessions</span>
          <span className="font-mono text-[11px] sm:text-xs tabular-nums text-[#64748B] shrink-0">
            ({timerSessions.length})
          </span>
        </button>
      </div>

      {/* Category Empty State */}
      {tabSessions.length === 0 ? (
        <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-8 sm:p-10 text-center max-w-xl mx-auto">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto ${
              activeTab === 'timer'
                ? 'bg-[#F0FDFA] text-[#0F766E]'
                : 'bg-[#EEF2FF] text-[#4F46E5]'
            }`}
          >
            {activeTab === 'timer' ? (
              <Hourglass className="w-6 h-6" />
            ) : (
              <History className="w-6 h-6" />
            )}
          </div>
          <h2 className="mt-4 text-lg font-bold tracking-[-0.015em] text-[#172033]">
            {activeTab === 'timer'
              ? 'No completed timer sessions yet'
              : 'No manual study sessions yet'}
          </h2>
          <p className="mt-1.5 text-sm text-[#64748B]">
            {activeTab === 'timer'
              ? 'Complete a focus sprint in Focus Timer and save it to track timer-based sessions here.'
              : 'Log a study session manually or load sample data to preview how records are organized.'}
          </p>
          <div className="mt-5 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3">
            {activeTab === 'timer' ? (
              <button
                type="button"
                onClick={() => onNavigate('timer')}
                className="px-4.5 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl shadow-[0_2px_10px_rgba(15,118,110,0.24)] transition-all duration-150 min-h-[44px]"
              >
                Open Focus Timer
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenAddSession}
                  className="px-4.5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-xl shadow-[0_2px_10px_rgba(37,99,235,0.28)] transition-all duration-150 min-h-[44px]"
                >
                  Add First Session
                </button>
                <button
                  type="button"
                  onClick={onLoadDemoData}
                  className="px-4.5 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F5F7FC] hover:border-[#CBD5E1] transition-all duration-150 min-h-[44px]"
                >
                  Load Demo Data
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Search & Filter Toolbar */}
          <section
            aria-label="Search and filter study history"
            className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-3 sm:space-y-4"
          >
            <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3 items-end">
              <div className="col-span-2 md:col-span-5 relative min-w-0">
                <label htmlFor="history-search" className="sr-only">
                  Search {activeTab === 'timer' ? 'timer' : 'manual'} sessions
                </label>
                <Search className="w-4 h-4 text-[#4F46E5] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="history-search"
                  type="text"
                  placeholder={
                    activeTab === 'timer'
                      ? 'Search subject, topic, timer type, or notes...'
                      : 'Search subject, topic, or notes...'
                  }
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full min-w-0 pl-10 pr-10 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#94A3B8] hover:text-[#172033]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}
              </div>

              <div className="col-span-2 md:col-span-3 min-w-0">
                <label htmlFor="history-subject-filter" className="sr-only">
                  Filter by subject
                </label>
                <select
                  id="history-subject-filter"
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="w-full min-w-0 px-3 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                >
                  <option value="all">All subjects</option>
                  {existingSubjects.map((subj) => (
                    <option key={subj} value={subj}>
                      {subj}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-span-2 min-[360px]:col-span-1 md:col-span-2 min-w-0">
                <label
                  htmlFor="history-start-date"
                  className="block md:sr-only text-[11px] font-medium text-[#64748B] mb-1"
                >
                  From date
                </label>
                <input
                  id="history-start-date"
                  type="date"
                  aria-label="From date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full min-w-0 max-w-full px-2.5 sm:px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-mono tabular-nums rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                />
              </div>

              <div className="col-span-2 min-[360px]:col-span-1 md:col-span-2 min-w-0">
                <label
                  htmlFor="history-end-date"
                  className="block md:sr-only text-[11px] font-medium text-[#64748B] mb-1"
                >
                  To date
                </label>
                <input
                  id="history-end-date"
                  type="date"
                  aria-label="To date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full min-w-0 max-w-full px-2.5 sm:px-3 py-2.5 min-h-[44px] text-xs sm:text-sm font-mono tabular-nums rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[#64748B] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
                  Quick range:
                </span>
                <button
                  type="button"
                  onClick={() => applyRangePreset(7)}
                  className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E8ECF5] bg-[#F8FAFC] text-[#172033] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] hover:text-[#4F46E5] transition-colors"
                >
                  Last 7 days
                </button>
                <button
                  type="button"
                  onClick={() => applyRangePreset(30)}
                  className="px-3 py-1.5 min-h-[36px] rounded-lg border border-[#E8ECF5] bg-[#F8FAFC] text-[#172033] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] hover:text-[#4F46E5] transition-colors"
                >
                  Last 30 days
                </button>
                {hasActiveFilters ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg text-[#4F46E5] hover:bg-[#EEF2FF] font-semibold transition-colors"
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>

              <div className="font-mono tabular-nums text-[#64748B]">
                Showing {filteredSessions.length} of {tabSessions.length}{' '}
                {activeTab === 'timer' ? 'timer sessions' : 'manual sessions'} (
                {formatDuration(filteredTotalMinutes)})
              </div>
            </div>
          </section>

          {/* Filtered Empty State */}
          {filteredSessions.length === 0 ? (
            <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-8 text-center">
              <p className="text-base font-bold text-[#172033]">
                No {activeTab === 'timer' ? 'timer' : 'manual'} sessions match your filters
              </p>
              <p className="mt-1 text-sm text-[#64748B]">
                {hasInvertedDateRange
                  ? 'From date is later than To date. Swap or reset dates to view sessions.'
                  : 'Try adjusting your search keywords or expanding the date range.'}
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 px-4 py-2 text-sm font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors duration-150 min-h-[40px]"
              >
                Reset Search &amp; Filters
              </button>
            </div>
          ) : (
            <section
              className="space-y-3"
              aria-label={
                activeTab === 'timer' ? 'Timer sessions list' : 'Manual sessions list'
              }
            >
              {filteredSessions.map((session) => {
                const isTimer = session.source === 'timer';
                return (
                  <article
                    key={session.id}
                    className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] hover:shadow-[0_8px_20px_rgba(23,37,84,0.06)] hover:border-[#CBD5E1] transition-all duration-150 p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4"
                  >
                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span
                        className={`hidden sm:flex w-10 h-10 rounded-xl items-center justify-center shrink-0 mt-0.5 ${
                          isTimer
                            ? 'bg-[#F0FDFA] text-[#0F766E]'
                            : 'bg-[#EEF2FF] text-[#4F46E5]'
                        }`}
                      >
                        {isTimer ? (
                          <Hourglass className="w-[18px] h-[18px]" />
                        ) : (
                          <NotebookPen className="w-[18px] h-[18px]" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <h3 className="text-[15px] sm:text-base font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
                            {session.subject}
                          </h3>
                          <span className="text-[#64748B]" aria-hidden="true">·</span>
                          <span className="font-mono text-xs tabular-nums text-[#64748B]">
                            {formatDisplayDate(session.date)}
                          </span>
                          <span className="text-[#64748B]" aria-hidden="true">·</span>
                          <span className="font-mono text-xs tabular-nums font-semibold text-[#0F766E]">
                            {session.durationMinutes} mins ({formatDuration(session.durationMinutes)})
                          </span>

                          {isTimer ? (
                            <>
                              <span className="text-[#64748B]" aria-hidden="true">·</span>
                              <span className="text-xs font-semibold text-[#4F46E5] break-words">
                                {session.timerType ?? 'Focus Timer'}
                              </span>
                            </>
                          ) : null}

                          <span className="text-[#64748B]" aria-hidden="true">·</span>
                          <span
                            className={`font-mono text-xs tabular-nums font-medium ${
                              session.confidence <= 2
                                ? 'text-[#B45309]'
                                : session.confidence >= 4
                                  ? 'text-[#15803D]'
                                  : 'text-[#172033]'
                            }`}
                          >
                            Confidence {session.confidence}/5
                          </span>

                          {session.isDemo ? (
                            <>
                              <span className="text-[#64748B]" aria-hidden="true">·</span>
                              <span className="text-xs text-[#64748B]">Sample data</span>
                            </>
                          ) : null}
                        </div>

                        {session.topic ? (
                          <div className="mt-1 text-xs sm:text-[13px] font-medium text-[#172033] break-words [overflow-wrap:anywhere]">
                            Topic: {session.topic}
                          </div>
                        ) : null}

                        <p className="mt-1.5 text-xs sm:text-sm text-[#64748B] leading-relaxed break-words [overflow-wrap:anywhere]">
                          {session.notes ? (
                            session.notes
                          ) : (
                            <span className="italic text-[#64748B]">No notes added.</span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-[#E8ECF5] shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditSession(session)}
                        aria-label={`Edit ${session.subject} session on ${session.date}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#EEF2FF] hover:border-[#C7D2FE] hover:text-[#4F46E5] transition-all min-h-[42px] sm:min-h-[38px]"
                      >
                        <Pencil className="w-3.5 h-3.5 text-[#4F46E5]" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSessionToDelete(session)}
                        aria-label={`Delete ${session.subject} session on ${session.date}`}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#DC2626] bg-white border border-[#FECACA] rounded-xl hover:bg-[#FEF2F2] transition-colors min-h-[42px] sm:min-h-[38px]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(sessionToDelete)}
        title={`Delete ${sessionToDelete?.source === 'timer' ? 'timer' : 'study'} session?`}
        description={
          sessionToDelete
            ? `This will permanently remove your ${sessionToDelete.durationMinutes}-minute ${sessionToDelete.subject} session from ${formatDisplayDate(sessionToDelete.date)} and recalculate your dashboard totals.`
            : ''
        }
        confirmLabel="Delete Session"
        tone="danger"
        onConfirm={() => {
          if (sessionToDelete) {
            onDeleteSession(sessionToDelete.id);
            setSessionToDelete(null);
          }
        }}
        onCancel={() => setSessionToDelete(null)}
      />
    </div>
  );
}
