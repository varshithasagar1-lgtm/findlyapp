import {
  SAMPLE_ITEMS,
  SAMPLE_MATCHES,
  SAMPLE_CLAIMS,
  SAMPLE_NOTIFICATIONS,
  SAFE_COLLECTION_LOCATIONS,
} from '../data/mockData';
import { createItemThumbnail } from '../utils/itemThumbnails';

const STORAGE_KEY = 'findly_app_state_v2';
export const STATE_CHANGE_EVENT = 'findly-state-changed';

function getNextId(prefix, records, startNum) {
  const maxNum = records.reduce((max, rec) => {
    const match =
      typeof rec?.id === 'string' && rec.id.match(new RegExp(`^${prefix}-(\\d+)$`));
    return match ? Math.max(max, Number(match[1])) : max;
  }, startNum - 1);
  return `${prefix}-${maxNum + 1}`;
}

const getInitialState = () => ({
  items: SAMPLE_ITEMS,
  matches: SAMPLE_MATCHES,
  claims: SAMPLE_CLAIMS,
  notifications: SAMPLE_NOTIFICATIONS,
});

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return getInitialState();
  }
}

export function saveState(nextState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage quota errors in demo mode
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STATE_CHANGE_EVENT));
  }
  return nextState;
}

export function resetSampleData() {
  const fresh = getInitialState();
  return saveState(fresh);
}

const FALLBACK_CATEGORY_QUESTIONS = {
  Electronics: [
    'What lock-screen wallpaper, case sleeve, or sticker is on the device?',
    'Share the last 4 characters of the serial number or a paired Bluetooth/device name.',
    'Were any cables, adapters, or accessories packed with the item?',
  ],
  'ID & Cards': [
    'State the exact full name and student ID number printed on the card.',
    'List any additional cards, passes, or keycards tucked inside the holder.',
    'Describe any sticker, lanyard, or wear mark on the cardholder.',
  ],
  Keys: [
    'How many keys are on the keyring and what types are they?',
    'Describe any tag, engraving, fob, or charm attached to the keyring.',
    'Which exact campus room or building did you visit right before losing them?',
  ],
  'Bags & Wallets': [
    'List at least two items, notebooks, or cards inside the bag or wallet.',
    'Describe any patches, pins, keychains, or name written inside.',
    'What distinctive wear, zip tag, or pocket contents identify it as yours?',
  ],
  Accessories: [
    'Describe any stickers, engravings, initials, or scratches on the item.',
    'What size, edition, or unique attachment identifies it?',
    'Confirm the approximate time and spot where it was left.',
  ],
};

const DEFAULT_FALLBACK_QUESTIONS = [
  'Describe a unique mark, sticker, engraving, or personal detail not shown in the public listing.',
  'List any contents, accessories, or initials associated with this item.',
  'Confirm the exact timeframe and campus spot where you last had it.',
];

export async function fetchVerificationQuestions(item) {
  if (!item) return [];
  try {
    const res = await fetch('/api/claims/questions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        item: { id: item.id, category: item.category, title: item.title },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.questions) && data.questions.length > 0) {
        return data.questions;
      }
    }
  } catch {
    // Fall back to category question templates without exposing privateDetails
  }
  const templates = FALLBACK_CATEGORY_QUESTIONS[item.category] || DEFAULT_FALLBACK_QUESTIONS;
  return templates.map((q, idx) => ({ id: `Q-${idx + 1}`, question: q }));
}

