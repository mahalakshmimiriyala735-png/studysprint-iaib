import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { SessionFormValues } from '../types/study';
import { getTodayDateString, isValidStudyDate } from '../utils/date';

const CONFIDENCE_LABELS: Record<number, { full: string; short: string }> = {
  1: { full: 'Needs major review', short: 'Low' },
  2: { full: 'Shaky', short: 'Shaky' },
  3: { full: 'Moderate', short: 'Okay' },
  4: { full: 'Solid', short: 'Solid' },
  5: { full: 'Mastered', short: 'High' },
};

const QUICK_DURATIONS = [25, 45, 60, 90, 120];

const DEFAULT_SUBJECT_SUGGESTIONS = [
  'Mathematics',
  'Science',
  'Computer Science',
  'History',
  'Literature',
];

interface FormErrors {
  date?: string;
  subject?: string;
  durationMinutes?: string;
  confidence?: string;
}

interface SessionFormProps {
  initialValues?: Partial<SessionFormValues>;
  existingSubjects: string[];
  submitLabel: string;
  onSubmit: (data: {
    date: string;
    subject: string;
    topic?: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes: string;
  }) => void;
  onCancel?: () => void;
  resetOnSubmit?: boolean;
  successMessage?: string | null;
}

export function SessionForm({
  initialValues,
  existingSubjects,
  submitLabel,
  onSubmit,
  onCancel,
  resetOnSubmit = false,
  successMessage = null,
}: SessionFormProps) {
  const todayStr = getTodayDateString();

  const [date, setDate] = useState(initialValues?.date ?? todayStr);
  const [subject, setSubject] = useState(initialValues?.subject ?? '');
  const [topic, setTopic] = useState(initialValues?.topic ?? '');
  const [durationMinutes, setDurationMinutes] = useState(
    initialValues?.durationMinutes ?? '45'
  );
  const [confidence, setConfidence] = useState<number>(initialValues?.confidence ?? 3);
  const [notes, setNotes] = useState(initialValues?.notes ?? '');
  const [errors, setErrors] = useState<FormErrors>({});

  const initDate = initialValues?.date;
  const initSubject = initialValues?.subject;
  const initTopic = initialValues?.topic;
  const initDuration = initialValues?.durationMinutes;
  const initConfidence = initialValues?.confidence;
  const initNotes = initialValues?.notes;

  useEffect(() => {
    if (initDate !== undefined) setDate(initDate);
    if (initSubject !== undefined) setSubject(initSubject);
    if (initTopic !== undefined) setTopic(initTopic);
    if (initDuration !== undefined) setDurationMinutes(initDuration);
    if (initConfidence !== undefined) setConfidence(initConfidence);
    if (initNotes !== undefined) setNotes(initNotes);
    setErrors({});
  }, [initDate, initSubject, initTopic, initDuration, initConfidence, initNotes]);

  const subjectChips = Array.from(
    new Set([...existingSubjects, ...DEFAULT_SUBJECT_SUGGESTIONS])
  ).slice(0, 8);

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    const dateCheck = isValidStudyDate(date, getTodayDateString());
    if (!dateCheck.valid) {
      nextErrors.date = dateCheck.error;
    }

    const trimmedSubject = subject.trim();
    if (!trimmedSubject) {
      nextErrors.subject = 'Subject is required.';
    } else if (trimmedSubject.length > 80) {
      nextErrors.subject = 'Subject must be 80 characters or fewer.';
    }

    const rawDuration = durationMinutes.trim();
    const parsedDuration = Number(rawDuration);
    if (!rawDuration) {
      nextErrors.durationMinutes = 'Study duration is required.';
    } else if (!Number.isFinite(parsedDuration) || parsedDuration <= 0) {
      nextErrors.durationMinutes = 'Duration must be a positive number of minutes.';
    } else if (parsedDuration < 1) {
      nextErrors.durationMinutes = 'Duration must be at least 1 minute.';
    } else if (parsedDuration > 1440) {
      nextErrors.durationMinutes = 'A single session cannot exceed 1440 minutes (24 hours).';
    }

    if (!Number.isInteger(confidence) || confidence < 1 || confidence > 5) {
      nextErrors.confidence = 'Confidence rating must be between 1 and 5.';
    }

    return nextErrors;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const cleanDuration = Math.round(Number(durationMinutes.trim()));
    if (cleanDuration <= 0) {
      setErrors({ durationMinutes: 'Duration must be at least 1 minute.' });
      return;
    }

    const cleanTopic = topic.trim();
    onSubmit({
      date: date.trim(),
      subject: subject.trim(),
      topic: cleanTopic || undefined,
      durationMinutes: cleanDuration,
      confidence: confidence as 1 | 2 | 3 | 4 | 5,
      notes: notes.trim(),
    });

    setErrors({});
    if (resetOnSubmit) {
      setDate(getTodayDateString());
      setSubject('');
      setTopic('');
      setDurationMinutes('45');
      setConfidence(3);
      setNotes('');
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
      {successMessage ? (
        <div
          role="status"
          className="flex items-center gap-3 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#172033] text-sm"
        >
          <span className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </span>
          <span className="font-medium min-w-0 break-words [overflow-wrap:anywhere]">{successMessage}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        {/* Study Date */}
        <div className="min-w-0">
          <label
            htmlFor="session-date"
            className="block text-sm font-semibold text-[#172033] mb-1.5"
          >
            Study date <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="session-date"
            type="date"
            max={todayStr}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              if (errors.date) setErrors((prev) => ({ ...prev, date: undefined }));
            }}
            aria-invalid={Boolean(errors.date)}
            className={`w-full min-w-0 max-w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm bg-[#F8FAFC] focus:bg-white text-[#172033] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
              errors.date ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
            }`}
          />
          {errors.date ? (
            <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.date}
            </p>
          ) : (
            <p className="mt-1 text-xs text-[#64748B]">Today or an earlier calendar date.</p>
          )}
        </div>

        {/* Duration */}
        <div className="min-w-0">
          <label
            htmlFor="session-duration"
            className="block text-sm font-semibold text-[#172033] mb-1.5"
          >
            Duration (minutes) <span className="text-[#DC2626]">*</span>
          </label>
          <input
            id="session-duration"
            type="number"
            min={1}
            max={1440}
            step={1}
            placeholder="e.g. 45"
            value={durationMinutes}
            onChange={(e) => {
              setDurationMinutes(e.target.value);
              if (errors.durationMinutes) {
                setErrors((prev) => ({ ...prev, durationMinutes: undefined }));
              }
            }}
            aria-invalid={Boolean(errors.durationMinutes)}
            className={`w-full min-w-0 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm bg-[#F8FAFC] focus:bg-white text-[#172033] font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
              errors.durationMinutes ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
            }`}
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_DURATIONS.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  setDurationMinutes(String(mins));
                  if (errors.durationMinutes) {
                    setErrors((prev) => ({ ...prev, durationMinutes: undefined }));
                  }
                }}
                className={`px-3 py-1.5 min-h-[36px] text-xs font-mono rounded-lg border transition-colors duration-150 ${
                  Number(durationMinutes) === mins
                    ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5] font-semibold'
                    : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:bg-[#EEF2FF]/60 hover:text-[#172033]'
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>
          {errors.durationMinutes ? (
            <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.durationMinutes}
            </p>
          ) : null}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label
          htmlFor="session-subject"
          className="block text-sm font-semibold text-[#172033] mb-1.5"
        >
          Subject <span className="text-[#DC2626]">*</span>
        </label>
        <input
          id="session-subject"
          type="text"
          placeholder="e.g. Mathematics, Science, Computer Science"
          value={subject}
          onChange={(e) => {
            setSubject(e.target.value);
            if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
          }}
          aria-invalid={Boolean(errors.subject)}
          className={`w-full min-w-0 px-3.5 py-2.5 min-h-[44px] rounded-xl border text-sm bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
            errors.subject ? 'border-[#DC2626]' : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
          }`}
        />
        {subjectChips.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {subjectChips.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setSubject(item);
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                className={`px-3 py-1.5 min-h-[36px] text-xs rounded-lg border transition-colors duration-150 ${
                  subject.trim().toLowerCase() === item.toLowerCase()
                    ? 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E] font-semibold'
                    : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:bg-[#EEF2FF]/60 hover:text-[#172033]'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        ) : null}
        {errors.subject ? (
          <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.subject}
          </p>
        ) : null}
      </div>

      {/* Topic */}
      <div>
        <label
          htmlFor="session-topic"
          className="block text-sm font-semibold text-[#172033] mb-1.5"
        >
          Topic <span className="text-[#64748B] font-normal">(optional)</span>
        </label>
        <input
          id="session-topic"
          type="text"
          maxLength={120}
          placeholder="e.g. Integration by parts, Thermodynamics, Graph traversal"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="w-full min-w-0 px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] text-sm bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
        />
      </div>

      {/* Confidence Rating 1-5 */}
      <div>
        <span className="block text-sm font-semibold text-[#172033] mb-2">
          Confidence rating (1 to 5) <span className="text-[#DC2626]">*</span>
        </span>
        <div
          className="grid grid-cols-5 gap-1.5 sm:gap-2"
          role="radiogroup"
          aria-label="Confidence rating from 1 to 5"
        >
          {[1, 2, 3, 4, 5].map((rating) => {
            const active = confidence === rating;
            return (
              <button
                key={rating}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  setConfidence(rating);
                  if (errors.confidence) {
                    setErrors((prev) => ({ ...prev, confidence: undefined }));
                  }
                }}
                className={`py-2 px-1 sm:py-2.5 sm:px-1.5 rounded-xl border text-center transition-all duration-150 min-h-[54px] min-w-0 focus-visible:outline-2 focus-visible:outline-[#4F46E5] ${
                  active
                    ? 'bg-[#4F46E5] border-[#4338CA] text-white font-semibold shadow-[0_3px_10px_rgba(79,70,229,0.28)]'
                    : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#172033] hover:bg-[#EEF2FF]/70 hover:border-[#C7D2FE]'
                }`}
              >
                <span className="block font-mono text-sm sm:text-base tabular-nums leading-tight">
                  {rating}
                </span>
                <span
                  className={`block text-[10px] sm:text-[11px] leading-tight mt-0.5 break-words ${
                    active ? 'text-indigo-100 font-medium' : 'text-[#64748B]'
                  }`}
                >
                  {CONFIDENCE_LABELS[rating]?.short}
                </span>
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-[#64748B]">
          <span>
            Selected: <strong className="font-mono tabular-nums text-[#172033]">{confidence} / 5</strong> — {CONFIDENCE_LABELS[confidence]?.full ?? 'Custom'}
          </span>
        </div>
        {errors.confidence ? (
          <p className="mt-1.5 text-xs text-[#DC2626] flex items-center gap-1" role="alert">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.confidence}
          </p>
        ) : null}
      </div>

      {/* Optional Notes */}
      <div>
        <label
          htmlFor="session-notes"
          className="block text-sm font-semibold text-[#172033] mb-1.5"
        >
          Notes <span className="text-[#64748B] font-normal">(optional)</span>
        </label>
        <textarea
          id="session-notes"
          rows={3}
          placeholder="Topics covered, exercises finished, or areas to revisit..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] text-sm bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-3 border-t border-[#E8ECF5]">
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F8FAFC] hover:border-[#CBD5E1] transition-all duration-150 min-h-[44px]"
          >
            Cancel
          </button>
        ) : null}
        <button
          type="submit"
          className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 min-h-[44px] whitespace-nowrap"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
