function extractInlineImage(imageUrl) {
  if (typeof imageUrl !== 'string') return null;
  const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2], dataUrl: imageUrl };
}

function buildComparisonPrompt(lostItem, foundItem) {
  return `You are Findly AI, a campus Lost & Found verification assistant.
Compare this LOST item report with this FOUND item report across all 5 dimensions:
1. Image appearance (if images are provided; otherwise note that visual image data is unavailable/placeholder)
2. Item category
3. Description (including brand, color, stickers, accessories)
4. Date and time
5. Campus location

LOST ITEM:
- ID: ${lostItem.id}
- Title: ${lostItem.title}
- Category: ${lostItem.category}
- Brand: ${lostItem.brand || 'Unbranded'}
- Color: ${lostItem.color || 'Unspecified'}
- Campus Location: ${lostItem.location}
- Date & Time: ${lostItem.date} ${lostItem.time}
- Description: ${lostItem.description}

FOUND ITEM:
- ID: ${foundItem.id}
- Title: ${foundItem.title}
- Category: ${foundItem.category}
- Brand: ${foundItem.brand || 'Unbranded'}
- Color: ${foundItem.color || 'Unspecified'}
- Campus Location: ${foundItem.location}
- Date & Time: ${foundItem.date} ${foundItem.time}
- Description: ${foundItem.description}

Respond ONLY with valid JSON matching this exact schema:
{
  "confidence": <integer 0-100>,
  "matchingReasons": ["<clear reason 1>", "<clear reason 2>"],
  "differences": ["<clear difference or gap 1>", "<clear difference 2>"],
  "signals": [
    { "label": "Image Appearance", "score": <integer 0-100> },
    { "label": "Item Category", "score": <integer 0-100> },
    { "label": "Description", "score": <integer 0-100> },
    { "label": "Date & Time", "score": <integer 0-100> },
    { "label": "Campus Location", "score": <integer 0-100> }
  ],
  "aiSummary": "<1-2 sentence summary>"
}`;
}

function normalizeAiPayload(raw, lostItem, foundItem, meta) {
  const confidence = Math.max(0, Math.min(100, Math.round(Number(raw.confidence) || 0)));
  const matchingReasons =
    Array.isArray(raw.matchingReasons) && raw.matchingReasons.length > 0
      ? raw.matchingReasons.slice(0, 5)
      : [`Compared ${lostItem.category} attributes between ${lostItem.id} and ${foundItem.id}.`];
  const differences =
    Array.isArray(raw.differences) && raw.differences.length > 0
      ? raw.differences.slice(0, 5)
      : ['No major conflicting attributes reported; verify secret identifier at pickup.'];
  const signals =
    Array.isArray(raw.signals) && raw.signals.length > 0
      ? raw.signals.slice(0, 5).map((s) => ({
          label: String(s.label || 'Signal'),
          score: Math.max(0, Math.min(100, Math.round(Number(s.score) || 0))),
        }))
      : [];

  return {
    confidence,
    matchingReasons,
    differences,
    signals,
    aiSummary:
      typeof raw.aiSummary === 'string' && raw.aiSummary.trim()
        ? raw.aiSummary.trim()
        : matchingReasons[0],
    ...meta,
  };
}

async function callGeminiVision(lostItem, foundItem) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const parts = [{ text: buildComparisonPrompt(lostItem, foundItem) }];

  const lostImg = extractInlineImage(lostItem.imageUrl);
  const foundImg = extractInlineImage(foundItem.imageUrl);
  if (lostImg) {
    parts.push({ text: 'LOST ITEM IMAGE:' });
    parts.push({ inlineData: { mimeType: lostImg.mimeType, data: lostImg.data } });
  }
  if (foundImg) {
    parts.push({ text: 'FOUND ITEM IMAGE:' });
    parts.push({ inlineData: { mimeType: foundImg.mimeType, data: foundImg.data } });
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(text);
  return normalizeAiPayload(parsed, lostItem, foundItem, {
    isDemo: false,
    aiProvider: 'gemini',
    modelLabel: `Gemini Vision (${model})`,
  });
}

