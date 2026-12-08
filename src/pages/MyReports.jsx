import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  MapPin,
  Calendar,
  Sparkles,
  Trash2,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { loadState, deleteMyReport } from '../services/findlyService';
import StatusBadge from '../components/StatusBadge';
import CategoryIcon from '../components/CategoryIcon';
import EmptyState from '../components/EmptyState';

export default function MyReports() {
  const [appState, setAppState] = useState(() => loadState());
  const [tab, setTab] = useState('all');

  const myItems = appState.items.filter((item) => item.isMine);
  const filtered = myItems.filter((item) => (tab === 'all' ? true : item.type === tab));

  const handleDelete = (id) => {
    const next = deleteMyReport(id);
    setAppState(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#701C35]">My Reports</h1>
          <p className="text-sm text-[#75636B]">
            Track the lost and found reports you have submitted across campus.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/report-lost"
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            New Report
          </Link>
        </div>
      </div>

      <div className="flex gap-2">
        {['all', 'lost', 'found'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize cursor-pointer transition-colors ${
              tab === t
                ? 'bg-[#701C35] text-[#FFFFFF]'
                : 'bg-[#FFFFFF] border border-[#E8DDE1] text-[#75636B] hover:bg-[#F8F0F3] hover:text-[#701C35]'
            }`}
          >
            {t === 'all' ? `All (${myItems.length})` : `${t} Reports`}
          </button>
        ))}
      </div>

      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => {
            const linkedMatches = appState.matches.filter(
              (m) => m.lostItemId === item.id || m.foundItemId === item.id
            );

            return (
              <div
                key={item.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                      item.type === 'lost'
                        ? 'bg-[#F8F0F3] text-[#701C35]'
                        : 'bg-[#FFF8E5] text-[#701C35] border border-[#F5C542]'
                    }`}
                  >
                    <CategoryIcon category={item.category} className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-[#75636B]">{item.id}</span>
                      <StatusBadge status={item.type} />
                      <StatusBadge status={item.status} />
                    </div>
                    <h3 className="text-base font-semibold text-[#2B1720]">{item.title}</h3>
                    <p className="text-sm text-[#75636B]">{item.description}</p>
                    <div className="flex flex-wrap gap-4 pt-1 text-xs text-[#75636B]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#701C35]" />
                        {item.location}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#701C35]" />
                        {item.date} ({item.time})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {linkedMatches.length > 0 && (
                    <Link
                      to="/ai-matches"
                      className="btn-secondary inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {linkedMatches.length} AI Match{linkedMatches.length > 1 ? 'es' : ''}
                    </Link>
                  )}
                  <Link
                    to={`/claim-verification?itemId=${item.id}`}
                    className="btn-outline inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Claims
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-xl text-[#75636B] hover:text-[#701C35] hover:bg-[#F8F0F3] transition-colors cursor-pointer"
                    aria-label="Remove report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={FileText}
          title="No reports yet"
          description="You haven't filed any reports in this category yet."
          actionLabel="Report Lost Item"
          actionTo="/report-lost"
        />
      )}
    </div>
  );
}
