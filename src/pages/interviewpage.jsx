import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { useTheme } from "../context/ThemeContext";

const INTERVIEW_TYPES = ["Technical", "HR", "Behavioral", "System Design", "Leadership"];

export default function InterviewPage() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [step, setStep] = useState(1);
  const [introduction, setIntroduction] = useState("");
  const [type, setType] = useState("Technical");
  const [role, setRole] = useState("Full Stack Developer");
  const [sessionId, setSessionId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [report, setReport] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [questionNum, setQuestionNum] = useState(1);

  useEffect(() => {
    if (window.speechSynthesis) window.speechSynthesis.getVoices();
    const quickPracticeData = localStorage.getItem("quickPractice");
    if (quickPracticeData) {
      try {
        const { type: t, role: r } = JSON.parse(quickPracticeData);
        setType(t); setRole(r);
        localStorage.removeItem("quickPractice");
      } catch { /* ignore */ }
    }
  }, []);

  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert("Speech Recognition not supported. Use Chrome or Edge."); return; }
    const recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;
    setIsListening(true);
    recognition.onresult = (e) => {
      let final = "", interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        e.results[i].isFinal ? (final += t + " ") : (interim += t);
      }
      setAnswer((prev) => prev + final || interim);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const speakText = (text) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance();
    utterance.text = text.replace(/\n/g, ". ").replace(/\.\./g, ".").trim();
    utterance.lang = "en-US"; utterance.rate = 0.95; utterance.pitch = 1.0; utterance.volume = 1.0;
    const voices = window.speechSynthesis.getVoices();
    const preferred = ["Google US English", "Samantha", "Alex", "Microsoft Zira - English (United States)"];
    let voice = null;
    for (const p of preferred) { voice = voices.find(v => v.name.includes(p)); if (voice) break; }
    if (!voice) voice = voices.find(v => v.lang.startsWith("en"));
    if (voice) utterance.voice = voice;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => { window.speechSynthesis.cancel(); setIsSpeaking(false); };

  const startInterview = async () => {
    const introText = introduction.trim() || `Hi, I'm a ${role} candidate practicing for ${type} interviews.`;
    setIsLoading(true);
    try {
      const res = await axios.post("/api/interview/start", { introduction: introText, type, role });
      setSessionId(res.data.sessionId);
      setQuestion(res.data.firstQuestion);
      setTimeout(() => speakText(res.data.firstQuestion), 500);
      setStep(2); setQuestionNum(1);
    } catch { alert("Failed to start interview. Please check your connection."); }
    finally { setIsLoading(false); }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) { alert("Please provide an answer before submitting."); return; }
    setIsLoading(true); stopSpeaking();
    try {
      const res = await axios.post("/api/interview/answer", { sessionId, answer });
      setAnswer("");
      if (res.data.nextQuestion) {
        setQuestion(res.data.nextQuestion);
        setQuestionNum(n => n + 1);
        setTimeout(() => speakText(res.data.nextQuestion), 800);
      } else {
        setReport(res.data.report);
        setStep(3);
        setTimeout(() => speakText("Thank you for completing the interview. Here is your performance report."), 500);
      }
    } catch { alert("Failed to submit answer. Please try again."); }
    finally { setIsLoading(false); }
  };

  const resetInterview = () => {
    setStep(1); setIntroduction(""); setAnswer("");
    setQuestion(""); setReport(""); setSessionId(""); setQuestionNum(1); stopSpeaking();
  };

  // ── Shared styles ──
  const S = {
    bg: { minHeight: "100vh", background: "var(--theme-bg)", backgroundImage: "var(--theme-hero)", display: "flex", flexDirection: "column", transition: "background 0.25s" },
    navbar: {
      height: 56, background: "var(--theme-surface)", borderBottom: "1px solid var(--theme-border)",
      display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 2rem",
      position: "sticky", top: 0, zIndex: 40, transition: "background 0.25s",
    },
    center: { flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem 1rem" },
    card: {
      width: "100%", maxWidth: 680,
      background: "var(--theme-card)",
      backdropFilter: "blur(16px)",
      border: "1px solid var(--theme-border)",
      borderRadius: 20, padding: "2rem",
      boxShadow: "0 8px 40px rgba(0,0,0,0.4)",
      transition: "background 0.25s",
    },
    input: {
      width: "100%", background: "var(--theme-input-bg)",
      border: "1px solid var(--theme-border)", borderRadius: 10,
      color: "var(--theme-text)", padding: "0.625rem 0.875rem",
      fontSize: "0.875rem", fontFamily: "inherit", outline: "none",
      transition: "border-color 0.15s, background 0.25s",
    },
    textarea: {
      width: "100%", background: "var(--theme-input-bg)",
      border: "1px solid var(--theme-border)", borderRadius: 10,
      color: "var(--theme-text)", padding: "0.875rem",
      fontSize: "0.875rem", fontFamily: "inherit", outline: "none",
      resize: "vertical", minHeight: 110,
      transition: "border-color 0.15s, background 0.25s",
      lineHeight: 1.6,
    },
  };

  const focus = (e) => { e.target.style.borderColor = "var(--purple-500)"; e.target.style.boxShadow = "0 0 0 3px var(--purple-glow)"; };
  const blur = (e) => { e.target.style.borderColor = "var(--theme-border)"; e.target.style.boxShadow = "none"; };

  return (
    <div style={S.bg}>
      {/* Navbar */}
      <div style={S.navbar}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button onClick={() => navigate("/candidate/dashboard")} style={{
            background: "none", border: "none", color: "var(--theme-text-muted)",
            cursor: "pointer", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 4,
          }}>← Back</button>
          <div style={{ width: 1, height: 20, background: "var(--theme-border)" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 8,
              background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.75rem",
            }}>🎤</div>
            <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
              AI Mock Interview
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {step === 2 && (
            <div style={{
              display: "flex", alignItems: "center", gap: 8,
              background: "var(--theme-card-solid)", borderRadius: 8,
              padding: "0.375rem 0.875rem",
              border: "1px solid var(--theme-border)",
              fontSize: "0.8125rem", color: "var(--theme-text-muted)",
            }}>
              <span className="badge badge-purple">Q{questionNum}</span>
              {isSpeaking && <span className="badge badge-cyan">🔊 Speaking</span>}
            </div>
          )}
          <button
            onClick={toggleTheme}
            style={{
              width: 34, height: 34, borderRadius: 8, cursor: "pointer", background: "transparent",
              border: "1px solid var(--theme-border)", display: "flex", alignItems: "center",
              justifyContent: "center", fontSize: "0.9rem", color: "var(--theme-text)",
              transition: "border-color 0.15s",
            }}
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={S.center}>
        <div style={S.card}>

          {/* ── STEP 1: Setup ── */}
          {step === 1 && (
            <>
              <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
                <div style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: 56, height: 56, borderRadius: 16, fontSize: "1.5rem",
                  background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(6,182,212,0.15))",
                  border: "1px solid rgba(139,92,246,0.3)", marginBottom: "0.875rem",
                }}>🎯</div>
                <h1 style={{
                  fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.03em",
                  background: "linear-gradient(135deg, var(--theme-text), var(--purple-300))",
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                  marginBottom: 6,
                }}>
                  AI Mock Interview
                </h1>
                <p style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem" }}>
                  Practice with our AI interviewer and get instant feedback
                </p>
              </div>

              {/* Interview type + role */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
                <div>
                  <label className="form-label">Interview Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    style={{ ...S.input, appearance: "none" }}
                    onFocus={focus} onBlur={blur}
                  >
                    {INTERVIEW_TYPES.map(t => (
                      <option key={t} value={t} style={{ background: "var(--navy-900)" }}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Target Role</label>
                  <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Full Stack Developer"
                    style={S.input}
                    onFocus={focus} onBlur={blur}
                  />
                </div>
              </div>

              {/* Brief intro */}
              <div style={{ marginBottom: "1.5rem" }}>
                <label className="form-label">Brief Introduction <span style={{ color: "var(--theme-text-muted)", fontWeight: 400 }}>(optional)</span></label>
                <textarea
                  rows={4}
                  placeholder="Example: I'm a software engineer with 2 years of experience in React and Node.js. I've worked on several e-commerce projects…"
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  style={S.textarea}
                  onFocus={focus} onBlur={blur}
                />
                <p style={{ fontSize: "0.75rem", color: "var(--theme-text-muted)", marginTop: 4 }}>
                  Leave blank for an auto-generated intro based on your selected role.
                </p>
              </div>

              {/* Feature chips */}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: "1.5rem" }}>
                {[
                  { icon: "🎤", label: "Voice input" },
                  { icon: "🔊", label: "AI reads questions" },
                  { icon: "📊", label: "Instant report" },
                  { icon: "🔄", label: "Adaptive questions" },
                ].map(({ icon, label }) => (
                  <div key={label} style={{
                    display: "flex", alignItems: "center", gap: 6,
                    background: "rgba(139,92,246,0.08)",
                    border: "1px solid rgba(139,92,246,0.2)",
                    borderRadius: 20, padding: "0.3rem 0.75rem",
                    fontSize: "0.75rem", color: "var(--theme-text-muted)",
                  }}>
                    <span>{icon}</span> {label}
                  </div>
                ))}
              </div>

              <button
                onClick={startInterview}
                disabled={isLoading}
                className="btn btn-primary btn-lg"
                style={{ width: "100%" }}
              >
                {isLoading ? (
                  <>
                    <span className="spin" style={{
                      width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)",
                      borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                    }} />
                    Starting interview…
                  </>
                ) : "🚀 Start Interview"}
              </button>
            </>
          )}

          {/* ── STEP 2: Interview ── */}
          {step === 2 && (
            <>
              {/* AI Question bubble */}
              <div style={{
                background: "linear-gradient(135deg, rgba(139,92,246,0.1), rgba(6,182,212,0.06))",
                border: "1px solid rgba(139,92,246,0.2)",
                borderRadius: 14, padding: "1.25rem",
                marginBottom: "1.25rem",
                position: "relative",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: "50%",
                    background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "0.875rem",
                    ...(isSpeaking ? { animation: "pulseGlow 2s ease-in-out infinite" } : {}),
                  }}>🤖</div>
                  <span style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--purple-300)" }}>
                    AI Interviewer
                  </span>
                  {isSpeaking && (
                    <span className="badge badge-cyan" style={{ marginLeft: "auto", fontSize: "0.7rem" }}>
                      🔊 Speaking…
                    </span>
                  )}
                </div>

                <p style={{
                  fontSize: "1rem", lineHeight: 1.65,
                  color: "var(--theme-text)", fontWeight: 500,
                }}>
                  {question}
                </p>

                <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                  <button
                    onClick={() => speakText(question)}
                    disabled={isSpeaking}
                    className="btn btn-ghost btn-sm"
                    style={{ fontSize: "0.75rem" }}
                  >
                    🔊 Replay
                  </button>
                  {isSpeaking && (
                    <button onClick={stopSpeaking} className="btn btn-sm" style={{
                      background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)",
                      color: "var(--red-400)", borderRadius: 8, padding: "0.3rem 0.75rem",
                      cursor: "pointer", fontSize: "0.75rem",
                    }}>
                      ⏹ Stop
                    </button>
                  )}
                </div>
              </div>

              {/* Answer area */}
              <div style={{ marginBottom: "1.25rem" }}>
                <label className="form-label">Your Answer</label>
                <textarea
                  rows={6}
                  placeholder="Type your answer here, or use the microphone button below to speak…"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  style={S.textarea}
                  onFocus={focus} onBlur={blur}
                />
                <p style={{ fontSize: "0.75rem", color: "var(--theme-text-muted)", marginTop: 4 }}>
                  {answer.trim().split(/\s+/).filter(Boolean).length} words
                </p>
              </div>

              {/* Controls */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <button
                  onClick={startListening}
                  disabled={isListening || isLoading}
                  className={`btn ${isListening ? "" : "btn-ghost"}`}
                  style={{
                    ...(isListening ? {
                      background: "rgba(239,68,68,0.15)",
                      border: "1px solid rgba(239,68,68,0.4)",
                      color: "var(--red-400)",
                      animation: "pulseGlow 1.5s ease-in-out infinite",
                    } : {}),
                  }}
                >
                  🎤 {isListening ? "Listening…" : "Speak Answer"}
                </button>
                <button
                  onClick={submitAnswer}
                  disabled={isLoading || !answer.trim()}
                  className="btn btn-primary"
                >
                  {isLoading ? (
                    <>
                      <span className="spin" style={{
                        width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)",
                        borderTopColor: "#fff", borderRadius: "50%", display: "inline-block",
                      }} />
                      Submitting…
                    </>
                  ) : "Submit Answer ✓"}
                </button>
              </div>

              <button
                onClick={submitAnswer}
                disabled={isLoading}
                style={{
                  background: "none", border: "none",
                  color: "var(--theme-text-muted)", cursor: "pointer",
                  width: "100%", fontSize: "0.8125rem",
                  padding: "0.5rem",
                  transition: "color 0.15s",
                }}
                onMouseOver={e => e.target.style.color = "var(--theme-text)"}
                onMouseOut={e => e.target.style.color = "var(--theme-text-muted)"}
              >
                Skip this question →
              </button>
            </>
          )}

          {/* ── STEP 3: Report ── */}
          {step === 3 && (
            <>
              <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
                <div style={{
                  display: "inline-flex", alignItems: "center", justifyContent: "center",
                  width: 64, height: 64, borderRadius: "50%",
                  background: "linear-gradient(135deg, rgba(74,222,128,0.2), rgba(6,182,212,0.15))",
                  border: "1px solid rgba(74,222,128,0.3)",
                  fontSize: "1.75rem", marginBottom: "0.875rem",
                }}>🏆</div>
                <h2 style={{
                  fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.02em",
                  background: "linear-gradient(135deg, var(--green-400), var(--cyan-400))",
                  WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
                  marginBottom: 6,
                }}>Interview Complete!</h2>
                <span className="badge badge-green" style={{ fontSize: "0.8125rem" }}>
                  ✓ {questionNum} question{questionNum !== 1 ? "s" : ""} answered
                </span>
              </div>

              {/* Report display */}
              <div style={{
                background: "var(--theme-input-bg)",
                border: "1px solid var(--theme-border)",
                borderRadius: 12, padding: "1.25rem",
                maxHeight: 340, overflowY: "auto",
                marginBottom: "1.25rem",
              }}>
                <pre style={{
                  whiteSpace: "pre-wrap", fontSize: "0.875rem",
                  color: "var(--theme-text-2)", lineHeight: 1.7, fontFamily: "inherit",
                }}>
                  {report}
                </pre>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                <button onClick={resetInterview} className="btn btn-primary">
                  🔄 New Interview
                </button>
                <button
                  onClick={() => {
                    const blob = new Blob([report], { type: "text/plain" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `interview-report-${new Date().toISOString().split("T")[0]}.txt`;
                    a.click();
                  }}
                  className="btn btn-ghost"
                >
                  📥 Download Report
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
