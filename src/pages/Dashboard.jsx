import { Link } from 'react-router-dom';
import {
  Sparkles,
  Package,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  MapPin,
  Bell,
} from 'lucide-react';
import { loadState } from '../services/findlyService';
import { CAMPUS_ZONE_STATS } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import AgentActivitySection from '../components/AgentActivitySection';

export default function Dashboard() {
  const { displayName } = useAuth();
  const { items, matches, claims, notifications } = loadState();

  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const pendingMatches = matches.filter((m) => m.status === 'pending_review');
  const unreadNotifications = notifications.filter((n) => !n.read);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#701C35]">Campus Overview Dashboard</h1>
          <p className="text-sm text-[#75636B]">
            Welcome back, {displayName}. Here is your live Lost & Found and AI Match summary.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/report-lost"
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium"
          >
            <AlertCircle className="w-4 h-4" />
            Report Lost
          </Link>
          <Link
            to="/report-found"
            className="btn-secondary inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold"
          >
            <CheckCircle2 className="w-4 h-4" />
            Report Found
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          icon={Package}
          label="Total Active Items"
          value={items.length}
          subtitle={`${lostCount} lost · ${foundCount} found`}
          tone="maroon"
        />
        <StatCard
          icon={Sparkles}
          label="Pending AI Matches"
          value={pendingMatches.length}
          subtitle="Avg 94% confidence score"
          tone="yellow"
        />
        <StatCard
          icon={ShieldCheck}
          label="Active Claims"
          value={claims.length}
          subtitle="Desk & AI verified"
          tone="maroon"
        />
        <StatCard
          icon={Bell}
          label="Unread Alerts"
          value={unreadNotifications.length}
          subtitle="Real-time campus updates"
          tone="yellow"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top AI Matches */}
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#701C35] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#701C35]" />
              Priority AI Match Suggestions
            </h2>
            <Link
              to="/ai-matches"
              className="text-xs font-semibold text-[#701C35] hover:text-[#501226] inline-flex items-center gap-1 transition-colors"
            >
              Review All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {matches.slice(0, 3).map((match) => {
              const lostItem = items.find((i) => i.id === match.lostItemId);
              const foundItem = items.find((i) => i.id === match.foundItemId);
              if (!lostItem || !foundItem) return null;

              return (
                <div
                  key={match.id}
                  className="rounded-xl border border-[#E8DDE1] p-4 hover:border-[#701C35]/40 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5C542] text-[#2B1720] text-xs font-bold">
                        {match.confidence}% Match
                      </span>
                      <StatusBadge status={match.status} />
                    </div>
                    <span className="text-xs text-[#75636B]">{match.createdAt}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="bg-[#F8F0F3] rounded-lg p-2.5 border border-[#E8DDE1]">
                      <p className="text-[11px] font-semibold uppercase text-[#701C35]">Lost</p>
                      <p className="font-medium text-[#2B1720] truncate">{lostItem.title}</p>
                    </div>
                    <div className="bg-[#FFF8E5] rounded-lg p-2.5 border border-[#F5C542]/60">
                      <p className="text-[11px] font-semibold uppercase text-[#701C35]">Found</p>
                      <p className="font-medium text-[#2B1720] truncate">{foundItem.title}</p>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-[#75636B]">{match.aiSummary}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Campus Hotspot Zones */}
        <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm">
          <h2 className="text-base font-bold text-[#701C35] flex items-center gap-2 mb-4">
            <MapPin className="w-4 h-4 text-[#701C35]" />
            Campus Recovery by Zone
          </h2>
          <div className="space-y-4">
            {CAMPUS_ZONE_STATS.map((zone) => (
              <div key={zone.zone}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-[#2B1720]">{zone.zone}</span>
                  <span className="font-semibold text-[#701C35]">{zone.recoveryRate}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#F8F0F3] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#701C35]"
                    style={{ width: `${zone.recoveryRate}%` }}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#75636B]">
                  {zone.found} recovered out of {zone.lost} reported
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Agent Coordinator Activity */}
      <AgentActivitySection />
    </div>
  );
}
