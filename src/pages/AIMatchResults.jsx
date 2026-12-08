import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  MapPin,
  Calendar,
  ArrowLeftRight,
  Eye,
  AlertTriangle,
  Database,
} from 'lucide-react';
import {
  loadState,
  updateMatchStatus,
  syncMatchesFromBackend,
} from '../services/findlyService';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import ItemDetailModal from '../components/ItemDetailModal';

export default function AIMatchResults() {
  const [appState, setAppState] = useState(() => loadState());
  const [filter, setFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    syncMatchesFromBackend().then((synced) => {
      setAppState(synced);
    });
  }, []);

  const { items, matches } = appState;

  const filteredMatches = matches.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  const hasDemoMatches = filteredMatches.some((m) => m.isDemo);

  const handleStatusChange = (matchId, nextStatus) => {
    const updated = updateMatchStatus(matchId, nextStatus);
    setAppState(updated);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#701C35] flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#701C35]" />
            AI Match Results
          </h1>
          <p className="text-sm text-[#75636B]">
            Side-by-side comparison across image appearance, category, description, date/time, and
            campus location.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Matches' },
            { id: 'pending_review', label: 'Pending Review' },
            { id: 'confirmed', label: 'Confirmed' },
            { id: 'dismissed', label: 'Dismissed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-[#701C35] text-[#FFFFFF]'
                  : 'bg-[#FFFFFF] border border-[#E8DDE1] text-[#75636B] hover:bg-[#F8F0F3] hover:text-[#701C35]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {hasDemoMatches && (
        <div className="rounded-2xl bg-[#FFF8E5] border border-[#F5C542] p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#701C35] shrink-0 mt-0.5" />
          <div className="text-xs text-[#2B1720] space-y-1">
            <p className="font-bold text-[#701C35]">
              Demo Results Notice — Live Vision AI Service Unavailable
            </p>
            <p>
              Matches labeled <span className="font-semibold">Demo Result</span> are generated
              from sample data or local metadata heuristics, not live Vision AI predictions.
              Configure <span className="font-mono">GEMINI_API_KEY</span> or{' '}
              <span className="font-mono">OPENAI_API_KEY</span> on the backend server to enable real
              vision-capable AI matching.
            </p>
          </div>
        </div>
      )}

      {filteredMatches.length > 0 ? (
        <div className="space-y-6">
          {filteredMatches.map((match) => {
            const lostItem = items.find((i) => i.id === match.lostItemId);
            const foundItem = items.find((i) => i.id === match.foundItemId);
            if (!lostItem || !foundItem) return null;

            const matchingReasons = match.matchingReasons?.length
              ? match.matchingReasons
              : [match.aiSummary];
            const differences = match.differences?.length
              ? match.differences
              : ['Verify secret ownership details at pickup.'];

            return (
              <div
                key={match.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm space-y-5"
              >
                {/* Header Badges */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#F5C542] text-[#2B1720] text-xs font-bold">
                      {match.confidence}% Match Confidence
                    </span>
                    <StatusBadge status={match.status} />
                    {match.isDemo ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFF8E5] text-[#701C35] border border-[#F5C542] text-[11px] font-semibold">
                        Demo Result (AI Unavailable)
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#701C35] text-[#FFFFFF] text-[11px] font-semibold">
                        {match.modelLabel || 'Vision AI Verified'}
                      </span>
                    )}
                    {match.storedInDatabase && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F8F0F3] text-[#701C35] border border-[#E8DDE1] text-[11px] font-medium">
                        <Database className="w-3 h-3" />
                        Saved in DB
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#75636B] flex items-center gap-2">
                    <span className="font-mono">{match.id}</span>
                    <span>·</span>
                    <span>{match.createdAt}</span>
                  </div>
                </div>

                <p className="text-sm text-[#2B1720] bg-[#FFF8E5] border border-[#F5C542] rounded-xl p-3.5">
                  {match.aiSummary}
                </p>

                {/* Lost vs Found Side-by-Side with Images */}
                <div className="grid grid-cols-1 lg:grid-cols-11 gap-4 items-stretch">
                  {/* Lost Item Card */}
                  <div className="lg:col-span-5 rounded-xl border border-[#E8DDE1] bg-[#F8F0F3] p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#701C35]">
                          Lost Item · {lostItem.id}
                        </span>
                        <span className="text-xs font-medium text-[#75636B]">
                          {lostItem.category}
                        </span>
                      </div>

                      <div className="rounded-xl overflow-hidden border border-[#E8DDE1] bg-[#FFFFFF]">
                        <img
                          src={lostItem.imageUrl}
                          alt={`Lost item: ${lostItem.title}`}
                          className="w-full h-40 object-cover"
                        />
                      </div>

                      <h3 className="font-semibold text-[#2B1720]">{lostItem.title}</h3>
                      <p className="text-xs text-[#75636B]">{lostItem.description}</p>
                    </div>

                    <div className="pt-2 border-t border-[#E8DDE1] flex flex-wrap gap-3 text-[11px] text-[#75636B]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#701C35]" />
                        {lostItem.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#701C35]" />
                        {lostItem.date} · {lostItem.time}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-1 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-[#FFF8E5] border border-[#F5C542] text-[#701C35] flex items-center justify-center">
                      <ArrowLeftRight className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Found Item Card */}
                  <div className="lg:col-span-5 rounded-xl border border-[#F5C542] bg-[#FFF8E5]/70 p-4 flex flex-col justify-between space-y-3">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#701C35]">
                          Found Item · {foundItem.id}
                        </span>
                        <span className="text-xs font-medium text-[#75636B]">
                          {foundItem.category}
                        </span>
                      </div>

                      <div className="rounded-xl overflow-hidden border border-[#E8DDE1] bg-[#FFFFFF]">
                        <img
                          src={foundItem.imageUrl}
                          alt={`Found item: ${foundItem.title}`}
                          className="w-full h-40 object-cover"
                        />
                      </div>

                      <h3 className="font-semibold text-[#2B1720]">{foundItem.title}</h3>
                      <p className="text-xs text-[#75636B]">{foundItem.description}</p>
                    </div>

                    <div className="pt-2 border-t border-[#F5C542]/50 flex flex-wrap gap-3 text-[11px] text-[#75636B]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-[#701C35]" />
                        {foundItem.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#701C35]" />
                        {foundItem.date} · {foundItem.time}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Matching Reasons & Differences */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#E8DDE1] bg-[#FFFFFF] p-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#701C35]">
                      Matching Reasons
                    </h4>
                    <ul className="space-y-1.5 text-xs text-[#2B1720] list-disc pl-4">
                      {matchingReasons.map((reason, idx) => (
                        <li key={idx}>{reason}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#E8DDE1] bg-[#F8F0F3]/60 p-4 space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#701C35]">
                      Differences Between the Items
                    </h4>
                    <ul className="space-y-1.5 text-xs text-[#75636B] list-disc pl-4">
                      {differences.map((diff, idx) => (
                        <li key={idx}>{diff}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* 5-Dimension Matching Signals Breakdown */}
                {match.signals?.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {match.signals.map((sig) => (
                      <div
                        key={sig.label}
                        className="rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-3"
                      >
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[#2B1720] truncate">{sig.label}</span>
                          <span className="font-bold text-[#701C35]">{sig.score}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-[#E8DDE1] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#701C35]"
                            style={{ width: `${sig.score}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="pt-3 border-t border-[#E8DDE1] flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedItem(foundItem)}
                      className="btn-outline inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      View Details
                    </button>
                    {match.status !== 'dismissed' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(match.id, 'dismissed')}
                        className="btn-neutral inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4 text-[#701C35]" />
                        Not a Match
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {match.status !== 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(match.id, 'confirmed')}
                        className="btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Confirm Match
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/claim-verification?itemId=${foundItem.id}&matchId=${match.id}`)
                      }
                      className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Claim Item
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="No matches in this filter"
          description="Submit a lost or found report to compare items across image appearance, category, description, date/time, and campus location."
          actionLabel="Report Lost Item"
          actionTo="/report-lost"
        />
      )}

      <ItemDetailModal item={selectedItem} onClose={() => setSelectedItem(null)} />
    </div>
  );
}
