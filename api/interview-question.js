import { generateWithRetry } from './gemini-client.js';

const GEMINI_MODEL = 'gemini-2.0-flash';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { role, company, experienceLevel, interviewType, difficulty, history = [] } = req.body;



    const historyContext = history.length > 0
      ? `\nPrevious questions asked: ${history.map((h, i) => `${i + 1}. ${h.question}`).join(' | ')}`
      : '';

    const prompt = `You are an expert ${interviewType} interviewer at ${company || 'a top tech company'} for a ${role} (${experienceLevel}) position. Difficulty: ${difficulty}.
${historyContext}

Ask ONE new ${interviewType} question at ${difficulty} difficulty, not previously asked. Return ONLY raw JSON:
{
  "question": "Your interview question here",
  "category": "Technical|Behavioral|Situational|HR|Problem-Solving",
  "expectedDuration": "1-2 minutes",
  "keyPoints": ["key point 1", "key point 2"]
}`;

    const rawText = await generateWithRetry(GEMINI_MODEL, prompt);
    let raw = rawText.trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');

    const questionData = JSON.parse(raw);
    return res.status(200).json(questionData);
  } catch (err) {
    console.error('Interview question error:', err);
    return res.status(500).json({ error: err.message || 'Failed to generate question' });
  }
}
