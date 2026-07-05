import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import './MockInterview.css';

// Voice recorder hook
function useVoiceRecorder(onResult) {
  const recogRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const supported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  const start = useCallback(() => {
    if (!supported) return;
    const SR = window.webkitSpeechRecognition || window.SpeechRecognition;
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    let final = '';
    recognition.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript + ' ';
        else interim += e.results[i][0].transcript;
      }
      setTranscript(final + interim);
    };
    recognition.onend = () => {
      setIsListening(false);
      if (final.trim()) onResult(final.trim());
    };
    recognition.onerror = () => setIsListening(false);
    recogRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setTranscript('');
  }, [supported, onResult]);

  const stop = useCallback(() => {
    if (recogRef.current) recogRef.current.stop();
    setIsListening(false);
  }, []);

  return { isListening, transcript, start, stop, supported };
}

function speak(text) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = 0.9;
  utt.pitch = 1;
  window.speechSynthesis.speak(utt);
}

const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'ML Engineer', 'Product Manager', 'DevOps Engineer', 'UI/UX Designer', 'QA Engineer', 'Business Analyst', 'Data Analyst'];
const TYPES = ['Technical', 'HR', 'Behavioral', 'Managerial', 'System Design'];
const LEVELS = ['Fresher', 'Junior', 'Mid-level', 'Senior', 'Lead'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

export default function MockInterview() {
  const { user } = useAuth();
  const { analysisData, addToast } = useApp();
  const [phase, setPhase] = useState('setup'); // setup | interview | report
  const [config, setConfig] = useState({
    role: analysisData?.topJobRoles?.[0] || 'Software Engineer',
    company: '',
    level: 'Mid-level',
    type: 'Technical',
    difficulty: 'Medium',
  });
  const [history, setHistory] = useState([]); // [{question, answer, evaluation}]
  const [currentQ, setCurrentQ] = useState(null);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);
  const [currentEval, setCurrentEval] = useState(null);
  const [questionNum, setQuestionNum] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [timerRunning, setTimerRunning] = useState(false);
  const [inputMode, setInputMode] = useState('text'); // text | voice
  const timerRef = useRef(null);
  const nextQRef = useRef(null); // pre-fetched next question cache

  const onVoiceResult = useCallback((text) => setCurrentAnswer(text), []);
  const voice = useVoiceRecorder(onVoiceResult);

  // Timer
  useEffect(() => {
    if (timerRunning && timeLeft > 0) {
      timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000);
    } else if (timeLeft === 0) {
      setTimerRunning(false);
      addToast('Time is up! Please submit your answer.', 'warning');
    }
    return () => clearTimeout(timerRef.current);
  }, [timerRunning, timeLeft]);

  const fetchQuestion = async (historyOverride) => {
    // Use pre-fetched question if available
    if (nextQRef.current) {
      const cached = nextQRef.current;
      nextQRef.current = null;
      setCurrentQ(cached);
      setQuestionNum(n => n + 1);
      setCurrentEval(null);
      setCurrentAnswer('');
      setTimeLeft(120);
      speak(cached.question);
      setTimerRunning(true);
      return;
    }

    setLoadingQ(true);
    setCurrentEval(null);
    setCurrentAnswer('');
    setTimeLeft(120);
    setTimerRunning(false);
    try {
      const h = historyOverride ?? history;
      const res = await fetch('/api/interview-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, history: h.map(h => ({ question: h.question })) }),
      });
      const data = await res.json();
      setCurrentQ(data);
      setQuestionNum(n => n + 1);
      speak(data.question);
      setTimerRunning(true);
    } catch {
      addToast('Failed to get question. Please try again.', 'error');
    } finally {
      setLoadingQ(false);
    }
  };

  // Pre-fetch next question silently in background
  const prefetchNextQuestion = useCallback((currentHistory) => {
    nextQRef.current = null;
    fetch('/api/interview-question', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...config, history: currentHistory.map(h => ({ question: h.question })) }),
    })
      .then(r => r.json())
      .then(data => { nextQRef.current = data; })
      .catch(() => {}); // silent fail — fetchQuestion will retry normally
  }, [config]);

  const submitAnswer = async () => {
    if (!currentAnswer.trim()) { addToast('Please provide an answer', 'warning'); return; }
    setTimerRunning(false);
    if (voice.isListening) voice.stop();
    setLoadingEval(true);
    try {
      const res = await fetch('/api/evaluate-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: currentQ.question,
          answer: currentAnswer,
          role: config.role,
          interviewType: config.type,
          difficulty: config.difficulty,
        }),
      });
      const evalData = await res.json();
      setCurrentEval(evalData);
      const entry = { question: currentQ.question, category: currentQ.category, answer: currentAnswer, evaluation: evalData };
      const newHistory = [...history, entry];
      setHistory(newHistory);
      // Pre-fetch next question while user reads feedback
      prefetchNextQuestion(newHistory);
    } catch {
      addToast('Failed to evaluate answer', 'error');
    } finally {
      setLoadingEval(false);
    }
  };

  const nextQuestion = () => {
    setCurrentEval(null);
    fetchQuestion();
  };

  const endInterview = () => {
    setTimerRunning(false);
    window.speechSynthesis?.cancel();
    setPhase('report');
    saveInterviewToFirestore();
  };

  const saveInterviewToFirestore = async () => {
    try {
      const overallScore = history.length > 0
        ? Math.round(history.reduce((sum, h) => sum + (h.evaluation?.score || 0), 0) / history.length * 10)
        : 0;
      await addDoc(collection(db, 'users', user.uid, 'interviews'), {
        config,
        history,
        overallScore,
        questionCount: history.length,
        createdAt: serverTimestamp(),
      });
    } catch {}
  };

  const downloadPDF = () => {
    const doc = new jsPDF();
    const overallScore = history.length > 0
      ? Math.round(history.reduce((sum, h) => sum + (h.evaluation?.score || 0), 0) / history.length * 10)
      : 0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text('AI Mock Interview Report', 20, 25);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Role: ${config.role} | Type: ${config.type} | Level: ${config.level}`, 20, 38);
    doc.text(`Difficulty: ${config.difficulty} | Questions: ${history.length}`, 20, 46);
    doc.text(`Overall Score: ${overallScore}/100`, 20, 60);
    let y = 75;
    history.forEach((h, i) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      const qLines = doc.splitTextToSize(`Q${i+1}: ${h.question}`, 170);
      doc.text(qLines, 20, y);
      y += qLines.length * 6 + 4;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const aLines = doc.splitTextToSize(`Answer: ${h.answer}`, 170);
      doc.text(aLines, 20, y);
      y += aLines.length * 5 + 3;
      doc.text(`Score: ${h.evaluation?.score || 0}/10 | Grade: ${h.evaluation?.grade || 'N/A'}`, 20, y);
      y += 8;
      if (h.evaluation?.feedback) {
        const fLines = doc.splitTextToSize(`Feedback: ${h.evaluation.feedback}`, 170);
        doc.text(fLines, 20, y);
        y += fLines.length * 5 + 6;
      }
      if (y > 265) { doc.addPage(); y = 20; }
    });
    doc.save(`interview-report-${config.role.replace(/\s+/g,'-')}.pdf`);
    addToast('PDF report downloaded!', 'success');
  };

  const overallScore = history.length > 0
    ? Math.round(history.reduce((sum, h) => sum + (h.evaluation?.score || 0), 0) / history.length * 10)
    : 0;

  const timerColor = timeLeft > 60 ? 'var(--color-success)' : timeLeft > 30 ? 'var(--color-warning)' : 'var(--color-danger)';
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(timeLeft % 60).padStart(2, '0');

  // SETUP SCREEN
  if (phase === 'setup') {
    return (
      <div className="interview-page animate-fadeInUp">
        <div className="page-header">
          <h1 className="page-title"><span className="text-gradient">AI Mock Interview</span></h1>
          <p className="page-subtitle">Practice with an AI interviewer and get detailed performance feedback</p>
        </div>
        <div className="interview-setup card stagger">
          <div className="setup-grid">
            <div className="form-group">
              <label className="label" htmlFor="int-role">Job Role</label>
              <select id="int-role" className="input" value={config.role} onChange={e => setConfig(c => ({...c, role: e.target.value}))}>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label" htmlFor="int-company">Company (Optional)</label>
              <input id="int-company" type="text" className="input" placeholder="e.g. Google, Amazon..." value={config.company} onChange={e => setConfig(c => ({...c, company: e.target.value}))} />
            </div>
            <div className="form-group">
              <label className="label">Interview Type</label>
              <div className="toggle-group">
                {TYPES.map(t => (
                  <button key={t} id={`int-type-${t.toLowerCase()}`}
                    className={`toggle-btn ${config.type === t ? 'toggle-btn--active' : ''}`}
                    onClick={() => setConfig(c => ({...c, type: t}))}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="label">Experience Level</label>
              <div className="toggle-group">
                {LEVELS.map(l => (
                  <button key={l} id={`int-level-${l.toLowerCase()}`}
                    className={`toggle-btn ${config.level === l ? 'toggle-btn--active' : ''}`}
                    onClick={() => setConfig(c => ({...c, level: l}))}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="label">Difficulty</label>
              <div className="toggle-group">
                {DIFFICULTIES.map(d => (
                  <button key={d} id={`int-diff-${d.toLowerCase()}`}
                    className={`toggle-btn ${config.difficulty === d ? 'toggle-btn--active' : ''}`}
                    onClick={() => setConfig(c => ({...c, difficulty: d}))}>
                    {d === 'Easy' ? '🟢' : d === 'Medium' ? '🟡' : '🔴'} {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="setup-info">
            <p>📌 The AI will ask you <strong>5-10 role-specific questions</strong></p>
            <p>🎤 You can answer by <strong>voice or text</strong></p>
            <p>⏱️ Each question has a <strong>2-minute timer</strong></p>
            <p>📊 You'll receive <strong>detailed feedback</strong> after each answer</p>
          </div>
          <button className="btn btn-primary btn-lg" id="start-interview-btn"
            onClick={() => { setPhase('interview'); fetchQuestion(); }}>
            🎤 Start Interview
          </button>
        </div>
      </div>
    );
  }

  // INTERVIEW SCREEN
  if (phase === 'interview') {
    return (
      <div className="interview-page animate-fadeInUp">
        {/* Header bar */}
        <div className="interview-topbar">
          <div className="int-role-badge">
            <span>🎤</span>
            <span>{config.role} • {config.type} • {config.difficulty}</span>
          </div>
          <div className="int-question-count">Q {questionNum}</div>
          <div className="int-timer" style={{ color: timerColor }}>⏱ {mm}:{ss}</div>
          <button className="btn btn-ghost btn-sm" id="end-interview-btn" onClick={endInterview}>End Interview</button>
        </div>

        {/* Interviewer avatar */}
        <div className="interviewer-avatar-wrap">
          <div className={`interviewer-avatar ${loadingQ ? 'speaking' : ''}`}>
            🤖
            {loadingQ && <div className="speaking-rings" />}
          </div>
          <div className="interviewer-name">AI Interviewer</div>
          {config.company && <div className="interviewer-company">{config.company}</div>}
        </div>

        {/* Question */}
        <div className="question-card card p-6">
          {loadingQ ? (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              <div className="skeleton" style={{ height:16, width:'90%' }} />
              <div className="skeleton" style={{ height:16, width:'75%' }} />
              <div className="skeleton" style={{ height:16, width:'60%' }} />
            </div>
          ) : currentQ ? (
            <>
              <div className="question-meta">
                <span className="badge badge-primary">{currentQ.category}</span>
                <span className="question-expected">{currentQ.expectedDuration}</span>
              </div>
              <p className="question-text">{currentQ.question}</p>
              {currentQ.keyPoints?.length > 0 && (
                <div className="question-hints">
                  <div className="hint-title">💡 Consider covering:</div>
                  <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                    {currentQ.keyPoints.map((p,i) => <span key={i} className="badge badge-muted">{p}</span>)}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Answer input */}
        {!loadingQ && currentQ && !currentEval && (
          <div className="answer-section animate-fadeIn">
            <div className="answer-mode-toggle">
              <button id="mode-text" className={`toggle-btn ${inputMode==='text'?'toggle-btn--active':''}`} onClick={()=>setInputMode('text')}>⌨️ Text</button>
              <button id="mode-voice" className={`toggle-btn ${inputMode==='voice'?'toggle-btn--active':''}`} onClick={()=>setInputMode('voice')} disabled={!voice.supported}>
                🎤 Voice{!voice.supported && ' (unsupported)'}
              </button>
            </div>

            {inputMode === 'text' ? (
              <textarea
                className="input answer-textarea"
                placeholder="Type your answer here..."
                value={currentAnswer}
                onChange={e => setCurrentAnswer(e.target.value)}
                rows={5}
                id="answer-textarea"
              />
            ) : (
              <div className="voice-answer-area">
                <button
                  id="voice-toggle-btn"
                  className={`voice-btn ${voice.isListening ? 'voice-btn--active' : ''}`}
                  onClick={() => voice.isListening ? voice.stop() : voice.start()}
                >
                  <div className="voice-btn-icon">🎤</div>
                  {voice.isListening && <div className="voice-waves"><span/><span/><span/><span/><span/></div>}
                  <div className="voice-btn-label">{voice.isListening ? 'Listening... (click to stop)' : 'Click to speak'}</div>
                </button>
                {(voice.transcript || currentAnswer) && (
                  <div className="voice-transcript">
                    <p>{voice.isListening ? voice.transcript : currentAnswer}</p>
                  </div>
                )}
              </div>
            )}

            <div style={{ display:'flex', gap:'var(--space-3)', justifyContent:'flex-end', marginTop:'var(--space-4)' }}>
              <button className="btn btn-primary" id="submit-answer-btn" onClick={submitAnswer} disabled={!currentAnswer.trim() || loadingEval}>
                {loadingEval ? <><span className="loader-ring" style={{width:18,height:18}}/> Evaluating...</> : '✅ Submit Answer'}
              </button>
            </div>
          </div>
        )}

        {/* Evaluation feedback */}
        {currentEval && (
          <div className="eval-card card animate-fadeInUp">
            <div className="eval-header">
              <div>
                <h3>Answer Evaluation</h3>
                <p style={{color:'var(--text-muted)',fontSize:14}}>Your performance on this question</p>
              </div>
              <div className="eval-score" style={{ color: currentEval.score >= 7 ? 'var(--color-success)' : currentEval.score >= 5 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
                <div className="eval-score-val">{currentEval.score}<span style={{fontSize:16}}>/10</span></div>
                <div className="eval-grade">{currentEval.grade}</div>
              </div>
            </div>

            <div className="eval-metrics">
              {[
                { label: 'Technical Accuracy', val: currentEval.technicalAccuracy },
                { label: 'Communication', val: currentEval.communicationClarity },
                { label: 'Structure', val: currentEval.structureAndFlow },
                { label: 'Relevance', val: currentEval.relevance },
              ].map(m => (
                <div key={m.label} className="eval-metric">
                  <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:4}}>
                    <span style={{color:'var(--text-muted)'}}>{m.label}</span>
                    <span style={{fontWeight:700, color: m.val >= 7 ? 'var(--color-success)' : m.val >= 5 ? 'var(--color-warning)' : 'var(--color-danger)'}}>{m.val}/10</span>
                  </div>
                  <div className="progress-bar" style={{height:5}}>
                    <div className="progress-fill" style={{width:`${m.val*10}%`, background: m.val >= 7 ? 'var(--color-success)' : m.val >= 5 ? 'var(--color-warning)' : 'var(--color-danger)'}} />
                  </div>
                </div>
              ))}
            </div>

            <p className="eval-feedback">{currentEval.feedback}</p>

            {currentEval.betterAnswer && (
              <div className="eval-better-answer">
                <div className="eval-better-title">💡 Model Answer:</div>
                <p>{currentEval.betterAnswer}</p>
              </div>
            )}

            <div style={{ display:'flex', gap:'var(--space-3)', justifyContent:'flex-end', marginTop:'var(--space-4)' }}>
              <button className="btn btn-ghost" id="end-interview-after-eval-btn" onClick={endInterview}>📊 End & See Report</button>
              <button className="btn btn-primary" id="next-question-btn" onClick={nextQuestion}>Next Question →</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // REPORT SCREEN
  return (
    <div className="interview-page animate-fadeInUp">
      <div className="page-header">
        <h1 className="page-title"><span className="text-gradient">Interview Report</span></h1>
        <p className="page-subtitle">{config.role} • {config.type} • {config.difficulty}</p>
      </div>

      {/* Overall score */}
      <div className="report-header card p-8" style={{ textAlign:'center', marginBottom:'var(--space-6)' }}>
        <div style={{ fontSize:80, fontFamily:'var(--font-heading)', fontWeight:900,
          color: overallScore >= 70 ? 'var(--color-success)' : overallScore >= 50 ? 'var(--color-warning)' : 'var(--color-danger)' }}>
          {overallScore}
        </div>
        <div style={{ fontSize:18, color:'var(--text-muted)', marginBottom:'var(--space-5)' }}>Overall Score / 100</div>
        <div style={{ display:'flex', justifyContent:'center', gap:'var(--space-8)', flexWrap:'wrap' }}>
          <div><div style={{fontSize:'1.5rem',fontWeight:800,color:'var(--color-primary)'}}>{history.length}</div><div style={{fontSize:13,color:'var(--text-muted)'}}>Questions</div></div>
          <div><div style={{fontSize:'1.5rem',fontWeight:800,color:'var(--color-accent)'}}>
            {history.length ? Math.round(history.reduce((s,h)=>s+(h.evaluation?.communicationClarity||0),0)/history.length*10) : 0}%
          </div><div style={{fontSize:13,color:'var(--text-muted)'}}>Communication</div></div>
          <div><div style={{fontSize:'1.5rem',fontWeight:800,color:'var(--color-warning)'}}>
            {history.length ? Math.round(history.reduce((s,h)=>s+(h.evaluation?.technicalAccuracy||0),0)/history.length*10) : 0}%
          </div><div style={{fontSize:13,color:'var(--text-muted)'}}>Technical</div></div>
        </div>
      </div>

      {/* Q&A breakdown */}
      <div style={{ display:'flex', flexDirection:'column', gap:'var(--space-4)' }}>
        {history.map((h, i) => (
          <div key={i} className="card p-6">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:'var(--space-4)',marginBottom:'var(--space-3)'}}>
              <div>
                <div style={{fontSize:12,color:'var(--text-muted)',marginBottom:4}}>Q{i+1} • {h.category}</div>
                <p style={{fontWeight:600,color:'var(--text-primary)',fontSize:15,lineHeight:1.4}}>{h.question}</p>
              </div>
              <div style={{textAlign:'center',flexShrink:0}}>
                <div style={{fontSize:'1.4rem',fontWeight:800,fontFamily:'var(--font-heading)',
                  color:h.evaluation?.score>=7?'var(--color-success)':h.evaluation?.score>=5?'var(--color-warning)':'var(--color-danger)'}}>
                  {h.evaluation?.score}/10
                </div>
                <div style={{fontSize:11,color:'var(--text-muted)'}}>{h.evaluation?.grade}</div>
              </div>
            </div>
            <div style={{background:'var(--bg-glass)',borderRadius:'var(--radius-md)',padding:'var(--space-3)',marginBottom:'var(--space-3)',fontSize:13,color:'var(--text-secondary)'}}>
              <strong style={{color:'var(--text-muted)',fontSize:11,textTransform:'uppercase'}}>Your Answer:</strong>
              <p style={{marginTop:4}}>{h.answer}</p>
            </div>
            {h.evaluation?.feedback && <p style={{fontSize:13,color:'var(--text-secondary)'}}>{h.evaluation.feedback}</p>}
            {h.evaluation?.betterAnswer && (
              <div style={{marginTop:'var(--space-3)',padding:'var(--space-3)',background:'rgba(0,212,170,0.05)',borderRadius:'var(--radius-md)',borderLeft:'3px solid var(--color-accent)'}}>
                <div style={{fontSize:11,fontWeight:700,color:'var(--color-accent)',textTransform:'uppercase',marginBottom:4}}>Model Answer</div>
                <p style={{fontSize:13,color:'var(--text-secondary)'}}>{h.evaluation.betterAnswer}</p>
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display:'flex', gap:'var(--space-4)', marginTop:'var(--space-8)', justifyContent:'center', flexWrap:'wrap' }}>
        <button className="btn btn-ghost" id="new-interview-btn" onClick={() => { setPhase('setup'); setHistory([]); setQuestionNum(0); setCurrentQ(null); setCurrentEval(null); }}>
          🔄 New Interview
        </button>
        <button className="btn btn-primary" id="download-report-btn" onClick={downloadPDF}>📥 Download PDF Report</button>
      </div>
    </div>
  );
}
