import { createClient } from '@supabase/supabase-js';

export function getSupabaseAdmin() {
  const url =
    process.env.SUPABASE_URL?.trim() || process.env.VITE_SUPABASE_URL?.trim() || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';

  if (
    !url ||
    !serviceKey ||
    url.includes('your-project-ref') ||
    serviceKey.includes('your-supabase-service-role-key')
  ) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}

export function isDatabaseConfigured() {
  return Boolean(getSupabaseAdmin());
}

function toDbItem(item) {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    category: item.category,
    location: item.location,
    item_date: item.date,
    item_time: item.time,
    status: item.status,
    color: item.color || 'Unspecified',
    brand: item.brand || 'Unbranded',
    description: item.description,
    image_url: item.imageUrl || null,
    ai_tags: item.aiTags || [],
    reporter_name: item.reporter?.name || null,
    reporter_email: item.reporter?.email || null,
    private_details: item.privateDetails || null,
    moderation_status: item.moderationStatus || 'active',
    moderation_note: item.moderationNote || null,
  };
}

function toDbMatch(match) {
  return {
    id: match.id,
    lost_item_id: match.lostItemId,
    found_item_id: match.foundItemId,
    confidence: match.confidence,
    status: match.status,
    matching_reasons: match.matchingReasons || [],
    differences: match.differences || [],
    signals: match.signals || [],
    ai_summary: match.aiSummary,
    is_demo: Boolean(match.isDemo),
    ai_provider: match.aiProvider || 'demo_fallback',
    model_label: match.modelLabel || null,
  };
}

function toDbClaim(claim) {
  return {
    id: claim.id,
    item_id: claim.itemId,
    match_id: claim.matchId || null,
    item_title: claim.itemTitle,
    claimant_name: claim.claimantName,
    claimant_email: claim.claimantEmail,
    status: claim.status,
    ai_advisory_score: claim.aiVerificationScore ?? null,
    questions: claim.questions || [],
    proof_summary: claim.proofSummary || null,
    reviewer_note: claim.reviewerNote || null,
    reviewed_by: claim.reviewedBy || null,
    collection_location: claim.collectionLocation || null,
    returned_at: claim.returnedAt || null,
    updated_at: new Date().toISOString(),
  };
}

export async function persistItemAndMatches(itemsToUpsert, matchesToInsert) {
  const client = getSupabaseAdmin();
  if (!client) {
    return {
      storedInDatabase: false,
      reason: 'SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured on backend.',
    };
  }

  try {
    if (itemsToUpsert.length > 0) {
      const { error: itemErr } = await client
        .from('items')
        .upsert(itemsToUpsert.map(toDbItem), { onConflict: 'id' });
      if (itemErr) throw itemErr;
    }

    if (matchesToInsert.length > 0) {
      const { error: matchErr } = await client
        .from('ai_matches')
        .upsert(matchesToInsert.map(toDbMatch), { onConflict: 'id' });
      if (matchErr) throw matchErr;
    }

    return { storedInDatabase: true };
  } catch (err) {
    return {
      storedInDatabase: false,
      reason: err.message || 'Failed to persist matches to Supabase.',
    };
  }
}

export async function persistClaim(claim, item) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  try {
    if (item) {
      await client.from('items').upsert([toDbItem(item)], { onConflict: 'id' });
    }
    const { error } = await client
      .from('claims')
      .upsert([toDbClaim(claim)], { onConflict: 'id' });
    if (error) throw error;
    return { storedInDatabase: true };
  } catch (err) {
    return { storedInDatabase: false, reason: err.message };
  }
}

export async function updateClaimInDb(claimId, patch) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  try {
    const dbPatch = {
      status: patch.status,
      reviewer_note: patch.reviewerNote ?? undefined,
      reviewed_by: patch.reviewedBy ?? undefined,
      collection_location: patch.collectionLocation ?? undefined,
      returned_at: patch.returnedAt ?? undefined,
      updated_at: new Date().toISOString(),
    };
    const { error } = await client.from('claims').update(dbPatch).eq('id', claimId);
    if (error) throw error;

    if (patch.status === 'returned' && patch.itemId) {
      await client.from('items').update({ status: 'returned' }).eq('id', patch.itemId);
    } else if (
      (patch.status === 'verified' || patch.status === 'ready_for_collection') &&
      patch.itemId
    ) {
      await client.from('items').update({ status: 'claimed' }).eq('id', patch.itemId);
    }

    return { storedInDatabase: true };
  } catch (err) {
    return { storedInDatabase: false, reason: err.message };
  }
}

