import React, { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const S = {
  // Layout
  root: { minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e1b4b 60%, #0f172a 100%)", fontFamily: "'Inter', system-ui, sans-serif", color: "#e2e8f0", display: "flex", flexDirection: "column" },
  center: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" },
  card: { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 24, padding: "3rem", maxWidth: 480, width: "100%", textAlign: "center", backdropFilter: "blur(12px)", boxSizing: "border-box" },
  // Brand
  logo: { fontSize: "3rem", marginBottom: "0.75rem" },
  brand: { fontSize: "1.5rem", fontWeight: 900, color: "#fff", margin: "0 0 0.25rem", letterSpacing: "-0.02em" },
  brandSub: { fontSize: "0.8rem", color: "#64748b", margin: "0 0 2rem" },
  // Progress
  progressWrap: { marginBottom: "1.5rem" },
  progressLabel: { fontSize: "0.7rem", fontWeight: 700, color: "#818cf8", margin: "0 0 0.5rem", display: "block", letterSpacing: "0.08em", textTransform: "uppercase" },
  progressTrack: { height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 999, overflow: "hidden" },
  progressFill: (pct) => ({ height: "100%", background: "linear-gradient(90deg, #6366f1, #8b5cf6)", width: `${pct}%`, transition: "width 0.6s ease", borderRadius: 999 }),
  // Waiting box
  waitBox: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)", borderRadius: 16, padding: "2rem" },
  waitIcon: { fontSize: "2.5rem", marginBottom: "1rem" },
  waitTitle: { fontSize: "1.1rem", fontWeight: 800, color: "#fff", margin: "0 0 0.5rem" },
  waitSub: { fontSize: "0.85rem", color: "#94a3b8", margin: 0, lineHeight: 1.6 },
  dots: { display: "flex", gap: 6, justifyContent: "center", marginTop: "1.25rem" },
  dot: (delay) => ({ width: 8, height: 8, background: "#6366f1", borderRadius: "50%", animation: `clp-bounce 1.4s ${delay}s infinite ease-in-out` }),
  // Error
  errorIcon: { fontSize: "3rem", marginBottom: "1rem" },
  errorTitle: { fontSize: "1.2rem", fontWeight: 800, color: "#fff", margin: "0 0 0.5rem" },
  errorMsg: { color: "#f87171", margin: "0 0 0.5rem", fontSize: "0.9rem" },
  errorSub: { color: "#64748b", fontSize: "0.8rem", margin: 0 },
  // Header
  header: { background: "rgba(0,0,0,0.35)", borderBottom: "1px solid rgba(255,255,255,0.07)", padding: "0.875rem 1.5rem", backdropFilter: "blur(8px)", flexShrink: 0 },
  headerInner: { maxWidth: 800, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between" },
  headerBrand: { display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.95rem", fontWeight: 900, color: "#fff" },
  liveBadge: { background: "#ef4444", color: "#fff", fontSize: "0.6rem", fontWeight: 800, padding: "2px 7px", borderRadius: 4, letterSpacing: "0.1em", animation: "clp-pulse 2s infinite" },
  headerProgress: { display: "flex", alignItems: "center", gap: "0.75rem" },
  // Main
  main: { flex: 1, maxWidth: 800, margin: "0 auto", width: "100%", padding: "2rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.25rem", boxSizing: "border-box" },
  questionCard: { background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.25)", borderRadius: 20, padding: "2rem" },
  qBadge: { display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.65rem", fontWeight: 700, color: "#818cf8", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1rem", background: "rgba(99,102,241,0.15)", padding: "3px 10px", borderRadius: 999 },
  qText: { fontSize: "1.2rem", fontWeight: 600, color: "#fff", lineHeight: 1.7, margin: 0 },
  ansSection: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 20, padding: "1.5rem" },
  ansHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" },
  ansLabel: { fontSize: "0.7rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.05em" },
  wordCount: { fontSize: "0.7rem", color: "#475569" },
  textarea: { width: "100%", background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "1rem", color: "#e2e8f0", fontFamily: "inherit", fontSize: "0.95rem", lineHeight: 1.7, resize: "vertical", outline: "none", boxSizing: "border-box" },
  ansFoot: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "1rem", flexWrap: "wrap", gap: "0.75rem" },
  hint: { fontSize: "0.68rem", color: "#475569", margin: 0 },
  btnRow: { display: "flex", gap: "0.75rem" },
  micBtn: (active) => ({ display: "flex", alignItems: "center", gap: 6, padding: "0.55rem 1rem", border: `1px solid ${active ? "#ef4444" : "rgba(255,255,255,0.12)"}`, background: active ? "rgba(239,68,68,0.15)" : "rgba(255,255,255,0.05)", color: active ? "#f87171" : "#94a3b8", borderRadius: 10, fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }),
  submitBtn: (disabled) => ({ display: "flex", alignItems: "center", gap: 6, padding: "0.55rem 1.25rem", background: disabled ? "rgba(99,102,241,0.3)" : "linear-gradient(135deg, #6366f1, #8b5cf6)", color: "#fff", border: "none", borderRadius: 10, fontSize: "0.88rem", fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.6 : 1 }),
  errBanner: { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", borderRadius: 12, padding: "0.75rem 1rem", color: "#f87171", fontSize: "0.82rem" },
  // Done
  doneBox: { background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.25)", borderRadius: 16, padding: "2.5rem" },
  checkCircle: { width: 64, height: 64, background: "rgba(16,185,129,0.15)", border: "2px solid rgba(16,185,129,0.4)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem", fontSize: "1.75rem" },
  doneTitle: { fontSize: "1.25rem", fontWeight: 800, color: "#fff", margin: "0 0 0.5rem" },
  doneSub: { fontSize: "0.875rem", color: "#94a3b8", margin: 0, lineHeight: 1.6 },
};

const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  @keyframes clp-bounce { 0%,80%,100% { transform:scale(0.7);opacity:0.5; } 40% { transform:scale(1.2);opacity:1; } }
  @keyframes clp-pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
  @keyframes clp-spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
  * { box-sizing: border-box; }
`;

export default function CandidateLivePage() {
  const { token } = useParams();
  const [status, setStatus] = useState("joining");
  const [question, setQuestion] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [maxTurns, setMaxTurns] = useState(5);
  const [turnsCompleted, setTurnsCompleted] = useState(0);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [listening, setListening] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const prevQ = useRef("");
  const pollRef = useRef(null);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await axios.get(`/api/ai-interview/live/${token}`);
        const { status: s, current_question, question_index, max_turns, turns_completed } = res.data;
        setMaxTurns(max_turns || 5);
        setTurnsCompleted(turns_completed || 0);
        if (s === "waiting" || s === "evaluating") {
          if (!submitted) setStatus("waiting");
        } else if (s === "question_sent") {
          if (current_question && current_question !== prevQ.current) {
            prevQ.current = current_question;
            setQuestion(current_question);
            setQuestionIndex(question_index || 0);
            setAnswer("");
            setSubmitted(false);
            setStatus("question");
          }
        }
      } catch (e) {
        if (e.response?.status === 404) {
          setStatus("error");
          setErrMsg("Interview session not found or has ended.");
          clearInterval(pollRef.current);
        }
      }
    };
    poll();
    pollRef.current = setInterval(poll, 2500);
    return () => clearInterval(pollRef.current);
  }, [token, submitted]);

  const submit = async () => {
    if (!answer.trim() || submitting) return;
    setSubmitting(true);
    setErrMsg("");
    try {
      await axios.post(`/api/ai-interview/live/${token}/answer`, { answer: answer.trim() });
      setSubmitted(true);
      setStatus("submitted");
    } catch (e) {
      setErrMsg(e.response?.data?.error || "Submission failed. Please try again.");
    }
    setSubmitting(false);
  };

  const speak = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setErrMsg("Voice input needs Chrome."); return; }
    const r = new SR();
    r.lang = "en-US"; r.interimResults = true; r.continuous = false;
    setListening(true);
    r.onresult = (e) => {
      let f = "";
      for (let i = e.resultIndex; i < e.results.length; i++)
        if (e.results[i].isFinal) f += e.results[i][0].transcript + " ";
      if (f) setAnswer(p => p + f);
    };
    r.onend = r.onerror = () => setListening(false);
    r.start();
  };

  const pct = (turnsCompleted / (maxTurns || 5)) * 100;
  const words = answer.trim().split(/\s+/).filter(Boolean).length;

  const Header = () => (
    <header style={S.header}>
      <div style={S.headerInner}>
        <div style={S.headerBrand}>
          🤖 CareerAI <span style={S.liveBadge}>LIVE</span>
        </div>
        <div style={S.headerProgress}>
          <span style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 600 }}>
            Round {Math.min(questionIndex + 1, maxTurns)} / {maxTurns}
          </span>
          <div style={{ ...S.progressTrack, width: 100 }}>
            <div style={S.progressFill(Math.min(pct, 100))} />
          </div>
        </div>
      </div>
    </header>
  );

  // ── Screens ──────────────────────────────────────────────────────────────────

  if (status === "joining") return (
    <div style={S.root}>
      <style>{globalCSS}</style>
      <div style={S.center}>
        <div style={S.card}>
          <div style={S.logo}>🤖</div>
          <h1 style={S.brand}>CareerAI Interview</h1>
          <p style={S.brandSub}>Secure · Proctored · AI-Powered</p>
          <div style={{ color: "#818cf8", marginBottom: "1rem" }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ animation: "clp-spin 1s linear infinite" }}>
              <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
            </svg>
          </div>
          <p style={{ fontSize: "0.85rem", color: "#64748b", margin: 0 }}>Connecting to your session...</p>
        </div>
      </div>
    </div>
  );

  if (status === "error") return (
    <div style={S.root}>
      <style>{globalCSS}</style>
      <div style={S.center}>
        <div style={S.card}>
          <div style={S.errorIcon}>⚠️</div>
          <h2 style={S.errorTitle}>Session Not Found</h2>
          <p style={S.errorMsg}>{errMsg}</p>
          <p style={S.errorSub}>Ask the interviewer to resend the link.</p>
        </div>
      </div>
    </div>
  );

  if (status === "waiting") return (
    <div style={S.root}>
      <style>{globalCSS}</style>
      <Header />
      <div style={S.center}>
        <div style={S.card}>
          <div style={S.progressWrap}>
            <span style={S.progressLabel}>Progress — Round {turnsCompleted + 1} of {maxTurns}</span>
            <div style={S.progressTrack}><div style={S.progressFill(pct)} /></div>
          </div>
          <div style={S.waitBox}>
            <div style={S.waitIcon}>⏳</div>
            <h2 style={S.waitTitle}>Waiting for next question</h2>
            <p style={S.waitSub}>The interviewer is reviewing and preparing your next question. Please stay on this page.</p>
            <div style={S.dots}>
              <div style={S.dot(0)} />
              <div style={S.dot(0.2)} />
              <div style={S.dot(0.4)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (status === "submitted") return (
    <div style={S.root}>
      <style>{globalCSS}</style>
      <Header />
      <div style={S.center}>
        <div style={S.card}>
          <div style={S.progressWrap}>
            <span style={S.progressLabel}>Round {questionIndex + 1} of {maxTurns} Complete</span>
            <div style={S.progressTrack}><div style={S.progressFill(pct)} /></div>
          </div>
          <div style={S.doneBox}>
            <div style={S.checkCircle}>✅</div>
            <h2 style={S.doneTitle}>Answer Submitted!</h2>
            <p style={S.doneSub}>Your answer has been recorded.<br />The interviewer is reviewing it. Please wait for the next question.</p>
            <div style={S.dots}>
              <div style={S.dot(0)} />
              <div style={S.dot(0.2)} />
              <div style={S.dot(0.4)} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // ── Question Active ──────────────────────────────────────────────────────────
  return (
    <div style={S.root}>
      <style>{globalCSS}</style>
      <Header />
      <main style={S.main}>
        <div style={S.questionCard}>
          <div><span style={S.qBadge}>▸ Question {questionIndex + 1}</span></div>
          <p style={S.qText}>{question}</p>
        </div>

        <div style={S.ansSection}>
          <div style={S.ansHeader}>
            <span style={S.ansLabel}>Your Answer</span>
            <span style={S.wordCount}>{words} word{words !== 1 ? "s" : ""}</span>
          </div>
          <textarea
            style={S.textarea}
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            placeholder="Type your answer here clearly and concisely. Press Ctrl+Enter to submit quickly."
            rows={9}
            disabled={submitting}
            onKeyDown={e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(); }}
          />
          <div style={S.ansFoot}>
            <p style={S.hint}>Ctrl+Enter to submit · Be specific and structured</p>
            <div style={S.btnRow}>
              <button style={S.micBtn(listening)} onClick={speak} disabled={submitting}>
                {listening ? "🔴 Stop" : "🎙 Speak"}
              </button>
              <button style={S.submitBtn(!answer.trim() || submitting)} onClick={submit} disabled={!answer.trim() || submitting}>
                {submitting ? "⏳ Submitting..." : "Submit Answer →"}
              </button>
            </div>
          </div>
        </div>

        {errMsg && <div style={S.errBanner}>⚠️ {errMsg}</div>}
      </main>
    </div>
  );
}
