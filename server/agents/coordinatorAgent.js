import { runImageAnalysisAgent, imageAnalysisAgentMeta } from './imageAnalysisAgent.js';
import { runItemMatchingAgent, itemMatchingAgentMeta } from './itemMatchingAgent.js';
import {
  prepareVerificationChallenge,
  evaluateOwnershipClaim,
  ownershipVerificationAgentMeta,
} from './ownershipVerificationAgent.js';
import { runNotificationAgent, notificationAgentMeta } from './notificationAgent.js';
import {
  persistAgentRun,
  fetchAgentRunsFromDb,
  persistClaim,
  updateClaimInDb,
} from '../db.js';

export const WORKFLOW_STAGES = [
  'New Report',
  'Image Analysis',
  'Matching',
  'Ownership Verification',
  'Notification',
  'Recovery',
];

export const AGENT_ROSTER = [
  {
    name: 'Coordinator Agent',
    stage: 'Orchestration',
    responsibility:
      'Coordinates the 6-stage campus recovery workflow across all specialized backend agents and handles stage failures.',
  },
  imageAnalysisAgentMeta,
  itemMatchingAgentMeta,
  ownershipVerificationAgentMeta,
  notificationAgentMeta,
];

const memoryRuns = [];

function upsertMemoryRun(run) {
  const idx = memoryRuns.findIndex((r) => r.id === run.id);
  if (idx >= 0) {
    memoryRuns[idx] = run;
  } else {
    memoryRuns.unshift(run);
  }
  if (memoryRuns.length > 20) {
    memoryRuns.length = 20;
  }
}

function buildCompletedActions(agents) {
  return agents
    .filter((a) => a.status === 'completed')
    .map((a) => `${a.name}: ${a.currentTask}`);
}

export async function coordinateNewReport({
  newItem,
  candidates = [],
  allItems = [],
  existingMatchCount = 0,
}) {
  const startedAt = new Date().toISOString();
  const runId = `RUN-${Date.now().toString().slice(-6)}`;

  try {
    const coordinatorIntake = {
      name: 'Coordinator Agent',
      stage: 'New Report',
      responsibility: AGENT_ROSTER[0].responsibility,
      currentTask: `Accepted ${newItem.type} report ${newItem.id} (${newItem.title})`,
      status: 'completed',
      input: { itemId: newItem.id, type: newItem.type, category: newItem.category },
      output: { accepted: true, nextStage: 'Image Analysis' },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };

    const imageStep = await runImageAnalysisAgent({ item: newItem });

    const matchStep = await runItemMatchingAgent({
      newItem,
      candidates,
      existingMatchCount,
    });
    const matches = matchStep.output?.matches || [];
    const topMatch = matches[0] || null;

    const verificationStep = await prepareVerificationChallenge({
      newItem,
      matches,
      allItems: [newItem, ...allItems],
    });

    const notificationStep = await runNotificationAgent({
      eventType: 'new_report',
      item: newItem,
      matches,
    });

    const recoveryStep = {
      name: 'Coordinator Agent (Recovery)',
      stage: 'Recovery',
      responsibility: 'Tracks physical campus desk verification and final item return.',
      currentTask: topMatch
        ? 'Awaiting owner claim submission and authorised verification'
        : 'Monitoring for a future matching campus report',
      status: topMatch ? 'awaiting_user' : 'pending',
      input: { matchId: topMatch?.id || null },
      output: { recovered: false, stageStatus: topMatch ? 'awaiting_claim' : 'monitoring' },
      error: null,
      startedAt: new Date().toISOString(),
      completedAt: null,
    };

    const agents = [
      coordinatorIntake,
      imageStep,
      matchStep,
      verificationStep,
      notificationStep,
      recoveryStep,
    ];

    const anyFailed = agents.some((a) => a.status === 'failed');
    const currentStage = anyFailed
      ? agents.find((a) => a.status === 'failed')?.stage || 'Matching'
      : topMatch
        ? 'Ownership Verification'
        : 'Matching';

    const matchResult = topMatch
      ? {
          matchId: topMatch.id,
          confidence: topMatch.confidence,
          matchesFound: matches.length,
          isDemo: Boolean(topMatch.isDemo),
          summary: topMatch.aiSummary,
        }
      : {
          matchId: null,
          confidence: null,
          matchesFound: 0,
          isDemo: Boolean(matchStep.output?.isDemo),
          summary: `No candidate exceeded 55% similarity out of ${
            matchStep.output?.candidatesEvaluated ?? 0
          } checked.`,
        };

    const run = {
      id: runId,
      itemId: newItem.id,
      itemTitle: newItem.title,
      itemType: newItem.type,
      currentStage,
      overallStatus: anyFailed
        ? 'failed'
        : topMatch
          ? 'awaiting_verification'
          : 'monitoring',
      matchResult,
      agents,
      completedActions: buildCompletedActions(agents),
      startedAt,
      updatedAt: new Date().toISOString(),
    };

    upsertMemoryRun(run);
    const dbSave = await persistAgentRun(run);

    return {
      matches,
      storedInDatabase: Boolean(matchStep.output?.storedInDatabase),
      workflowRun: { ...run, storedInDatabase: dbSave.storedInDatabase },
    };
  } catch (err) {
    const failedRun = {
      id: runId,
      itemId: newItem?.id || null,
      itemTitle: newItem?.title || 'Unknown Report',
      itemType: newItem?.type || 'lost',
      currentStage: 'New Report',
      overallStatus: 'failed',
      matchResult: null,
      agents: [
        {
          name: 'Coordinator Agent',
          stage: 'New Report',
          responsibility: AGENT_ROSTER[0].responsibility,
          currentTask: 'Workflow orchestration aborted due to error',
          status: 'failed',
          input: { itemId: newItem?.id || null },
          output: null,
          error: err.message || 'Coordinator failed.',
          startedAt,
          completedAt: new Date().toISOString(),
        },
      ],
      completedActions: [],
      startedAt,
      updatedAt: new Date().toISOString(),
    };
    upsertMemoryRun(failedRun);
    await persistAgentRun(failedRun);
    throw err;
  }
}