function computeLocalDemoComparison(lostItem, foundItem) {
  const matchingReasons = [];
  const differences = [];

  const sameCategory = lostItem.category === foundItem.category;
  const categoryScore = sameCategory ? 96 : 25;
  if (sameCategory) {
    matchingReasons.push(`Both reports belong to the "${lostItem.category}" category.`);
  } else {
    differences.push(
      `Category differs: lost item is "${lostItem.category}", found item is "${foundItem.category}".`
    );
  }

  const lostZone = (lostItem.location || '').split('(')[0].trim().toLowerCase();
  const foundZone = (foundItem.location || '').split('(')[0].trim().toLowerCase();
  let locationScore = 30;
  if (lostItem.location === foundItem.location) {
    locationScore = 97;
    matchingReasons.push(`Exact campus location match: ${lostItem.location}.`);
  } else if (lostZone && lostZone === foundZone) {
    locationScore = 88;
    matchingReasons.push(`Same campus zone (${lostZone}).`);
  } else {
    differences.push(
      `Location differs: lost at "${lostItem.location}" vs found at "${foundItem.location}".`
    );
  }

  const lostWords = new Set(
    `${lostItem.title} ${lostItem.description} ${lostItem.brand} ${lostItem.color}`
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2)
  );
  const foundWords = new Set(
    `${foundItem.title} ${foundItem.description} ${foundItem.brand} ${foundItem.color}`
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 2)
  );
  const sharedWords = [...lostWords].filter((w) => foundWords.has(w));
  const descriptionScore = Math.min(95, 30 + sharedWords.length * 14);

  if (sharedWords.length > 0) {
    matchingReasons.push(`Shared descriptive keywords (${sharedWords.slice(0, 4).join(', ')}).`);
  } else {
    differences.push('Minimal keyword overlap between item titles and descriptions.');
  }

  if (
    lostItem.color &&
    foundItem.color &&
    lostItem.color !== 'Unspecified' &&
    foundItem.color !== 'Unspecified'
  ) {
    if (
      lostItem.color.toLowerCase().includes(foundItem.color.toLowerCase()) ||
      foundItem.color.toLowerCase().includes(lostItem.color.toLowerCase())
    ) {
      matchingReasons.push(`Color aligns (${lostItem.color}).`);
    } else {
      differences.push(`Color differs: "${lostItem.color}" vs "${foundItem.color}".`);
    }
  }

  const dateTimeScore = lostItem.date === foundItem.date ? 92 : 45;
  if (lostItem.date === foundItem.date) {
    matchingReasons.push(
      `Reported on the same date (${lostItem.date}: lost ${lostItem.time}, found ${foundItem.time}).`
    );
    if (lostItem.time !== foundItem.time) {
      differences.push(`Times differ (${lostItem.time} vs ${foundItem.time}).`);
    }
  } else {
    differences.push(
      `Dates differ: lost on ${lostItem.date} vs found on ${foundItem.date}.`
    );
  }

  const imageScore = Math.min(80, Math.round((categoryScore + descriptionScore) / 2));
  differences.push(
    'Offline demo comparison: Vision AI backend was unreachable, so image appearance could not be analyzed by an AI model.'
  );

  const confidence = Math.round(
    imageScore * 0.2 +
      categoryScore * 0.25 +
      descriptionScore * 0.25 +
      dateTimeScore * 0.1 +
      locationScore * 0.2
  );

  return {
    confidence: Math.max(15, Math.min(96, confidence)),
    matchingReasons:
      matchingReasons.length > 0 ? matchingReasons : ['Partial metadata overlap in demo mode.'],
    differences,
    signals: [
      { label: 'Image Appearance', score: imageScore },
      { label: 'Item Category', score: categoryScore },
      { label: 'Description', score: descriptionScore },
      { label: 'Date & Time', score: dateTimeScore },
      { label: 'Campus Location', score: locationScore },
    ],
    aiSummary: `Demo heuristic comparison (${confidence}% similarity) between "${lostItem.title}" and "${foundItem.title}".`,
    isDemo: true,
    aiProvider: 'demo_fallback',
    modelLabel: 'Offline Demo Heuristic (AI service unavailable)',
    storedInDatabase: false,
  };
}

