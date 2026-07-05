import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { doc, getDoc, getDocs, collection, orderBy, query } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import './UserProfile.css';

export default function UserProfile() {
  const { user, logout } = useAuth();
  const { analysisData, resumeData, addToast } = useApp();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [editingName, setEditingName] = useState(false);
  const [analyses, setAnalyses] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [analysisSnap, interviewSnap] = await Promise.all([
        getDocs(query(collection(db, 'users', user.uid, 'analyses'), orderBy('createdAt', 'desc'))),
        getDocs(query(collection(db, 'users', user.uid, 'interviews'), orderBy('createdAt', 'desc'))),
      ]);
      setAnalyses(analysisSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      setInterviews(interviewSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveName = async () => {
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      await updateProfile(auth.currentUser, { displayName: displayName.trim() });
      addToast('Name updated successfully!', 'success');
      setEditingName(false);
    } catch {
      addToast('Failed to update name', 'error');
    } finally {
      setSavingName(false);
    }
  };

  const initials = (user?.displayName || user?.email || 'U').slice(0, 2).toUpperCase();
  const memberSince = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
    : 'Recently';

  const bestResumeScore = analyses.length ? Math.max(...analyses.map(a => a.analysis?.overallScore || 0)) : 0;
  const avgInterviewScore = interviews.length
    ? Math.round(interviews.reduce((s, iv) => s + (iv.overallScore || 0), 0) / interviews.length)
    : 0;

  return (
    <div className="profile-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Profile</span></h1>
        <p className="page-subtitle">Manage your account and view your career stats</p>
      </div>

      <div className="profile-layout">
        {/* Left: Profile card */}
        <div className="profile-sidebar">
          <div className="profile-card card p-6">
            <div className="profile-avatar-lg">{initials}</div>
            <div style={{ textAlign: 'center', width: '100%' }}>
              {editingName ? (
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <input
                    className="input"
                    id="profile-name-input"
                    value={displayName}
                    onChange={e => setDisplayName(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && saveName()}
                    autoFocus
                  />
                  <button className="btn btn-primary btn-sm" onClick={saveName} disabled={savingName} id="save-name-btn">
                    {savingName ? '...' : '✓'}
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setDisplayName(user?.displayName || ''); setEditingName(false); }} id="cancel-name-btn">✕</button>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 4 }}>
                  <h3 style={{ fontSize: '1.2rem' }}>{user?.displayName || 'User'}</h3>
                  <button className="edit-name-btn" onClick={() => setEditingName(true)} id="edit-name-btn" title="Edit name">✏️</button>
                </div>
              )}
              <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{user?.email}</p>
              <p style={{ fontSize: 12, color: 'var(--text-disabled)', marginTop: 4 }}>Member since {memberSince}</p>
            </div>

            {/* Quick stats */}
            <div className="profile-stats">
              {[
                { label: 'Resumes Analyzed', value: analyses.length, icon: '📄', color: 'var(--color-primary)' },
                { label: 'Interviews Done', value: interviews.length, icon: '🎤', color: 'var(--color-accent)' },
                { label: 'Best Resume Score', value: bestResumeScore, icon: '⭐', color: 'var(--color-warning)' },
                { label: 'Avg Interview Score', value: avgInterviewScore, icon: '📊', color: 'var(--color-success)' },
              ].map(s => (
                <div key={s.label} className="profile-stat-item">
                  <div className="profile-stat-icon" style={{ background: `${s.color}15` }}>{s.icon}</div>
                  <div>
                    <div className="profile-stat-val" style={{ color: s.color }}>{s.value}</div>
                    <div className="profile-stat-label">{s.label}</div>
                  </div>
                </div>
              ))}
            </div>

            <button className="btn btn-danger w-full" id="profile-logout-btn" onClick={logout}>
              🚪 Sign Out
            </button>
          </div>
        </div>

        {/* Right: Details */}
        <div className="profile-main">
          {/* Current resume snapshot */}
          {resumeData && (
            <div className="card p-6" style={{ marginBottom: 'var(--space-5)' }}>
              <h3 style={{ marginBottom: 'var(--space-5)' }}>📄 Current Resume Summary</h3>
              <div className="resume-summary-grid">
                <div className="summary-item">
                  <div className="summary-label">Name</div>
                  <div className="summary-value">{resumeData.personalDetails?.name || '—'}</div>
                </div>
                <div className="summary-item">
                  <div className="summary-label">Location</div>
                  <div className="summary-value">{resumeData.personalDetails?.location || '—'}</div>
                </div>
                <div className="summary-item">
                  <div className="summary-label">Career Level</div>
                  <div className="summary-value">{analysisData?.careerLevel || '—'}</div>
                </div>
                <div className="summary-item">
                  <div className="summary-label">Experience</div>
                  <div className="summary-value">{analysisData?.estimatedExperience || '—'}</div>
                </div>
                <div className="summary-item">
                  <div className="summary-label">Domain</div>
                  <div className="summary-value">{analysisData?.primaryDomain || '—'}</div>
                </div>
                <div className="summary-item">
                  <div className="summary-label">Resume Score</div>
                  <div className="summary-value" style={{ color: 'var(--color-primary)' }}>{analysisData?.overallScore || '—'}/100</div>
                </div>
              </div>
              {resumeData.programmingLanguages?.length > 0 && (
                <div style={{ marginTop: 'var(--space-4)' }}>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 'var(--space-2)', fontWeight: 600, textTransform: 'uppercase' }}>Top Skills</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {[...resumeData.programmingLanguages, ...(resumeData.frameworksAndTools || [])].slice(0, 10).map((s, i) => (
                      <span key={i} className="badge badge-primary">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recent analyses */}
          <div className="card p-6" style={{ marginBottom: 'var(--space-5)' }}>
            <h3 style={{ marginBottom: 'var(--space-4)' }}>📋 Recent Resume Analyses</h3>
            {loading ? (
              <div className="skeleton" style={{ height: 60, borderRadius: 'var(--radius-md)' }} />
            ) : analyses.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No analyses yet. Upload your resume to get started.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {analyses.slice(0, 5).map((a, i) => (
                  <div key={a.id} className="history-item">
                    <div className="history-icon">📄</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{a.fileName || 'Resume'}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Score: {a.analysis?.overallScore || '?'}/100 • ATS: {a.analysis?.atsScore || '?'}/100
                      </div>
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-primary)', fontFamily: 'var(--font-heading)' }}>
                      {a.analysis?.overallScore || '?'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent interviews */}
          <div className="card p-6">
            <h3 style={{ marginBottom: 'var(--space-4)' }}>🎤 Recent Mock Interviews</h3>
            {loading ? (
              <div className="skeleton" style={{ height: 60, borderRadius: 'var(--radius-md)' }} />
            ) : interviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No mock interviews yet. Practice makes perfect!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {interviews.slice(0, 5).map((iv, i) => (
                  <div key={iv.id} className="history-item">
                    <div className="history-icon">🎤</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                        {iv.config?.role} — {iv.config?.type}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {iv.questionCount || 0} questions • {iv.config?.difficulty}
                      </div>
                    </div>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-accent)', fontFamily: 'var(--font-heading)' }}>
                      {iv.overallScore || '?'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
