import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import './JobPreferences.css';

const STEPS = ['Location & Mode', 'Job Type', 'Salary & Level', 'Companies'];

export default function JobPreferences() {
  const { setJobPrefs, addToast } = useApp();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [prefs, setPrefs] = useState({
    location: '',
    workMode: 'Any',
    jobType: 'Full-time',
    experienceLevel: 'Mid-level',
    salaryMin: 4,
    salaryMax: 12,
    preferredCompanies: [],
    noticePeriod: 'Immediate',
    companyInput: '',
  });

  const update = (key, val) => setPrefs(prev => ({ ...prev, [key]: val }));

  const addCompany = () => {
    const c = prefs.companyInput.trim();
    if (c && !prefs.preferredCompanies.includes(c)) {
      update('preferredCompanies', [...prefs.preferredCompanies, c]);
      update('companyInput', '');
    }
  };

  const removeCompany = (c) => update('preferredCompanies', prefs.preferredCompanies.filter(x => x !== c));

  const handleSubmit = () => {
    if (!prefs.location.trim()) { addToast('Please enter your preferred location', 'warning'); return; }
    const final = { ...prefs };
    delete final.companyInput;
    setJobPrefs(final);
    addToast('Preferences saved! Finding matches...', 'success');
    navigate('/jobs');
  };

  const StepNav = () => (
    <div className="step-nav">
      {STEPS.map((s, i) => (
        <div key={i} className={`step-dot-wrap`} onClick={() => i < step ? setStep(i) : null}>
          <div className={`step-dot ${i === step ? 'active' : i < step ? 'done' : ''}`}>
            {i < step ? '✓' : i + 1}
          </div>
          <span className={`step-dot-label ${i === step ? 'active' : ''}`}>{s}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="job-prefs-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Job Preferences</span></h1>
        <p className="page-subtitle">Tell us what you're looking for and we'll find the perfect matches</p>
      </div>

      <div className="job-prefs-card card">
        <StepNav />

        <div className="prefs-step animate-fadeIn" key={step}>
          {step === 0 && (
            <div className="stagger">
              <h3 className="step-title">📍 Location & Work Mode</h3>
              <div className="form-group">
                <label className="label" htmlFor="pref-location">Preferred Location</label>
                <input id="pref-location" type="text" className="input" placeholder="e.g. Bangalore, Mumbai, Remote..."
                  value={prefs.location} onChange={e => update('location', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="label">Work Mode</label>
                <div className="toggle-group">
                  {['Remote', 'Hybrid', 'On-site', 'Any'].map(m => (
                    <button key={m} id={`work-mode-${m.toLowerCase()}`}
                      className={`toggle-btn ${prefs.workMode === m ? 'toggle-btn--active' : ''}`}
                      onClick={() => update('workMode', m)}>
                      {m === 'Remote' ? '🌍' : m === 'Hybrid' ? '🔀' : m === 'On-site' ? '🏢' : '🎯'} {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="stagger">
              <h3 className="step-title">💼 Job Type</h3>
              <div className="form-group">
                <label className="label">Employment Type</label>
                <div className="card-options">
                  {[
                    { val: 'Full-time', icon: '👔', desc: 'Permanent position' },
                    { val: 'Internship', icon: '🎓', desc: 'Internship role' },
                    { val: 'Part-time', icon: '⏰', desc: 'Flexible hours' },
                    { val: 'Contract', icon: '📋', desc: 'Fixed-term contract' },
                    { val: 'Freelance', icon: '💻', desc: 'Project-based' },
                  ].map(o => (
                    <div key={o.val} id={`job-type-${o.val.toLowerCase()}`}
                      className={`card-option ${prefs.jobType === o.val ? 'card-option--active' : ''}`}
                      onClick={() => update('jobType', o.val)}>
                      <span className="card-option-icon">{o.icon}</span>
                      <div>
                        <div className="card-option-title">{o.val}</div>
                        <div className="card-option-desc">{o.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="label" htmlFor="pref-notice">Notice Period</label>
                <select id="pref-notice" className="input" value={prefs.noticePeriod} onChange={e => update('noticePeriod', e.target.value)}>
                  {['Immediate', '15 days', '30 days', '60 days', '90 days', 'Currently Employed'].map(o => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="stagger">
              <h3 className="step-title">💰 Salary & Experience</h3>
              <div className="form-group">
                <label className="label">Expected Salary Range (LPA)</label>
                <div className="salary-range">
                  <div className="salary-display">
                    <span className="salary-val">₹{prefs.salaryMin}L</span>
                    <span className="salary-dash">—</span>
                    <span className="salary-val">₹{prefs.salaryMax}L</span>
                  </div>
                  <input type="range" min="1" max="30" value={prefs.salaryMin}
                    onChange={e => update('salaryMin', Number(e.target.value))} className="salary-slider" id="salary-min-slider" />
                  <input type="range" min="1" max="50" value={prefs.salaryMax}
                    onChange={e => update('salaryMax', Number(e.target.value))} className="salary-slider" id="salary-max-slider" />
                </div>
              </div>
              <div className="form-group">
                <label className="label">Experience Level</label>
                <div className="toggle-group flex-wrap">
                  {['Fresher', 'Junior (0-2 yrs)', 'Mid-level (2-5 yrs)', 'Senior (5+ yrs)', 'Lead/Manager'].map(l => (
                    <button key={l} id={`exp-level-${l.split('(')[0].trim().toLowerCase().replace(/\s+/g,'-')}`}
                      className={`toggle-btn ${prefs.experienceLevel === l ? 'toggle-btn--active' : ''}`}
                      onClick={() => update('experienceLevel', l)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="stagger">
              <h3 className="step-title">🏢 Preferred Companies</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 'var(--space-4)' }}>
                Add companies you'd love to work at (optional)
              </p>
              <div className="company-input-row">
                <input type="text" className="input" placeholder="e.g. Google, Microsoft, Razorpay..."
                  value={prefs.companyInput}
                  onChange={e => update('companyInput', e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addCompany()}
                  id="company-input"
                />
                <button className="btn btn-ghost" onClick={addCompany} id="add-company-btn">+ Add</button>
              </div>
              <div className="company-tags">
                {prefs.preferredCompanies.map(c => (
                  <div key={c} className="company-tag">
                    {c}
                    <button onClick={() => removeCompany(c)} className="company-tag-remove">✕</button>
                  </div>
                ))}
              </div>
              {prefs.preferredCompanies.length === 0 && (
                <div className="company-suggestions">
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>Quick add:</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                    {['Google', 'Microsoft', 'Amazon', 'Flipkart', 'Razorpay', 'Zepto', 'CRED', 'Swiggy'].map(c => (
                      <button key={c} className="btn btn-ghost btn-sm" onClick={() => {
                        if (!prefs.preferredCompanies.includes(c)) update('preferredCompanies', [...prefs.preferredCompanies, c]);
                      }}>{c}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="prefs-footer">
          {step > 0 && (
            <button className="btn btn-ghost" onClick={() => setStep(step - 1)} id="prefs-back-btn">← Back</button>
          )}
          <div style={{ flex: 1 }} />
          {step < STEPS.length - 1 ? (
            <button className="btn btn-primary" onClick={() => setStep(step + 1)} id="prefs-next-btn">Next →</button>
          ) : (
            <button className="btn btn-accent btn-lg" onClick={handleSubmit} id="prefs-submit-btn">🚀 Find My Jobs</button>
          )}
        </div>
      </div>
    </div>
  );
}
