import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Sparkles, ShieldCheck, Info, CheckCheck, ArrowRight } from 'lucide-react';
import {
  loadState,
  markNotificationRead,
  markAllNotificationsRead,
} from '../services/findlyService';
import EmptyState from '../components/EmptyState';

const ICON_BY_TYPE = {
  ai_match: { icon: Sparkles, cls: 'bg-[#FFF8E5] text-[#701C35] border border-[#F5C542]' },
  claim_update: { icon: ShieldCheck, cls: 'bg-[#701C35] text-[#FFFFFF]' },
  system: { icon: Info, cls: 'bg-[#F8F0F3] text-[#701C35] border border-[#E8DDE1]' },
};

const EVENT_LABELS = {
  possible_match_found: 'Possible Match Found',
  claim_submitted: 'Claim Submitted',
  claim_under_review: 'Under Review',
  claim_approved: 'Claim Approved',
  claim_rejected: 'Claim Rejected',
  ready_for_collection: 'Ready for Collection',
  item_returned: 'Item Returned',
  report_published: 'Report Update',
};

export default function Notifications() {
  const [appState, setAppState] = useState(() => loadState());
  const [filter, setFilter] = useState('all');

  const unreadCount = appState.notifications.filter((n) => !n.read).length;
  const visible = appState.notifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'matches') return n.type === 'ai_match';
    if (filter === 'claims') return n.type === 'claim_update';
    return true;
  });

  const handleMarkRead = (id) => {
    setAppState(markNotificationRead(id));
  };

  const handleMarkAll = () => {
    setAppState(markAllNotificationsRead());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#701C35] flex items-center gap-2">
            <Bell className="w-6 h-6 text-[#701C35]" />
            Notifications
          </h1>
          <p className="text-sm text-[#75636B]">
            Alerts for possible matches, submitted claims, approvals, rejections, collection desks,
            and returned items.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAll}
              className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="w-4 h-4 text-[#701C35]" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: `All (${appState.notifications.length})` },
          { id: 'unread', label: `Unread (${unreadCount})` },
          { id: 'matches', label: 'Match Alerts' },
          { id: 'claims', label: 'Claims & Collection' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-[#701C35] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border border-[#E8DDE1] text-[#75636B] hover:bg-[#F8F0F3] hover:text-[#701C35]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="space-y-3">
          {visible.map((notif) => {
            const meta = ICON_BY_TYPE[notif.type] || ICON_BY_TYPE.system;
            const Icon = meta.icon;
            const eventTag = notif.eventKey ? EVENT_LABELS[notif.eventKey] : null;

            return (
              <div
                key={notif.id}
                className={`rounded-2xl border p-5 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  notif.read
                    ? 'bg-[#FFFFFF] border-[#E8DDE1]'
                    : 'bg-[#FFF8E5]/70 border-[#F5C542] shadow-xs'
                }`}
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${meta.cls}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#2B1720]">{notif.title}</h3>
                      {eventTag && (
                        <span className="px-2 py-0.5 rounded-full bg-[#F8F0F3] border border-[#E8DDE1] text-[10px] font-semibold text-[#701C35]">
                          {eventTag}
                        </span>
                      )}
                      {!notif.read && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F5C542] ring-1 ring-[#701C35]" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[#75636B]">{notif.message}</p>
                    <p className="mt-1.5 text-xs text-[#75636B]">{notif.timestamp}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(notif.id)}
                      className="btn-outline px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                  {notif.actionPath && (
                    <Link
                      to={notif.actionPath}
                      onClick={() => handleMarkRead(notif.id)}
                      className="btn-primary inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold"
                    >
                      {notif.actionLabel || 'Open'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Bell}
          title="No notifications in this view"
          description="You are all caught up on campus alerts."
          actionLabel="Browse Items"
          actionTo="/browse"
        />
      )}
    </div>
  );
}