export async function updateItemModerationInDb(itemId, { moderationStatus, moderationNote }) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  try {
    const itemStatus =
      moderationStatus === 'removed'
        ? 'removed'
        : moderationStatus === 'duplicate'
          ? 'flagged_duplicate'
          : undefined;
    const patch = {
      moderation_status: moderationStatus,
      moderation_note: moderationNote || null,
      ...(itemStatus ? { status: itemStatus } : {}),
    };
    const { error } = await client.from('items').update(patch).eq('id', itemId);
    if (error) throw error;
    return { storedInDatabase: true };
  } catch (err) {
    return { storedInDatabase: false, reason: err.message };
  }
}

export async function persistNotificationInDb(notification) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  try {
    const { error } = await client.from('notifications').upsert(
      {
        id: notification.id,
        user_email: notification.userEmail || null,
        type: notification.type,
        event_key: notification.eventKey || null,
        title: notification.title,
        message: notification.message,
        read: Boolean(notification.read),
        action_path: notification.actionPath || null,
        action_label: notification.actionLabel || null,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
    return { storedInDatabase: true };
  } catch (err) {
    return { storedInDatabase: false, reason: err.message };
  }
}

export async function persistAgentRun(run) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  try {
    const { error } = await client.from('agent_runs').upsert(
      {
        id: run.id,
        item_id: run.itemId,
        item_title: run.itemTitle,
        item_type: run.itemType,
        current_stage: run.currentStage,
        overall_status: run.overallStatus,
        match_result: run.matchResult || null,
        agents: run.agents || [],
        completed_actions: run.completedActions || [],
        started_at: run.startedAt,
        updated_at: run.updatedAt,
      },
      { onConflict: 'id' }
    );
    if (error) throw error;
    return { storedInDatabase: true };
  } catch (err) {
    return { storedInDatabase: false, reason: err.message };
  }
}

export async function fetchAgentRunsFromDb() {
  const client = getSupabaseAdmin();
  if (!client) return { configured: false, runs: [] };

  try {
    const { data, error } = await client
      .from('agent_runs')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(15);
    if (error) throw error;
    return {
      configured: true,
      runs: (data || []).map((row) => ({
        id: row.id,
        itemId: row.item_id,
        itemTitle: row.item_title,
        itemType: row.item_type,
        currentStage: row.current_stage,
        overallStatus: row.overall_status,
        matchResult: row.match_result,
        agents: row.agents || [],
        completedActions: row.completed_actions || [],
        startedAt: row.started_at,
        updatedAt: row.updated_at,
        storedInDatabase: true,
      })),
    };
  } catch (err) {
    return { configured: true, error: err.message, runs: [] };
  }
}

export async function fetchMatchesFromDb() {
  const client = getSupabaseAdmin();
  if (!client) return { configured: false, matches: [] };

  const { data, error } = await client
    .from('ai_matches')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    return { configured: true, error: error.message, matches: [] };
  }

  return {
    configured: true,
    matches: (data || []).map((row) => ({
      id: row.id,
      lostItemId: row.lost_item_id,
      foundItemId: row.found_item_id,
      confidence: row.confidence,
      status: row.status,
      matchingReasons: row.matching_reasons || [],
      differences: row.differences || [],
      signals: row.signals || [],
      aiSummary: row.ai_summary,
      isDemo: row.is_demo,
      aiProvider: row.ai_provider,
      modelLabel: row.model_label,
      createdAt: row.created_at,
      storedInDatabase: true,
    })),
  };
}

export async function updateMatchStatusInDb(matchId, status) {
  const client = getSupabaseAdmin();
  if (!client) return { storedInDatabase: false };

  const { error } = await client.from('ai_matches').update({ status }).eq('id', matchId);
  if (error) return { storedInDatabase: false, error: error.message };
  return { storedInDatabase: true };
}
