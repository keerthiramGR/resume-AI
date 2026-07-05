import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import './CareerProgress.css';

function TimelineEntry({ icon, title, subtitle, date, score, color }) {
  return (
    <div className="timeline-entry">
      <div className="tl-icon" style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
        {icon}
      </div>
      <div className="tl-content">
        <div className="tl-title">{title}</div>
        <div className="tl-subtitle">{subtitle}</div>
        <div className="tl-date">{date}</div>
      </div>
      {score !== undefined && (
        <div className="tl-score" style={{ color }}>
          {score}<span style={{ fontSize: 12, color: 'var(--text-muted)' }}>/100</span>
        </div>
      )}
    </div>
  );
}

function MiniBarChart({ data, color }) {
  const max = Math.max(...data.map(d => d.value), 1);
  return (
    <div className="mini-bar-chart">
      {data.map((d, i) => (
        <div key={i} className="mini-bar-wrap" title={`${d.label}: ${d.value}`}>
          <div
            className="mini-bar"
            style={{
              height: `${(d.value / max) * 100}%`,
              background: color,
              opacity: 0.6 + (i / data.length) * 0.4,
            }}
          />
          <div className="mini-bar-label">{d.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function CareerProgress() {
  const { user } = useAuth();
  const { analysisData } = useApp();
  const [analyses, setAnalyses] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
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

  const formatDate = (ts) => {
    if (!ts) return 'Recently';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Chart data
  const resumeScores = analyses.slice().reverse().map((a, i) => ({
    label: `R${i + 1}`,
    value: a.analysis?.overallScore || 0,
  }));

  const interviewScores = interviews.slice().reverse().map((iv, i) => ({
    label: `I${i + 1}`,
    value: iv.overallScore || 0,
  }));

  const latestAnalysis = analyses[0];
  const latestInterview = interviews[0];
  const avgInterviewScore = interviews.length
    ? Math.round(interviews.reduce((s, iv) => s + (iv.overallScore || 0), 0) / interviews.length)
    : 0;

  // Merge timeline
  const timeline = [
    ...analyses.map(a => ({
      type: 'analysis',
      icon: '📄',
      title: `Resume Analyzed: ${a.fileName || 'Resume'}`,
      subtitle: `Score: ${a.analysis?.overallScore || '?'}/100 • ATS: ${a.analysis?.atsScore || '?'}/100`,
      date: formatDate(a.createdAt),
      score: a.analysis?.overallScore,
      color: 'var(--color-primary)',
      ts: a.createdAt?.seconds || 0,
    })),
    ...interviews.map(iv => ({
      type: 'interview',
      icon: '🎤',
      title: `Mock Interview: ${iv.config?.role || 'Role'}`,
      subtitle: `${iv.config?.type || 'Technical'} • ${iv.config?.difficulty || 'Medium'} • ${iv.questionCount || 0} questions`,
      date: formatDate(iv.createdAt),
      score: iv.overallScore,
      color: 'var(--color-accent)',
      ts: iv.createdAt?.seconds || 0,
    })),
  ].sort((a, b) => b.ts - a.ts);

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
        <div className="loader-ring" />
      </div>
    );
  }

  return (
    <div className="progress-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Career Progress</span></h1>
        <p className="page-subtitle">Track your improvement over time</p>
      </div>

      {/* Stats row */}
      <div className="grid-4 stagger" style={{ marginBottom: 'var(--space-6)' }}>
        {[
          { icon: '📄', label: 'Resumes Analyzed', value: analyses.length, color: 'var(--color-primary)' },
          { icon: '🎤', label: 'Mock Interviews', value: interviews.length, color: 'var(--color-accent)' },
          { icon: '⭐', label: 'Best Resume Score', value: analyses.length ? Math.max(...analyses.map(a => a.analysis?.overallScore || 0)) : 0, color: 'var(--color-warning)' },
          { icon: '📊', label: 'Avg Interview Score', value: avgInterviewScore, color: 'var(--color-success)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: 'var(--space-5)', display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', background: `${s.color}18`, border: `1px solid ${s.color}25`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      {(resumeScores.length > 1 || interviewScores.length > 1) && (
        <div className="grid-2 stagger" style={{ marginBottom: 'var(--space-6)' }}>
          {resumeScores.length > 1 && (
            <div className="card p-6">
              <h4 style={{ marginBottom: 'var(--space-4)' }}>📈 Resume Score Trend</h4>
              <MiniBarChart data={resumeScores} color="var(--color-primary)" />
            </div>
          )}
          {interviewScores.length > 1 && (
            <div className="card p-6">
              <h4 style={{ marginBottom: 'var(--space-4)' }}>📈 Interview Score Trend</h4>
              <MiniBarChart data={interviewScores} color="var(--color-accent)" />
            </div>
          )}
        </div>
      )}

      {/* Skill improvement */}
      {latestAnalysis?.analysis && (
        <div className="card p-6" style={{ marginBottom: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-5)' }}>🛠️ Latest Resume Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {Object.entries(latestAnalysis.analysis.scoreBreakdown || {}).map(([key, val]) => {
              const color = val >= 80 ? 'var(--color-success)' : val >= 60 ? 'var(--color-warning)' : 'var(--color-danger)';
              return (
                <div key={key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{key}</span>
                    <span style={{ fontWeight: 700, color }}>{val}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${val}%`, background: `linear-gradient(90deg, ${color}, ${color}aa)` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="card p-6">
        <h3 style={{ marginBottom: 'var(--space-6)' }}>📅 Activity Timeline</h3>
        {timeline.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-10)', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 48 }}>📭</div>
            <p style={{ marginTop: 'var(--space-3)' }}>No activity yet. Upload a resume or complete a mock interview to get started!</p>
          </div>
        ) : (
          <div className="activity-timeline">
            {timeline.map((entry, i) => (
              <TimelineEntry key={i} {...entry} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
