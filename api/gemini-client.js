import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Models tried in order — each has its own independent free-tier quota.
// 404 (model unavailable) and 429 (quota exhausted) both trigger fallback to next model.
const MODEL_FALLBACK_LIST = [
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

/**
 * Calls model.generateContent with retry + model fallback.
 * - On 429 (quota/rate limit): retries with exponential backoff, then moves to next model.
 * - On 404 (model not found): immediately moves to next model.
 * - On other errors: rethrows immediately.
 *
 * @param {string} _modelName - Ignored; kept for API compatibility.
 * @param {string} prompt - The prompt to send
 * @param {number} maxRetries - Max retry attempts per model on 429 (default: 2)
 * @returns {Promise<string>} - The response text
 */
export async function generateWithRetry(_modelName, prompt, maxRetries = 2) {
  let lastError;

  for (const modelName of MODEL_FALLBACK_LIST) {
    console.log(`[Gemini] Trying model: ${modelName}`);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        console.log(`[Gemini] Success with model: ${modelName}`);
        return result.response.text();
      } catch (err) {
        lastError = err;

        const is404 = err?.status === 404 || err?.message?.includes('404') || err?.message?.includes('not found');
        const is429 = err?.status === 429
          || err?.message?.includes('429')
          || err?.message?.includes('Too Many Requests')
          || err?.message?.includes('quota');

        if (is404) {
          // Model not available — skip to next model immediately, no retry
          console.warn(`[Gemini] Model ${modelName} not available (404). Switching to next model...`);
          break;
        } else if (is429 && attempt < maxRetries) {
          // Rate limited — wait and retry same model
          const retryAfterMatch = err?.message?.match(/retry in ([\d.]+)s/i);
          const suggestedDelay = retryAfterMatch ? parseFloat(retryAfterMatch[1]) * 1000 : 0;
          const backoffDelay = Math.pow(2, attempt) * 2000; // 2s, 4s
          const waitMs = Math.max(suggestedDelay, backoffDelay);

          console.warn(
            `[Gemini] Rate limit on ${modelName} (attempt ${attempt + 1}/${maxRetries + 1}). ` +
            `Retrying in ${(waitMs / 1000).toFixed(1)}s...`
          );
          await sleep(waitMs);
        } else if (is429) {
          // Quota fully exhausted for this model — move to next
          console.warn(`[Gemini] Quota exhausted for ${modelName}. Switching to next model...`);
          break;
        } else {
          // Unknown error — rethrow immediately
          throw err;
        }
      }
    }
  }

  // All models failed
  throw new Error(
    `All Gemini models quota-exhausted or unavailable. ` +
    `Add billing at https://console.cloud.google.com/ or wait until quota resets. ` +
    `Last error: ${lastError?.message}`
  );
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