export async function coordinateClaimVerification({ claim, targetItem }) {
  const startedAt = new Date().toISOString();
  const verificationStep = await evaluateOwnershipClaim({ claim, targetItem });
  const notificationStep = await runNotificationAgent({
    eventType: 'claim_submitted',
    claim: { ...claim, status: 'submitted' },
  });

  const claimToStore = {
    ...claim,
    status: 'submitted',
    aiVerificationScore: verificationStep.output?.advisoryScore ?? claim.aiVerificationScore,
  };
  const claimDbResult = await persistClaim(claimToStore, targetItem);

  const existingRun = memoryRuns.find(
    (r) =>
      r.itemId === claim.itemId ||
      (claim.matchId && r.matchResult?.matchId === claim.matchId)
  );

  if (existingRun) {
    const updatedAgents = existingRun.agents.map((a) => {
      if (a.stage === 'Ownership Verification') return verificationStep;
      if (a.stage === 'Notification') return notificationStep;
      if (a.stage === 'Recovery') {
        return {
          ...a,
          currentTask: `Claim ${claim.id} submitted — awaiting finder/admin verification`,
          status: 'awaiting_user',
        };
      }
      return a;
    });

    const updatedRun = {
      ...existingRun,
      currentStage: 'Ownership Verification',
      overallStatus: verificationStep.status === 'failed' ? 'failed' : 'submitted',
      agents: updatedAgents,
      completedActions: buildCompletedActions(updatedAgents),
      updatedAt: new Date().toISOString(),
    };
    upsertMemoryRun(updatedRun);
    await persistAgentRun(updatedRun);
    return {
      verificationStep,
      notificationStep,
      storedInDatabase: claimDbResult.storedInDatabase,
      workflowRun: updatedRun,
    };
  }

  const standaloneRun = {
    id: `RUN-${Date.now().toString().slice(-6)}`,
    itemId: claim.itemId,
    itemTitle: claim.itemTitle || targetItem?.title || claim.itemId,
    itemType: targetItem?.type || 'found',
    currentStage: 'Ownership Verification',
    overallStatus: verificationStep.status === 'failed' ? 'failed' : 'submitted',
    matchResult: claim.matchId
      ? {
          matchId: claim.matchId,
          confidence: verificationStep.output?.advisoryScore ?? null,
          matchesFound: 1,
          isDemo: Boolean(verificationStep.output?.isDemo),
          summary: `Claim ${claim.id} submitted for ${claim.itemTitle}.`,
        }
      : null,
    agents: [
      {
        name: 'Coordinator Agent',
        stage: 'New Report',
        responsibility: AGENT_ROSTER[0].responsibility,
        currentTask: `Registered claim ${claim.id} for item ${claim.itemId}`,
        status: 'completed',
        input: { claimId: claim.id, itemId: claim.itemId },
        output: { registered: true },
        error: null,
        startedAt,
        completedAt: startedAt,
      },
      verificationStep,
      notificationStep,
      {
        name: 'Coordinator Agent (Recovery)',
        stage: 'Recovery',
        responsibility: 'Tracks physical campus desk verification and final item return.',
        currentTask: `Awaiting finder/admin verification for claim ${claim.id}`,
        status: 'awaiting_user',
        input: { claimId: claim.id },
        output: { recovered: false },
        error: null,
        startedAt,
        completedAt: null,
      },
    ],
    completedActions: [],
    startedAt,
    updatedAt: new Date().toISOString(),
  };
  standaloneRun.completedActions = buildCompletedActions(standaloneRun.agents);
  upsertMemoryRun(standaloneRun);
  await persistAgentRun(standaloneRun);

  return {
    verificationStep,
    notificationStep,
    storedInDatabase: claimDbResult.storedInDatabase,
    workflowRun: standaloneRun,
  };
}