export async function addReportWithAIMatch(reportInput) {
  const state = loadState();
  const nextId = getNextId('ITM', state.items, 101);
  const tags = `${reportInput.title} ${reportInput.brand || ''} ${reportInput.color || ''} ${reportInput.category}`
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 2)
    .slice(0, 5);

  const newItem = {
    id: nextId,
    type: reportInput.type,
    title: reportInput.title,
    category: reportInput.category,
    location: reportInput.location,
    date: reportInput.date || new Date().toISOString().slice(0, 10),
    time: reportInput.time || 'Just now',
    status: reportInput.type === 'lost' ? 'lost' : 'found',
    moderationStatus: 'active',
    color: reportInput.color || 'Unspecified',
    brand: reportInput.brand || 'Unbranded',
    description: reportInput.description,
    privateDetails: reportInput.privateDetails || '',
    imageUrl:
      reportInput.imageUrl ||
      createItemThumbnail({
        category: reportInput.category,
        type: reportInput.type,
        label: reportInput.title,
      }),
    aiTags: tags,
    reporter: {
      name: reportInput.reporterName || 'Maya Patel',
      email: reportInput.reporterEmail || 'maya.patel@campus.edu',
      role: 'Student',
    },
    isMine: true,
  };

  const oppositeType = newItem.type === 'lost' ? 'found' : 'lost';
  const candidates = state.items.filter(
    (item) =>
      item.type === oppositeType &&
      item.status !== 'claimed' &&
      item.status !== 'returned' &&
      (!item.moderationStatus || item.moderationStatus === 'active')
  );

  let generatedMatches = [];
  let storedInDatabase = false;
  let aiStatus = { configured: false, provider: 'demo_fallback' };

  try {
    const response = await fetch('/api/ai-match', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        newItem,
        candidates,
        allItems: state.items,
        existingMatchCount: state.matches.length,
      }),
    });

    if (!response.ok) {
      throw new Error(`Backend HTTP ${response.status}`);
    }

    const data = await response.json();
    generatedMatches = Array.isArray(data.matches) ? data.matches : [];
    storedInDatabase = Boolean(data.storedInDatabase);
    if (data.ai) aiStatus = data.ai;
  } catch {
    for (const candidate of candidates) {
      const lostItem = newItem.type === 'lost' ? newItem : candidate;
      const foundItem = newItem.type === 'found' ? newItem : candidate;
      const comparison = computeLocalDemoComparison(lostItem, foundItem);
      if (comparison.confidence >= 60) {
        generatedMatches.push({
          id: getNextId('MCH', [...state.matches, ...generatedMatches], 201),
          lostItemId: lostItem.id,
          foundItemId: foundItem.id,
          status: 'pending_review',
          createdAt: 'Just now',
          ...comparison,
        });
      }
    }
    generatedMatches.sort((a, b) => b.confidence - a.confidence);
  }

  const generatedNotifications = generatedMatches.map((match, idx) => {
    const partnerId = newItem.type === 'lost' ? match.foundItemId : match.lostItemId;
    const partner = candidates.find((c) => c.id === partnerId);

    return {
      id: getNextId(
        'NTF',
        [...state.notifications, ...new Array(idx).fill(null)].filter(Boolean),
        401 + idx
      ),
      type: 'ai_match',
      eventKey: 'possible_match_found',
      title: `Possible Match Found (${match.confidence}%): ${newItem.title}`,
      message: partner
        ? `Compare with "${partner.title}" (${partner.location}) and submit an ownership claim if it is yours.`
        : 'Review side-by-side comparison in AI Match Results.',
      timestamp: 'Just now',
      read: false,
      actionPath: '/ai-matches',
      actionLabel: 'Inspect Match',
    };
  });

  if (generatedMatches.length > 0) {
    newItem.status = 'matched';
  }

  const reportNotifId = getNextId(
    'NTF',
    [...state.notifications, ...generatedNotifications],
    401
  );

  const nextState = {
    ...state,
    items: [newItem, ...state.items],
    matches: [...generatedMatches, ...state.matches],
    notifications: [
      ...generatedNotifications,
      {
        id: reportNotifId,
        type: 'system',
        eventKey: 'report_published',
        title: `${newItem.type === 'lost' ? 'Lost' : 'Found'} Report Published (${newItem.id})`,
        message: `"${newItem.title}" has been indexed and compared against existing campus reports.`,
        timestamp: 'Just now',
        read: false,
        actionPath: '/my-reports',
        actionLabel: 'View My Reports',
      },
      ...state.notifications,
    ],
  };

  saveState(nextState);
  return { newItem, generatedMatches, storedInDatabase, aiStatus };
}

export async function syncMatchesFromBackend() {
  try {
    const response = await fetch('/api/ai-matches');
    if (!response.ok) return loadState();
    const data = await response.json();
    if (!data.configured || !Array.isArray(data.matches) || data.matches.length === 0) {
      return loadState();
    }

    const state = loadState();
    const byId = new Map(state.matches.map((m) => [m.id, m]));
    for (const dbMatch of data.matches) {
      byId.set(dbMatch.id, dbMatch);
    }
    return saveState({ ...state, matches: Array.from(byId.values()) });
  } catch {
    return loadState();
  }
}

