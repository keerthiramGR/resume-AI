import { generateWithRetry } from './gemini-client.js';

const GEMINI_MODEL = 'gemini-2.0-flash';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { question, answer, role, interviewType, difficulty } = req.body;

    if (!question || !answer) {
      return res.status(400).json({ error: 'Question and answer are required' });
    }



    const prompt = `You are a senior ${interviewType} interviewer evaluating a ${role} candidate (${difficulty} level).

Question: "${question}"
Answer: "${answer}"

Return ONLY raw JSON:
{
  "score": 7,
  "maxScore": 10,
  "grade": "Good",
  "technicalAccuracy": 8,
  "communicationClarity": 7,
  "structureAndFlow": 6,
  "relevance": 8,
  "feedback": "Concise feedback paragraph",
  "strengths": ["strength 1", "strength 2"],
  "improvements": ["improvement 1"],
  "betterAnswer": "A model answer demonstrating an ideal response"
}

Scoring: 1-3=Poor, 4-5=Below Average, 6-7=Average, 8=Good, 9=Excellent, 10=Outstanding`;

    const rawText = await generateWithRetry(GEMINI_MODEL, prompt);
    let raw = rawText.trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');

    const evaluation = JSON.parse(raw);
    return res.status(200).json(evaluation);
  } catch (err) {
    console.error('Evaluate answer error:', err);
    return res.status(500).json({ error: err.message || 'Failed to evaluate answer' });
  }
}
