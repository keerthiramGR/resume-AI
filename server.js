// Local development server for API routes
// Run with: node server.js (in a separate terminal)
// Vite will proxy /api/* to this server

import express from 'express';
import cors from 'cors';
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json({ limit: '20mb' }));

// Dynamically load and serve API routes
const apiRoutes = [
  'analyze-resume',
  'job-recommendations',
  'interview-question',
  'evaluate-answer',
];

for (const route of apiRoutes) {
  app.post(`/api/${route}`, async (req, res) => {
    try {
      const mod = await import(`./api/${route}.js`);
      // Simulate Vercel-like req/res
      return mod.default(req, res);
    } catch (err) {
      console.error(`Error in /api/${route}:`, err);
      res.status(500).json({ error: err.message });
    }
  });
}

app.listen(PORT, () => {
  console.log(`\n🚀 Local API server running at http://localhost:${PORT}`);
  console.log('📡 Routes: /api/analyze-resume, /api/job-recommendations, /api/interview-question, /api/evaluate-answer\n');
});
