import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

function ScoreRing({ score, label, color, size = 120 }) {
  const radius = (size - 16) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (score / 100) * circumference;
  const dashOffset = circumference - filled;

  return (
    <div className="score-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
        <circle
          cx={size/2} cy={size/2} r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)' }}
        />
      </svg>
      <div className="score-ring-inner">
        <div className="score-ring-value" style={{ color }}>{score}</div>
        <div className="score-ring-label">{label}</div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, subtitle, color, onClick }) {
  return (
    <div className={`stat-card card ${onClick ? 'stat-card--clickable' : ''}`} onClick={onClick}>
      <div className="stat-card-icon" style={{ background: `${color}20`, border: `1px solid ${color}30` }}>
        {icon}
      </div>
      <div className="stat-card-content">
        <div className="stat-card-value" style={{ color }}>{value}</div>
        <div className="stat-card-title">{title}</div>
        {subtitle && <div className="stat-card-subtitle">{subtitle}</div>}
      </div>
      {onClick && <div className="stat-card-arrow">→</div>}
    </div>
  );
}

export default function Dashboard() {
  const { analysisData, resumeData } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (!analysisData || !resumeData) {
    return (
      <div className="dashboard-empty animate-fadeInUp">
        <div className="dashboard-empty-icon">📊</div>
        <h2>No Resume Analyzed Yet</h2>
        <p>Upload your resume to see your personalized career dashboard.</p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/')} id="go-upload-btn">
          📄 Upload Resume
        </button>
      </div>
    );
  }

  const overallScore = analysisData.overallScore || 0;
  const atsScore = analysisData.atsScore || 0;
  const breakdown = analysisData.scoreBreakdown || {};

  const getScoreColor = (s) => s >= 80 ? 'var(--color-success)' : s >= 60 ? 'var(--color-warning)' : 'var(--color-danger)';

  return (
    <div className="dashboard animate-fadeInUp">
      {/* Header */}
      <div className="page-header">
        <h1 className="page-title">
          Welcome back, <span className="text-gradient">{user?.displayName?.split(' ')[0] || 'there'}</span> 👋
        </h1>
        <p className="page-subtitle">Here's your career performance overview</p>
      </div>

      {/* Score section */}
      <div className="dashboard-scores card stagger">
        <div className="dashboard-scores-main">
          <ScoreRing
            score={overallScore}
            label="Overall"
            color={getScoreColor(overallScore)}
            size={140}
          />
          <div className="dashboard-score-info">
            <h2>{resumeData.personalDetails?.name || 'Resume'}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
              {resumeData.personalDetails?.email}
            </p>
            <div className="dashboard-career-tags" style={{ marginTop: 'var(--space-3)' }}>
              <span className="badge badge-primary">📊 {analysisData.careerLevel || 'Mid-level'}</span>
              <span className="badge badge-accent">🏢 {analysisData.primaryDomain || 'Technology'}</span>
              <span className="badge badge-muted">⏱ {analysisData.estimatedExperience || 'N/A'}</span>
            </div>
          </div>
        </div>

        <div className="score-breakdown">
          <h4 style={{ marginBottom: 'var(--space-4)', color: 'var(--text-secondary)', fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Score Breakdown</h4>
          {Object.entries(breakdown).map(([key, val]) => (
            <div key={key} className="score-breakdown-item">
              <div className="score-breakdown-label">
                <span>{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                <span style={{ color: getScoreColor(val), fontWeight: 700 }}>{val}%</span>
              </div>
              <div className="progress-bar">
                <div className="progress-fill" style={{
                  width: `${val}%`,
                  background: `linear-gradient(90deg, ${getScoreColor(val)}, ${getScoreColor(val)}aa)`,
                }} />
              </div>
            </div>
          ))}
        </div>

        <div className="ats-score-panel">
          <ScoreRing
            score={atsScore}
            label="ATS Score"
            color={getScoreColor(atsScore)}
            size={120}
          />
          <div className="ats-checklist">
            {Object.entries(analysisData.atsAnalysis || {}).slice(0, 6).map(([key, val]) => (
              <div key={key} className="ats-check-item">
                <span className={val ? 'text-success' : 'text-danger'}>{val ? '✓' : '✗'}</span>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {key.replace(/([A-Z])/g, ' $1').replace('has ', '').trim()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid-4 stagger" style={{ marginTop: 'var(--space-6)' }}>
        <StatCard icon="🛠️" title="Technical Skills" value={resumeData.technicalSkills?.length || 0} subtitle="skills detected" color="var(--color-primary)" onClick={() => navigate('/analysis')} />
        <StatCard icon="💼" title="Work Experience" value={resumeData.workExperience?.length || 0} subtitle="positions" color="var(--color-accent)" onClick={() => navigate('/analysis')} />
        <StatCard icon="📚" title="Education" value={resumeData.education?.length || 0} subtitle="qualifications" color="var(--color-warning)" onClick={() => navigate('/analysis')} />
        <StatCard icon="🏆" title="Certifications" value={resumeData.certifications?.length || 0} subtitle="credentials" color="var(--color-success)" onClick={() => navigate('/analysis')} />
      </div>

      {/* Two-column: Strengths & Weaknesses */}
      <div className="grid-2 stagger" style={{ marginTop: 'var(--space-6)' }}>
        <div className="card p-6">
          <h3 style={{ marginBottom: 'var(--space-4)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>💪</span> Strengths
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {(analysisData.strengths || []).map((s, i) => (
              <div key={i} className="strength-item">
                <span className="text-success">✓</span>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <h3 style={{ marginBottom: 'var(--space-4)', display: 'flex', gap: 8, alignItems: 'center' }}>
            <span>⚠️</span> Areas to Improve
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {(analysisData.weaknesses || []).map((w, i) => (
              <div key={i} className="weakness-item">
                <span className="text-warning">!</span>
                <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{w}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended job roles */}
      <div className="card p-6" style={{ marginTop: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
          <h3>🎯 Recommended Job Roles</h3>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/job-preferences')} id="explore-jobs-btn">
            Explore Jobs →
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          {(analysisData.topJobRoles || []).map((role, i) => (
            <span key={i} className="job-role-chip" onClick={() => navigate('/jobs')}>{role}</span>
          ))}
        </div>
      </div>

      {/* Skills to add */}
      {(analysisData.skillsToAdd?.length > 0 || analysisData.missingKeywords?.length > 0) && (
        <div className="card p-6" style={{ marginTop: 'var(--space-6)' }}>
          <h3 style={{ marginBottom: 'var(--space-4)' }}>🔑 Missing Keywords & Skills</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            {[...(analysisData.missingKeywords || []), ...(analysisData.skillsToAdd || [])].map((kw, i) => (
              <span key={i} className="badge badge-danger">{kw}</span>
            ))}
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="quick-actions stagger" style={{ marginTop: 'var(--space-6)' }}>
        <h3 style={{ marginBottom: 'var(--space-4)' }}>⚡ Quick Actions</h3>
        <div className="grid-3">
          {[
            { icon: '🔍', title: 'Full Analysis', desc: 'See detailed resume report', path: '/analysis', color: 'var(--color-primary)' },
            { icon: '💼', title: 'Find Jobs', desc: 'Get personalized job matches', path: '/job-preferences', color: 'var(--color-accent)' },
            { icon: '🎤', title: 'Mock Interview', desc: 'Practice with AI interviewer', path: '/interview', color: 'var(--color-warning)' },
          ].map((action) => (
            <div key={action.path} className="quick-action-card card" onClick={() => navigate(action.path)} style={{ cursor: 'pointer' }}>
              <div className="quick-action-icon" style={{ background: `${action.color}15`, border: `1px solid ${action.color}25` }}>
                {action.icon}
              </div>
              <div>
                <div className="quick-action-title">{action.title}</div>
                <div className="quick-action-desc">{action.desc}</div>
              </div>
              <span style={{ color: action.color, marginLeft: 'auto' }}>→</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
