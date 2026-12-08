function extractInlineImage(imageUrl) {
  if (typeof imageUrl !== 'string') return null;
  const match = imageUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function analyzeWithVisionAI(item, inlineImage) {
  const prompt = `Inspect this ${item.type} campus item photo and metadata.
Title: ${item.title}
Category: ${item.category}
Color: ${item.color || 'Unspecified'}
Brand: ${item.brand || 'Unbranded'}
Description: ${item.description}

Return ONLY valid JSON:
{
  "visualSummary": "<concise 1-sentence description of what is visible in the photo>",
  "detectedCategory": "<category>",
  "detectedBrand": "<brand or unknown>",
  "detectedColor": "<primary color>",
  "distinguishingFeatures": ["<feature 1>", "<feature 2>"]
}`;

  if (process.env.GEMINI_API_KEY?.trim()) {
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY.trim())}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inlineData: { mimeType: inlineImage.mimeType, data: inlineImage.data } },
            ],
          },
        ],
        generationConfig: { temperature: 0.1, responseMimeType: 'application/json' },
      }),
    });

    if (!res.ok) throw new Error(`Gemini Vision HTTP ${res.status}`);
    const payload = await res.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    return { ...JSON.parse(rawText), provider: `gemini (${model})`, analyzedByAI: true };
  }

  if (process.env.OPENAI_API_KEY?.trim()) {
    const model = process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${inlineImage.mimeType};base64,${inlineImage.data}` },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) throw new Error(`OpenAI Vision HTTP ${res.status}`);
    const payload = await res.json();
    const rawText = payload?.choices?.[0]?.message?.content || '{}';
    return { ...JSON.parse(rawText), provider: `openai (${model})`, analyzedByAI: true };
  }

  return null;
}

export const imageAnalysisAgentMeta = {
  name: 'Image Analysis Agent',
  stage: 'Image Analysis',
  responsibility:
    'Extracts visual attributes, distinguishing marks, and category/color cues from uploaded item images or validates report metadata.',
};

export async function runImageAnalysisAgent({ item }) {
  const startedAt = new Date().toISOString();
  const inlineImage = extractInlineImage(item?.imageUrl);
  const input = {
    itemId: item?.id || null,
    title: item?.title || '',
    category: item?.category || '',
    hasUploadedPhoto: Boolean(inlineImage),
  };

  try {
    if (!item || !item.title) {
      throw new Error('Missing item payload for Image Analysis Agent.');
    }

    if (inlineImage && (process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim())) {
      const visionResult = await analyzeWithVisionAI(item, inlineImage);
      return {
        ...imageAnalysisAgentMeta,
        currentTask: `Analyzed uploaded photo for ${item.title}`,
        status: 'completed',
        input,
        output: visionResult,
        error: null,
        startedAt,
        completedAt: new Date().toISOString(),
      };
    }

    // Honest non-AI metadata inspection when no real image or Vision AI key is available
    const extractedTags = Array.isArray(item.aiTags) ? item.aiTags : [];
    return {
      ...imageAnalysisAgentMeta,
      currentTask: inlineImage
        ? `Validated uploaded image metadata for ${item.title} (Vision AI key unavailable)`
        : `Extracted report metadata tags for ${item.title} (no uploaded photo)`,
      status: 'completed',
      input,
      output: {
        analyzedByAI: false,
        mode: 'metadata_inspection',
        hasUploadedPhoto: Boolean(inlineImage),
        detectedCategory: item.category,
        detectedBrand: item.brand || 'Unbranded',
        detectedColor: item.color || 'Unspecified',
        extractedTags,
        note: inlineImage
          ? 'Photo attached, but Vision AI API key is not configured on backend.'
          : 'No real photo uploaded; inspected text attributes instead.',
      },
      error: null,
      startedAt,
      completedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      ...imageAnalysisAgentMeta,
      currentTask: `Image analysis failed for ${item?.title || 'item'}`,
      status: 'failed',
      input,
      output: null,
      error: err.message || 'Image Analysis Agent encountered an error.',
      startedAt,
      completedAt: new Date().toISOString(),
    };
  }
}
