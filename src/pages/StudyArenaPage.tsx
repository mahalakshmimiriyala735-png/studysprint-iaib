import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Brain,
  CheckCircle2,
  Coffee,
  History,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Timer as TimerIcon,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ExamCountdownManager } from '../components/ExamCountdownManager';
import { SessionForm } from '../components/SessionForm';
import { WeeklyPlanner } from '../components/WeeklyPlanner';
import { ExamItem, WeekdayId, WeeklyPlanItem } from '../types/study';
import { getTodayDateString } from '../utils/date';

export type ArenaTab = 'timer' | 'session' | 'exam' | 'planner';

export interface TimerPreset {
  id: string;
  label: string;
  minutes: number;
  isBreak?: boolean;
}

export const TIMER_PRESETS: TimerPreset[] = [
  { id: 'focus-25', label: '25m Focus', minutes: 25 },
  { id: 'deep-50', label: '50m Deep Work', minutes: 50 },
  { id: 'sprint-15', label: '15m Sprint', minutes: 15 },
  { id: 'break-5', label: '5m Short Break', minutes: 5, isBreak: true },
  { id: 'long-break-15', label: '15m Long Break', minutes: 15, isBreak: true },
];

const RING_RADIUS = 104;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface StudyArenaPageProps {
  initialTab?: ArenaTab;
  totalSeconds: number;
  secondsLeft: number;
  isRunning: boolean;
  hasStarted: boolean;
  soundEnabled: boolean;
  subject: string;
  modeLabel: string;
  isBreakMode: boolean;
  isCompletedSaved: boolean;
  existingSubjects: string[];
  exams: ExamItem[];
  plannerItems: WeeklyPlanItem[];
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSelectMode: (minutes: number, label: string, isBreak?: boolean) => void;
  onChangeSubject: (subject: string) => void;
  onToggleSound: () => void;
  onSaveCompletedTimerSession: (data: {
    subject: string;
    minutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    timerType: string;
  }) => boolean;
  onAddSession: (data: {
    date: string;
    subject: string;
    topic?: string;
    durationMinutes: number;
    confidence: 1 | 2 | 3 | 4 | 5;
    notes: string;
  }) => void;
  onAddExam: (exam: {
    name: string;
    date: string;
    subject?: string;
    notes?: string;
  }) => void;
  onDeleteExam: (id: string) => void;
  onAddPlanItem: (data: {
    day: WeekdayId;
    subject: string;
    topic?: string;
    targetMinutes: number;
  }) => void;
  onTogglePlanItem: (id: string) => void;
  onDeletePlanItem: (id: string) => void;
  onClearCompletedPlanItems: () => void;
  onViewTimerHistory: () => void;
  onViewManualHistory: () => void;
}