export function updateMatchStatus(matchId, status) {
  const state = loadState();
  const matches = state.matches.map((m) => (m.id === matchId ? { ...m, status } : m));
  fetch(`/api/ai-matches/${encodeURIComponent(matchId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  }).catch(() => {});
  return saveState({ ...state, matches });
}

export async function submitClaim({
  itemId,
  matchId,
  itemTitle,
  questions,
  proofSummary,
  claimantName,
  claimantEmail,
}) {
  const state = loadState();
  const targetItem = state.items.find((i) => i.id === itemId) || null;
  const combinedLength = (questions || []).map((q) => q.answer || '').join(' ').length;

  const newClaim = {
    id: getNextId('CLM', state.claims, 301),
    itemId,
    matchId: matchId || null,
    itemTitle,
    claimantName: claimantName || 'Maya Patel',
    claimantEmail: claimantEmail || 'maya.patel@campus.edu',
    submittedAt: 'Just now',
    // Never auto-approved — always starts as 'submitted' for finder/admin review
    status: 'submitted',
    aiVerificationScore: Math.min(95, 68 + Math.min(25, Math.floor(combinedLength / 3))),
    collectionLocation: null,
    reviewerNote: null,
    questions: questions || [],
    proofSummary: proofSummary || 'Student ID verification at pickup.',
  };

  try {
    const res = await fetch('/api/agents/verify-claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        claim: newClaim,
        targetItem,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.verificationStep?.output?.advisoryScore) {
        newClaim.aiVerificationScore = data.verificationStep.output.advisoryScore;
      }
    }
  } catch {
    // Keep local claim submission resilient
  }

  const notifications = [
    {
      id: getNextId('NTF', state.notifications, 401),
      type: 'claim_update',
      eventKey: 'claim_submitted',
      title: `Claim Submitted (${newClaim.id})`,
      message: `Your ownership claim for "${itemTitle}" was submitted and is awaiting finder or authorised admin review.`,
      timestamp: 'Just now',
      read: false,
      actionPath: '/claim-verification',
      actionLabel: 'Track Claim',
    },
    ...state.notifications,
  ];

  return saveState({
    ...state,
    claims: [newClaim, ...state.claims],
    notifications,
  });
}

function buildNotificationForClaimStatus(claim, status, collectionLocation, reviewerNote) {
  const safeLocation = collectionLocation || SAFE_COLLECTION_LOCATIONS[0];
  switch (status) {
    case 'under_review':
      return {
        eventKey: 'claim_under_review',
        title: `Claim ${claim.id} Under Review`,
        message: `An authorised reviewer is inspecting your answers for "${claim.itemTitle}".`,
      };
    case 'verified':
      return {
        eventKey: 'claim_approved',
        title: `Claim Approved & Verified (${claim.id})`,
        message: `Ownership verified for "${claim.itemTitle}". Safe collection location: ${safeLocation}.`,
      };
    case 'rejected':
      return {
        eventKey: 'claim_rejected',
        title: `Claim Rejected (${claim.id})`,
        message: `Your claim for "${claim.itemTitle}" was rejected.${
          reviewerNote ? ` Reason: ${reviewerNote}` : ''
        }`,
      };
    case 'ready_for_collection':
      return {
        eventKey: 'ready_for_collection',
        title: `Item Ready for Collection (${claim.id})`,
        message: `"${claim.itemTitle}" is ready for pickup at ${safeLocation}. Please bring your campus ID.`,
      };
    case 'returned':
      return {
        eventKey: 'item_returned',
        title: `Item Marked as Returned (${claim.id})`,
        message: `"${claim.itemTitle}" has been handed over at ${safeLocation} and marked as returned.`,
      };
    default:
      return {
        eventKey: 'claim_submitted',
        title: `Claim Updated (${claim.id})`,
        message: `Status for "${claim.itemTitle}" updated to ${status}.`,
      };
  }
}

function applyClaimTransitionLocally(state, claimId, { status, collectionLocation, reviewerNote, reviewedBy }) {
  const target = state.claims.find((c) => c.id === claimId);
  if (!target) return state;

  const safeLocation =
    collectionLocation || target.collectionLocation || SAFE_COLLECTION_LOCATIONS[0];
  const showCollection = ['verified', 'ready_for_collection', 'returned'].includes(status);

  const claims = state.claims.map((c) =>
    c.id === claimId
      ? {
          ...c,
          status,
          collectionLocation: showCollection ? safeLocation : null,
          reviewerNote: reviewerNote !== undefined ? reviewerNote : c.reviewerNote,
          reviewedBy: reviewedBy || c.reviewedBy,
          returnedAt: status === 'returned' ? new Date().toLocaleString() : c.returnedAt,
        }
      : c
  );

  let items = state.items;
  if (status === 'returned') {
    items = state.items.map((item) =>
      item.id === target.itemId ? { ...item, status: 'returned' } : item
    );
  } else if (status === 'verified' || status === 'ready_for_collection') {
    items = state.items.map((item) =>
      item.id === target.itemId ? { ...item, status: 'claimed' } : item
    );
  }

  const notifMeta = buildNotificationForClaimStatus(
    target,
    status,
    safeLocation,
    reviewerNote
  );

  const notifications = [
    {
      id: getNextId('NTF', state.notifications, 401),
      type: 'claim_update',
      eventKey: notifMeta.eventKey,
      title: notifMeta.title,
      message: notifMeta.message,
      timestamp: 'Just now',
      read: false,
      actionPath: '/claim-verification',
      actionLabel: 'View Claim',
    },
    ...state.notifications,
  ];

  return saveState({ ...state, claims, items, notifications });
}

export async function verifyAdminAccess(accessToken) {
  if (!accessToken) {
    return {
      authorized: false,
      error: 'Please log in with an authorised admin account.',
    };
  }
  try {
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    if (!res.ok || !data.authorized) {
      return {
        authorized: false,
        error: data.error || 'Admin permission check failed.',
      };
    }
    return { authorized: true, email: data.email, source: data.source };
  } catch (err) {
    return {
      authorized: false,
      error: err.message || 'Unable to reach backend admin verification service.',
    };
  }
}

export async function adminUpdateClaimStatus(
  claimId,
  { status, collectionLocation, reviewerNote, accessToken }
) {
  const state = loadState();
  const target = state.claims.find((c) => c.id === claimId);
  if (!target) return { error: 'Claim not found.', state };

  const res = await fetch(`/api/admin/claims/${encodeURIComponent(claimId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken || ''}`,
    },
    body: JSON.stringify({
      claim: target,
      status,
      collectionLocation,
      reviewerNote,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return { error: data.error || 'Admin claim update denied.', state };
  }

  const nextState = applyClaimTransitionLocally(state, claimId, {
    status,
    collectionLocation,
    reviewerNote,
    reviewedBy: data.updatedClaim?.reviewedBy || 'Admin',
  });
  return { error: null, state: nextState };
}

export async function finderUpdateClaimStatus(
  claimId,
  { status, collectionLocation, reviewerNote, accessToken }
) {
  const state = loadState();
  const target = state.claims.find((c) => c.id === claimId);
  if (!target) return { error: 'Claim not found.', state };
  const item = state.items.find((i) => i.id === target.itemId) || null;

  const res = await fetch(`/api/claims/${encodeURIComponent(claimId)}/finder-review`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken || ''}`,
    },
    body: JSON.stringify({
      claim: target,
      item,
      status,
      collectionLocation,
      reviewerNote,
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    return { error: data.error || 'Unable to review this claim.', state };
  }

  const nextState = applyClaimTransitionLocally(state, claimId, {
    status,
    collectionLocation,
    reviewerNote,
    reviewedBy: data.updatedClaim?.reviewedBy || 'Finder',
  });
  return { error: null, state: nextState };
}

export async function adminModerateReport(
  itemId,
  { moderationStatus, moderationNote, accessToken }
) {
  const state = loadState();
  const res = await fetch(`/api/admin/reports/${encodeURIComponent(itemId)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken || ''}`,
    },
    body: JSON.stringify({ moderationStatus, moderationNote }),
  });

  const data = await res.json();
  if (!res.ok) {
    return { error: data.error || 'Report moderation denied.', state };
  }

  const items = state.items.map((item) => {
    if (item.id !== itemId) return item;
    return {
      ...item,
      moderationStatus,
      moderationNote: moderationNote || null,
      status:
        moderationStatus === 'removed'
          ? 'removed'
          : moderationStatus === 'duplicate'
            ? 'flagged_duplicate'
            : item.type,
    };
  });

  return { error: null, state: saveState({ ...state, items }) };
}

