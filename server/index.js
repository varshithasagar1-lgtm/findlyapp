import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { getActiveAiStatus } from './aiMatcher.js';
import {
  isDatabaseConfigured,
  fetchMatchesFromDb,
  updateMatchStatusInDb,
  updateItemModerationInDb,
  getSupabaseAdmin,
} from './db.js';
import {
  coordinateNewReport,
  coordinateClaimVerification,
  coordinateRecoveryUpdate,
  getAgentActivity,
} from './agents/coordinatorAgent.js';
import { generateVerificationQuestions } from './agents/ownershipVerificationAgent.js';
import { requireAdmin, verifyAdminRequest } from './auth.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const VALID_CLAIM_STATUSES = [
  'submitted',
  'under_review',
  'verified',
  'rejected',
  'ready_for_collection',
  'returned',
];

app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    ai: getActiveAiStatus(),
    databaseConfigured: isDatabaseConfigured(),
  });
});

app.get('/api/ai-matches', async (_req, res) => {
  const result = await fetchMatchesFromDb();
  res.json(result);
});

app.patch('/api/ai-matches/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!['pending_review', 'confirmed', 'dismissed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid match status.' });
  }
  const dbResult = await updateMatchStatusInDb(id, status);
  return res.json({ id, status, ...dbResult });
});

app.post('/api/ai-match', async (req, res) => {
  const {
    newItem,
    candidates = [],
    allItems = [],
    existingMatchCount = 0,
  } = req.body || {};

  if (!newItem || !newItem.title || !newItem.type) {
    return res.status(400).json({ error: 'newItem with title and type is required.' });
  }

  try {
    const aiStatus = getActiveAiStatus();
    const result = await coordinateNewReport({
      newItem,
      candidates,
      allItems,
      existingMatchCount,
    });

    return res.json({
      matches: result.matches,
      ai: aiStatus,
      storedInDatabase: result.storedInDatabase,
      workflowRun: result.workflowRun,
    });
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Coordinator Agent failed to process report.',
    });
  }
});

// Generate ownership verification questions without exposing private item details
app.post('/api/claims/questions', (req, res) => {
  const { item } = req.body || {};
  if (!item || !item.id) {
    return res.status(400).json({ error: 'item metadata is required.' });
  }
  const questions = generateVerificationQuestions(item);
  return res.json({ itemId: item.id, questions });
});

// Submit a claim (always starts as 'submitted' — never auto-approved)
app.post('/api/agents/verify-claim', async (req, res) => {
  const { claim, targetItem } = req.body || {};
  if (!claim || !claim.id) {
    return res.status(400).json({ error: 'claim payload is required.' });
  }

  try {
    const result = await coordinateClaimVerification({ claim, targetItem });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Ownership Verification Agent failed.',
    });
  }
});

// Finder review endpoint (for an authenticated finder reviewing a claim on their own found report)
app.post('/api/claims/:id/finder-review', async (req, res) => {
  const { id } = req.params;
  const { claim, item, status, collectionLocation, reviewerNote } = req.body || {};

  if (!claim || !status || !VALID_CLAIM_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Valid claim and status are required.' });
  }

  const adminCheck = await verifyAdminRequest(req);
  if (!adminCheck.authorized) {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const supabaseAdmin = getSupabaseAdmin();

    if (!token || !supabaseAdmin) {
      return res.status(401).json({
        error: 'Authenticated finder session or admin privileges required to review claims.',
      });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid session token.' });
    }

    const callerEmail = (data.user.email || '').toLowerCase();
    const finderEmail = (item?.reporter?.email || '').toLowerCase();
    if (!item?.isMine && (!finderEmail || callerEmail !== finderEmail)) {
      return res.status(403).json({
        error: 'Only the item finder or an authorised admin can review this claim.',
      });
    }
  }

  try {
    const result = await coordinateRecoveryUpdate({
      claim: { ...claim, id },
      status,
      collectionLocation,
      reviewerNote,
      reviewedBy: adminCheck.authorized ? adminCheck.user.email : item?.reporter?.email || 'Finder',
    });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Finder review failed.' });
  }
});

// Secure Admin verification endpoint (server-side JWT + role/allowlist check only)
app.get('/api/admin/verify', async (req, res) => {
  const check = await verifyAdminRequest(req);
  if (!check.authorized) {
    return res.status(check.statusCode).json({
      authorized: false,
      error: check.reason,
    });
  }
  return res.json({
    authorized: true,
    email: check.user.email,
    source: check.source,
  });
});

// Secure Admin claim status transition (Submitted -> Under Review -> Verified / Rejected -> Ready for Collection -> Returned)
app.patch('/api/admin/claims/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { claim, status, collectionLocation, reviewerNote } = req.body || {};

  if (!claim || !VALID_CLAIM_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Valid claim and status are required.' });
  }

  try {
    const result = await coordinateRecoveryUpdate({
      claim: { ...claim, id },
      status,
      collectionLocation,
      reviewerNote,
      reviewedBy: req.adminUser.email,
    });
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Admin claim update failed.' });
  }
});

// Secure Admin moderation for inappropriate or duplicate reports
app.patch('/api/admin/reports/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { moderationStatus, moderationNote } = req.body || {};

  if (!['active', 'duplicate', 'inappropriate', 'removed'].includes(moderationStatus)) {
    return res.status(400).json({ error: 'Invalid moderation status.' });
  }

  const dbResult = await updateItemModerationInDb(id, {
    moderationStatus,
    moderationNote,
  });

  return res.json({
    id,
    moderationStatus,
    moderationNote: moderationNote || null,
    moderatedBy: req.adminUser.email,
    ...dbResult,
  });
});

app.get('/api/agents/activity', async (_req, res) => {
  try {
    const activity = await getAgentActivity();
    return res.json(activity);
  } catch (err) {
    return res.status(500).json({
      error: err.message || 'Could not load agent activity.',
      runs: [],
    });
  }
});

app.listen(PORT, () => {
  console.log(`Findly AI backend listening on http://localhost:${PORT}`);
});