export async function coordinateRecoveryUpdate({
  claim,
  status,
  collectionLocation,
  reviewerNote,
  reviewedBy,
}) {
  const now = new Date().toISOString();
  const safeLocation =
    collectionLocation || claim.collectionLocation || 'Campus Security Office — West Gate Desk';

  const updatedClaim = {
    ...claim,
    status,
    collectionLocation:
      status === 'verified' || status === 'ready_for_collection' || status === 'returned'
        ? safeLocation
        : claim.collectionLocation || null,
    reviewerNote: reviewerNote ?? claim.reviewerNote ?? null,
    reviewedBy: reviewedBy ?? claim.reviewedBy ?? null,
    returnedAt: status === 'returned' ? now : claim.returnedAt || null,
  };

  await updateClaimInDb(claim.id, {
    ...updatedClaim,
    itemId: claim.itemId,
  });

  const notificationStep = await runNotificationAgent({
    eventType: 'recovery_updated',
    claim: updatedClaim,
  });

  const targetRun = memoryRuns.find(
    (r) =>
      r.itemId === claim.itemId ||
      (claim.matchId && r.matchResult?.matchId === claim.matchId)
  );

  const verificationDone = ['verified', 'ready_for_collection', 'returned'].includes(status);
  const recoveryStatus =
    status === 'returned'
      ? 'completed'
      : status === 'rejected'
        ? 'failed'
        : 'awaiting_user';

  const recoveryTaskMap = {
    under_review: `Claim ${claim.id} is under review by ${reviewedBy || 'authorised staff'}`,
    verified: `Ownership verified — safe collection desk assigned (${safeLocation})`,
    ready_for_collection: `Ready for collection at ${safeLocation}`,
    returned: `Item marked as returned to ${claim.claimantName} (${safeLocation})`,
    rejected: `Claim ${claim.id} rejected during verification review`,
  };

  const recoveryTask = recoveryTaskMap[status] || `Claim ${claim.id} status: ${status}`;

  if (targetRun) {
    const updatedAgents = targetRun.agents.map((a) => {
      if (a.stage === 'Ownership Verification') {
        return {
          ...a,
          status:
            status === 'rejected'
              ? 'failed'
              : verificationDone
                ? 'completed'
                : 'awaiting_user',
          currentTask:
            status === 'rejected'
              ? `Verification rejected for claim ${claim.id}`
              : verificationDone
                ? `Ownership verified by ${reviewedBy || 'authorised reviewer'}`
                : `Claim ${claim.id} under review`,
          completedAt: verificationDone ? now : a.completedAt,
        };
      }
      if (a.stage === 'Notification') return notificationStep;
      if (a.stage === 'Recovery') {
        return {
          ...a,
          currentTask: recoveryTask,
          status: recoveryStatus,
          output: {
            recovered: status === 'returned',
            claimStatus: status,
            collectionLocation: updatedClaim.collectionLocation,
          },
          error: status === 'rejected' ? 'Claim rejected during verification.' : null,
          completedAt: status === 'returned' ? now : null,
        };
      }
      return a;
    });

    const updatedRun = {
      ...targetRun,
      currentStage: verificationDone || status === 'rejected' ? 'Recovery' : 'Ownership Verification',
      overallStatus: status === 'returned' ? 'completed' : status,
      agents: updatedAgents,
      completedActions: buildCompletedActions(updatedAgents),
      updatedAt: now,
    };
    upsertMemoryRun(updatedRun);
    await persistAgentRun(updatedRun);
    return { updatedClaim, notificationStep, workflowRun: updatedRun };
  }

  const recoveryRun = {
    id: `RUN-${Date.now().toString().slice(-6)}`,
    itemId: claim.itemId,
    itemTitle: claim.itemTitle || claim.itemId,
    itemType: 'found',
    currentStage: 'Recovery',
    overallStatus: status === 'returned' ? 'completed' : status,
    matchResult: null,
    agents: [
      {
        name: 'Ownership Verification Agent',
        stage: 'Ownership Verification',
        responsibility: ownershipVerificationAgentMeta.responsibility,
        currentTask:
          status === 'rejected'
            ? `Verification rejected for claim ${claim.id}`
            : verificationDone
              ? `Ownership verified by ${reviewedBy || 'authorised reviewer'}`
              : `Claim ${claim.id} under review`,
        status:
          status === 'rejected'
            ? 'failed'
            : verificationDone
              ? 'completed'
              : 'awaiting_user',
        input: { claimId: claim.id },
        output: { claimStatus: status },
        error: status === 'rejected' ? 'Claim rejected.' : null,
        startedAt: now,
        completedAt: verificationDone ? now : null,
      },
      notificationStep,
      {
        name: 'Coordinator Agent (Recovery)',
        stage: 'Recovery',
        responsibility: 'Tracks physical campus desk verification and final item return.',
        currentTask: recoveryTask,
        status: recoveryStatus,
        input: { claimId: claim.id, status },
        output: {
          recovered: status === 'returned',
          claimStatus: status,
          collectionLocation: updatedClaim.collectionLocation,
        },
        error: status === 'rejected' ? 'Claim rejected during verification.' : null,
        startedAt: now,
        completedAt: status === 'returned' ? now : null,
      },
    ],
    completedActions: [],
    startedAt: now,
    updatedAt: now,
  };
  recoveryRun.completedActions = buildCompletedActions(recoveryRun.agents);
  upsertMemoryRun(recoveryRun);
  await persistAgentRun(recoveryRun);
  return { updatedClaim, notificationStep, workflowRun: recoveryRun };
}

export async function getAgentActivity() {
  const dbResult = await fetchAgentRunsFromDb();
  const merged = new Map();
  for (const r of dbResult.runs || []) {
    merged.set(r.id, r);
  }
  for (const r of memoryRuns) {
    merged.set(r.id, r);
  }

  const runs = Array.from(merged.values()).sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );

  return {
    workflowStages: WORKFLOW_STAGES,
    agentRoster: AGENT_ROSTER,
    runs,
    databaseConfigured: dbResult.configured,
  };
}
