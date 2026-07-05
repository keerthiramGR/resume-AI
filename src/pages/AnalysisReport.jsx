import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import './AnalysisReport.css';

function Section({ title, icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={`analysis-section card ${open ? 'analysis-section--open' : ''}`}>
      <button className="analysis-section-header" onClick={() => setOpen(!open)} id={`section-${title.replace(/\s+/g, '-').toLowerCase()}`}>
        <span className="analysis-section-title"><span>{icon}</span> {title}</span>
        <span className="analysis-section-toggle">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="analysis-section-body">{children}</div>}
    </div>
  );
}

function PriorityBadge({ priority }) {
  const map = { high: 'badge-danger', medium: 'badge-warning', low: 'badge-muted' };
  return <span className={`badge ${map[priority] || 'badge-muted'}`}>{priority?.toUpperCase()}</span>;
}

export default function AnalysisReport() {
  const { analysisData, resumeData } = useApp();
  const navigate = useNavigate();

  if (!analysisData || !resumeData) {
    return (
      <div className="dashboard-empty animate-fadeInUp">
        <div style={{ fontSize: 64 }}>🔍</div>
        <h2>No Analysis Available</h2>
        <p>Please upload your resume first to see the detailed analysis.</p>
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/')} id="go-upload-btn-analysis">📄 Upload Resume</button>
      </div>
    );
  }

  const { personalDetails, education, workExperience, technicalSkills, softSkills,
    programmingLanguages, frameworksAndTools, projects, certifications, achievements } = resumeData;

  return (
    <div className="analysis-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Resume Analysis</span></h1>
        <p className="page-subtitle">Complete AI-powered breakdown of your resume</p>
      </div>

      {/* Extracted Data Sections */}
      <div className="analysis-sections stagger">
        <Section title="Personal Details" icon="👤" defaultOpen={true}>
          <div className="detail-grid">
            {personalDetails && Object.entries(personalDetails).filter(([,v]) => v).map(([k,v]) => (
              <div key={k} className="detail-item">
                <span className="detail-key">{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                <span className="detail-value">{String(v)}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Education" icon="🎓">
          {(education || []).map((edu, i) => (
            <div key={i} className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-title">{edu.degree} {edu.field && `in ${edu.field}`}</div>
                <div className="timeline-sub">{edu.institution}</div>
                <div className="timeline-date">{edu.startYear} – {edu.endYear || 'Present'}{edu.gpa && ` • GPA: ${edu.gpa}`}</div>
              </div>
            </div>
          ))}
        </Section>

        <Section title="Work Experience" icon="💼">
          {(workExperience || []).map((exp, i) => (
            <div key={i} className="timeline-item">
              <div className="timeline-dot" />
              <div className="timeline-content">
                <div className="timeline-title">{exp.role}</div>
                <div className="timeline-sub">{exp.company}</div>
                <div className="timeline-date">{exp.startDate} – {exp.isCurrent ? 'Present' : exp.endDate}</div>
                {exp.responsibilities?.length > 0 && (
                  <ul className="timeline-bullets">
                    {exp.responsibilities.map((r, j) => <li key={j}>{r}</li>)}
                  </ul>
                )}
              </div>
            </div>
          ))}
        </Section>

        <Section title="Skills & Technologies" icon="🛠️" defaultOpen={true}>
          <div className="skills-group">
            {programmingLanguages?.length > 0 && (
              <div className="skills-category">
                <div className="skills-cat-title">Programming Languages</div>
                <div className="skills-chips">
                  {programmingLanguages.map((s,i) => <span key={i} className="badge badge-primary">{s}</span>)}
                </div>
              </div>
            )}
            {frameworksAndTools?.length > 0 && (
              <div className="skills-category">
                <div className="skills-cat-title">Frameworks & Tools</div>
                <div className="skills-chips">
                  {frameworksAndTools.map((s,i) => <span key={i} className="badge badge-accent">{s}</span>)}
                </div>
              </div>
            )}
            {technicalSkills?.length > 0 && (
              <div className="skills-category">
                <div className="skills-cat-title">Technical Skills</div>
                <div className="skills-chips">
                  {technicalSkills.map((s,i) => <span key={i} className="badge badge-muted">{s}</span>)}
                </div>
              </div>
            )}
            {softSkills?.length > 0 && (
              <div className="skills-category">
                <div className="skills-cat-title">Soft Skills</div>
                <div className="skills-chips">
                  {softSkills.map((s,i) => <span key={i} className="badge badge-warning">{s}</span>)}
                </div>
              </div>
            )}
          </div>
        </Section>

        <Section title="Projects" icon="🚀">
          {(projects || []).map((proj, i) => (
            <div key={i} className="project-card">
              <div className="project-title">{proj.name}</div>
              <div className="project-desc">{proj.description}</div>
              {proj.technologies?.length > 0 && (
                <div className="project-techs">
                  {proj.technologies.map((t,j) => <span key={j} className="badge badge-primary">{t}</span>)}
                </div>
              )}
              {proj.link && <a href={proj.link} target="_blank" rel="noopener noreferrer" className="project-link">🔗 View Project</a>}
            </div>
          ))}
        </Section>

        <Section title="Certifications & Achievements" icon="🏆">
          <div className="cert-grid">
            {(certifications || []).map((cert, i) => (
              <div key={i} className="cert-card">
                <div className="cert-icon">📜</div>
                <div className="cert-name">{cert.name}</div>
                <div className="cert-issuer">{cert.issuer}</div>
                {cert.year && <div className="cert-year">{cert.year}</div>}
              </div>
            ))}
            {(achievements || []).map((a, i) => (
              <div key={`ach-${i}`} className="cert-card cert-card--achievement">
                <div className="cert-icon">🏅</div>
                <div className="cert-name">{a}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      {/* AI Analysis sections */}
      <h2 style={{ marginTop: 'var(--space-10)', marginBottom: 'var(--space-5)', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span>🤖</span> AI Analysis Report
      </h2>

      <div className="analysis-sections stagger">
        <Section title="Improvement Suggestions" icon="💡" defaultOpen={true}>
          <div className="suggestions-list">
            {(analysisData.improvementSuggestions || []).map((s, i) => (
              <div key={i} className="suggestion-item">
                <div className="suggestion-header">
                  <PriorityBadge priority={s.priority} />
                  <span className="suggestion-section">{s.section}</span>
                </div>
                <p className="suggestion-text">{s.suggestion}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Missing Keywords (ATS)" icon="🔑" defaultOpen={true}>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 'var(--space-4)' }}>
            Add these keywords to improve ATS compatibility:
          </p>
          <div className="skills-chips">
            {(analysisData.missingKeywords || []).map((kw, i) => (
              <span key={i} className="badge badge-danger">{kw}</span>
            ))}
          </div>
          {analysisData.skillsToAdd?.length > 0 && (
            <>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 'var(--space-5)', marginBottom: 'var(--space-3)' }}>
                Skills to develop:
              </p>
              <div className="skills-chips">
                {(analysisData.skillsToAdd || []).map((s, i) => (
                  <span key={i} className="badge badge-warning">{s}</span>
                ))}
              </div>
            </>
          )}
        </Section>

        {(analysisData.grammarIssues?.length > 0 || analysisData.formattingIssues?.length > 0) && (
          <Section title="Grammar & Formatting Issues" icon="✏️">
            {(analysisData.grammarIssues || []).map((issue, i) => (
              <div key={i} className="issue-item">
                <span>⚠️</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{issue}</span>
              </div>
            ))}
            {(analysisData.formattingIssues || []).map((issue, i) => (
              <div key={`f-${i}`} className="issue-item">
                <span>📐</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{issue}</span>
              </div>
            ))}
          </Section>
        )}

        <Section title="Career Path Suggestions" icon="🗺️">
          <div className="career-paths">
            {(analysisData.careerPathSuggestions || []).map((path, i) => (
              <div key={i} className="career-path-card">
                <span className="career-path-num">{String(i+1).padStart(2,'0')}</span>
                <span>{path}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
