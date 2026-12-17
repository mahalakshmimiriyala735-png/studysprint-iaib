import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Flame,
  GraduationCap,
  Hourglass,
  Layers,
  Plus,
  Rocket,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AVATAR_OPTIONS, StudentAvatar } from '../components/StudentAvatar';
import {
  AchievementBadge,
  AvatarId,
  GenderOption,
  StudentProfile,
} from '../types/study';
import { getRepresentativeAvatarForGender } from '../utils/storage';

interface ProfilePageProps {
  profile: StudentProfile;
  weeklyGoalHours: number;
  hasExams: boolean;
  badges: AchievementBadge[];
  sessionCount: number;
  demoSessionCount: number;
  userSessionCount: number;
  onUpdateProfile: (profile: StudentProfile) => void;
  onUpdateWeeklyGoal: (hours: number) => void;
  onOpenAddSession?: () => void;
  onLoadDemoData: () => void;
  onResetDemoData: () => void;
  onClearAllData: () => void;
}

export function ProfilePage({
  profile,
  weeklyGoalHours,
  hasExams,
  badges,
  sessionCount,
  demoSessionCount,
  userSessionCount,
  onUpdateProfile,
  onUpdateWeeklyGoal,
  onOpenAddSession,
  onLoadDemoData,
  onResetDemoData,
  onClearAllData,
}: ProfilePageProps) {
  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;
  // Profile form state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [age, setAge] = useState(profile.age);
  const [gender, setGender] = useState<GenderOption>(profile.gender);
  const [avatarId, setAvatarId] = useState<AvatarId>(profile.avatarId);
  const [profileErrors, setProfileErrors] = useState<{ displayName?: string; age?: string }>({});

  // Goal form state
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);

  useEffect(() => {
    setGoalInput(String(weeklyGoalHours));
  }, [weeklyGoalHours]);

  // Global feedback & dialogs
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset-demo' | 'clear-all' | null>(null);

  const handleGenderSelect = (nextGender: GenderOption) => {
    const representativeAvatar = getRepresentativeAvatarForGender(nextGender);
    setGender(nextGender);
    setAvatarId(representativeAvatar);
    const cleanName = displayName.trim() || profile.displayName || 'Alex';
    onUpdateProfile({
      displayName: cleanName.slice(0, 40),
      age: age.trim(),
      gender: nextGender,
      avatarId: representativeAvatar,
    });
  };

  const handleAvatarSelect = (nextAvatar: AvatarId) => {
    setAvatarId(nextAvatar);
    const cleanName = displayName.trim() || profile.displayName || 'Alex';
    onUpdateProfile({
      displayName: cleanName.slice(0, 40),
      age: age.trim(),
      gender,
      avatarId: nextAvatar,
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { displayName?: string; age?: string } = {};

    const cleanName = displayName.trim();
    if (!cleanName) {
      nextErrors.displayName = 'Display name is required.';
    } else if (cleanName.length > 40) {
      nextErrors.displayName = 'Display name must be 40 characters or fewer.';
    }

    const cleanAge = age.trim();
    if (cleanAge) {
      const parsedAge = Number(cleanAge);
      if (!/^\d+$/.test(cleanAge) || !Number.isInteger(parsedAge) || parsedAge < 5 || parsedAge > 120) {
        nextErrors.age = 'If entered, age must be a whole number between 5 and 120.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setProfileErrors(nextErrors);
      return;
    }

    setProfileErrors({});
    onUpdateProfile({
      displayName: cleanName,
      age: cleanAge,
      gender,
      avatarId,
    });
    setFeedback(`Profile updated for ${cleanName}.`);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 168) {
      setGoalError('Weekly study goal must be between 1 and 168 hours.');
      return;
    }
    const clean = Number(parsed.toFixed(1));
    onUpdateWeeklyGoal(clean);
    setGoalError(null);
    setFeedback(`Weekly study target updated to ${clean} hours.`);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Desktop Header (mobile uses top navy Profile bar) */}
      <div className="hidden sm:flex sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold tracking-[-0.025em] text-[#172033] leading-tight">
            Profile &amp; Preferences
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Customize your study identity, avatar, weekly target, achievements, and browser storage.
          </p>
        </div>
        {onOpenAddSession ? (
          <button
            type="button"
            onClick={onOpenAddSession}
            className="w-auto justify-center inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-[0_2px_10px_rgba(37,99,235,0.28)] rounded-xl transition-all duration-150 whitespace-nowrap min-h-[40px] shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            Add Study Session
          </button>
        ) : null}
      </div>

      {feedback ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#172033] text-xs sm:text-sm"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
            <span className="font-medium break-words">{feedback}</span>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        {/* Left Column: Student Profile & Avatar + Weekly Study Goal */}
        <div className="lg:col-span-6 space-y-3.5 sm:space-y-5 min-w-0">
          {/* Student Identity & Avatar Picker */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-col items-center text-center pb-4 border-b border-[#E8ECF5]">
              <div className="p-1.5 rounded-full bg-[#EFF6FF] ring-4 ring-[#EEF2FF]">
                <StudentAvatar avatarId={avatarId} size="lg" className="!w-16 !h-16 sm:!w-20 sm:!h-20 !rounded-full" />
              </div>
              <h2 className="mt-3 text-lg font-bold tracking-[-0.015em] text-[#172033] break-words">
                {displayName.trim() || 'Alex'}
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Local StudySprint Profile · Updates Dashboard greeting &amp; avatar
              </p>
              <button
                type="button"
                onClick={() => {
                  if (typeof document !== 'undefined') {
                    document
                      .getElementById('profile-avatar-picker')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold shadow-sm transition-all min-h-[34px]"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Change Avatar
              </button>
            </div>

            <form onSubmit={handleSaveProfile} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 min-w-0">
                  <label
                    htmlFor="profile-display-name"
                    className="block text-sm font-semibold text-[#172033] mb-1.5"
                  >
                    Display name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="profile-display-name"
                    type="text"
                    maxLength={40}
                    placeholder="e.g. Alex"
                    value={displayName}
                    onChange={(e) => {
                      setDisplayName(e.target.value);
                      if (profileErrors.displayName) {
                        setProfileErrors((p) => ({ ...p, displayName: undefined }));
                      }
                    }}
                    className={`w-full min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                      profileErrors.displayName
                        ? 'border-[#DC2626]'
                        : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
                    }`}
                  />
                  {profileErrors.displayName ? (
                    <p className="mt-1 text-xs text-[#DC2626]" role="alert">
                      {profileErrors.displayName}
                    </p>
                  ) : null}
                </div>

                <div className="min-w-0">
                  <label
                    htmlFor="profile-age"
                    className="block text-sm font-semibold text-[#172033] mb-1.5"
                  >
                    Age <span className="text-[#64748B] font-normal text-xs">(optional)</span>
                  </label>
                  <input
                    id="profile-age"
                    type="number"
                    min={5}
                    max={120}
                    placeholder="Optional"
                    value={age}
                    onChange={(e) => {
                      setAge(e.target.value);
                      if (profileErrors.age) {
                        setProfileErrors((p) => ({ ...p, age: undefined }));
                      }
                    }}
                    className={`w-full min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-xl border bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors ${
                      profileErrors.age
                        ? 'border-[#DC2626]'
                        : 'border-[#E8ECF5] hover:border-[#CBD5E1]'
                    }`}
                  />
                  {profileErrors.age ? (
                    <p className="mt-1 text-xs text-[#DC2626]" role="alert">
                      {profileErrors.age}
                    </p>
                  ) : null}
                </div>
              </div>

              {/* Gender Selection */}
              <div>
                <span className="block text-sm font-semibold text-[#172033] mb-1.5">
                  Gender <span className="text-[#64748B] font-normal text-xs">(optional · suggests default avatar)</span>
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Gender selection">
                  {(
                    [
                      { value: 'male', label: 'Male' },
                      { value: 'female', label: 'Female' },
                      { value: 'prefer_not_to_say', label: 'Prefer not to say' },
                    ] as const
                  ).map((opt) => {
                    const active = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleGenderSelect(opt.value)}
                        className={`px-2.5 py-2 text-xs rounded-xl border transition-all min-h-[42px] ${
                          opt.value === 'prefer_not_to_say' ? 'col-span-2 sm:col-span-1' : ''
                        } ${
                          active
                            ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5] font-semibold'
                            : 'bg-[#F8FAFC] border-[#E8ECF5] text-[#64748B] hover:bg-white hover:text-[#172033]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Avatar Picker (Male, Female & Neutral options selectable independently) */}
              <div id="profile-avatar-picker">
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 mb-2">
                  <span className="text-sm font-semibold text-[#172033]">
                    Select Avatar
                  </span>
                  <span className="text-[11px] text-[#64748B]">
                    Choose any male, female, or scholar icon
                  </span>
                </div>
                <div className="grid grid-cols-2 min-[400px]:grid-cols-4 gap-2 sm:gap-2.5">
                  {AVATAR_OPTIONS.map((opt) => {
                    const selected = avatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleAvatarSelect(opt.id)}
                        aria-pressed={selected}
                        aria-label={`Select ${opt.label} avatar`}
                        className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all min-h-[76px] ${
                          selected
                            ? 'bg-[#EEF2FF] border-[#4F46E5] ring-2 ring-[#4F46E5]/20 shadow-xs'
                            : 'bg-white border-[#E8ECF5] hover:border-[#C7D2FE]'
                        }`}
                      >
                        <StudentAvatar avatarId={opt.id} size="sm" />
                        <span className="text-[11px] sm:text-[10px] font-medium text-[#172033] text-center leading-tight">
                          {opt.label.replace(' (Male)', '').replace(' (Female)', '')}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[#E8ECF5]">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                  Stored locally in your browser only
                </span>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] shadow-[0_2px_10px_rgba(79,70,229,0.28)] rounded-xl transition-all min-h-[42px]"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </section>

          {/* Weekly Study Goal */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5">
            <div className="flex items-center gap-3 mb-3.5">
              <span className="w-9 h-9 rounded-xl bg-[#FFF5F7] border border-[#FBCFE8]/80 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src="/assets/aistudio/image_d77d1a2c.png"
                  alt=""
                  aria-hidden="true"
                  className="w-full h-full object-contain rounded-full"
                />
              </span>
              <div>
                <h2 className="text-base font-bold tracking-[-0.01em] text-[#172033]">
                  Weekly Study Goal
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Target hours across the rolling 7-calendar-day window.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveGoal} className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="profile-weekly-goal"
                  className="block text-sm font-semibold text-[#172033] mb-1.5"
                >
                  Target hours per week
                </label>
                <input
                  id="profile-weekly-goal"
                  type="number"
                  min={1}
                  max={168}
                  step={0.5}
                  value={goalInput}
                  onChange={(e) => {
                    setGoalInput(e.target.value);
                    if (goalError) setGoalError(null);
                  }}
                  className="w-full min-w-0 px-3.5 py-2.5 min-h-[44px] text-sm font-mono tabular-nums rounded-xl border border-[#E8ECF5] hover:border-[#CBD5E1] bg-[#F8FAFC] focus:bg-white text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5] transition-colors"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] shadow-[0_2px_10px_rgba(79,70,229,0.28)] rounded-xl transition-all duration-150 min-h-[44px] whitespace-nowrap"
              >
                Save Goal
              </button>
            </form>
            {goalError ? (
              <p className="mt-2 text-xs text-[#DC2626]" role="alert">
                {goalError}
              </p>
            ) : null}
          </section>
        </div>

        {/* Right Column: Achievements & Storage Controls */}
        <div className="lg:col-span-6 space-y-3.5 sm:space-y-5 min-w-0">
          {/* Achievements */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E8ECF5]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                  <Trophy className="w-[18px] h-[18px]" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold tracking-[-0.01em] text-[#172033]">
                    Achievements
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Milestones unlocked automatically from your study sessions
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#64748B] shrink-0">
                {unlockedBadgesCount} / {badges.length} unlocked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {badges.map((badge) => {
                const BadgeIcon =
                  badge.id === 'first-sprint'
                    ? Rocket
                    : badge.id === 'consistent-3'
                      ? Flame
                      : badge.id === 'ten-hours'
                        ? Hourglass
                        : badge.id === 'multi-subject'
                          ? Layers
                          : badge.id === 'weekly-champion'
                            ? Trophy
                            : Star;

                return (
                  <div
                    key={badge.id}
                    className={`p-3 sm:p-3.5 rounded-xl border transition-colors duration-150 flex items-start gap-3 ${
                      badge.unlocked
                        ? 'bg-[#F0FDFA] border-[#99F6E4]'
                        : 'bg-[#F8FAFC] border-[#E8ECF5]'
                    }`}
                  >
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        badge.unlocked
                          ? 'bg-[#CCFBF1] text-[#0F766E]'
                          : 'bg-[#EEF2FF]/60 text-[#94A3B8]'
                      }`}
                    >
                      <BadgeIcon className="w-4 h-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <span className="text-xs sm:text-sm font-bold text-[#172033] break-words">
                          {badge.title}
                        </span>
                        <span
                          className={`text-[11px] font-mono tabular-nums shrink-0 ${
                            badge.unlocked ? 'text-[#15803D] font-semibold' : 'text-[#64748B]'
                          }`}
                        >
                          {badge.unlocked ? 'Unlocked' : badge.progressLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#64748B] leading-snug">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Sample Workspace & Browser Storage Controls */}
          <section className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-3.5 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="w-9 h-9 rounded-xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center shrink-0">
                <Database className="w-[18px] h-[18px]" />
              </span>
              <div>
                <h2 className="text-base font-bold tracking-[-0.01em] text-[#172033]">
                  Sample Workspace &amp; Local Storage
                </h2>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  Load fictional demo data without overwriting your own entries. All records remain saved in browser <code className="font-mono text-[#172033]">localStorage</code>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E8ECF5] text-[11px] sm:text-xs">
              <div className="min-w-0">
                <div className="text-[#64748B] leading-snug">Your Sessions</div>
                <div className="mt-0.5 font-mono font-bold text-sm tabular-nums text-[#172033]">
                  {userSessionCount}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[#64748B] leading-snug">Sample Sessions</div>
                <div className="mt-0.5 font-mono font-bold text-sm tabular-nums text-[#4F46E5]">
                  {demoSessionCount}
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onLoadDemoData();
                  setGoalInput('20');
                  setGoalError(null);
                  setFeedback('Loaded fictional demo study data.');
                }}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] shadow-[0_2px_10px_rgba(79,70,229,0.28)] rounded-xl transition-all min-h-[42px]"
              >
                <Sparkles className="w-4 h-4" />
                Load Demo Data
              </button>

              <button
                type="button"
                onClick={() => setConfirmAction('reset-demo')}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#172033] bg-white border border-[#E8ECF5] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] rounded-xl transition-all min-h-[42px]"
              >
                <RotateCcw className="w-4 h-4 text-[#64748B]" />
                Reset Demo Data
              </button>

              <button
                type="button"
                onClick={() => setConfirmAction('clear-all')}
                disabled={sessionCount === 0 && !hasExams}
                className="w-full sm:w-auto justify-center inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[#DC2626] bg-white border border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-40 disabled:pointer-events-none rounded-xl transition-colors min-h-[42px]"
              >
                <Trash2 className="w-4 h-4" />
                Clear All Data
              </button>
            </div>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction === 'reset-demo'}
        title="Reset demo data?"
        description="This will remove current sample records and restore a clean fictional demo dataset while preserving your personal study sessions."
        confirmLabel="Reset Demo Data"
        tone="primary"
        onConfirm={() => {
          onResetDemoData();
          setGoalInput('20');
          setGoalError(null);
          setFeedback('Demo dataset reset to clean fictional defaults.');
          setConfirmAction(null);
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === 'clear-all'}
        title="Clear all study data?"
        description="This will permanently delete all recorded sessions and exam countdowns from localStorage so you can start fresh."
        confirmLabel="Clear Everything"
        tone="danger"
        onConfirm={() => {
          onClearAllData();
          setFeedback('All study sessions and exam countdowns have been cleared.');
          setConfirmAction(null);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
