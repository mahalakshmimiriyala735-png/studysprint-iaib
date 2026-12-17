import { useEffect, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellRing,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Flame,
  Gauge,
  Rocket,
  Trophy,
  X,
} from 'lucide-react';

export interface DashboardNotification {
  id: string;
  category: string;
  timeLabel: string;
  tone: 'amber' | 'indigo' | 'teal';
  iconType: 'revision' | 'exam' | 'goal' | 'confidence' | 'streak' | 'welcome';
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}

interface NotificationsBellProps {
  notifications: DashboardNotification[];
  readIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerOnly?: boolean;
  dialogOnly?: boolean;
  variant?: 'light' | 'navy';
}

function NotificationIcon({
  iconType,
  isAchieved,
}: {
  iconType: DashboardNotification['iconType'];
  isAchieved?: boolean;
}) {
  switch (iconType) {
    case 'exam':
      return <AlarmClock className="w-5 h-5" />;
    case 'revision':
      return <BookOpenCheck className="w-5 h-5" />;
    case 'confidence':
      return <Gauge className="w-5 h-5" />;
    case 'streak':
      return <Flame className="w-5 h-5" />;
    case 'welcome':
      return <Rocket className="w-5 h-5" />;
    case 'goal':
    default:
      return isAchieved ? (
        <Trophy className="w-5 h-5" />
      ) : (
        <img
          src="/assets/aistudio/image_d77d1a2c.png"
          alt=""
          aria-hidden="true"
          className="w-6 h-6 object-contain rounded-full"
        />
      );
  }
}

