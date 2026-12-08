import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShieldCheck,
  Sparkles,
  MapPin,
  CheckCircle2,
  Clock,
  Lock,
  Loader2,
  UserCheck,
} from 'lucide-react';
import {
  loadState,
  submitClaim,
  fetchVerificationQuestions,
  finderUpdateClaimStatus,
} from '../services/findlyService';
import { SAFE_COLLECTION_LOCATIONS } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const CLAIM_TIMELINE = [
  { key: 'submitted', label: 'Submitted' },
  { key: 'under_review', label: 'Under Review' },
  { key: 'verified', label: 'Verified' },
  { key: 'ready_for_collection', label: 'Ready for Collection' },
  { key: 'returned', label: 'Returned' },
];

export default function ClaimVerification() {
  const { user, session, displayName } = useAuth();
  const [searchParams] = useSearchParams();
  const [appState, setAppState] = useState(() => loadState());

  const requestedItemId = searchParams.get('itemId') || '';
  const claimableItems = appState.items.filter(
    (item) =>
      (!item.moderationStatus || item.moderationStatus === 'active') &&
      (item.type === 'found' ||
        item.status === 'matched' ||
        (requestedItemId && item.id === requestedItemId))
  );

  const initialItemId =
    (requestedItemId && claimableItems.some((i) => i.id === requestedItemId)
      ? requestedItemId
      : claimableItems[0]?.id) || '';
  const initialMatchId = searchParams.get('matchId') || '';

  const [selectedItemId, setSelectedItemId] = useState(initialItemId);
  const [generatedQuestions, setGeneratedQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [proofSummary, setProofSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [formError, setFormError] = useState('');
  const [finderActionError, setFinderActionError] = useState('');

  useEffect(() => {
    if (requestedItemId && claimableItems.some((i) => i.id === requestedItemId)) {
      setSelectedItemId(requestedItemId);
      setSubmittedNotice(false);
      setFormError('');
    }
  }, [requestedItemId]);

  const selectedItem = appState.items.find((i) => i.id === selectedItemId);

  useEffect(() => {
    let active = true;
    if (!selectedItem) {
      setGeneratedQuestions([]);
      return;
    }
    fetchVerificationQuestions(selectedItem).then((qs) => {
      if (!active) return;
      setGeneratedQuestions(qs);
      setAnswers({});
    });
    return () => {
      active = false;
    };
  }, [selectedItemId]);

  const handleAnswerChange = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;

    const answeredList = generatedQuestions.map((q) => ({
      question: q.question,
      answer: (answers[q.id] || '').trim(),
    }));

    if (answeredList.some((item) => !item.answer)) {
      setFormError('Please answer all ownership verification questions before submitting.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    const updated = await submitClaim({
      itemId: selectedItem.id,
      matchId: initialMatchId || null,
      itemTitle: selectedItem.title,
      questions: answeredList,
      proofSummary: proofSummary.trim(),
      claimantName: displayName,
      claimantEmail: user?.email,
    });
    setSubmitting(false);
    setAppState(updated);
    setAnswers({});
    setProofSummary('');
    setSubmittedNotice(true);
  };

  const handleFinderReview = async (claimId, nextStatus) => {
    setFinderActionError('');
    const result = await finderUpdateClaimStatus(claimId, {
      status: nextStatus,
      collectionLocation: SAFE_COLLECTION_LOCATIONS[0],
      accessToken: session?.access_token,
    });
    if (result.error) {
      setFinderActionError(result.error);
      return;
    }
    setAppState(result.state);
  };

  const myFoundItemIds = new Set(
    appState.items
      .filter((i) => i.type === 'found' && (i.isMine || i.reporter?.email === user?.email))
      .map((i) => i.id)
  );
  const finderReviewClaims = appState.claims.filter((c) => myFoundItemIds.has(c.itemId));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#701C35] flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#701C35]" />
          Ownership Verification & Recovery
        </h1>
        <p className="text-sm text-[#75636B]">
          Answer ownership verification questions to submit a claim. Private item details stay
          hidden, and all claims are reviewed by the finder or an authorised campus admin.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submit Ownership Verification */}
        <div className="lg:col-span-6 bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-[#701C35]">Submit Ownership Claim</h2>

          {submittedNotice && (
            <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3.5 text-xs text-[#2B1720] flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#701C35] shrink-0 mt-0.5" />
              <span>
                Claim submitted with status <span className="font-bold">Submitted</span>. A finder
                or authorised campus admin will review your answers before verifying ownership.
              </span>
            </div>
          )}

          {formError && (
            <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3 text-xs font-medium text-[#701C35]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
                Select Matched or Found Item
              </label>
              <select
                value={selectedItemId}
                onChange={(e) => {
                  setSelectedItemId(e.target.value);
                  setSubmittedNotice(false);
                }}
                className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm bg-[#FFFFFF] text-[#2B1720]"
              >
                {claimableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} — {item.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-3.5 text-xs text-[#2B1720] flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#701C35] shrink-0 mt-0.5" />
              <span>
                Private identifying details are hidden from claimants. Answers are checked manually
                against the private report record — AI scores are advisory only.
              </span>
            </div>

            {generatedQuestions.map((q, index) => (
              <div key={q.id}>
                <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
                  {index + 1}. {q.question} <span className="text-[#701C35]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={answers[q.id] || ''}
                  onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                  placeholder="Enter specific identifying details..."
                  className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
                />
              </div>
            ))}

            <div>
              <label className="block text-sm font-medium text-[#2B1720] mb-1.5">
                Additional Proof (Receipt, Serial Digits, or Campus ID Note)
              </label>
              <input
                type="text"
                value={proofSummary}
                onChange={(e) => setProofSummary(e.target.value)}
                placeholder="e.g., Original purchase receipt or student ID verification at pickup"
                className="w-full rounded-xl border border-[#E8DDE1] px-3.5 py-2.5 text-sm text-[#2B1720] placeholder:text-[#75636B]"
              />
            </div>

            <button
              type="submit"
              disabled={!selectedItem || submitting}
              className="btn-primary w-full py-2.5 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting Claim...
                </>
              ) : (
                'Submit Ownership Claim'
              )}
            </button>
          </form>
        </div>

        {/* Active Claims Queue */}
        <div className="lg:col-span-6 space-y-4">
          <h2 className="text-base font-bold text-[#701C35]">Claim & Recovery Tracker</h2>
          {appState.claims.map((claim) => {
            const isVerifiedOrBeyond = ['verified', 'ready_for_collection', 'returned'].includes(
              claim.status
            );
            const activeIdx = CLAIM_TIMELINE.findIndex((step) => step.key === claim.status);

            return (
              <div
                key={claim.id}
                className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#75636B]">{claim.id}</span>
                    <StatusBadge status={claim.status} />
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFF8E5] text-[#2B1720] border border-[#F5C542] text-[11px] font-semibold">
                    <Sparkles className="w-3 h-3 text-[#701C35]" />
                    AI Advisory: {claim.aiVerificationScore}%
                  </span>
                </div>

                <h3 className="text-sm font-bold text-[#2B1720]">{claim.itemTitle}</h3>

                {/* Status Progress Strip */}
                {claim.status !== 'rejected' && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {CLAIM_TIMELINE.map((step, idx) => {
                      const reached = activeIdx >= idx;
                      return (
                        <span
                          key={step.key}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                            reached
                              ? 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]'
                              : 'bg-[#F8F0F3] text-[#75636B] border-[#E8DDE1]'
                          }`}
                        >
                          {step.label}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  {claim.questions.map((q, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#F8F0F3] border border-[#E8DDE1] p-3 text-xs"
                    >
                      <p className="font-medium text-[#75636B]">{q.question}</p>
                      <p className="mt-1 text-[#2B1720] font-medium">{q.answer}</p>
                    </div>
                  ))}
                </div>

                {claim.reviewerNote && (
                  <p className="text-xs text-[#75636B]">
                    <span className="font-semibold text-[#701C35]">Reviewer Note:</span>{' '}
                    {claim.reviewerNote}
                  </p>
                )}

                {/* Safe Collection Location shown ONLY after verification */}
                {isVerifiedOrBeyond ? (
                  <div className="rounded-xl bg-[#FFF8E5] border border-[#F5C542] p-3 text-xs text-[#2B1720] space-y-1">
                    <p className="font-bold text-[#701C35] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#701C35]" />
                      Safe Collection Location:{' '}
                      {claim.collectionLocation || SAFE_COLLECTION_LOCATIONS[0]}
                    </p>
                    <p className="text-[11px] text-[#75636B]">
                      {claim.status === 'returned'
                        ? `Item returned${claim.returnedAt ? ` on ${claim.returnedAt}` : ''}.`
                        : 'Bring your valid student/campus photo ID to complete pickup.'}
                    </p>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#E8DDE1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#75636B]">
                    <span className="inline-flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-[#701C35]" />
                      Safe collection location revealed after verification
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#701C35]" />
                      {claim.submittedAt}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Finder Claim Review Section (for items this user reported as Found) */}
      {finderReviewClaims.length > 0 && (
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E8DDE1] p-6 shadow-sm space-y-4">
          <div>
            <h2 className="text-base font-bold text-[#701C35] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#701C35]" />
              Finder Claim Review (Your Found Reports)
            </h2>
            <p className="text-xs text-[#75636B]">
              Compare claimant answers against your hidden private details before verifying.
            </p>
          </div>

          {finderActionError && (
            <div className="rounded-xl bg-[#F8F0F3] border border-[#701C35]/40 p-3 text-xs font-medium text-[#701C35]">
              {finderActionError}
            </div>
          )}

          <div className="space-y-3">
            {finderReviewClaims.map((claim) => {
              const foundItem = appState.items.find((i) => i.id === claim.itemId);
              return (
                <div
                  key={claim.id}
                  className="rounded-xl border border-[#E8DDE1] bg-[#F8F0F3]/40 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-[#75636B]">{claim.id}</span>
                      <StatusBadge status={claim.status} />
                      <span className="text-sm font-bold text-[#2B1720]">{claim.itemTitle}</span>
                    </div>
                    <span className="text-xs text-[#75636B]">
                      Claimant: {claim.claimantName} ({claim.claimantEmail})
                    </span>
                  </div>

                  {foundItem?.privateDetails && (
                    <div className="rounded-lg bg-[#FFF8E5] border border-[#F5C542] p-3 text-xs text-[#2B1720]">
                      <span className="font-bold text-[#701C35]">Your Private Details:</span>{' '}
                      {foundItem.privateDetails}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleFinderReview(claim.id, 'under_review')}
                      disabled={claim.status !== 'submitted'}
                      className="btn-outline px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Mark Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinderReview(claim.id, 'verified')}
                      disabled={['verified', 'ready_for_collection', 'returned'].includes(
                        claim.status
                      )}
                      className="btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Verify Ownership
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFinderReview(claim.id, 'rejected')}
                      disabled={claim.status === 'rejected' || claim.status === 'returned'}
                      className="btn-outline px-3 py-1.5 rounded-xl text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Reject Claim
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
