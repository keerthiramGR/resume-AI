import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { db } from '../firebase';
import { doc, updateDoc, arrayUnion, arrayRemove, getDoc } from 'firebase/firestore';
import './JobRecommendations.css';

const PLATFORMS = [
  { key: 'linkedin', label: 'LinkedIn', icon: '💼', color: '#0077B5' },
  { key: 'indeed', label: 'Indeed', icon: '🔍', color: '#2164F3' },
  { key: 'naukri', label: 'Naukri', icon: '📋', color: '#FF7555' },
  { key: 'internshala', label: 'Internshala', icon: '🎓', color: '#006BFF' },
  { key: 'wellfound', label: 'Wellfound', icon: '🚀', color: '#E04329' },
  { key: 'foundit', label: 'Foundit', icon: '📌', color: '#8B1A4A' },
];

export default function JobRecommendations() {
  const { resumeData, analysisData, jobPrefs, addToast } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState(new Set());
  const [filterPlatform, setFilterPlatform] = useState('all');
  const [sortBy, setSortBy] = useState('match');
  const [expandedJob, setExpandedJob] = useState(null);

  useEffect(() => {
    if (resumeData && analysisData && jobPrefs) fetchJobs();
    loadSavedJobs();
  }, []);

  const loadSavedJobs = async () => {
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        const saved = snap.data().savedJobs || [];
        setSavedJobIds(new Set(saved.map(j => j.id)));
      }
    } catch {}
  };

  const fetchJobs = async () => {
    if (!resumeData || !analysisData) return;
    setLoading(true);
    try {
      const res = await fetch('/api/job-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData, analysis: analysisData, preferences: jobPrefs }),
      });
      const data = await res.json();
      if (data.jobs) setJobs(data.jobs);
    } catch (err) {
      addToast('Failed to fetch job recommendations', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleSave = async (job) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      if (savedJobIds.has(job.id)) {
        await updateDoc(userRef, { savedJobs: arrayRemove(job) });
        setSavedJobIds(prev => { const s = new Set(prev); s.delete(job.id); return s; });
        addToast('Job removed from saved', 'info');
      } else {
        await updateDoc(userRef, { savedJobs: arrayUnion(job) });
        setSavedJobIds(prev => new Set([...prev, job.id]));
        addToast('Job saved! 🔖', 'success');
      }
    } catch {
      addToast('Failed to save job', 'error');
    }
  };

  const getMatchColor = (score) =>
    score >= 85 ? 'var(--color-success)' : score >= 70 ? 'var(--color-warning)' : 'var(--color-danger)';

  const sortedJobs = [...jobs].sort((a, b) =>
    sortBy === 'match' ? (b.matchScore || 0) - (a.matchScore || 0) : 0
  );

  if (!resumeData) {
    return (
      <div className="dashboard-empty animate-fadeInUp">
        <div style={{ fontSize: 64 }}>💼</div>
        <h2>Upload Resume First</h2>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/')} id="go-upload-btn-jobs">📄 Upload Resume</button>
      </div>
    );
  }

  return (
    <div className="jobs-page animate-fadeInUp">
      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
          <div>
            <h1 className="page-title"><span className="text-gradient">Job Matches</span></h1>
            <p className="page-subtitle">AI-curated roles based on your skills and preferences</p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/job-preferences')} id="edit-prefs-btn">⚙️ Edit Preferences</button>
            <button className="btn btn-primary btn-sm" onClick={fetchJobs} disabled={loading} id="refresh-jobs-btn">
              {loading ? '⏳' : '🔄'} Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      {jobs.length > 0 && (
        <div className="jobs-filters">
          <div className="platform-filters">
            <button className={`platform-filter-btn ${filterPlatform === 'all' ? 'active' : ''}`}
              onClick={() => setFilterPlatform('all')} id="filter-all">All Jobs</button>
          </div>
          <select className="input" value={sortBy} onChange={e => setSortBy(e.target.value)}
            style={{ width: 'auto', fontSize: 13 }} id="jobs-sort">
            <option value="match">Sort: Best Match</option>
          </select>
        </div>
      )}

      {loading ? (
        <div className="jobs-loading">
          {[1,2,3,4,5,6].map(i => (
            <div key={i} className="job-card-skeleton">
              <div className="skeleton" style={{ height: 20, width: '60%', marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 16 }} />
              <div className="skeleton" style={{ height: 12, width: '80%' }} />
            </div>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="jobs-empty card p-6">
          <div style={{ fontSize: 48 }}>🔍</div>
          <h3>No jobs loaded yet</h3>
          <p>Set your preferences or click refresh to find matching jobs.</p>
          <button className="btn btn-primary" onClick={() => navigate('/job-preferences')} id="go-prefs-btn">Set Job Preferences →</button>
        </div>
      ) : (
        <div className="jobs-grid stagger">
          {sortedJobs.map((job) => (
            <div key={job.id} className="job-card card">
              <div className="job-card-header">
                <div className="job-card-main">
                  <h3 className="job-title">{job.title}</h3>
                  <div className="job-meta">
                    <span className="badge badge-muted">💼 {job.jobType}</span>
                    <span className="badge badge-muted">📊 {job.level}</span>
                    {job.salary && <span className="badge badge-accent">💰 {job.salary}</span>}
                  </div>
                </div>
                <div className="job-match-score" style={{ color: getMatchColor(job.matchScore) }}>
                  <div className="match-score-val">{job.matchScore}%</div>
                  <div className="match-score-label">Match</div>
                </div>
              </div>

              {/* Match bar */}
              <div className="progress-bar" style={{ marginBottom: 'var(--space-3)' }}>
                <div className="progress-fill" style={{
                  width: `${job.matchScore}%`,
                  background: `linear-gradient(90deg, ${getMatchColor(job.matchScore)}, ${getMatchColor(job.matchScore)}aa)`
                }} />
              </div>

              {/* Skills matched */}
              {job.matchedSkills?.length > 0 && (
                <div className="job-skills">
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 6 }}>Matched:</span>
                  {job.matchedSkills.slice(0, 4).map((s, i) => (
                    <span key={i} className="badge badge-success">{s}</span>
                  ))}
                  {job.missingSkills?.length > 0 && job.missingSkills.slice(0, 2).map((s, i) => (
                    <span key={`m-${i}`} className="badge badge-danger">-{s}</span>
                  ))}
                </div>
              )}

              {/* Description expand */}
              {expandedJob === job.id && (
                <p className="job-description animate-fadeIn">{job.description}</p>
              )}
              <button className="job-expand-btn" onClick={() => setExpandedJob(expandedJob === job.id ? null : job.id)}>
                {expandedJob === job.id ? '▲ Less' : '▼ More details'}
              </button>

              {/* Platform links */}
              <div className="job-platforms">
                {PLATFORMS.map(p => (
                  <a
                    key={p.key}
                    href={job.platforms?.[p.key] || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="platform-link"
                    style={{ '--p-color': p.color }}
                    id={`apply-${job.id}-${p.key}`}
                    title={`Apply on ${p.label}`}
                  >
                    <span>{p.icon}</span>
                    <span>{p.label}</span>
                  </a>
                ))}
              </div>

              <div className="job-card-footer">
                <button
                  className={`btn btn-sm ${savedJobIds.has(job.id) ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => toggleSave(job)}
                  id={`save-job-${job.id}`}
                >
                  {savedJobIds.has(job.id) ? '🔖 Saved' : '+ Save Job'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
