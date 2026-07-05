import formidable from 'formidable';
import fs from 'fs';
import mammoth from 'mammoth';
import { generateWithRetry } from './gemini-client.js';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
export const config = {
  api: { bodyParser: false },
};

const GEMINI_MODEL = 'gemini-2.0-flash';

async function parseFile(filePath, mimeType) {
  if (mimeType === 'application/pdf' || filePath.endsWith('.pdf')) {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    return data.text;
  } else {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const form = formidable({ maxFileSize: 10 * 1024 * 1024 });

  try {
    const [, files] = await form.parse(req);
    const file = Array.isArray(files.resume) ? files.resume[0] : files.resume;

    if (!file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse the document
    const text = await parseFile(file.filepath, file.mimetype);

    if (!text || text.trim().length < 50) {
      return res.status(400).json({ error: 'Could not extract text from the file. Please ensure the resume has readable text.' });
    }



    // STEP 1: Extract structured resume data
    const extractPrompt = `You are an expert resume parser. Extract ALL information from this resume text and return a strict JSON object with EXACTLY this structure (no markdown, no code blocks, just raw JSON):

{
  "personalDetails": {
    "name": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "github": "",
    "portfolio": "",
    "summary": ""
  },
  "education": [
    {
      "institution": "",
      "degree": "",
      "field": "",
      "startYear": "",
      "endYear": "",
      "gpa": "",
      "achievements": []
    }
  ],
  "workExperience": [
    {
      "company": "",
      "role": "",
      "startDate": "",
      "endDate": "",
      "isCurrent": false,
      "responsibilities": [],
      "achievements": []
    }
  ],
  "technicalSkills": [],
  "softSkills": [],
  "programmingLanguages": [],
  "frameworksAndTools": [],
  "projects": [
    {
      "name": "",
      "description": "",
      "technologies": [],
      "link": ""
    }
  ],
  "certifications": [
    {
      "name": "",
      "issuer": "",
      "year": ""
    }
  ],
  "achievements": [],
  "languages": [],
  "volunteerWork": [],
  "publications": []
}

Resume text:
${text.substring(0, 12000)}`;

    const resumeDataRawText = await generateWithRetry(GEMINI_MODEL, extractPrompt);
    let resumeDataRaw = resumeDataRawText.trim();
    resumeDataRaw = resumeDataRaw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
    let resumeData;
    try {
      resumeData = JSON.parse(resumeDataRaw);
    } catch {
      resumeData = { rawText: text.substring(0, 2000), parseError: true };
    }

    // STEP 2: AI Analysis & Scoring
    const analysisPrompt = `You are a senior HR expert and career coach. Analyze this resume and return a strict JSON object (no markdown, no code blocks):

{
  "overallScore": 75,
  "atsScore": 68,
  "scoreBreakdown": {
    "formatting": 80,
    "content": 72,
    "impact": 65,
    "keywords": 60,
    "completeness": 78
  },
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"],
  "missingSections": ["section1"],
  "improvementSuggestions": [
    { "priority": "high", "section": "Experience", "suggestion": "..." },
    { "priority": "medium", "section": "Summary", "suggestion": "..." }
  ],
  "missingKeywords": ["keyword1", "keyword2"],
  "grammarIssues": ["issue1"],
  "formattingIssues": ["issue1"],
  "skillsToAdd": ["skill1", "skill2"],
  "missingTechnologies": ["tech1", "tech2"],
  "careerLevel": "junior|mid|senior",
  "estimatedExperience": "2 years",
  "primaryDomain": "Software Development",
  "topJobRoles": ["Role 1", "Role 2", "Role 3"],
  "careerPathSuggestions": ["Path 1", "Path 2"],
  "atsAnalysis": {
    "hasContactInfo": true,
    "hasWorkExperience": true,
    "hasEducation": true,
    "hasSkills": true,
    "hasQuantifiedAchievements": false,
    "hasProfessionalSummary": true,
    "hasActionVerbs": true,
    "keywordDensity": "low|medium|high"
  }
}

Resume data: ${JSON.stringify(resumeData).substring(0, 8000)}`;

    const analysisRawText = await generateWithRetry(GEMINI_MODEL, analysisPrompt);
    let analysisRaw = analysisRawText.trim();
    analysisRaw = analysisRaw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');
    let analysis;
    try {
      analysis = JSON.parse(analysisRaw);
    } catch {
      analysis = {
        overallScore: 70, atsScore: 65,
        strengths: ['Resume uploaded successfully'],
        weaknesses: ['Could not fully parse analysis'],
        improvementSuggestions: [],
        missingKeywords: [],
        skillsToAdd: [],
        topJobRoles: ['Software Developer'],
      };
    }

    // Cleanup temp file
    try { fs.unlinkSync(file.filepath); } catch {}

    return res.status(200).json({ resumeData, analysis });
  } catch (err) {
    console.error('Resume analysis error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
