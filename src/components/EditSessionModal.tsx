import { useEffect } from 'react';
import { X } from 'lucide-react';
import { StudySession } from '../types/study';
import { SessionForm } from './SessionForm';

interface EditSessionModalProps {
  session: StudySession | null;
  existingSubjects: string[];
  onSave: (
    id: string,
    updates: {
      date: string;
      subject: string;
      topic?: string;
      durationMinutes: number;
      confidence: 1 | 2 | 3 | 4 | 5;
      notes: string;
    }
  ) => void;
  onClose: () => void;
}

export function EditSessionModal({
  session,
  existingSubjects,
  onSave,
  onClose,
}: EditSessionModalProps) {
  useEffect(() => {
    if (!session) return;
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
  }, [session, onClose]);

  if (!session) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#172554]/35 backdrop-blur-[1px] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_18px_42px_rgba(23,37,84,0.16)] w-full max-w-xl p-4 sm:p-6 my-auto max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E8ECF5]">
          <div className="min-w-0">
            <h2
              id="edit-session-title"
              className="text-lg font-bold tracking-[-0.01em] text-[#172033]"
            >
              {session.source === 'timer' ? 'Edit Timer Session' : 'Edit Study Session'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {session.source === 'timer' && session.timerType
                ? `${session.timerType} · Totals, charts, and smart alerts update immediately.`
                : 'Totals, charts, and smart insights update immediately.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit dialog"
            className="w-10 h-10 flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-[#172033] hover:bg-[#EEF2FF] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <SessionForm
          initialValues={{
            date: session.date,
            subject: session.subject,
            topic: session.topic ?? '',
            durationMinutes: String(session.durationMinutes),
            confidence: session.confidence,
            notes: session.notes,
          }}
          existingSubjects={existingSubjects}
          submitLabel="Save Changes"
          onSubmit={(data) => {
            onSave(session.id, data);
            onClose();
          }}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}