export function NotificationsBell({
  notifications,
  readIds,
  onMarkRead,
  onMarkAllRead,
  isOpen,
  onOpenChange,
  triggerOnly = false,
  dialogOnly = false,
  variant = 'light',
}: NotificationsBellProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (isOpen === undefined) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;
  const visibleNotifications =
    filter === 'unread'
      ? notifications.filter((n) => !readIds.includes(n.id))
      : notifications;

  useEffect(() => {
    if (!open || triggerOnly) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isOpen === undefined) {
          setInternalOpen(false);
        }
        onOpenChange?.(false);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, triggerOnly, isOpen, onOpenChange]);

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <>
      {!dialogOnly ? (
        <button
          type="button"
          onClick={() => {
            setFilter('all');
            setOpen(true);
          }}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            unreadCount > 0
              ? `Notifications (${unreadCount} unread)`
              : `Notifications (${notifications.length} total)`
          }
          title="View notifications"
          className={`relative inline-flex items-center justify-center w-[38px] h-[38px] sm:w-[40px] sm:h-[40px] rounded-xl border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
            variant === 'navy'
              ? open
                ? 'bg-white/25 border-white/40 text-white focus-visible:outline-white'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/20 focus-visible:outline-white'
              : open
                ? 'bg-[#EEF2FF] border-[#C7D2FE] text-[#4F46E5] focus-visible:outline-[#4F46E5]'
                : 'bg-white border-[#E8ECF5] text-[#172033] hover:bg-[#EEF2FF] hover:border-[#C7D2FE] hover:text-[#4F46E5] focus-visible:outline-[#4F46E5]'
          }`}
        >
          {unreadCount > 0 ? (
            <BellRing className="w-4 h-4 shrink-0" />
          ) : (
            <Bell className="w-4 h-4 shrink-0" />
          )}
          {unreadCount > 0 ? (
            <span
              aria-hidden="true"
              className={`absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-mono font-bold tabular-nums leading-none flex items-center justify-center ring-2 shadow-sm ${
                variant === 'navy' ? 'ring-[#172554]' : 'ring-white'
              }`}
            >
              {badgeLabel}
            </span>
          ) : null}
        </button>
      ) : null}

      {!triggerOnly && open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="fullscreen-notifications-title"
          className="fixed inset-0 z-50 bg-[#F5F7FC] flex flex-col overflow-hidden"
        >
          {/* Full-screen Top Bar */}
          <header className="bg-white border-b border-[#E8ECF5] px-3 sm:px-8 py-3 sm:py-4 shrink-0">
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                  {unreadCount > 0 ? (
                    <BellRing className="w-5 h-5" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0">
                  <h2
                    id="fullscreen-notifications-title"
                    className="text-lg sm:text-xl font-bold tracking-[-0.02em] text-[#172033] leading-tight"
                  >
                    Notifications
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#64748B] mt-0.5">
                    <span>{notifications.length} active</span>
                    <span aria-hidden="true">·</span>
                    <span className={unreadCount > 0 ? 'text-[#4F46E5] font-semibold' : ''}>
                      {unreadCount} unread
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors whitespace-nowrap min-h-[40px]"
                  >
                    <Check className="w-4 h-4 shrink-0" />
                    Mark all read
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#172033] bg-white border border-[#E8ECF5] hover:bg-[#F8FAFC] hover:border-[#CBD5E1] rounded-xl transition-colors min-h-[40px]"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>Close</span>
                </button>
              </div>
            </div>
          </header>

          {/* Full-screen Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-8 py-4 sm:py-7">
            <div className="max-w-4xl mx-auto space-y-4">
              {/* Filter bar */}
              {notifications.length > 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Filter notifications"
                    className="inline-flex items-center gap-1 p-1 bg-[#E8ECF5] border border-[#DCE2F0] rounded-xl"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filter === 'all'}
                      onClick={() => setFilter('all')}
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all min-h-[34px] ${
                        filter === 'all'
                          ? 'bg-white text-[#172033] font-semibold shadow-xs'
                          : 'text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      All ({notifications.length})
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={filter === 'unread'}
                      onClick={() => setFilter('unread')}
                      className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-all min-h-[34px] ${
                        filter === 'unread'
                          ? 'bg-white text-[#172033] font-semibold shadow-xs'
                          : 'text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      Unread ({unreadCount})
                    </button>
                  </div>
                  <p className="text-xs text-[#64748B]">
                    Live study reminders, upcoming exams, and weekly goal updates
                  </p>
                </div>
              ) : null}

              {/* Notification Cards */}
              {visibleNotifications.length === 0 ? (
                <div className="bg-white border border-[#E8ECF5] rounded-2xl shadow-[0_1px_3px_rgba(23,37,84,0.04)] p-8 sm:p-12 text-center max-w-lg mx-auto mt-6">
                  <div className="w-12 h-12 rounded-2xl bg-[#F0FDFA] text-[#0F766E] flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="mt-4 text-base sm:text-lg font-bold text-[#172033]">
                    {filter === 'unread' && notifications.length > 0
                      ? 'No unread notifications'
                      : 'You are all caught up'}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#64748B]">
                    {filter === 'unread' && notifications.length > 0
                      ? 'All active notifications have been marked as read.'
                      : 'No active study reminders right now.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {filter === 'unread' && notifications.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setFilter('all')}
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#4F46E5] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-xl transition-colors min-h-[40px]"
                      >
                        Show all ({notifications.length})
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl transition-colors min-h-[40px]"
                    >
                      Back to Dashboard
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleNotifications.map((item) => {
                    const isUnread = !readIds.includes(item.id);
                    const cardToneClass =
                      item.tone === 'amber'
                        ? isUnread
                          ? 'bg-[#FFFBEB] border-[#FDE68A]'
                          : 'bg-white border-[#E8ECF5]'
                        : item.tone === 'indigo'
                          ? isUnread
                            ? 'bg-[#EEF2FF]/65 border-[#C7D2FE]'
                            : 'bg-white border-[#E8ECF5]'
                          : isUnread
                            ? 'bg-[#F0FDFA] border-[#99F6E4]'
                            : 'bg-white border-[#E8ECF5]';

                    const iconBoxClass =
                      item.tone === 'amber'
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : item.tone === 'indigo'
                          ? 'bg-[#EEF2FF] text-[#4F46E5]'
                          : 'bg-[#CCFBF1] text-[#0F766E]';

                    const actionBtnClass =
                      item.tone === 'amber'
                        ? 'bg-white border-[#FDE68A] text-[#B45309] hover:bg-[#FFFBEB]'
                        : item.tone === 'indigo'
                          ? 'bg-white border-[#C7D2FE] text-[#4F46E5] hover:bg-[#EEF2FF]'
                          : 'bg-white border-[#99F6E4] text-[#0F766E] hover:bg-[#F0FDFA]';

                    return (
                      <article
                        key={item.id}
                        className={`rounded-2xl border p-3.5 sm:p-5 shadow-[0_1px_3px_rgba(23,37,84,0.04)] transition-colors duration-150 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 ${cardToneClass}`}
                      >
                        <div className="flex items-start gap-3 sm:gap-3.5 min-w-0">
                          <span
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconBoxClass}`}
                          >
                            <NotificationIcon
                              iconType={item.iconType}
                              isAchieved={item.tone === 'teal' && item.iconType === 'goal'}
                            />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <h3
                                className={`text-sm sm:text-base leading-snug text-[#172033] break-words [overflow-wrap:anywhere] ${
                                  isUnread ? 'font-bold' : 'font-semibold'
                                }`}
                              >
                                {item.title}
                              </h3>
                              <span className="text-[#CBD5E1] text-xs" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs text-[#64748B] font-medium">
                                {item.category}
                              </span>
                              <span className="text-[#CBD5E1] text-xs" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                                {item.timeLabel}
                              </span>
                              {isUnread ? (
                                <>
                                  <span className="text-[#CBD5E1] text-xs" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-xs font-semibold text-[#4F46E5]">
                                    New
                                  </span>
                                </>
                              ) : null}
                            </div>

                            <p className="mt-1 text-xs sm:text-sm text-[#64748B] leading-relaxed break-words [overflow-wrap:anywhere]">
                              {item.message}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 sm:shrink-0 pl-0">
                          {isUnread ? (
                            <button
                              type="button"
                              onClick={() => onMarkRead(item.id)}
                              className="px-3 py-2 text-xs font-medium text-[#64748B] hover:text-[#172033] hover:bg-white/80 rounded-xl transition-colors whitespace-nowrap min-h-[38px]"
                            >
                              Mark read
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead(item.id);
                              setOpen(false);
                              item.onAction();
                            }}
                            className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-xl border transition-colors text-center min-h-[38px] ${actionBtnClass}`}
                          >
                            {item.actionLabel}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
