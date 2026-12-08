export const notificationAgentMeta = {
  name: 'Notification Agent',
  stage: 'Notification',
  responsibility:
    'Dispatches real-time campus notifications for report confirmations, AI match alerts, claim submissions, verification outcomes, collection details, and item returns.',
};

const CLAIM_STATUS_MESSAGES = {
  submitted: (claim) => ({
    title: `Claim ${claim.id} Submitted`,
    message: `Your ownership verification for "${claim.itemTitle}" was submitted and is awaiting finder/admin review.`,
  }),
  under_review: (claim) => ({
    title: `Claim ${claim.id} Under Review`,
    message: `An authorised reviewer is inspecting your answers for "${claim.itemTitle}".`,
  }),
  verified: (claim) => ({
    title: `Claim ${claim.id} Verified`,
    message: `Ownership verified for "${claim.itemTitle}". Collection location: ${
      claim.collectionLocation || 'Campus Security Office — West Gate Desk'
    }.`,
  }),
  rejected: (claim) => ({
    title: `Claim ${claim.id} Rejected`,
    message: `Your verification claim for "${claim.itemTitle}" was not approved. ${
      claim.reviewerNote ? `Note: ${claim.reviewerNote}` : 'Contact Campus Security if you have additional proof.'
    }`,
  }),
  ready_for_collection: (claim) => ({
    title: `Ready for Collection (${claim.id})`,
    message: `"${claim.itemTitle}" is ready for pickup at ${
      claim.collectionLocation || 'Campus Security Office — West Gate Desk'
    }. Bring your student ID.`,
  }),
  returned: (claim) => ({
    title: `Item Marked as Returned (${claim.id})`,
    message: `"${claim.itemTitle}" has been successfully returned and the recovery case is closed.`,
  }),
};

export async function runNotificationAgent({ eventType, item, matches = [], claim = null }) {
  const startedAt = new Date().toISOString();
  const input = {
    eventType,
    itemId: item?.id || claim?.itemId || null,
    matchCount: matches.length,
    claimId: claim?.id || null,
    claimStatus: claim?.status || null,
  };

  try {
    const dispatched = [];

    if (eventType === 'new_report' && item) {
      for (const match of matches) {
        dispatched.push({
          type: 'ai_match',
          title: `${match.confidence}% ${match.isDemo ? 'Demo Match' : 'AI Match'} Found for ${
            item.title
          }`,
          message: `Possible match detected. Review details and submit an ownership claim if this is yours.`,
          channel: 'in_app',
          matchId: match.id,
        });
      }
      dispatched.push({
        type: 'system',
        title: `${item.type === 'lost' ? 'Lost' : 'Found'} Report Published (${item.id})`,
        message: `"${item.title}" has been compared against existing campus reports.`,
        channel: 'in_app',
      });
    } else if ((eventType === 'claim_submitted' || eventType === 'recovery_updated') && claim) {
      const builder = CLAIM_STATUS_MESSAGES[claim.status] || CLAIM_STATUS_MESSAGES.submitted;
      const copy = builder(claim);
      dispatched.push({
        type: 'claim_update',
        title: copy.title,
        message: copy.message,
        channel: 'in_app',
      });
    }

    return {
      ...notificationAgentMeta,
      currentTask: `Dispatched ${dispatched.length} campus notification${
        dispatched.length === 1 ? '' : 's'
      }`,
      status: 'completed',
      input,
      output: {
        notificationsDispatched: dispatched.length,
        channels: ['in_app'],
        notifications: dispatched,
      },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ...notificationAgentMeta,
      currentTask: 'Notification dispatch failed',
      status: 'failed',
      input,
      output: { notificationsDispatched: 0, notifications: [] },
      error: err.message || 'Notification Agent encountered an error.',
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}