async function callOpenAIVision(lostItem, foundItem) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
  const content = [{ type: 'text', text: buildComparisonPrompt(lostItem, foundItem) }];

  const lostImg = extractInlineImage(lostItem.imageUrl);
  const foundImg = extractInlineImage(foundItem.imageUrl);
  if (lostImg) {
    content.push({ type: 'text', text: 'LOST ITEM IMAGE:' });
    content.push({ type: 'image_url', image_url: { url: lostImg.dataUrl } });
  }
  if (foundImg) {
    content.push({ type: 'text', text: 'FOUND ITEM IMAGE:' });
    content.push({ type: 'image_url', image_url: { url: foundImg.dataUrl } });
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI API returned HTTP ${response.status}`);
  }

  const payload = await response.json();
  const text = payload?.choices?.[0]?.message?.content || '';
  const parsed = JSON.parse(text);
  return normalizeAiPayload(parsed, lostItem, foundItem, {
    isDemo: false,
    aiProvider: 'openai',
    modelLabel: `OpenAI Vision (${model})`,
  });
}

export function computeDemoComparison(lostItem, foundItem, demoReason) {
  const matchingReasons = [];
  const differences = [];

  // 1. Category
  const sameCategory = lostItem.category === foundItem.category;
  const categoryScore = sameCategory ? 96 : 25;
  if (sameCategory) {
    matchingReasons.push(`Both reports belong to the "${lostItem.category}" category.`);
  } else {
    differences.push(
      `Category differs: lost item is "${lostItem.category}", found item is "${foundItem.category}".`
    );
  }

  // 2. Campus Location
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

  // 3. Description, Brand & Color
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
    matchingReasons.push(
      `Shared descriptive keywords (${sharedWords.slice(0, 4).join(', ')}).`
    );
  } else {
    differences.push('Minimal keyword overlap between item titles and descriptions.');
  }

  if (
    lostItem.brand &&
    foundItem.brand &&
    lostItem.brand !== 'Unbranded' &&
    foundItem.brand !== 'Unbranded'
  ) {
    if (lostItem.brand.toLowerCase() === foundItem.brand.toLowerCase()) {
      matchingReasons.push(`Brand matches: ${lostItem.brand}.`);
    } else {
      differences.push(`Brand differs: "${lostItem.brand}" vs "${foundItem.brand}".`);
    }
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
      matchingReasons.push(`Color appearance aligns (${lostItem.color}).`);
    } else {
      differences.push(`Color differs: "${lostItem.color}" vs "${foundItem.color}".`);
    }
  }

  // 4. Date & Time
  let dateTimeScore = 45;
  if (lostItem.date === foundItem.date) {
    dateTimeScore = 92;
    matchingReasons.push(
      `Reported on the same date (${lostItem.date}: lost ${lostItem.time}, found ${foundItem.time}).`
    );
    if (lostItem.time !== foundItem.time) {
      differences.push(
        `Reported times differ (${lostItem.time} vs ${foundItem.time}) — verify pickup window.`
      );
    }
  } else {
    differences.push(
      `Dates differ: lost on ${lostItem.date} (${lostItem.time}) vs found on ${foundItem.date} (${foundItem.time}).`
    );
  }

  // 5. Image Appearance (demo check based on color/uploaded image presence)
  const bothHaveUploads =
    typeof lostItem.imageUrl === 'string' &&
    lostItem.imageUrl.startsWith('data:image/') &&
    typeof foundItem.imageUrl === 'string' &&
    foundItem.imageUrl.startsWith('data:image/');

  const imageScore = bothHaveUploads
    ? Math.min(85, Math.round((categoryScore + descriptionScore) / 2))
    : Math.min(78, Math.round((categoryScore + descriptionScore) / 2));

  if (!bothHaveUploads) {
    differences.push(
      'Demo matcher cannot run pixel-level vision comparison without a configured Vision AI key.'
    );
  } else {
    differences.push(
      'Both photos are attached, but live Vision AI is unavailable so visual check is estimated from metadata.'
    );
  }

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
      matchingReasons.length > 0
        ? matchingReasons
        : ['Partial metadata overlap detected in demo mode.'],
    differences:
      differences.length > 0
        ? differences
        : ['Verify distinguishing details before confirming ownership.'],
    signals: [
      { label: 'Image Appearance', score: imageScore },
      { label: 'Item Category', score: categoryScore },
      { label: 'Description', score: descriptionScore },
      { label: 'Date & Time', score: dateTimeScore },
      { label: 'Campus Location', score: locationScore },
    ],
    aiSummary: `Demo comparison (${confidence}% heuristic similarity) between "${lostItem.title}" and "${foundItem.title}". Configure GEMINI_API_KEY or OPENAI_API_KEY on the backend for real Vision AI analysis.`,
    isDemo: true,
    aiProvider: 'demo_fallback',
    modelLabel: 'Demo Heuristic Matcher (AI service unavailable)',
    demoReason: demoReason || 'No Vision AI API key configured on backend.',
  };
}

export async function compareItems(lostItem, foundItem) {
  if (process.env.GEMINI_API_KEY?.trim()) {
    try {
      const result = await callGeminiVision(lostItem, foundItem);
      if (result) return result;
    } catch (err) {
      return computeDemoComparison(
        lostItem,
        foundItem,
        `Gemini Vision fallback: ${err.message}`
      );
    }
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    try {
      const result = await callOpenAIVision(lostItem, foundItem);
      if (result) return result;
    } catch (err) {
      return computeDemoComparison(
        lostItem,
        foundItem,
        `OpenAI Vision fallback: ${err.message}`
      );
    }
  }

  return computeDemoComparison(
    lostItem,
    foundItem,
    'No Vision AI API key (GEMINI_API_KEY or OPENAI_API_KEY) configured on the backend.'
  );
}

export function getActiveAiStatus() {
  if (process.env.GEMINI_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash',
    };
  }
  if (process.env.OPENAI_API_KEY?.trim()) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini',
    };
  }
  return {
    configured: false,
    provider: 'demo_fallback',
    model: 'Demo Heuristic Matcher',
  };
}
