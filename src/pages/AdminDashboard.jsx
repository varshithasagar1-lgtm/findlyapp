import { useState, useEffect } from 'react';
import {
  Shield,
  Package,
  Sparkles,
  CheckCircle2,
  XCircle,
  RotateCcw,
  AlertCircle,
  Search,
  Clock,
  PackageCheck,
  Lock,
  Loader2,
  MapPin,
  Flag,
} from 'lucide-react';
import {
  loadState,
  verifyAdminAccess,
  adminUpdateClaimStatus,
  adminModerateReport,
  resetSampleData,
} from '../services/findlyService';
import { CAMPUS_ZONE_STATS, SAFE_COLLECTION_LOCATIONS } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboard() {
  const { session, user } = useAuth();
  const [appState, setAppState] = useState(() => loadState());
  const [adminAuth, setAdminAuth] = useState({
    checking: true,
    authorized: false,
    email: null,
    source: null,
    error: '',
  });
  const [collectionByClaim, setCollectionByClaim] = useState({});
  const [noteByClaim, setNoteByClaim] = useState({});
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let active = true;
    setAdminAuth((prev) => ({ ...prev, checking: true }));
    verifyAdminAccess(session?.access_token).then((result) => {
      if (!active) return;
      setAdminAuth({
        checking: false,
        authorized: result.authorized,
        email: result.email || null,
        source: result.source || null,
        error: result.error || '',
      });
    });
    return () => {
      active = false;
    };
  }, [session?.access_token]);

  if (adminAuth.checking) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="bg-[#FFFFFF] border border-[#E8DDE1] rounded-2xl p-8 shadow-sm text-center space-y-3 max-w-sm w-full">
          <div className="w-12 h-12 rounded-2xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <p className="text-sm font-semibold text-[#701C35]">Verifying Admin Permissions...</p>
          <p className="text-xs text-[#75636B]">
            Checking server-side role authorisation with the backend.
          </p>
        </div>
      </div>
    );
  }

  if (!adminAuth.authorized) {
    return (
      <div className="min-h-[65vh] flex items-center justify-center">
        <div className="bg-[#FFFFFF] border border-[#E8DDE1] rounded-2xl p-8 shadow-sm max-w-lg w-full space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#F8F0F3] text-[#701C35] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#701C35]">
            Authorised Admin Access Required
          </h1>
          <p className="text-sm text-[#2B1720]">
            Signed in as <span className="font-semibold">{user?.email || 'Unknown user'}</span>,
            but this account does not have server-verified admin privileges.
          </p>
          {adminAuth.error && (
            <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720]">
              {adminAuth.error}
            </div>
          )}
          <div className="rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-4 text-xs text-[#75636B] space-y-1.5">
            <p className="font-semibold text-[#701C35]">How admin access is granted securely:</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                Add the admin email to <span className="font-mono">ADMIN_EMAILS</span> in the
                backend <span className="font-mono">.env</span>, or
              </li>
              <li>
                Assign <span className="font-mono">role = &apos;admin&apos;</span> in Supabase{' '}
                <span className="font-mono">public.user_roles</span> or{' '}
                <span className="font-mono">app_metadata.role</span>.
              </li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  const { items, matches, claims } = appState;
  const totalReports = items.length;
  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const possibleMatchesCount = matches.filter((m) => m.status !== 'dismissed').length;
  const pendingClaimsCount = claims.filter((c) =>
    ['submitted', 'under_review'].includes(c.status)
  ).length;
  const returnedItemsCount =
    items.filter((i) => i.status === 'returned').length ||
    claims.filter((c) => c.status === 'returned').length;

  const handleClaimAction = async (claimId, nextStatus) => {
    setActionError('');
    const result = await adminUpdateClaimStatus(claimId, {
      status: nextStatus,
      collectionLocation: collectionByClaim[claimId] || SAFE_COLLECTION_LOCATIONS[0],
      reviewerNote: noteByClaim[claimId],
      accessToken: session?.access_token,
    });
    if (result.error) {
      setActionError(result.error);
      return;
    }
    setAppState(result.state);
  };

  const handleModerateReport = async (itemId, moderationStatus) => {
    setActionError('');
    const result = await adminModerateReport(itemId, {
      moderationStatus,
      moderationNote: `Marked ${moderationStatus} by ${adminAuth.email}`,
      accessToken: session?.access_token,
    });
    if (result.error) {
      setActionError(result.error);
      return;
    }
    setAppState(result.state);
  };

  const handleReset = () => {
    setAppState(resetSampleData());
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#FFF8E5] border border-[#F5C542] text-[11px] font-semibold text-[#701C35] mb-1.5">
            Verified Admin: {adminAuth.email} ({adminAuth.source})
          </div>
          <h1 className="text-2xl font-bold text-[#701C35] flex items-center gap-2">
            <Shield className="w-6 h-6 text-[#701C35]" />
            Campus Admin Dashboard
          </h1>
          <p className="text-sm text-[#75636B]">
            Review ownership claims, assign safe collection locations, mark returns, and moderate
            duplicate or inappropriate reports.
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="btn-outline inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Sample Data
        </button>
      </div>

      {actionError && (
        <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3.5 text-xs font-medium text-[#701C35]">
          {actionError}
        </div>
      )}

      {/* 6 Required Admin KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard icon={Package} label="Total Reports" value={totalReports} tone="maroon" />
        <StatCard icon={AlertCircle} label="Lost Items" value={lostCount} tone="maroon" />
        <StatCard icon={Search} label="Found Items" value={foundCount} tone="yellow" />
        <StatCard
          icon={Sparkles}
          label="Possible Matches"
          value={possibleMatchesCount}
          tone="yellow"
        />
        <StatCard icon={Clock} label="Pending Claims" value={pendingClaimsCount} tone="maroon" />
        <StatCard
          icon={PackageCheck}
          label="Returned Items"
          value={returnedItemsCount}
          tone="yellow"
        />
      </div>

      {/* Claim Review & Recovery Queue */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8DDE1] flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#701C35]">
              Ownership Verification & Claim Review Queue
            </h2>
            <p className="text-xs text-[#75636B]">
              AI scores are advisory only. Claims require manual verification before approval.
            </p>
          </div>
          <span className="text-xs text-[#75636B]">{claims.length} total claims</span>
        </div>

        <div className="divide-y divide-[#E8DDE1]">
          {claims.map((claim) => {
            const item = items.find((i) => i.id === claim.itemId);
            const selectedLocation =
              collectionByClaim[claim.id] ||
              claim.collectionLocation ||
              SAFE_COLLECTION_LOCATIONS[0];

            return (
              <div key={claim.id} className="p-5 space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-mono text-[#75636B]">{claim.id}</span>
                      <StatusBadge status={claim.status} />
                      <span className="px-2 py-0.5 rounded-full bg-[#FFF8E5] border border-[#F5C542] text-xs font-semibold text-[#2B1720]">
                        AI Advisory: {claim.aiVerificationScore}%
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-[#2B1720]">{claim.itemTitle}</h3>
                    <p className="text-xs text-[#75636B]">
                      Claimant:{' '}
                      <span className="font-medium text-[#2B1720]">{claim.claimantName}</span> (
                      {claim.claimantEmail})
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 min-w-[260px]">
                    <select
                      aria-label={`Safe collection location for ${claim.id}`}
                      value={selectedLocation}
                      onChange={(e) =>
                        setCollectionByClaim((prev) => ({
                          ...prev,
                          [claim.id]: e.target.value,
                        }))
                      }
                      className="rounded-xl border border-[#E8DDE1] px-3 py-2 text-xs bg-[#FFFFFF] text-[#2B1720]"
                    >
                      {SAFE_COLLECTION_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Admin-Only Private Details vs Claimant Answers */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3 text-xs space-y-1">
                    <p className="font-bold text-[#701C35] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5" />
                      Private Report Record (Admin Only)
                    </p>
                    <p className="text-[#2B1720]">
                      {item?.privateDetails || 'No private details attached to this report.'}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-3 text-xs space-y-1">
                    <p className="font-bold text-[#701C35]">Claimant Answers & Proof</p>
                    {claim.questions.map((q, idx) => (
                      <p key={idx} className="text-[#2B1720]">
                        <span className="text-[#75636B]">{q.question}:</span> {q.answer}
                      </p>
                    ))}
                    {claim.proofSummary && (
                      <p className="text-[#75636B]">Proof: {claim.proofSummary}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <input
                    type="text"
                    value={noteByClaim[claim.id] ?? claim.reviewerNote ?? ''}
                    onChange={(e) =>
                      setNoteByClaim((prev) => ({ ...prev, [claim.id]: e.target.value }))
                    }
                    placeholder="Optional reviewer note (sent in notification)..."
                    className="flex-1 rounded-xl border border-[#E8DDE1] px-3 py-2 text-xs text-[#2B1720]"
                  />

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleClaimAction(claim.id, 'under_review')}
                      disabled={claim.status !== 'submitted'}
                      className="btn-outline px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClaimAction(claim.id, 'verified')}
                      disabled={['verified', 'ready_for_collection', 'returned'].includes(
                        claim.status
                      )}
                      className="btn-secondary inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve / Verify
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClaimAction(claim.id, 'ready_for_collection')}
                      disabled={['ready_for_collection', 'returned', 'rejected'].includes(
                        claim.status
                      )}
                      className="btn-outline inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Ready for Collection
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClaimAction(claim.id, 'returned')}
                      disabled={claim.status === 'returned' || claim.status === 'rejected'}
                      className="btn-primary inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <PackageCheck className="w-3.5 h-3.5" />
                      Mark Returned
                    </button>
                    <button
                      type="button"
                      onClick={() => handleClaimAction(claim.id, 'rejected')}
                      disabled={claim.status === 'rejected' || claim.status === 'returned'}
                      className="btn-outline inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Report Moderation (Manage Duplicate or Inappropriate Reports) */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8DDE1] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#701C35] flex items-center gap-2">
            <Flag className="w-4 h-4 text-[#701C35]" />
            Manage Inappropriate or Duplicate Reports
          </h2>
          <span className="text-xs text-[#75636B]">{items.length} reports</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8F0F3] uppercase text-[#701C35]">
              <tr>
                <th className="px-5 py-3 font-semibold">Report</th>
                <th className="px-5 py-3 font-semibold">Reporter</th>
                <th className="px-5 py-3 font-semibold">Moderation</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DDE1]">
              {items.map((item) => {
                const mod = item.moderationStatus || 'active';
                return (
                  <tr key={item.id} className="hover:bg-[#F8F0F3]/40">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-[#2B1720]">
                        {item.id} · {item.title}
                      </p>
                      <p className="text-[#75636B]">
                        {item.type.toUpperCase()} · {item.location}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-[#75636B]">{item.reporter?.name}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          mod === 'active'
                            ? 'bg-[#FFF8E5] text-[#2B1720] border-[#F5C542]'
                            : 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]'
                        }`}
                      >
                        {mod}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right space-x-2">
                      {mod !== 'duplicate' && (
                        <button
                          type="button"
                          onClick={() => handleModerateReport(item.id, 'duplicate')}
                          className="btn-secondary px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Duplicate
                        </button>
                      )}
                      {mod !== 'removed' && (
                        <button
                          type="button"
                          onClick={() => handleModerateReport(item.id, 'removed')}
                          className="btn-outline px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                      {mod !== 'active' && (
                        <button
                          type="button"
                          onClick={() => handleModerateReport(item.id, 'active')}
                          className="btn-primary px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                        >
                          Restore
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Campus Zone Breakdown Table */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E8DDE1]">
          <h2 className="text-base font-bold text-[#701C35]">Campus Zone Performance</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F0F3] text-xs uppercase text-[#701C35]">
              <tr>
                <th className="px-6 py-3 font-semibold">Campus Zone</th>
                <th className="px-6 py-3 font-semibold">Lost Reports</th>
                <th className="px-6 py-3 font-semibold">Found Reports</th>
                <th className="px-6 py-3 font-semibold">Recovery Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8DDE1]">
              {CAMPUS_ZONE_STATS.map((row) => (
                <tr key={row.zone} className="hover:bg-[#F8F0F3]/50 transition-colors">
                  <td className="px-6 py-3.5 font-medium text-[#2B1720]">{row.zone}</td>
                  <td className="px-6 py-3.5 text-[#75636B]">{row.lost}</td>
                  <td className="px-6 py-3.5 text-[#75636B]">{row.found}</td>
                  <td className="px-6 py-3.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FFF8E5] text-[#2B1720] border border-[#F5C542]">
                      {row.recoveryRate}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
