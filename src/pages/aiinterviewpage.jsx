import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Bot,
  Sliders,
  AlertCircle,
  HelpCircle,
  MessageSquare,
  TrendingUp,
  Brain,
  Mic,
  Copy,
  XCircle,
  SlidersHorizontal,
  Sparkles,
  CheckCircle,
  RefreshCw,
  RotateCcw,
  BarChart2,
  ArrowRight
} from "lucide-react";

const STEPS = { SETUP: 1, ANALYSIS: 2, STRATEGY: 3, INTERVIEW: 4, REPORT: 5 };

export default function AIInterviewPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(STEPS.SETUP);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Setup inputs
  const [repoUrl, setRepoUrl] = useState("");
  const [leetcodeUser, setLeetcodeUser] = useState("");
  const [jdText, setJdText] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [maxTurns, setMaxTurns] = useState(5);

  // Analysis results
  const [repoSession, setRepoSession] = useState(null);
  const [githubReport, setGithubReport] = useState(null);
  const [codingProfile, setCodingProfile] = useState(null);
  const [jobProfile, setJobProfile] = useState(null);
  const [strategy, setStrategy] = useState(null);

  // Interview state
  const [interviewSessionId, setInterviewSessionId] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [history, setHistory] = useState([]);
  const [phase, setPhase] = useState("suggestions");
  const [turnsCompleted, setTurnsCompleted] = useState(0);
  const [finalReport, setFinalReport] = useState(null);
  const [instruction, setInstruction] = useState("");

  const call = (fn) => { setError(""); return fn().catch(e => setError(e.response?.data?.error || e.message || "Request failed")); };

  // ── Step 1: Analyze everything ────────────────────────────────────
  const runAnalysis = async () => {
    if (!repoUrl.trim()) { setError("GitHub URL required"); return; }
    setLoading(true);
    await call(async () => {
      // Repo analysis (required)
      const repoRes = await axios.post("/api/ai-interview/analyze-repo", { repoUrl }, { withCredentials: true });
      setRepoSession(repoRes.data.session_id);
      setGithubReport(repoRes.data.github_report);

      // Coding profile (optional)
      if (leetcodeUser.trim()) {
        const cRes = await axios.post("/api/ai-interview/analyze-coding", { leetcodeUsername: leetcodeUser }, { withCredentials: true });
        setCodingProfile(cRes.data.coding_profile);
      }

      // JD analysis (optional)
      if (jdText.trim()) {
        const jRes = await axios.post("/api/ai-interview/analyze-jd", { jdText }, { withCredentials: true });
        setJobProfile(jRes.data.job_profile);
      }

      setStep(STEPS.ANALYSIS);
    });
    setLoading(false);
  };

  // ── Step 2: Build strategy ────────────────────────────────────────
  const buildStrategy = async () => {
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/build-strategy", {
        repoSessionId: repoSession,
        codingProfile, jobProfile, difficulty, maxTurns,
      }, { withCredentials: true });
      setStrategy(res.data.strategy);
      setStep(STEPS.STRATEGY);
    });
    setLoading(false);
  };

  // ── Step 3: Start interview ───────────────────────────────────────
  const startInterview = async () => {
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/start", {
        repoSessionId: repoSession, maxTurns, difficulty, jobProfile, strategy,
      }, { withCredentials: true });
      setInterviewSessionId(res.data.interview_session_id);
      const generatedSuggestions = res.data.suggestions || [];
      if (!generatedSuggestions.length) {
        setError("AI did not generate interview questions. Try a different repository or lower difficulty.");
        setSuggestions([]);
      } else {
        setSuggestions(generatedSuggestions);
        setPhase("suggestions");
        setStep(STEPS.INTERVIEW);
      }
    });
    setLoading(false);
  };

  const selectQuestion = async (idx) => {
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/answer", { interviewSessionId, action: "select", index: idx, instruction }, { withCredentials: true });
      if (res.data.status === "awaiting_answer") {
        setCurrentQuestion(res.data.question);
        setAnswer(""); setEvaluation(null); setPhase("answering"); setInstruction("");
      } else {
        setError(res.data.error || "Failed to select question. Please try again.");
      }
    });
    setLoading(false);
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return;
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/answer", { interviewSessionId, action: "answer", answer: answer.trim() }, { withCredentials: true });
      if (res.data.evaluation) {
        setEvaluation(res.data.evaluation);
        setTurnsCompleted(res.data.turns_completed || turnsCompleted + 1);
        setHistory(h => [...h, { question: currentQuestion, answer: answer.trim(), evaluation: res.data.evaluation }]);
      }
      if (res.data.status === "next_round") {
        setSuggestions(res.data.suggestions || []);
        setPhase("evaluated");
      } else if (res.data.status === "follow_up") {
        setCurrentQuestion(res.data.follow_up_question);
        setAnswer("");
        setPhase("answering");
      } else if (res.data.status === "completed") {
        setFinalReport(res.data.final_report);
        setPhase("evaluated");
        setTimeout(() => setStep(STEPS.REPORT), 1500);
      } else {
        setError(res.data.error || "AI answer submission failed. Please try again.");
      }
    });
    setLoading(false);
  };

  const applyInstruction = async () => {
    if (!instruction.trim()) return;
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/answer", { interviewSessionId, action: "instruct", instruction }, { withCredentials: true });
      if (res.data.suggestions) { setSuggestions(res.data.suggestions); setInstruction(""); setPhase("suggestions"); }
    });
    setLoading(false);
  };

  const joinLiveRoom = async (asRole = "interviewer") => {
    const roomId = interviewSessionId || Date.now().toString();
    let socketToken = "";

    try {
      const res = await axios.get(`/api/ai-interview/room-token/${roomId}`, { withCredentials: true });
      socketToken = res.data.socketToken || "";
      if (socketToken) localStorage.setItem("socketToken", socketToken);
    } catch (err) {
      console.warn("Could not fetch room token for live room:", err.message || err);
    }

    const params = new URLSearchParams({ name: asRole === "interviewer" ? "Interviewer" : "Candidate" });
    if (asRole === "interviewer") params.set("sessionId", interviewSessionId);
    if (socketToken) params.set("socketToken", socketToken);

    navigate(`/interview/${asRole}/${roomId}?${params.toString()}`);
  };

  // ── Shared styles ─────────────────────────────────────────────────
  const page = {
    minHeight: "100vh",
    background: "var(--theme-bg)",
    backgroundImage: "radial-gradient(ellipse at top left, rgba(139,92,246,0.15) 0%, transparent 65%), url('/ai_interview_bg.png')",
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundAttachment: "fixed",
    backgroundBlendMode: "overlay",
    color: "var(--theme-text)",
    fontFamily: "'Inter', sans-serif",
    padding: "2rem 1rem",
  };

  const container = {
    maxWidth: 980,
    margin: "0 auto",
    display: "grid",
    gap: "1.5rem",
  };

  const card = {
    background: "var(--theme-card)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid var(--theme-border)",
    borderRadius: "var(--radius-xl)",
    padding: "2rem",
    boxShadow: "var(--shadow-lg)",
    transition: "all 0.25s ease",
  };

  const panel = {
    background: "rgba(13, 21, 38, 0.4)",
    border: "1px solid var(--theme-border)",
    borderRadius: "var(--radius-lg)",
    padding: "1.5rem",
  };

  const inp = {
    width: "100%",
    background: "var(--theme-input-bg)",
    border: "1px solid var(--theme-border)",
    borderRadius: "var(--radius-md)",
    padding: "12px 16px",
    color: "var(--theme-text)",
    fontSize: "0.9rem",
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transition: "all var(--transition-fast)",
  };

  const btn = (variant = "primary") => ({
    padding: "12px 20px",
    borderRadius: "var(--radius-md)",
    cursor: "pointer",
    fontWeight: 700,
    fontSize: "0.9rem",
    transition: "all var(--transition-fast)",
    width: "100%",
    marginTop: 12,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    background:
      variant === "secondary"
        ? "rgba(139, 92, 246, 0.15)"
        : variant === "outline"
        ? "transparent"
        : variant.includes(",")
        ? `linear-gradient(135deg,${variant})`
        : "var(--gradient-primary)",
    color: variant === "outline" ? "var(--theme-text)" : "#fff",
    border: variant === "outline" ? "1px solid var(--theme-border)" : "none",
    boxShadow: variant === "outline" || variant === "secondary" ? "none" : "0 2px 12px var(--purple-glow)",
  });

  const sectionTitle = { fontSize: "1.1rem", fontWeight: 800, marginBottom: "0.75rem" };

  const note = { fontSize: "0.82rem", color: "var(--theme-text-muted)", lineHeight: 1.7, marginTop: 8 };

  return (
    <div style={page}>
      <div style={container}>

        <div style={{ display: "grid", gap: "1rem" }}>
          <div style={{ ...card, display: "grid", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <div style={{ 
                width: 56, 
                height: 56, 
                borderRadius: 16, 
                background: "linear-gradient(135deg, var(--purple-500), var(--cyan-500))", 
                padding: "2px",
                display: "flex", 
                alignItems: "center", 
                justifyContent: "center",
                boxShadow: "0 0 15px rgba(139, 92, 246, 0.4)",
                overflow: "hidden"
              }} className="pulse-glow">
                <img 
                  src="/ai_interviewer_avatar.png" 
                  alt="AI Avatar" 
                  style={{ 
                    width: "100%", 
                    height: "100%", 
                    objectFit: "cover", 
                    borderRadius: 14 
                  }} 
                />
              </div>
              <div>
                <h1 style={{ fontWeight: 800, fontSize: "1.85rem", margin: 0, letterSpacing: "-0.03em" }}>AI Interview Co-Pilot</h1>
                <p style={{ color: "var(--theme-text-muted)", margin: "8px 0 0", fontSize: "0.95rem", maxWidth: 760 }}>
                  Practice smarter with AI-generated interview questions, evaluation feedback, and a dedicated interviewer flow.
                </p>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                {[
                  { label: "Setup", active: step >= STEPS.SETUP },
                  { label: "Analysis", active: step >= STEPS.ANALYSIS },
                  { label: "Strategy", active: step >= STEPS.STRATEGY },
                  { label: "Interview", active: step >= STEPS.INTERVIEW },
                  { label: "Report", active: step >= STEPS.REPORT },
                ].map(item => (
                  <span key={item.label} style={{ padding: "6px 12px", borderRadius: 999, background: item.active ? "rgba(139,92,246,0.15)" : "rgba(148,163,184,0.08)", color: item.active ? "var(--purple-300)" : "var(--theme-text-muted)", fontSize: "0.82rem", fontWeight: 700, border: item.active ? "1px solid rgba(139,92,246,0.3)" : "1px solid transparent" }}>
                    {item.label}
                  </span>
                ))}
              </div>
              <div style={{ fontSize: "0.85rem", color: "var(--theme-text-muted)" }}>
                Role: <strong style={{ color: "var(--theme-text)" }}>Interviewer + Candidate</strong>
              </div>
            </div>
          </div>

          {error && (
            <div style={{ background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.3)", borderRadius: 14, padding: "14px 16px", color: "var(--red-400)", fontSize: "0.95rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} /> {error}
              </span>
              <button onClick={() => setError("")} style={{ background: "none", border: "none", color: "var(--red-400)", cursor: "pointer", fontSize: "0.95rem", fontWeight: 600 }}>Dismiss</button>
            </div>
          )}
        </div>

        {/* ── STEP 1: Setup ── */}
        {step === STEPS.SETUP && (
          <div style={card}>
            <h2 style={{ fontWeight: 800, marginBottom: "1.5rem", fontSize: "1.25rem", display: "flex", alignItems: "center", gap: 8 }}>
              <SlidersHorizontal size={20} style={{ color: "var(--purple-400)" }} /> Setup Interview
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>GitHub Repository URL *</label>
                <input style={{ ...inp, marginTop: 6 }} value={repoUrl} onChange={e => setRepoUrl(e.target.value)} placeholder="https://github.com/username/repo" />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>LeetCode Username (optional)</label>
                  <input style={{ ...inp, marginTop: 6 }} value={leetcodeUser} onChange={e => setLeetcodeUser(e.target.value)} placeholder="your_leetcode_id" />
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>Difficulty</label>
                  <select value={difficulty} onChange={e => setDifficulty(e.target.value)} style={{ ...inp, marginTop: 6 }}>
                    <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                  </select>
                </div>
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>Job Description (optional — for targeted questions)</label>
                <textarea rows={3} value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste the job description here…" style={{ ...inp, marginTop: 6, resize: "vertical" }} />
              </div>
              <button onClick={runAnalysis} disabled={loading} style={btn()}>
                {loading ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" /> Analyzing… (30-60s)
                  </>
                ) : (
                  <>
                    <Sparkles size={16} /> Analyze & Continue
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 2: Analysis results ── */}
        {step === STEPS.ANALYSIS && githubReport && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={card}>
              <h2 style={{ fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
                <BarChart2 size={22} style={{ color: "var(--purple-400)" }} /> Analysis Complete
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
                {[
                  { label: "Tech Stack", value: githubReport.tech_stack?.slice(0, 5).join(", ") || "—" },
                  { label: "Architecture", value: githubReport.architecture_style || "—" },
                  { label: "Complexity", value: githubReport.complexity_level || "—" },
                  { label: "Skill Level", value: githubReport.estimated_skill_level || "—" },
                ].map(({ label, value }) => (
                  <div key={label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--theme-border)", borderRadius: 10, padding: "12px" }}>
                    <p style={{ fontSize: "0.7rem", color: "var(--theme-text-muted)", fontWeight: 600, marginBottom: 4 }}>{label}</p>
                    <p style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--purple-300)" }}>{value}</p>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: "0.875rem", color: "var(--theme-text-muted)", lineHeight: 1.6 }}>{githubReport.summary}</p>
            </div>
            {codingProfile && (
              <div style={{ ...card, padding: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: "0.8rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>DSA Level: </span>
                <span style={{ fontSize: "0.875rem", color: "var(--green-400)", fontWeight: 700 }}>{codingProfile.dsa_level}</span>
                <span style={{ fontSize: "0.8rem", color: "var(--theme-text-muted)", marginLeft: 16 }}>Problems: {codingProfile.problem_count}</span>
              </div>
            )}
            <button onClick={buildStrategy} disabled={loading} style={btn("#10b981,#06b6d4")}>
              {loading ? (
                <>
                  <RefreshCw size={16} className="spin" /> Building Strategy…
                </>
              ) : (
                <>
                  <Brain size={16} /> Build Interview Strategy
                </>
              )}
            </button>
          </div>
        )}

        {/* ── STEP 3: Strategy ── */}
        {step === STEPS.STRATEGY && strategy && (
          <div style={card}>
            <h2 style={{ fontWeight: 800, marginBottom: "1rem", display: "flex", alignItems: "center", gap: 8 }}>
              <TrendingUp size={22} style={{ color: "var(--cyan-400)" }} /> Interview Strategy
            </h2>
            <p style={{ color: "var(--theme-text-muted)", fontSize: "0.875rem", lineHeight: 1.6, marginBottom: "1rem" }}>{strategy.strategy_summary}</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: "1rem" }}>
              {strategy.technical_topics?.slice(0, 6).map((t, i) => (
                <span key={i} style={{ fontSize: "0.72rem", padding: "4px 10px", background: "rgba(139,92,246,0.15)", color: "var(--purple-300)", borderRadius: 20, border: "1px solid rgba(139,92,246,0.3)" }}>{t}</span>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: "1.25rem" }}>
              <div>
                <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>Rounds</label>
                <select value={maxTurns} onChange={e => setMaxTurns(Number(e.target.value))} style={{ ...inp, marginTop: 4 }}>
                  {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} rounds</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600 }}>Difficulty</label>
                <select value={difficulty} onChange={e => setDifficulty(e.target.value)} style={{ ...inp, marginTop: 4 }}>
                  <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                </select>
              </div>
            </div>
            <button onClick={startInterview} disabled={loading} style={btn()}>
              {loading ? (
                <>
                  <RefreshCw size={16} className="spin" /> Starting…
                </>
              ) : (
                <>
                  <Bot size={16} /> Start AI Interview
                </>
              )}
            </button>
          </div>
        )}

        {/* ── STEP 4: Live Interview ── */}
        {step === STEPS.INTERVIEW && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {/* Controls */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <h2 style={{ fontWeight: 800, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                <Mic size={22} style={{ color: "var(--purple-400)" }} className="animate-pulse" /> Interview — Round {turnsCompleted + 1}/{maxTurns}
              </h2>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button onClick={() => joinLiveRoom("interviewer")} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.3)", borderRadius: 8, color: "var(--purple-300)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
                  <Mic size={14} /> Join as Interviewer
                </button>
                <button onClick={() => {
                  const rId = interviewSessionId || Date.now().toString();
                  navigator.clipboard.writeText(`${window.location.origin}/interview/candidate/${rId}?name=Candidate`);
                  alert("Candidate link copied!");
                }} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "rgba(6,182,212,0.15)", border: "1px solid rgba(6,182,212,0.3)", borderRadius: 8, color: "var(--cyan-300)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
                  <Copy size={14} /> Copy Candidate Link
                </button>
                <button onClick={() => setStep(STEPS.REPORT)} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)", borderRadius: 8, color: "var(--red-400)", cursor: "pointer", fontSize: "0.8rem", fontWeight: 600 }}>
                  <XCircle size={14} /> End
                </button>
              </div>
            </div>

            {/* Interviewer instruction */}
            <div style={{ ...card, padding: "1.25rem" }}>
              <p style={{ fontSize: "0.72rem", color: "var(--theme-text-muted)", fontWeight: 600, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                <Sliders size={12} style={{ color: "var(--purple-400)" }} /> AI INSTRUCTION
              </p>
              <div style={{ display: "flex", gap: 6 }}>
                <input value={instruction} onChange={e => setInstruction(e.target.value)} placeholder="e.g. Focus on system design, ask easier…" style={{ ...inp, marginTop: 0 }} />
                <button onClick={applyInstruction} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "0 16px", background: "var(--gradient-primary)", border: "none", borderRadius: 10, color: "#fff", cursor: "pointer", fontWeight: 600, whiteSpace: "nowrap" }}>
                  {loading ? <RefreshCw size={14} className="spin" /> : <Sparkles size={14} />} Apply
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                {["Focus on backend", "Ask easier", "System design", "Test React", "Ask about caching"].map(q => (
                  <button key={q} onClick={() => setInstruction(q)} style={{ padding: "4px 12px", fontSize: "0.75rem", background: "var(--theme-input-bg)", border: "1px solid var(--theme-border)", borderRadius: 20, color: "var(--theme-text-muted)", cursor: "pointer", transition: "all 0.2s" }} onMouseEnter={e => {e.currentTarget.style.color = "var(--theme-text)"; e.currentTarget.style.borderColor = "var(--theme-border-hover)";}} onMouseLeave={e => {e.currentTarget.style.color = "var(--theme-text-muted)"; e.currentTarget.style.borderColor = "var(--theme-border)";}}>{q}</button>
                ))}
              </div>
            </div>

            {/* Question suggestions */}
            {phase === "suggestions" && (
              <div style={card}>
                <p style={{ fontSize: "0.78rem", color: "var(--theme-text-muted)", fontWeight: 600, marginBottom: "1rem", display: "flex", alignItems: "center", gap: 6 }}>
                  <HelpCircle size={14} style={{ color: "var(--purple-400)" }} /> SELECT A QUESTION
                </p>
                {suggestions.map((s, i) => (
                  <button key={i} onClick={() => selectQuestion(i)} disabled={loading} style={{
                    width: "100%", textAlign: "left", background: "rgba(139,92,246,0.06)",
                    border: "1px solid rgba(139,92,246,0.15)", borderRadius: 12, padding: "14px 16px",
                    marginBottom: 10, cursor: "pointer", color: "var(--theme-text)", fontSize: "0.875rem", lineHeight: 1.5,
                    transition: "all 0.2s"
                  }} onMouseEnter={e => {e.currentTarget.style.borderColor = "var(--purple-400)"; e.currentTarget.style.background = "rgba(139,92,246,0.1)";}} onMouseLeave={e => {e.currentTarget.style.borderColor = "rgba(139,92,246,0.15)"; e.currentTarget.style.background = "rgba(139,92,246,0.06)";}}>
                    <span style={{ color: "var(--purple-300)", fontWeight: 600 }}>#{i + 1}</span> {s.question}
                    <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                      {s.focus_concepts?.slice(0, 3).map((c, j) => <span key={j} style={{ fontSize: "0.65rem", background: "rgba(139,92,246,0.18)", color: "var(--purple-300)", padding: "2px 8px", borderRadius: 20, border: "1px solid rgba(139,92,246,0.2)" }}>{c}</span>)}
                      <span style={{ fontSize: "0.65rem", background: "rgba(6,182,212,0.15)", color: "var(--cyan-300)", padding: "2px 8px", borderRadius: 20, border: "1px solid rgba(6,182,212,0.2)" }}>{s.difficulty}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Answering */}
            {phase === "answering" && (
              <div style={card}>
                <div style={{ background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)", borderRadius: 10, padding: "14px", marginBottom: "1rem" }}>
                  <p style={{ fontSize: "0.72rem", color: "var(--purple-300)", fontWeight: 600, marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                    <MessageSquare size={12} /> QUESTION
                  </p>
                  <p style={{ fontSize: "0.95rem", lineHeight: 1.6 }}>{currentQuestion}</p>
                </div>
                <textarea rows={7} value={answer} onChange={e => setAnswer(e.target.value)} placeholder="Type your answer here…" style={{ ...inp, resize: "none" }} />
                <button onClick={submitAnswer} disabled={loading || !answer.trim()} style={btn()}>
                  {loading ? (
                    <>
                      <RefreshCw size={16} className="spin" /> Evaluating…
                    </>
                  ) : (
                    <>
                      <CheckCircle size={16} /> Submit Answer
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Evaluation */}
            {phase === "evaluated" && evaluation && (
              <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                  <h3 style={{ fontWeight: 700, margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                    <CheckCircle size={20} style={{ color: "var(--green-400)" }} /> Evaluation
                  </h3>
                  <span style={{ fontSize: "2rem", fontWeight: 800, color: evaluation.score >= 7 ? "var(--green-400)" : evaluation.score >= 4 ? "var(--yellow-400)" : "var(--red-400)" }}>{evaluation.score}/10</span>
                </div>
                {evaluation.strengths?.length > 0 && <div style={{ marginBottom: 12 }}><p style={{ fontSize: "0.75rem", color: "var(--green-400)", fontWeight: 600, marginBottom: 4 }}>Strengths</p>{evaluation.strengths.map((s, i) => <p key={i} style={{ fontSize: "0.85rem", color: "var(--theme-text-muted)" }}>• {s}</p>)}</div>}
                {evaluation.weaknesses?.length > 0 && <div style={{ marginBottom: 12 }}><p style={{ fontSize: "0.75rem", color: "var(--red-400)", fontWeight: 600, marginBottom: 4 }}>Gaps</p>{evaluation.weaknesses.map((w, i) => <p key={i} style={{ fontSize: "0.85rem", color: "var(--theme-text-muted)" }}>• {w}</p>)}</div>}
                <button onClick={() => { setEvaluation(null); setAnswer(""); setCurrentQuestion(""); setPhase("suggestions"); }} style={btn()}>
                  Next Round <ArrowRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── STEP 5: Report ── */}
        {step === STEPS.REPORT && (
          <div style={card}>
            <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
              <div style={{ display: "inline-flex", color: "var(--green-400)", marginBottom: 12 }}>
                <CheckCircle size={48} className="pulse-glow" style={{ borderRadius: "50%" }} />
              </div>
              <h2 style={{ fontWeight: 800, marginTop: 8 }}>Interview Complete</h2>
              <p style={{ color: "var(--theme-text-muted)" }}>{history.length} rounds · Avg score: {history.length ? (history.reduce((s, h) => s + (h.evaluation?.score || 0), 0) / history.length).toFixed(1) : 0}/10</p>
            </div>
            {finalReport && (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  {[
                    { label: "Overall Score", value: `${finalReport.overall_score?.toFixed(1)}/10`, color: "var(--purple-300)" },
                    { label: "Hiring Recommendation", value: finalReport.hiring_recommendation, color: finalReport.hiring_recommendation?.includes("Yes") ? "var(--green-400)" : "var(--yellow-400)" },
                    { label: "Performance Level", value: finalReport.performance_level, color: "var(--cyan-300)" },
                    { label: "Total Rounds", value: finalReport.total_rounds, color: "var(--theme-text-muted)" },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--theme-border)", borderRadius: 10, padding: "14px" }}>
                      <p style={{ fontSize: "0.7rem", color: "var(--theme-text-muted)", fontWeight: 600, marginBottom: 6 }}>{label}</p>
                      <p style={{ fontSize: "1rem", fontWeight: 700, color }}>{value}</p>
                    </div>
                  ))}
                </div>
                {finalReport.executive_summary && <p style={{ fontSize: "0.875rem", color: "var(--theme-text-muted)", lineHeight: 1.7, background: "rgba(255,255,255,0.02)", border: "1px solid var(--theme-border)", borderRadius: 10, padding: "12px" }}>{finalReport.executive_summary}</p>}
                {finalReport.hiring_reasoning && <p style={{ fontSize: "0.8rem", color: "var(--theme-text-muted)", padding: "0 4px" }}><strong style={{ color: "var(--purple-300)" }}>Reasoning:</strong> {finalReport.hiring_reasoning}</p>}
              </div>
            )}
            <button onClick={() => { setStep(STEPS.SETUP); setHistory([]); setTurnsCompleted(0); setFinalReport(null); }} style={btn()}>
              <RotateCcw size={16} /> Start New Interview
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