export async function fetchAgentActivity() {
  try {
    const res = await fetch('/api/agents/activity');
    if (!res.ok) {
      throw new Error(`Backend HTTP ${res.status}`);
    }
    const data = await res.json();
    return {
      ok: true,
      workflowStages: data.workflowStages || [],
      agentRoster: data.agentRoster || [],
      runs: Array.isArray(data.runs) ? data.runs : [],
      databaseConfigured: Boolean(data.databaseConfigured),
      error: null,
    };
  } catch (err) {
    return {
      ok: false,
      workflowStages: [
        'New Report',
        'Image Analysis',
        'Matching',
        'Ownership Verification',
        'Notification',
        'Recovery',
      ],
      agentRoster: [],
      runs: [],
      databaseConfigured: false,
      error: err.message || 'Unable to reach backend Coordinator Agent.',
    };
  }
}

export function markNotificationRead(notificationId) {
  const state = loadState();
  const notifications = state.notifications.map((n) =>
    n.id === notificationId ? { ...n, read: true } : n
  );
  return saveState({ ...state, notifications });
}

export function markAllNotificationsRead() {
  const state = loadState();
  const notifications = state.notifications.map((n) => ({ ...n, read: true }));
  return saveState({ ...state, notifications });
}

export function deleteMyReport(itemId) {
  const state = loadState();
  const items = state.items.filter((i) => i.id !== itemId);
  const matches = state.matches.filter(
    (m) => m.lostItemId !== itemId && m.foundItemId !== itemId
  );
  return saveState({ ...state, items, matches });
}