export function StudyArenaPage({
  initialTab = 'timer',
  totalSeconds,
  secondsLeft,
  isRunning,
  hasStarted,
  soundEnabled,
  subject,
  modeLabel,
  isBreakMode,
  isCompletedSaved,
  existingSubjects,
  exams,
  plannerItems,
  onStart,
  onPause,
  onResume,
  onReset,
  onSelectMode,
  onChangeSubject,
  onToggleSound,
  onSaveCompletedTimerSession,
  onAddSession,
  onAddExam,
  onDeleteExam,
  onAddPlanItem,
  onTogglePlanItem,
  onDeletePlanItem,
  onClearCompletedPlanItems,
  onViewTimerHistory,
  onViewManualHistory,
}: StudyArenaPageProps) {
  const [activeTab, setActiveTab] = useState<ArenaTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Timer state
  const [customMinutes, setCustomMinutes] = useState(String(Math.round(totalSeconds / 60)));
  const [customError, setCustomError] = useState<string | null>(null);
  const [completionConfidence, setCompletionConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [subjectError, setSubjectError] = useState<string | null>(null);

  // Manual study session inline tab state
  const [sessionSuccess, setSessionSuccess] = useState<string | null>(null);
  const [sessionPrefill, setSessionPrefill] = useState<{
    subject?: string;
    topic?: string;
    durationMinutes?: string;
  }>({});

  useEffect(() => {
    if (activeTab !== 'session' && sessionSuccess) {
      setSessionSuccess(null);
    }
  }, [activeTab, sessionSuccess]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const totalMinutes = Math.max(1, Math.round(totalSeconds / 60));
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  const progressRatio =
    totalSeconds > 0 ? Math.min(1, Math.max(0, elapsedSeconds / totalSeconds)) : 0;
  const progressPercent = Math.round(progressRatio * 100);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - progressRatio);

  const isCompleted = secondsLeft === 0 && hasStarted;

  const quickSubjects = Array.from(
    new Set([
      ...existingSubjects,
      'Mathematics',
      'Science',
      'Computer Science',
      'History',
      'Literature',
    ])
  ).slice(0, 6);

  const handleApplyCustom = () => {
    const parsed = Number(customMinutes);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 180) {
      setCustomError('Enter a duration between 1 and 180 minutes.');
      return;
    }
    const clean = Math.round(parsed);
    setCustomError(null);
    onSelectMode(clean, `Custom ${clean}m`, false);
  };

  const handleSaveCompleted = () => {
    const trimmed = subject.trim();
    if (!trimmed) {
      setSubjectError('Please enter or pick a subject before saving this completed focus session.');
      return;
    }
    setSubjectError(null);
    onSaveCompletedTimerSession({
      subject: trimmed,
      minutes: totalMinutes,
      confidence: completionConfidence,
      timerType: modeLabel,
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-3.5 sm:space-y-5">
      {/* Desktop Arena Header (mobile uses top navy Focus Timer header) */}
      <div className="hidden sm:flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#172033] leading-tight">
            Study Arena
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Run a focus timer, log a study session, schedule exams, or organize your weekly plan.
          </p>
        </div>

        {activeTab === 'timer' ? (
          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
            className="self-start inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#172033] bg-white border border-[#E8ECF5] rounded-xl hover:bg-[#F8FAFF] hover:border-[#CBD5E1] transition-colors shrink-0 min-h-[40px] shadow-[0_1px_2px_rgba(23,37,84,0.03)]"
          >
            {soundEnabled ? (
              <>
                <span className="w-6 h-6 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                  <Volume2 className="w-3.5 h-3.5" />
                </span>
                Sound on
              </>
            ) : (
              <>
                <span className="w-6 h-6 rounded-lg bg-[#F1F5F9] text-[#64748B] flex items-center justify-center">
                  <VolumeX className="w-3.5 h-3.5" />
                </span>
                Muted
              </>
            )}
          </button>
        ) : null}
      </div>

      {/* Compact Mobile 4-Option Cards (< sm) */}
      <div
        role="tablist"
        aria-label="Focus Timer options"
        className="sm:hidden grid grid-cols-2 gap-2.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'timer'}
          onClick={() => setActiveTab('timer')}
          className={`flex items-center gap-2.5 p-2.5 rounded-[18px] border text-left transition-all duration-150 min-h-[60px] min-w-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'timer'
              ? 'bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-[#E0E7FF]/80 border-[#4F46E5] text-[#172033] shadow-[0_6px_16px_rgba(79,70,229,0.14)]'
              : 'bg-gradient-to-br from-[#F7F9FF] via-white to-[#EEF2FF]/70 border-[#DCE4FA] text-[#172033] shadow-[0_2px_8px_rgba(79,70,229,0.05)] hover:border-[#A5B4FC]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 ${
              activeTab === 'timer'
                ? 'border-[#4F46E5]/45 shadow-[0_1px_4px_rgba(79,70,229,0.14)]'
                : 'border-[#DCE4FA]'
            }`}
          >
            <img
              src="/assets/aistudio/image_cd1ca1ac.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12.5px] font-bold tracking-[-0.01em] text-[#172033] truncate">
                Timer
              </span>
              {isRunning ? (
                <span className="text-[10px] font-mono tabular-nums font-semibold text-[#0F766E] shrink-0">
                  {formattedTime}
                </span>
              ) : null}
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-tight truncate">
              Focus blocks
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'session'}
          onClick={() => setActiveTab('session')}
          className={`flex items-center gap-2.5 p-2.5 rounded-[18px] border text-left transition-all duration-150 min-h-[60px] min-w-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'session'
              ? 'bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-[#DBEAFE]/80 border-[#2563EB] text-[#172033] shadow-[0_6px_16px_rgba(37,99,235,0.14)]'
              : 'bg-gradient-to-br from-[#F7FAFF] via-white to-[#EFF6FF]/80 border-[#DBEAFE] text-[#172033] shadow-[0_2px_8px_rgba(37,99,235,0.05)] hover:border-[#93C5FD]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 ${
              activeTab === 'session'
                ? 'border-[#2563EB]/45 shadow-[0_1px_4px_rgba(37,99,235,0.14)]'
                : 'border-[#DBEAFE]'
            }`}
          >
            <img
              src="/assets/aistudio/image_fe42765f.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-bold tracking-[-0.01em] text-[#172033] truncate">
              Add Session
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-tight truncate">
              Log study time
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'planner'}
          onClick={() => setActiveTab('planner')}
          className={`flex items-center gap-2.5 p-2.5 rounded-[18px] border text-left transition-all duration-150 min-h-[60px] min-w-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'planner'
              ? 'bg-gradient-to-br from-[#F0FDFA] via-[#F7FEFC] to-[#CCFBF1]/80 border-[#0F766E] text-[#172033] shadow-[0_6px_16px_rgba(15,118,110,0.14)]'
              : 'bg-gradient-to-br from-[#F5FEFC] via-white to-[#F0FDFA]/85 border-[#CCFBF1] text-[#172033] shadow-[0_2px_8px_rgba(15,118,110,0.05)] hover:border-[#5EEAD4]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 ${
              activeTab === 'planner'
                ? 'border-[#0F766E]/45 shadow-[0_1px_4px_rgba(15,118,110,0.14)]'
                : 'border-[#CCFBF1]'
            }`}
          >
            <img
              src="/assets/aistudio/image_1b79c1d5.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12.5px] font-bold tracking-[-0.01em] text-[#172033] truncate">
                Planner
              </span>
              <span className="text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md bg-white/90 border border-[#99F6E4]/80 text-[#0F766E] shrink-0">
                {plannerItems.length}
              </span>
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-tight truncate">
              Weekly blocks
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exam'}
          onClick={() => setActiveTab('exam')}
          className={`flex items-center gap-2.5 p-2.5 rounded-[18px] border text-left transition-all duration-150 min-h-[60px] min-w-0 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'exam'
              ? 'bg-gradient-to-br from-[#FFF1F2] via-[#FFF8F9] to-[#FFE4E6]/85 border-[#E11D48] text-[#172033] shadow-[0_6px_16px_rgba(225,29,72,0.12)]'
              : 'bg-gradient-to-br from-[#FFF9FA] via-white to-[#FFF1F2]/75 border-[#FECDD3]/80 text-[#172033] shadow-[0_2px_8px_rgba(225,29,72,0.05)] hover:border-[#FDA4AF]'
          }`}
        >
          <span
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 ${
              activeTab === 'exam'
                ? 'border-[#E11D48]/40 shadow-[0_1px_4px_rgba(225,29,72,0.14)]'
                : 'border-[#FECDD3]'
            }`}
          >
            <img
              src="/assets/aistudio/image_717db4d7.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-full"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[12.5px] font-bold tracking-[-0.01em] text-[#172033] truncate">
                Exams
              </span>
              <span className="text-[10px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md bg-white/90 border border-[#FECDD3]/90 text-[#E11D48] shrink-0">
                {exams.length}
              </span>
            </div>
            <div className="text-[10.5px] text-[#64748B] leading-tight truncate">
              Countdowns
            </div>
          </div>
        </button>
      </div>

      {/* Four Arena Options Selector (Desktop / >= sm) */}
      <div
        role="tablist"
        aria-label="Study Arena options"
        className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'timer'}
          onClick={() => setActiveTab('timer')}
          className={`h-full flex items-center gap-3.5 px-4 py-3.5 rounded-[18px] border text-left transition-all duration-150 min-h-[76px] min-w-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'timer'
              ? 'bg-gradient-to-br from-[#EEF2FF] via-[#F7F9FF] to-[#E0E7FF]/80 border-[#4F46E5] ring-1 ring-[#4F46E5]/15 text-[#172033] shadow-[0_8px_20px_rgba(79,70,229,0.14)]'
              : 'bg-gradient-to-br from-[#F7F9FF] via-white to-[#EEF2FF]/75 border-[#DCE4FA] text-[#64748B] shadow-[0_2px_10px_rgba(79,70,229,0.05)] hover:border-[#A5B4FC] hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgba(79,70,229,0.09)] hover:text-[#172033]'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white transition-shadow ${
              activeTab === 'timer'
                ? 'border-[#4F46E5]/45 shadow-[0_2px_6px_rgba(79,70,229,0.14)]'
                : 'border-[#E8ECF5] shadow-[0_1px_3px_rgba(23,37,84,0.04)]'
            }`}
          >
            <img
              src="/assets/aistudio/image_cd1ca1ac.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] break-words leading-snug">
                Add Timer
              </span>
              {isRunning ? (
                <span className="text-[11px] font-mono tabular-nums font-semibold text-[#0F766E] shrink-0">
                  {formattedTime}
                </span>
              ) : null}
            </div>
            <div className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              Timed sprint &amp; break blocks
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'session'}
          onClick={() => setActiveTab('session')}
          className={`h-full flex items-center gap-3.5 px-4 py-3.5 rounded-[18px] border text-left transition-all duration-150 min-h-[76px] min-w-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'session'
              ? 'bg-gradient-to-br from-[#EFF6FF] via-[#F7FAFF] to-[#DBEAFE]/80 border-[#2563EB] ring-1 ring-[#2563EB]/15 text-[#172033] shadow-[0_8px_20px_rgba(37,99,235,0.14)]'
              : 'bg-gradient-to-br from-[#F7FAFF] via-white to-[#EFF6FF]/80 border-[#DBEAFE] text-[#64748B] shadow-[0_2px_10px_rgba(37,99,235,0.05)] hover:border-[#93C5FD] hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgba(37,99,235,0.09)] hover:text-[#172033]'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 transition-shadow ${
              activeTab === 'session'
                ? 'border-[#2563EB]/45 shadow-[0_2px_6px_rgba(37,99,235,0.14)]'
                : 'border-[#DBEAFE] shadow-[0_1px_3px_rgba(37,99,235,0.04)]'
            }`}
          >
            <img
              src="/assets/aistudio/image_fe42765f.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] break-words leading-snug">
              Add Session
            </div>
            <div className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              Log topic, time &amp; confidence
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'planner'}
          onClick={() => setActiveTab('planner')}
          className={`h-full flex items-center gap-3.5 px-4 py-3.5 rounded-[18px] border text-left transition-all duration-150 min-h-[76px] min-w-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'planner'
              ? 'bg-gradient-to-br from-[#F0FDFA] via-[#F7FEFC] to-[#CCFBF1]/80 border-[#0F766E] ring-1 ring-[#0F766E]/15 text-[#172033] shadow-[0_8px_20px_rgba(15,118,110,0.14)]'
              : 'bg-gradient-to-br from-[#F5FEFC] via-white to-[#F0FDFA]/85 border-[#CCFBF1] text-[#64748B] shadow-[0_2px_10px_rgba(15,118,110,0.05)] hover:border-[#5EEAD4] hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgba(15,118,110,0.09)] hover:text-[#172033]'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 transition-shadow ${
              activeTab === 'planner'
                ? 'border-[#0F766E]/45 shadow-[0_2px_6px_rgba(15,118,110,0.14)]'
                : 'border-[#CCFBF1] shadow-[0_1px_3px_rgba(15,118,110,0.04)]'
            }`}
          >
            <img
              src="/assets/aistudio/image_1b79c1d5.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-lg"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] break-words leading-snug">
                Weekly Planner
              </span>
              <span className="text-[11px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md bg-white/90 border border-[#99F6E4]/80 text-[#0F766E] shrink-0">
                {plannerItems.length}
              </span>
            </div>
            <div className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              Plan Mon–Sun study blocks
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'exam'}
          onClick={() => setActiveTab('exam')}
          className={`h-full flex items-center gap-3.5 px-4 py-3.5 rounded-[18px] border text-left transition-all duration-150 min-h-[76px] min-w-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
            activeTab === 'exam'
              ? 'bg-gradient-to-br from-[#FFF1F2] via-[#FFF8F9] to-[#FFE4E6]/85 border-[#E11D48] ring-1 ring-[#E11D48]/15 text-[#172033] shadow-[0_8px_20px_rgba(225,29,72,0.12)]'
              : 'bg-gradient-to-br from-[#FFF9FA] via-white to-[#FFF1F2]/75 border-[#FECDD3]/80 text-[#64748B] shadow-[0_2px_10px_rgba(225,29,72,0.05)] hover:border-[#FDA4AF] hover:-translate-y-[1px] hover:shadow-[0_6px_18px_rgba(225,29,72,0.09)] hover:text-[#172033]'
          }`}
        >
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 p-1 overflow-hidden border bg-white/95 transition-shadow ${
              activeTab === 'exam'
                ? 'border-[#E11D48]/40 shadow-[0_2px_6px_rgba(225,29,72,0.14)]'
                : 'border-[#FECDD3] shadow-[0_1px_3px_rgba(225,29,72,0.04)]'
            }`}
          >
            <img
              src="/assets/aistudio/image_717db4d7.png"
              alt=""
              aria-hidden="true"
              className="w-full h-full object-contain rounded-full"
            />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold tracking-[-0.01em] text-[#172033] break-words leading-snug">
                Exam Countdown
              </span>
              <span className="text-[11px] font-mono tabular-nums font-semibold px-1.5 py-0.5 rounded-md bg-white/90 border border-[#FECDD3]/90 text-[#E11D48] shrink-0">
                {exams.length}
              </span>
            </div>
            <div className="text-[11.5px] text-[#64748B] leading-snug mt-0.5">
              Track exam dates &amp; days left
            </div>
          </div>
        </button>
      </div>

      {/* Option 1: Add Timer */}
      {activeTab === 'timer' ? (
        <div className="space-y-3.5 sm:space-y-5">
          {/* Main Timer Card */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-7 text-center">
            {/* Preset Buttons */}
            <div
              role="group"
              aria-label="Timer modes"
              className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#F5F7FC] border border-[#E8ECF5] max-w-full"
            >
              {TIMER_PRESETS.map((preset) => {
                const active =
                  totalSeconds === preset.minutes * 60 && modeLabel === preset.label;
                const PresetIcon = preset.isBreak
                  ? Coffee
                  : preset.id === 'deep-50'
                    ? Brain
                    : preset.id === 'sprint-15'
                      ? Zap
                      : TimerIcon;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCustomMinutes(String(preset.minutes));
                      setCustomError(null);
                      setSubjectError(null);
                      onSelectMode(preset.minutes, preset.label, preset.isBreak);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[42px] text-xs rounded-xl border transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4F46E5] ${
                      active
                        ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#172554] font-semibold shadow-[0_2px_8px_rgba(79,70,229,0.16)]'
                        : 'bg-white border-[#E8ECF5] text-[#172033] font-medium shadow-[0_1px_2px_rgba(23,37,84,0.03)] hover:bg-[#F8FAFF] hover:border-[#C7D2FE]'
                    }`}
                  >
                    <PresetIcon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#4F46E5]' : 'text-[#64748B]'
                      }`}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Mode Indicator */}
            <div className="mt-3.5 sm:mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-xs text-[#64748B]">
              <span className="font-semibold text-[#172033]">{modeLabel}</span>
              {subject.trim() && !isBreakMode ? (
                <>
                  <span className="text-[#64748B]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-[#4F46E5] break-words [overflow-wrap:anywhere]">
                    {subject.trim()}
                  </span>
                </>
              ) : null}
            </div>

            {/* Circular Progress Countdown Display */}
            <div className="my-4 sm:my-6 flex flex-col items-center justify-center">
              <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center">
                <svg
                  viewBox="0 0 240 240"
                  className="w-full h-full -rotate-90"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Focus session progress"
                >
                  <defs>
                    <linearGradient id="arenaRingFocusGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#0F766E" />
                      <stop offset="52%" stopColor="#0EA5E9" />
                      <stop offset="100%" stopColor="#2563EB" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="120"
                    cy="120"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={isCompleted || isBreakMode ? '#CCFBF1' : '#E8ECF5'}
                    strokeWidth="12"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r={RING_RADIUS}
                    fill="none"
                    stroke={isCompleted || isBreakMode ? '#0F766E' : 'url(#arenaRingFocusGrad)'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-[stroke-dashoffset,stroke] duration-300 ease-out"
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-6">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] mb-1.5">
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center ${
                        isCompleted || isBreakMode
                          ? 'bg-[#F0FDFA] text-[#0F766E]'
                          : isRunning
                            ? 'bg-[#EFF6FF] text-[#2563EB]'
                            : 'bg-[#F1F5F9] text-[#64748B]'
                      }`}
                    >
                      {isBreakMode ? (
                        <Coffee className="w-3.5 h-3.5" />
                      ) : (
                        <TimerIcon className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span>
                      {isCompleted
                        ? isBreakMode
                          ? 'Break finished'
                          : 'Focus complete'
                        : isRunning
                          ? isBreakMode
                            ? 'On break'
                            : 'Focusing'
                          : hasStarted
                            ? 'Paused'
                            : 'Focus Time'}
                    </span>
                  </div>

                  <div
                    className="text-[36px] sm:text-5xl font-bold font-mono tabular-nums tracking-tight text-[#172033]"
                    aria-live="off"
                  >
                    {formattedTime}
                  </div>

                  <div className="mt-1.5 sm:mt-2 text-[11px] sm:text-xs font-mono tabular-nums text-[#64748B]">
                    {progressPercent}% · {totalMinutes}m target
                  </div>
                </div>
              </div>
            </div>

            {/* Controls: Start, Pause, Resume, Reset */}
            <div
              className={
                isCompleted
                  ? 'flex justify-center'
                  : 'grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-center gap-3'
              }
            >
              {!hasStarted && !isRunning ? (
                <button
                  type="button"
                  onClick={onStart}
                  className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] shadow-[0_6px_18px_rgba(23,37,84,0.26)] rounded-full transition-all duration-150 min-h-[48px]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Focus
                </button>
              ) : isRunning ? (
                <button
                  type="button"
                  onClick={onPause}
                  className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-[#172554] bg-[#EEF2FF] hover:bg-[#E0E7FF] border border-[#C7D2FE] rounded-full transition-all duration-150 min-h-[48px]"
                >
                  <Pause className="w-4 h-4" />
                  Pause
                </button>
              ) : !isCompleted ? (
                <button
                  type="button"
                  onClick={onResume}
                  className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] shadow-[0_6px_18px_rgba(23,37,84,0.26)] rounded-full transition-all duration-150 min-h-[48px]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Resume
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  setSubjectError(null);
                  onReset();
                }}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] hover:bg-[#F5F7FC] hover:border-[#CBD5E1] rounded-full transition-all duration-150 min-h-[48px]"
              >
                <RotateCcw className="w-4 h-4 text-[#64748B]" />
                {isCompleted ? 'New Sprint' : 'Reset'}
              </button>
            </div>

            {/* Compact Encouragement Message */}
            <p className="mt-4 text-xs text-[#64748B] font-medium leading-snug">
              {isCompleted
                ? isBreakMode
                  ? 'Refreshed and ready for your next deep-focus sprint!'
                  : 'Great focus sprint! Log your session to lock in progress.'
                : isRunning
                  ? isBreakMode
                    ? 'Take a breather — step away from the screen for a moment.'
                    : 'Stay locked in — one focused block at a time.'
                  : hasStarted
                    ? 'Paused — resume whenever you are ready to continue.'
                    : 'Pick a preset below and press Start Focus to begin.'}
            </p>

            {/* Completion Action Panel */}
            {isCompleted ? (
              isBreakMode ? (
                <div className="mt-6 p-4 rounded-xl bg-[#F0FDFA] border border-[#99F6E4] text-[#172033] text-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-left">
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#CCFBF1] text-[#0F766E] flex items-center justify-center shrink-0">
                      <Coffee className="w-5 h-5" />
                    </span>
                    <span className="font-medium">
                      Break finished! Ready to jump into a {TIMER_PRESETS[0].label} block?
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomMinutes('25');
                      onSelectMode(25, '25m Focus', false);
                    }}
                    className="w-full sm:w-auto justify-center inline-flex items-center px-4 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl whitespace-nowrap shrink-0 transition-colors min-h-[42px]"
                  >
                    Switch to 25m Focus
                  </button>
                </div>
              ) : isCompletedSaved ? (
                <div
                  role="status"
                  className="mt-6 p-4 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#172033] text-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </span>
                    <div>
                      <div className="font-semibold">
                        Saved {totalMinutes}-minute {subject.trim()} timer session!
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        Dashboard totals, weekly progress, and Timer History have been updated.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onViewTimerHistory}
                    className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0F766E] bg-white border border-[#99F6E4] hover:bg-[#F0FDFA] rounded-xl whitespace-nowrap shrink-0 transition-colors min-h-[40px]"
                  >
                    <History className="w-3.5 h-3.5" />
                    View Timer Sessions
                  </button>
                </div>
              ) : (
                <div className="mt-6 p-4 rounded-xl bg-[#EEF2FF]/80 border border-[#C7D2FE] text-[#172033] text-sm space-y-3 text-left">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0">
                      <Trophy className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[#172033]">
                        Completed {totalMinutes}m focus sprint ({modeLabel})
                      </div>
                      <div className="text-xs text-[#64748B] mt-0.5">
                        Confirm your subject and confidence rating to save this completed timer record.
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="completed-timer-subject"
                        className="block text-xs font-semibold text-[#172033] mb-1"
                      >
                        Subject <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="completed-timer-subject"
                        type="text"
                        maxLength={80}
                        list="timer-subject-list"
                        placeholder="Enter subject (e.g. Science)"
                        value={subject}
                        onChange={(e) => {
                          onChangeSubject(e.target.value);
                          if (subjectError) setSubjectError(null);
                        }}
                        className={`w-full px-3 py-2 text-sm rounded-xl border bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] min-h-[40px] ${
                          subjectError ? 'border-[#DC2626]' : 'border-[#C7D2FE]'
                        }`}
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-[#172033] mb-1">
                        Confidence (1–5)
                      </span>
                      <div className="grid grid-cols-5 gap-1.5">
                        {([1, 2, 3, 4, 5] as const).map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => setCompletionConfidence(rating)}
                            className={`min-h-[40px] rounded-xl border font-mono text-xs font-semibold transition-colors ${
                              completionConfidence === rating
                                ? 'bg-[#4F46E5] border-[#4338CA] text-white'
                                : 'bg-white border-[#C7D2FE] text-[#172033] hover:bg-[#EEF2FF]'
                            }`}
                          >
                            {rating}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {subjectError ? (
                    <p className="text-xs text-[#DC2626] flex items-center gap-1" role="alert">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {subjectError}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSaveCompleted}
                      className="w-full sm:w-auto justify-center inline-flex items-center gap-1.5 px-4.5 py-2.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl whitespace-nowrap transition-colors min-h-[42px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Save Timer Session ({totalMinutes}m)
                    </button>
                  </div>
                </div>
              )
            ) : null}
          </section>

          {/* Custom Duration & Subject Binding */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            <div className="min-w-0">
              <label
                htmlFor="timer-custom-minutes"
                className="block text-sm font-semibold text-[#172033] mb-1.5"
              >
                Custom length (minutes)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="timer-custom-minutes"
                  type="number"
                  min={1}
                  max={180}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  className="w-full min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                />
                <button
                  type="button"
                  onClick={handleApplyCustom}
                  className="px-4 py-2.5 min-h-[44px] text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl whitespace-nowrap transition-colors shrink-0"
                >
                  Set
                </button>
              </div>
              {customError ? (
                <p className="mt-1.5 text-xs text-[#DC2626]">{customError}</p>
              ) : null}
            </div>

            <div className="min-w-0">
              <label
                htmlFor="timer-subject"
                className="block text-sm font-semibold text-[#172033] mb-1.5"
              >
                Focus subject
              </label>
              <input
                id="timer-subject"
                type="text"
                maxLength={80}
                list="timer-subject-list"
                placeholder="e.g. Science"
                value={subject}
                onChange={(e) => {
                  onChangeSubject(e.target.value);
                  if (subjectError) setSubjectError(null);
                }}
                className="w-full min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
              />
              <datalist id="timer-subject-list">
                {existingSubjects.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {quickSubjects.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      onChangeSubject(item);
                      if (subjectError) setSubjectError(null);
                    }}
                    className={`px-2.5 py-1.5 min-h-[34px] text-[11px] rounded-lg border transition-colors ${
                      subject.trim().toLowerCase() === item.toLowerCase()
                        ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5] font-semibold'
                        : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:bg-[#EEF2FF]/60 hover:text-[#172033]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              {!isBreakMode && elapsedMinutes >= 1 && !isCompleted ? (
                <button
                  type="button"
                  onClick={() => {
                    setSessionPrefill({
                      subject: subject.trim() || undefined,
                      durationMinutes: String(elapsedMinutes),
                    });
                    setSessionSuccess(null);
                    setActiveTab('session');
                  }}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8] min-h-[34px] text-left"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Log partial {elapsedMinutes}m in Add Study Session</span>
                </button>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}

      {/* Option 2: Add Study Session */}
      {activeTab === 'session' ? (
        <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-6 space-y-4 sm:space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8ECF5]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-white border border-[#93C5FD]/70 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src="/assets/aistudio/image_fe42765f.png"
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain rounded-lg"
                />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-bold tracking-[-0.015em] text-[#172033]">
                  Add Study Session
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Totals, charts, weekly goal progress, and smart alerts update immediately.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onViewManualHistory}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors whitespace-nowrap min-h-[34px]"
            >
              <History className="w-3.5 h-3.5" />
              View History
            </button>
          </div>

          <SessionForm
            initialValues={{
              date: getTodayDateString(),
              subject: sessionPrefill.subject ?? '',
              topic: sessionPrefill.topic ?? '',
              durationMinutes: sessionPrefill.durationMinutes ?? '45',
              confidence: 3,
              notes: '',
            }}
            existingSubjects={existingSubjects}
            submitLabel="Save Study Session"
            resetOnSubmit
            successMessage={sessionSuccess}
            onSubmit={(data) => {
              onAddSession(data);
              setSessionPrefill({});
              setSessionSuccess(
                `Saved ${data.durationMinutes}-minute ${data.subject} session!`
              );
            }}
          />
        </section>
      ) : null}

      {/* Option 3: Weekly Planner */}
      {activeTab === 'planner' ? (
        <WeeklyPlanner
          items={plannerItems}
          existingSubjects={existingSubjects}
          onAddPlanItem={onAddPlanItem}
          onTogglePlanItem={onTogglePlanItem}
          onDeletePlanItem={onDeletePlanItem}
          onClearCompletedPlanItems={onClearCompletedPlanItems}
          onStartInTimer={(item) => {
            const clampedMinutes = Math.min(180, Math.max(1, item.targetMinutes));
            onChangeSubject(item.subject);
            setCustomMinutes(String(clampedMinutes));
            setCustomError(null);
            setSubjectError(null);
            onSelectMode(clampedMinutes, `${clampedMinutes}m Focus`, false);
            setActiveTab('timer');
          }}
          onLogPlanItem={(item) => {
            setSessionPrefill({
              subject: item.subject,
              topic: item.topic,
              durationMinutes: String(item.targetMinutes),
            });
            setSessionSuccess(null);
            setActiveTab('session');
          }}
        />
      ) : null}

      {/* Option 4: Add Exam Countdown */}
      {activeTab === 'exam' ? (
        <ExamCountdownManager
          exams={exams}
          existingSubjects={existingSubjects}
          onAddExam={onAddExam}
          onDeleteExam={onDeleteExam}
          datalistId="arena-exam-subjects"
          title="Add Exam Countdown"
          subtitle="Schedule upcoming exam dates to track preparation days remaining."
        />
      ) : null}
    </div>
  );
}
