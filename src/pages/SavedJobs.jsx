import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, arrayRemove } from 'firebase/firestore';

const PLATFORMS = [
  { key: 'linkedin', label: 'LinkedIn', icon: '💼' },
  { key: 'indeed', label: 'Indeed', icon: '🔍' },
  { key: 'naukri', label: 'Naukri', icon: '📋' },
  { key: 'internshala', label: 'Internshala', icon: '🎓' },
  { key: 'wellfound', label: 'Wellfound', icon: '🚀' },
  { key: 'foundit', label: 'Foundit', icon: '📌' },
];

export default function SavedJobs() {
  const { user } = useAuth();
  const { addToast } = useApp();
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadSavedJobs(); }, []);

  const loadSavedJobs = async () => {
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) setSavedJobs(snap.data().savedJobs || []);
    } catch { addToast('Failed to load saved jobs', 'error'); }
    setLoading(false);
  };

  const removeJob = async (job) => {
    try {
      await updateDoc(doc(db, 'users', user.uid), { savedJobs: arrayRemove(job) });
      setSavedJobs(prev => prev.filter(j => j.id !== job.id));
      addToast('Job removed', 'info');
    } catch { addToast('Failed to remove', 'error'); }
  };

  const getMatchColor = (score) =>
    score >= 85 ? 'var(--color-success)' : score >= 70 ? 'var(--color-warning)' : 'var(--color-danger)';

  if (loading) return <div style={{ display:'flex', justifyContent:'center', padding: 80 }}><div className="loader-ring" /></div>;

  return (
    <div className="animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Saved Jobs</span></h1>
        <p className="page-subtitle">{savedJobs.length} saved position{savedJobs.length !== 1 ? 's' : ''}</p>
      </div>

      {savedJobs.length === 0 ? (
        <div className="dashboard-empty">
          <div style={{ fontSize: 64 }}>🔖</div>
          <h2>No Saved Jobs Yet</h2>
          <p>Browse job recommendations and save positions you're interested in.</p>
        </div>
      ) : (
        <div className="jobs-grid stagger">
          {savedJobs.map((job) => (
            <div key={job.id} className="job-card card" style={{ padding: 'var(--space-5)', display:'flex', flexDirection:'column', gap:'var(--space-3)' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <div>
                  <div className="job-title" style={{ fontSize:16, fontWeight:700, color:'var(--text-primary)', marginBottom:6 }}>{job.title}</div>
                  <div className="job-meta" style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    <span className="badge badge-muted">💼 {job.jobType}</span>
                    <span className="badge badge-muted">📊 {job.level}</span>
                    {job.salary && <span className="badge badge-accent">💰 {job.salary}</span>}
                  </div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontFamily:'var(--font-heading)', fontSize:'1.4rem', fontWeight:800, color:getMatchColor(job.matchScore) }}>{job.matchScore}%</div>
                  <div style={{ fontSize:11, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.04em' }}>Match</div>
                </div>
              </div>

              <div className="progress-bar">
                <div className="progress-fill" style={{ width:`${job.matchScore}%`, background:`linear-gradient(90deg, ${getMatchColor(job.matchScore)}, ${getMatchColor(job.matchScore)}aa)` }} />
              </div>

              {job.matchedSkills?.length > 0 && (
                <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
                  {job.matchedSkills.slice(0,4).map((s,i) => <span key={i} className="badge badge-success">{s}</span>)}
                </div>
              )}

              <div style={{ display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'var(--space-2)' }}>
                {PLATFORMS.map(p => (
                  <a key={p.key} href={job.platforms?.[p.key] || '#'} target="_blank" rel="noopener noreferrer"
                    className="platform-link" id={`saved-apply-${job.id}-${p.key}`} title={`Apply on ${p.label}`}>
                    <span>{p.icon}</span><span>{p.label}</span>
                  </a>
                ))}
              </div>

              <div style={{ display:'flex', justifyContent:'flex-end' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => removeJob(job)} id={`remove-saved-${job.id}`}>
                  🗑️ Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
