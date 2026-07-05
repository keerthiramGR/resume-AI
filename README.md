# CareerAI — AI-Powered Career Assistant

> A full-stack web application that analyzes resumes, recommends jobs, and conducts AI mock interviews.

## ✨ Features

- **📄 Resume Analysis** — Upload PDF/DOCX → AI extracts every section and scores it
- **🎯 ATS Scoring** — Checks keyword density, formatting, and ATS compatibility
- **🔍 Deep Analysis** — Strengths, weaknesses, missing keywords, improvement suggestions
- **💼 Job Recommendations** — AI matches your skills to roles on LinkedIn, Naukri, Indeed, Internshala, Wellfound, Foundit
- **🎤 AI Mock Interview** — Voice-powered interviews with real-time AI evaluation
- **📊 Career Progress** — Track your score improvements over time
- **🔐 Firebase Auth** — Google sign-in + email/password with persistent history

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <your-repo>
cd ai-resume
npm install
```

### 2. Set Up Environment Variables

```bash
cp .env.example .env
```

Fill in your `.env` with:
- **Gemini API Key** → [Get one at Google AI Studio](https://aistudio.google.com/app/apikey)
- **Firebase credentials** → [Firebase Console](https://console.firebase.google.com) → Project Settings → Web App

### 3. Set Up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com) → Create a project
2. Enable **Authentication** → Sign-in methods → Enable Email/Password and Google
3. Enable **Firestore Database** → Start in test mode
4. Copy the web app config into your `.env`

### 4. Run Locally

You need **two terminals**:

**Terminal 1 — Frontend (Vite):**
```bash
npm run dev
```
→ Runs at `http://localhost:5173`

**Terminal 2 — API Server:**
```bash
npm run server
```
→ Runs at `http://localhost:3000`

The Vite dev server automatically proxies all `/api/*` requests to the local API server.

---

## 🌐 Deploy to Vercel

### 1. Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Import on Vercel
1. Go to [vercel.com](https://vercel.com) → New Project → Import your GitHub repo
2. Framework Preset: **Vite**
3. Build Command: `npm run build`
4. Output Directory: `dist`

### 3. Add Environment Variables in Vercel
In Project Settings → Environment Variables, add all keys from `.env.example`:
- `GEMINI_API_KEY`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`

### 4. Update Firebase Authorized Domains
In Firebase Console → Authentication → Settings → Authorized domains → Add your Vercel domain.

---

## 🗂️ Project Structure

```
ai-resume/
├── api/                         ← Vercel serverless API functions
│   ├── analyze-resume.js        ← PDF/DOCX parse + Gemini analysis
│   ├── job-recommendations.js   ← AI job matching + platform URLs
│   ├── interview-question.js    ← Gemini question generation
│   └── evaluate-answer.js      ← Answer scoring + feedback
├── src/
│   ├── components/
│   │   ├── Layout.jsx           ← Collapsible sidebar
│   │   └── ToastContainer.jsx   ← Notification system
│   ├── context/
│   │   ├── AuthContext.jsx      ← Firebase Auth state
│   │   └── AppContext.jsx       ← Global app state + toasts
│   ├── pages/
│   │   ├── AuthPage.jsx         ← Login/Signup with Google
│   │   ├── ResumeUpload.jsx     ← Drag-and-drop upload
│   │   ├── Dashboard.jsx        ← Score rings + overview
│   │   ├── AnalysisReport.jsx   ← Full detailed analysis
│   │   ├── JobPreferences.jsx   ← Multi-step preference form
│   │   ├── JobRecommendations.jsx ← AI job cards + platform links
│   │   ├── SavedJobs.jsx        ← Bookmarked jobs (Firestore)
│   │   ├── MockInterview.jsx    ← Full voice interview + PDF report
│   │   ├── CareerProgress.jsx   ← Charts + activity timeline
│   │   └── UserProfile.jsx      ← Profile + history
│   ├── firebase.js              ← Firebase init
│   ├── App.jsx                  ← Router + protected routes
│   └── index.css                ← Global design system
├── server.js                    ← Local Express dev server
├── vercel.json                  ← Vercel deployment config
└── .env.example                 ← Environment variable template
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vite + React 18 |
| Styling | Vanilla CSS (dark glassmorphism) |
| Routing | React Router v7 |
| Auth & DB | Firebase (Auth + Firestore) |
| AI | Google Gemini 2.0 Flash |
| File Parsing | pdf-parse + mammoth |
| Voice | Web Speech API (browser-native) |
| PDF Export | jsPDF |
| Deployment | Vercel |

---

## 🎤 Voice Interview

The mock interview supports voice input using the **Web Speech API**:
- Works natively in **Chrome** and **Edge**
- Partial support in Firefox (behind a flag)
- Not supported in Safari on iOS

To use: select "Voice" mode in the interview screen and click the microphone button.

---

## 📝 Notes

- **Job board links** are AI-generated deep-links to actual filtered search results on each platform. Real-time job listings require platform-specific paid APIs which are not available publicly.
- **Resume parsing** extracts text from PDFs and DOCX files. Scanned image-based PDFs cannot be parsed.
- All AI features require a valid **Gemini API key** with sufficient quota.
