import { generateWithRetry } from './gemini-client.js';

const GEMINI_MODEL = 'gemini-2.0-flash';

function buildJobURL(platform, keywords, location, jobType) {
  const kw = encodeURIComponent(keywords);
  const loc = encodeURIComponent(location || '');
  const platforms = {
    linkedin: `https://www.linkedin.com/jobs/search/?keywords=${kw}&location=${loc}`,
    indeed: `https://in.indeed.com/jobs?q=${kw}&l=${loc}`,
    naukri: `https://www.naukri.com/${kw.toLowerCase().replace(/\s+/g, '-')}-jobs${loc ? `-in-${loc.toLowerCase()}` : ''}`,
    internshala: `https://internshala.com/internships/${kw.toLowerCase().replace(/\s+/g, '-')}-internship`,
    wellfound: `https://wellfound.com/jobs?q=${kw}&l=${loc}`,
    foundit: `https://www.foundit.in/search?query=${kw}&location=${loc}`,
  };
  return platforms[platform] || '#';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { resumeData, analysis, preferences } = req.body;



    const prompt = `You are an expert career counselor. Based on this candidate profile and job preferences, generate a curated list of 6 job recommendations. Return ONLY a raw JSON array (no markdown, no code blocks):

[
  {
    "id": "1",
    "title": "Full Stack Developer",
    "matchScore": 92,
    "matchedSkills": ["React", "Node.js", "MongoDB"],
    "missingSkills": ["Docker"],
    "searchKeyword": "Full Stack Developer React Node.js",
    "jobType": "Full-time",
    "level": "Mid-level",
    "salary": "8-15 LPA",
    "description": "Brief description of the role and why it matches"
  }
]

Candidate profile:
- Skills: ${JSON.stringify(analysis?.topJobRoles || [])}
- Languages: ${JSON.stringify(resumeData?.programmingLanguages || [])}
- Frameworks: ${JSON.stringify(resumeData?.frameworksAndTools || [])}
- Experience: ${analysis?.estimatedExperience || 'Unknown'}
- Level: ${analysis?.careerLevel || 'mid'}
- Domain: ${analysis?.primaryDomain || 'Technology'}

Preferences: Location=${preferences?.location || 'India'}, Mode=${preferences?.workMode || 'Any'}, Type=${preferences?.jobType || 'Full-time'}, Level=${preferences?.experienceLevel || 'Mid-level'}, Salary=${preferences?.salary || 'Negotiable'}`;

    let raw = (await generateWithRetry(GEMINI_MODEL, prompt)).trim();
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '');

    let jobs;
    try {
      jobs = JSON.parse(raw);
    } catch {
      jobs = [];
    }

    // Build real platform URLs
    const location = preferences?.location || 'India';
    const jobType = preferences?.jobType || 'Full-time';

    jobs = jobs.map((job, idx) => ({
      ...job,
      id: String(idx + 1),
      platforms: {
        linkedin: buildJobURL('linkedin', job.searchKeyword || job.title, location, jobType),
        indeed: buildJobURL('indeed', job.searchKeyword || job.title, location, jobType),
        naukri: buildJobURL('naukri', job.searchKeyword || job.title, location, jobType),
        internshala: buildJobURL('internshala', job.searchKeyword || job.title, location, jobType),
        wellfound: buildJobURL('wellfound', job.searchKeyword || job.title, location, jobType),
        foundit: buildJobURL('foundit', job.searchKeyword || job.title, location, jobType),
      },
    }));

    return res.status(200).json({ jobs });
  } catch (err) {
    console.error('Job recommendations error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
