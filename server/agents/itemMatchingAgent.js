import { compareItems, getActiveAiStatus } from '../aiMatcher.js';
import { persistItemAndMatches } from '../db.js';

export const itemMatchingAgentMeta = {
  name: 'Item Matching Agent',
  stage: 'Matching',
  responsibility:
    'Compares the submitted report against opposite-type campus reports across image appearance, category, description, date/time, and location.',
};

export async function runItemMatchingAgent({
  newItem,
  candidates = [],
  existingMatchCount = 0,
}) {
  const startedAt = new Date().toISOString();
  const input = {
    itemId: newItem?.id || null,
    itemType: newItem?.type || null,
    candidateCount: candidates.length,
    aiConfigured: getActiveAiStatus().configured,
  };

  try {
    if (!newItem || !newItem.id || !newItem.type) {
      throw new Error('Valid item with id and type is required for Item Matching Agent.');
    }

    const sortedCandidates = [...candidates]
      .sort(
        (a, b) =>
          Number(b.category === newItem.category) - Number(a.category === newItem.category)
      )
      .slice(0, 6);

    const generatedMatches = [];
    const matchedCandidates = [];

    for (let i = 0; i < sortedCandidates.length; i += 1) {
      const candidate = sortedCandidates[i];
      const lostItem = newItem.type === 'lost' ? newItem : candidate;
      const foundItem = newItem.type === 'found' ? newItem : candidate;

      const comparison = await compareItems(lostItem, foundItem);

      if (comparison.confidence >= 55) {
        const matchId = `MCH-${201 + existingMatchCount + generatedMatches.length}`;
        generatedMatches.push({
          id: matchId,
          lostItemId: lostItem.id,
          foundItemId: foundItem.id,
          confidence: comparison.confidence,
          status: 'pending_review',
          createdAt: 'Just now',
          matchingReasons: comparison.matchingReasons,
          differences: comparison.differences,
          signals: comparison.signals,
          aiSummary: comparison.aiSummary,
          isDemo: comparison.isDemo,
          aiProvider: comparison.aiProvider,
          modelLabel: comparison.modelLabel,
          demoReason: comparison.demoReason,
        });
        matchedCandidates.push(candidate);
      }
    }

    generatedMatches.sort((a, b) => b.confidence - a.confidence);

    const dbResult = await persistItemAndMatches(
      [newItem, ...matchedCandidates],
      generatedMatches
    );

    const finalMatches = generatedMatches.map((m) => ({
      ...m,
      storedInDatabase: dbResult.storedInDatabase,
    }));

    const topMatch = finalMatches[0] || null;

    return {
      ...itemMatchingAgentMeta,
      currentTask: topMatch
        ? `Matched ${newItem.id} with ${
            newItem.type === 'lost' ? topMatch.foundItemId : topMatch.lostItemId
          } (${topMatch.confidence}%)`
        : `Evaluated ${sortedCandidates.length} candidate reports — no match >= 55%`,
      status: 'completed',
      input,
      output: {
        candidatesEvaluated: sortedCandidates.length,
        matchesFound: finalMatches.length,
        topMatchId: topMatch?.id || null,
        topConfidence: topMatch?.confidence ?? null,
        isDemo: topMatch ? Boolean(topMatch.isDemo) : !getActiveAiStatus().configured,
        storedInDatabase: dbResult.storedInDatabase,
        matches: finalMatches,
      },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ...itemMatchingAgentMeta,
      currentTask: `Matching failed for ${newItem?.id || 'item'}`,
      status: 'failed',
      input,
      output: {
        candidatesEvaluated: 0,
        matchesFound: 0,
        matches: [],
      },
      error: err.message || 'Item Matching Agent encountered an error.',
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}
