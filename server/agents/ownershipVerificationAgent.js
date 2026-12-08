export const ownershipVerificationAgentMeta = {
  name: 'Ownership Verification Agent',
  stage: 'Ownership Verification',
  responsibility:
    'Generates non-leading ownership verification questions, keeps private identifying details hidden, and computes an advisory verification score for human review.',
};

const CATEGORY_QUESTIONS = {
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

const DEFAULT_QUESTIONS = [
  'Describe a unique mark, sticker, engraving, or personal detail not shown in the public listing.',
  'List any contents, accessories, or initials associated with this item.',
  'Confirm the exact timeframe and campus spot where you last had it.',
];

/**
 * Generates ownership verification questions without ever exposing privateDetails.
 */
export function generateVerificationQuestions(item) {
  const categorySpecific = CATEGORY_QUESTIONS[item?.category] || DEFAULT_QUESTIONS;
  return categorySpecific.map((prompt, index) => ({
    id: `Q-${index + 1}`,
    question: prompt,
  }));
}

export async function prepareVerificationChallenge({ newItem, matches = [], allItems = [] }) {
  const startedAt = new Date().toISOString();
  const topMatch = matches[0] || null;

  const input = {
    itemId: newItem?.id || null,
    matchCount: matches.length,
    topMatchId: topMatch?.id || null,
  };

  try {
    if (!topMatch) {
      return {
        ...ownershipVerificationAgentMeta,
        currentTask: 'Waiting for a candidate match before issuing verification questions',
        status: 'skipped',
        input,
        output: {
          readyForClaim: false,
          reason: 'No matching item met the confidence threshold.',
        },
        error: null,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    const targetItemId =
      newItem.type === 'lost' ? topMatch.foundItemId : topMatch.lostItemId;
    const targetItem = allItems.find((i) => i.id === targetItemId) || null;
    const questions = generateVerificationQuestions(targetItem || newItem);

    return {
      ...ownershipVerificationAgentMeta,
      currentTask: `Generated ${questions.length} verification questions for ${
        targetItem?.id || targetItemId
      } (${topMatch.id})`,
      status: 'awaiting_user',
      input,
      output: {
        readyForClaim: true,
        matchId: topMatch.id,
        targetItemId: targetItem?.id || targetItemId,
        questions,
        privateDetailsProtected: true,
      },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ...ownershipVerificationAgentMeta,
      currentTask: 'Failed to prepare ownership verification questions',
      status: 'failed',
      input,
      output: null,
      error: err.message || 'Ownership Verification Agent encountered an error.',
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}

/**
 * Evaluates claimant answers strictly as an advisory signal for the finder or authorised admin.
 * NEVER automatically approves a claim.
 */
export async function evaluateOwnershipClaim({ claim, targetItem }) {
  const startedAt = new Date().toISOString();
  const combinedAnswers = Array.isArray(claim?.questions)
    ? claim.questions.map((q) => q.answer || '').join(' ')
    : claim?.answer || '';

  const input = {
    claimId: claim?.id || null,
    itemId: targetItem?.id || claim?.itemId || null,
    questionCount: Array.isArray(claim?.questions) ? claim.questions.length : 1,
    answerLength: combinedAnswers.trim().length,
  };

  try {
    if (!combinedAnswers.trim()) {
      throw new Error('Ownership verification answers are required.');
    }

    const answerWords = combinedAnswers
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 1);

    const hiddenReference = `${targetItem?.privateDetails || ''} ${
      targetItem?.description || ''
    } ${targetItem?.brand || ''} ${targetItem?.color || ''}`.toLowerCase();

    const matchedKeywords = [...new Set(answerWords.filter((w) => hiddenReference.includes(w)))];
    const baseScore = 62;
    const keywordBonus = Math.min(24, matchedKeywords.length * 6);
    const detailBonus = combinedAnswers.trim().length >= 40 ? 8 : 3;
    const advisoryScore = Math.min(96, baseScore + keywordBonus + detailBonus);

    return {
      ...ownershipVerificationAgentMeta,
      currentTask: `Scored claim ${claim.id} (${advisoryScore}% advisory) — awaiting finder/admin review`,
      status: 'awaiting_user',
      input,
      output: {
        advisoryScore,
        autoApproved: false,
        requiresHumanReview: true,
        matchedIndicatorCount: matchedKeywords.length,
        recommendation:
          advisoryScore >= 80
            ? 'Strong overlap — finder or admin review required before verification'
            : 'Moderate/low overlap — inspect proof carefully before verifying',
        isDemo: !(process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()),
      },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ...ownershipVerificationAgentMeta,
      currentTask: 'Claim verification evaluation failed',
      status: 'failed',
      input,
      output: null,
      error: err.message || 'Failed to evaluate claim.',
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}
