import { useEffect } from 'react';
import { X } from 'lucide-react';
import { SessionForm } from './SessionForm';
import { getTodayDateString } from '../utils/date';

interface AddSessionModalProps {
  open: boolean;
  existingSubjects: string[];
  prefillSubject?: string;
  prefillTopic?: string;
  prefillDuration?: number;
  onAddSession: (data: {
    date: string;
    subject: string;
    topic?: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes: string;
  }) => void;
  onClose: () => void;
}

export function AddSessionModal({
  open,
  existingSubjects,
  prefillSubject,
  prefillTopic,
  prefillDuration,
  onAddSession,
  onClose,
}: AddSessionModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#172554]/35 backdrop-blur-[1px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-session-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_18px_42px_rgba(23,37,84,0.16)] w-full max-w-xl p-4 sm:p-6 my-auto max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E8ECF5]">
          <div className="min-w-0">
            <h2
              id="add-session-modal-title"
              className="text-lg font-bold tracking-[-0.01em] text-[#172033]"
            >
              Add Study Session
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Totals, charts, weekly goal progress, and smart alerts update immediately.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add session dialog"
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#172033] hover:bg-[#EEF2FF] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <SessionForm
          initialValues={{
            date: getTodayDateString(),
            subject: prefillSubject ?? '',
            topic: prefillTopic ?? '',
            durationMinutes: prefillDuration ? String(prefillDuration) : '45',
            confidence: 3,
            notes: '',
          }}
          existingSubjects={existingSubjects}
          submitLabel="Save Study Session"
          onSubmit={(data) => {
            onAddSession(data);
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
