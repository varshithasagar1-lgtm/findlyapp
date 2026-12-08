const STATUS_STYLES = {
  lost: 'bg-[#F8F0F3] text-[#701C35] border-[#701C35]/30',
  found: 'bg-[#FFF8E5] text-[#2B1720] border-[#F5C542]',
  matched: 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]',
  claimed: 'bg-[#F8F0F3] text-[#75636B] border-[#E8DDE1]',
  flagged_duplicate: 'bg-[#FFF8E5] text-[#701C35] border-[#F5C542]',
  removed: 'bg-[#501226] text-[#FFFFFF] border-[#501226]',
  pending_review: 'bg-[#FFF8E5] text-[#2B1720] border-[#F5C542]',
  confirmed: 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]',
  dismissed: 'bg-[#FFFFFF] text-[#75636B] border-[#E8DDE1]',
  submitted: 'bg-[#F8F0F3] text-[#701C35] border-[#E8DDE1]',
  under_review: 'bg-[#FFF8E5] text-[#2B1720] border-[#F5C542]',
  verified: 'bg-[#701C35] text-[#FFFFFF] border-[#701C35]',
  rejected: 'bg-[#501226] text-[#FFFFFF] border-[#501226]',
  ready_for_collection: 'bg-[#F5C542] text-[#2B1720] border-[#E4B52E]',
  returned: 'bg-[#701C35] text-[#FFFFFF] border-[#501226]',
};

const STATUS_LABELS = {
  lost: 'Lost',
  found: 'Found',
  matched: 'Possible Match',
  claimed: 'Claimed',
  flagged_duplicate: 'Duplicate',
  removed: 'Removed',
  pending_review: 'Pending Review',
  confirmed: 'Confirmed Match',
  dismissed: 'Dismissed',
  submitted: 'Submitted',
  under_review: 'Under Review',
  verified: 'Verified',
  rejected: 'Rejected',
  ready_for_collection: 'Ready for Collection',
  returned: 'Returned',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-[#F8F0F3] text-[#2B1720] border-[#E8DDE1]';
  const label = STATUS_LABELS[status] || status;

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      {label}
    </span>
  );
}
