import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { ConfirmDialog } from './ConfirmDialog';
import { ExamItem } from '../types/study';
import {
  diffCalendarDays,
  formatDisplayDate,
  getTodayDateString,
  isValidExamDate,
} from '../utils/date';

interface ExamCountdownManagerProps {
  exams: ExamItem[];
  existingSubjects: string[];
  onAddExam: (exam: {
    name: string;
    date: string;
    subject?: string;
    notes?: string;
  }) => void;
  onDeleteExam: (id: string) => void;
  title?: string;
  subtitle?: string;
  datalistId?: string;
  onNotify?: (message: string) => void;
}

export function ExamCountdownManager({
  exams,
  existingSubjects,
  onAddExam,
  onDeleteExam,
  title = 'Exam Countdowns',
  subtitle = 'Add upcoming exam dates to track preparation days remaining.',
  datalistId = 'exam-subject-suggestions',
  onNotify,
}: ExamCountdownManagerProps) {
  const todayStr = getTodayDateString();

  const [examName, setExamName] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examSubject, setExamSubject] = useState('');
  const [examNotes, setExamNotes] = useState('');
  const [examErrors, setExamErrors] = useState<{ name?: string; date?: string }>({});
  const [examToDelete, setExamToDelete] = useState<ExamItem | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  const sortedExams = useMemo(() => {
    return [...exams]
      .map((exam) => ({
        exam,
        daysRemaining: diffCalendarDays(todayStr, exam.date),
      }))
      .sort((a, b) => {
        const aPast = a.daysRemaining < 0;
        const bPast = b.daysRemaining < 0;
        if (aPast !== bPast) return aPast ? 1 : -1;
        return a.daysRemaining - b.daysRemaining;
      });
  }, [exams, todayStr]);

  const handleAddExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; date?: string } = {};
    if (!examName.trim()) {
      nextErrors.name = 'Exam name is required.';
    }
    const dateCheck = isValidExamDate(examDate);
    if (!dateCheck.valid) {
      nextErrors.date = dateCheck.error;
    }
    if (Object.keys(nextErrors).length > 0) {
      setExamErrors(nextErrors);
      return;
    }

    onAddExam({
      name: examName.trim(),
      date: examDate.trim(),
      subject: examSubject.trim() || undefined,
      notes: examNotes.trim() || undefined,
    });

    const addedName = examName.trim();
    setExamName('');
    setExamDate('');
    setExamSubject('');
    setExamNotes('');
    setExamErrors({});
    const msg = `Exam countdown "${addedName}" added.`;
    if (onNotify) {
      onNotify(msg);
    } else {
      setLocalSuccess(msg);
    }
  };

  return (
    <>
      <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#E8ECF5]">
          <span className="w-9 h-9 rounded-xl bg-white border border-[#E8ECF5] p-1 flex items-center justify-center shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/image_717db4d7.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-full"
            />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-[-0.01em] text-[#172033]">
              {title}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
          </div>
        </div>

        {!onNotify && localSuccess ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2.5 p-3 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#172033] text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="font-medium break-words [overflow-wrap:anywhere]">{localSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setLocalSuccess(null)}
              className="text-xs font-semibold text-[#15803D] hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <form onSubmit={handleAddExamSubmit} noValidate className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor={`${datalistId}-name`}
                className="block text-xs font-semibold text-[#172033] mb-1"
              >
                Exam name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id={`${datalistId}-name`}
                type="text"
                placeholder="e.g. Science Midterm"
                value={examName}
                onChange={(e) => {
                  setExamName(e.target.value);
                  if (examErrors.name) setExamErrors((p) => ({ ...p, name: undefined }));
                }}
                className={`w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                  examErrors.name ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
                }`}
              />
              {examErrors.name ? (
                <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {examErrors.name}
                </p>
              ) : null}
            </div>

            <div className="min-w-0">
              <label
                htmlFor={`${datalistId}-date`}
                className="block text-xs font-semibold text-[#172033] mb-1"
              >
                Exam date <span className="text-[#DC2626]">*</span>
              </label>
              <input
                id={`${datalistId}-date`}
                type="date"
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  if (examErrors.date) setExamErrors((p) => ({ ...p, date: undefined }));
                }}
                className={`w-full min-w-0 max-w-full px-3 py-2 min-h-[42px] text-sm font-mono tabular-nums rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                  examErrors.date ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
                }`}
              />
              {examErrors.date ? (
                <p className="mt-1 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {examErrors.date}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor={`${datalistId}-subject`}
                className="block text-xs font-semibold text-[#172033] mb-1"
              >
                Subject <span className="text-[#64748B] font-normal">(optional)</span>
              </label>
              <input
                id={`${datalistId}-subject`}
                type="text"
                list={datalistId}
                placeholder="e.g. Science"
                value={examSubject}
                onChange={(e) => setExamSubject(e.target.value)}
                className="w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
              />
              <datalist id={datalistId}>
                {existingSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div className="min-w-0">
              <label
                htmlFor={`${datalistId}-notes`}
                className="block text-xs font-semibold text-[#172033] mb-1"
              >
                Notes <span className="text-[#64748B] font-normal">(optional)</span>
              </label>
              <input
                id={`${datalistId}-notes`}
                type="text"
                placeholder="Chapters or room..."
                value={examNotes}
                onChange={(e) => setExamNotes(e.target.value)}
                className="w-full min-w-0 px-3 py-2 min-h-[42px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] shadow-[0_2px_10px_rgba(79,70,229,0.28)] rounded-xl transition-all min-h-[42px]"
          >
            <Plus className="w-4 h-4" />
            Add Exam Countdown
          </button>
        </form>

        {/* Saved Exams List */}
        <div className="pt-2 space-y-2.5">
          {sortedExams.length === 0 ? (
            <div className="rounded-xl border border-[#E8ECF5] bg-[#F8FAFC] p-5 text-center text-xs sm:text-sm text-[#64748B]">
              No upcoming exams scheduled yet.
            </div>
          ) : (
            sortedExams.map(({ exam, daysRemaining }) => {
              const isPast = daysRemaining < 0;
              const isToday = daysRemaining === 0;
              const isUrgent = daysRemaining > 0 && daysRemaining <= 7;

              return (
                <div
                  key={exam.id}
                  className="rounded-xl border border-[#E8ECF5] bg-white p-3 sm:p-3.5 flex items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-bold text-[#172033] break-words [overflow-wrap:anywhere]">
                        {exam.name}
                      </span>
                      {exam.subject ? (
                        <>
                          <span className="text-[#CBD5E1]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[#64748B] break-words [overflow-wrap:anywhere]">{exam.subject}</span>
                        </>
                      ) : null}
                      {exam.isDemo ? (
                        <>
                          <span className="text-[#CBD5E1]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[11px] text-[#64748B]">Sample data</span>
                        </>
                      ) : null}
                    </div>
                    <div className="mt-0.5 text-xs font-mono tabular-nums text-[#64748B]">
                      {formatDisplayDate(exam.date)}
                    </div>
                    {exam.notes ? (
                      <p className="mt-1 text-xs text-[#64748B] break-words [overflow-wrap:anywhere]">{exam.notes}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                    <div
                      className={`px-2 sm:px-2.5 py-1.5 rounded-lg border text-right min-w-[64px] sm:min-w-[74px] ${
                        isPast
                          ? 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B]'
                          : isToday
                            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                            : isUrgent
                              ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                              : 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5]'
                      }`}
                    >
                      <div className="text-sm font-bold font-mono tabular-nums leading-tight">
                        {isPast
                          ? `${Math.abs(daysRemaining)}d ago`
                          : isToday
                            ? 'Today'
                            : `${daysRemaining}d`}
                      </div>
                      <div className="text-[10px]">
                        {isPast ? 'Done' : isToday ? 'Exam day' : 'left'}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExamToDelete(exam)}
                      aria-label={`Delete exam ${exam.name}`}
                      className="w-9 h-9 flex items-center justify-center rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(examToDelete)}
        title="Remove exam countdown?"
        description={
          examToDelete
            ? `Remove "${examToDelete.name}" (${formatDisplayDate(examToDelete.date)}) from your exam countdown list?`
            : ''
        }
        confirmLabel="Remove Exam"
        tone="danger"
        onConfirm={() => {
          if (examToDelete) {
            onDeleteExam(examToDelete.id);
            setExamToDelete(null);
          }
        }}
        onCancel={() => setExamToDelete(null)}
      />
    </>
  );
}
