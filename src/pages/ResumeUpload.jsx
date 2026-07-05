import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, collection, addDoc, serverTimestamp } from 'firebase/firestore';
import './ResumeUpload.css';

export default function ResumeUpload() {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const fileInputRef = useRef(null);
  const { setResumeData, setAnalysisData, addToast } = useApp();
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) validateAndSetFile(dropped);
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files[0]) validateAndSetFile(e.target.files[0]);
  };

  const validateAndSetFile = (f) => {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(f.type)) {
      addToast('Please upload a PDF or DOCX file only.', 'error');
      return;
    }
    if (f.size > 10 * 1024 * 1024) {
      addToast('File size must be under 10MB.', 'error');
      return;
    }
    setFile(f);
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(10);
    setStatusMsg('Uploading resume...');

    try {
      const formData = new FormData();
      formData.append('resume', file);

      setProgress(30);
      setStatusMsg('Extracting resume content...');

      const response = await fetch('/api/analyze-resume', {
        method: 'POST',
        body: formData,
      });

      setProgress(60);
      setStatusMsg('AI is analyzing your resume...');

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Analysis failed. Please try again.');
      }

      const data = await response.json();
      setProgress(85);
      setStatusMsg('Saving results...');

      setResumeData(data.resumeData);
      setAnalysisData(data.analysis);

      // Save to Firestore
      await addDoc(collection(db, 'users', user.uid, 'analyses'), {
        fileName: file.name,
        resumeData: data.resumeData,
        analysis: data.analysis,
        createdAt: serverTimestamp(),
      });

      setProgress(100);
      setStatusMsg('Analysis complete! Redirecting...');
      addToast('Resume analyzed successfully! 🎉', 'success');

      setTimeout(() => navigate('/dashboard'), 800);
    } catch (err) {
      console.error(err);
      addToast(err.message || 'Something went wrong. Please try again.', 'error');
      setUploading(false);
      setProgress(0);
      setStatusMsg('');
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="upload-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title">
          <span className="text-gradient">AI Resume Analyzer</span>
        </h1>
        <p className="page-subtitle">
          Upload your resume and get a comprehensive AI-powered analysis with ATS scoring,
          improvement suggestions, and personalized job recommendations.
        </p>
      </div>

      {/* Feature pills */}
      <div className="upload-features stagger">
        {[
          { icon: '🎯', label: 'ATS Score' },
          { icon: '📊', label: 'Skill Gap Analysis' },
          { icon: '💼', label: 'Job Matching' },
          { icon: '✍️', label: 'Improvement Tips' },
          { icon: '🔑', label: 'Keyword Optimization' },
          { icon: '🎤', label: 'Mock Interview' },
        ].map((f) => (
          <div className="feature-pill" key={f.label}>
            <span>{f.icon}</span>
            <span>{f.label}</span>
          </div>
        ))}
      </div>

      {/* Upload zone */}
      <div
        className={`upload-zone card ${dragOver ? 'upload-zone--dragover' : ''} ${file ? 'upload-zone--has-file' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !file && fileInputRef.current?.click()}
        role="button"
        aria-label="Upload resume"
        id="resume-upload-zone"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          id="resume-file-input"
        />

        {!file ? (
          <div className="upload-empty">
            <div className="upload-icon-wrap">
              <div className="upload-icon">📄</div>
            </div>
            <h3>Drop your resume here</h3>
            <p>or <span className="upload-browse-link">browse to upload</span></p>
            <div className="upload-formats">
              <span className="badge badge-muted">PDF</span>
              <span className="badge badge-muted">DOCX</span>
              <span className="upload-size-note">Max 10MB</span>
            </div>
          </div>
        ) : (
          <div className="upload-file-preview">
            <div className="file-icon">
              {file.name.endsWith('.pdf') ? '📕' : '📘'}
            </div>
            <div className="file-info">
              <div className="file-name">{file.name}</div>
              <div className="file-size">{(file.size / 1024).toFixed(0)} KB</div>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={(e) => { e.stopPropagation(); removeFile(); }}
              id="remove-file-btn"
            >
              ✕ Remove
            </button>
          </div>
        )}
      </div>

      {/* Progress */}
      {uploading && (
        <div className="upload-progress animate-fadeIn">
          <div className="upload-progress-header">
            <span className="upload-status-msg">{statusMsg}</span>
            <span className="upload-progress-pct">{progress}%</span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
              }}
            />
          </div>
          <div className="upload-steps">
            {['Upload', 'Extract', 'Analyze', 'Save'].map((step, i) => {
              const stepPct = [0, 30, 60, 85];
              const done = progress >= stepPct[i] + 20;
              const active = progress >= stepPct[i] && !done;
              return (
                <div key={step} className={`upload-step ${done ? 'done' : ''} ${active ? 'active' : ''}`}>
                  <div className="upload-step-dot">
                    {done ? '✓' : i + 1}
                  </div>
                  <span>{step}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CTA */}
      {!uploading && (
        <div className="upload-cta animate-fadeIn">
          <button
            className="btn btn-primary btn-lg"
            onClick={handleAnalyze}
            disabled={!file}
            id="analyze-resume-btn"
          >
            {file ? '🚀 Analyze My Resume' : '📂 Select a File First'}
          </button>
          {file && (
            <p className="upload-cta-note">
              This will take 15–30 seconds. Your data is processed securely.
            </p>
          )}
        </div>
      )}

      {/* How it works */}
      <div className="how-it-works card">
        <h3 style={{ marginBottom: 'var(--space-5)' }}>How it works</h3>
        <div className="hiw-steps stagger">
          {[
            { step: '01', icon: '📤', title: 'Upload Resume', desc: 'Upload your PDF or DOCX resume file' },
            { step: '02', icon: '🤖', title: 'AI Analysis', desc: 'Gemini AI extracts and analyzes every detail' },
            { step: '03', icon: '📊', title: 'Get Report', desc: 'Receive detailed scores, insights, and suggestions' },
            { step: '04', icon: '🚀', title: 'Take Action', desc: 'Apply to matched jobs and ace mock interviews' },
          ].map((s) => (
            <div key={s.step} className="hiw-step">
              <div className="hiw-step-number">{s.step}</div>
              <div className="hiw-step-icon">{s.icon}</div>
              <div className="hiw-step-title">{s.title}</div>
              <div className="hiw-step-desc">{s.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
