import React from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BellRing,
  Clock,
  Flame,
  GraduationCap,
  History,
  LayoutDashboard,
  Plus,
  Rocket,
  Timer,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PageId, StudentProfile } from '../types/study';
import { StudentAvatar } from './StudentAvatar';

interface NavItem {
  id: PageId;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'analysis', label: 'Analysis', mobileLabel: 'Analysis', icon: BarChart3 },
  { id: 'timer', label: 'Focus Timer', mobileLabel: 'Timer', icon: Clock },
  { id: 'history', label: 'History', mobileLabel: 'History', icon: History },
  { id: 'profile', label: 'Profile', mobileLabel: 'Profile', icon: UserRound },
];

export interface MobileSubheaderConfig {
  title: string;
  backLabel?: string;
  onBack: () => void;
}

interface LayoutProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  currentStreak: number;
  hasDemoData: boolean;
  profile: StudentProfile;
  timerRunningLabel?: string | null;
  mobileSubheader?: MobileSubheaderConfig | null;
  unreadNotificationsCount?: number;
  onOpenNotifications?: () => void;
  onOpenAddSession?: () => void;
  timerSoundEnabled?: boolean;
  onToggleTimerSound?: () => void;
  children: React.ReactNode;
}

export function Layout({
  activePage,
  onNavigate,
  currentStreak,
  hasDemoData,
  profile,
  timerRunningLabel,
  mobileSubheader,
  unreadNotificationsCount = 0,
  onOpenNotifications,
  onOpenAddSession,
  timerSoundEnabled,
  onToggleTimerSound,
  children,
}: LayoutProps) {
  const activeTitle =
    activePage === 'analysis'
      ? 'Study Analysis'
      : activePage === 'history'
        ? 'Study History'
        : NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Dashboard';

  const badgeLabel =
    unreadNotificationsCount > 99 ? '99+' : String(unreadNotificationsCount);

  return (
    <div className="min-h-screen bg-[#F5F7FC] text-[#172033] flex flex-col lg:flex-row overflow-x-clip">
      {/* Desktop Sidebar (5 Main Pages) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#172554] text-white border-r border-[#1E3A8A]/50 shadow-[4px_0_24px_rgba(23,37,84,0.14)] z-30">
        <div className="px-5 py-5 border-b border-white/15 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#4F46E5] flex items-center justify-center text-white shadow-[0_4px_14px_rgba(79,70,229,0.4)] ring-1 ring-white/25 shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-[17px] font-bold tracking-[-0.02em] text-white leading-tight">
                StudySprint
              </div>
              <div className="text-[11px] font-medium text-slate-300 mt-0.5">
                Plan. Study. Achieve.
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isActive
                    ? 'bg-[#4F46E5] text-white font-semibold shadow-[0_4px_14px_rgba(79,70,229,0.42)]'
                    : 'font-medium text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'text-slate-200 group-hover:bg-white/10 group-hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'timer' && timerRunningLabel ? (
                  <span
                    className={`font-mono text-xs tabular-nums px-1.5 py-0.5 rounded-md font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'text-[#5EEAD4] bg-[#0F766E]/60 border border-[#5EEAD4]/30'
                    }`}
                  >
                    {timerRunningLabel}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 space-y-2.5 shrink-0">
          {/* Motivational Streak Card matching reference */}
          <div className="relative overflow-hidden rounded-2xl bg-white/[0.08] border border-white/15 p-3.5 text-center">
            <div className="w-9 h-9 rounded-xl bg-white/15 text-slate-100 flex items-center justify-center mx-auto mb-2 ring-1 ring-white/15">
              <Rocket className="w-4 h-4" />
            </div>
            <div className="text-[13px] font-bold text-white leading-tight">
              Keep Going!
            </div>
            <div className="mt-1 text-[11px] text-slate-200 leading-snug">
              {currentStreak > 0
                ? `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'} active streak!`
                : 'Start your study streak today'}
            </div>
            <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-mono tabular-nums text-amber-200">
              <Flame className="w-3 h-3 text-amber-300" />
              <span>{currentStreak}d streak</span>
            </div>
          </div>

          {/* Student Profile Shortcut */}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-2xl bg-white/[0.08] border border-white/15 hover:bg-white/[0.14] hover:border-white/25 transition-all text-left"
          >
            <StudentAvatar avatarId={profile.avatarId} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {profile.displayName}
              </div>
              <div className="text-[11px] text-slate-300 truncate">
                {hasDemoData ? 'Sample workspace · Profile' : 'Student Profile'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Deep Navy Header (Screens 1–6) */}
      {activePage === 'analysis' ? (
        <header className="lg:hidden sticky top-0 z-30 bg-[#172554] text-white border-b border-white/10 px-3 min-h-[52px] py-1.5 grid grid-cols-[40px_1fr_40px] items-center gap-2 shadow-[0_3px_12px_rgba(23,37,84,0.2)]">
          <button
            type="button"
            onClick={mobileSubheader ? mobileSubheader.onBack : () => onNavigate('dashboard')}
            aria-label={mobileSubheader?.backLabel ?? 'Back to Dashboard'}
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.97] text-white transition-all justify-self-start"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <span className="font-display font-bold text-[15px] tracking-[-0.015em] text-white leading-tight text-center truncate px-1">
            {mobileSubheader ? mobileSubheader.title : 'Analysis'}
          </span>

          {onOpenAddSession ? (
            <button
              type="button"
              onClick={onOpenAddSession}
              aria-label="Add study session"
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 border border-white/20 hover:bg-white/20 active:scale-[0.97] text-white transition-all justify-self-end"
            >
              <Plus className="w-4 h-4" />
            </button>
          ) : (
            <span aria-hidden="true" className="w-10 h-10" />
          )}
        </header>
      ) : (
        <header className="lg:hidden sticky top-0 z-30 bg-[#172554] text-white border-b border-white/10 px-3 min-h-[50px] py-1.5 flex items-center justify-between gap-2 shadow-[0_3px_12px_rgba(23,37,84,0.2)]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {mobileSubheader ? (
              <>
                <button
                  type="button"
                  onClick={mobileSubheader.onBack}
                  aria-label={mobileSubheader.backLabel ?? 'Go back'}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 active:scale-[0.97] text-white transition-all shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="font-display font-bold text-[15px] tracking-[-0.015em] text-white leading-tight truncate">
                  {mobileSubheader.title}
                </span>
              </>
            ) : activePage === 'dashboard' ? (
              <>
                <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white shadow-[0_2px_8px_rgba(79,70,229,0.45)] ring-1 ring-white/25 shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <span className="font-display font-bold text-[15px] tracking-[-0.015em] text-white leading-tight truncate">
                  StudySprint
                </span>
              </>
            ) : (
              <>
                <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white shadow-[0_2px_8px_rgba(79,70,229,0.45)] ring-1 ring-white/25 shrink-0">
                  {activePage === 'timer' ? (
                    <Clock className="w-4 h-4" />
                  ) : activePage === 'history' ? (
                    <History className="w-4 h-4" />
                  ) : (
                    <UserRound className="w-4 h-4" />
                  )}
                </div>
                <span className="font-display font-bold text-[15px] tracking-[-0.015em] text-white leading-tight truncate">
                  {activeTitle}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {timerRunningLabel && activePage !== 'timer' ? (
              <button
                type="button"
                onClick={() => onNavigate('timer')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0F766E] border border-[#5EEAD4]/40 text-white font-mono text-[11px] font-semibold tabular-nums min-h-[34px]"
                aria-label={`Open active focus timer (${timerRunningLabel} remaining)`}
              >
                <Timer className="w-3.5 h-3.5 text-[#5EEAD4] shrink-0" />
                {timerRunningLabel}
              </button>
            ) : null}

            {activePage === 'dashboard' && !mobileSubheader ? (
              <>
                <div
                  className="hidden min-[360px]:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono font-semibold tabular-nums text-amber-200 min-h-[34px]"
                  title="Current study streak"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{currentStreak}d</span>
                </div>
                {onOpenNotifications ? (
                  <button
                    type="button"
                    onClick={onOpenNotifications}
                    aria-label={
                      unreadNotificationsCount > 0
                        ? `Notifications (${unreadNotificationsCount} unread)`
                        : 'Open notifications'
                    }
                    className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors shrink-0"
                  >
                    {unreadNotificationsCount > 0 ? (
                      <BellRing className="w-4 h-4 shrink-0" />
                    ) : (
                      <Bell className="w-4 h-4 shrink-0" />
                    )}
                    {unreadNotificationsCount > 0 ? (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono font-bold tabular-nums leading-none flex items-center justify-center ring-2 ring-[#172554]"
                      >
                        {badgeLabel}
                      </span>
                    ) : null}
                  </button>
                ) : null}
              </>
            ) : null}

            {activePage === 'timer' && !mobileSubheader && onToggleTimerSound ? (
              <button
                type="button"
                onClick={onToggleTimerSound}
                aria-label={timerSoundEnabled ? 'Mute completion chime' : 'Enable completion chime'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors shrink-0"
              >
                {timerSoundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4 text-slate-300" />
                )}
              </button>
            ) : null}

            {activePage !== 'dashboard' && activePage !== 'timer' && onOpenAddSession ? (
              <button
                type="button"
                onClick={onOpenAddSession}
                aria-label="Add study session"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold shadow-sm transition-colors min-h-[36px] shrink-0"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden min-[360px]:inline">Add</span>
              </button>
            ) : null}

            {activePage !== 'profile' ? (
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label="Open student profile"
                className="rounded-xl ring-1 ring-white/25 focus-visible:outline-2 focus-visible:outline-white shrink-0"
              >
                <StudentAvatar avatarId={profile.avatarId} size="sm" className="!w-8 !h-8" />
              </button>
            ) : (
              <div
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono font-semibold tabular-nums text-amber-200 min-h-[34px]"
                title="Current study streak"
              >
                <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{currentStreak}d</span>
              </div>
            )}
          </div>
        </header>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 lg:pl-64 min-w-0">
        <div className="max-w-[1200px] mx-auto px-3 sm:px-6 lg:px-8 pt-3.5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] sm:py-6 lg:py-7 lg:pb-9">
          {children}
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (5 Destinations) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E8ECF5] shadow-[0_-4px_16px_rgba(23,37,84,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 min-h-[60px] py-1 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-w-0 min-h-[50px] px-0.5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#4F46E5] ${
                  isActive ? 'text-[#4F46E5]' : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <span
                  className={`relative flex items-center justify-center w-10 h-6.5 rounded-xl transition-colors duration-150 ${
                    isActive ? 'bg-[#EEF2FF] text-[#4F46E5]' : ''
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {item.id === 'timer' && timerRunningLabel ? (
                    <span
                      className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#0F766E]"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>
                <span
                  className={`text-[10px] sm:text-[11px] leading-tight text-center tracking-[-0.01em] ${
                    isActive ? 'font-semibold text-[#4F46E5]' : 'font-medium text-[#64748B]'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
