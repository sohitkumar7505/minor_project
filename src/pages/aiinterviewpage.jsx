import React, { useState, useRef, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  Bot, Sliders, AlertCircle, HelpCircle, MessageSquare, TrendingUp,
  Brain, Mic, Copy, XCircle, SlidersHorizontal, Sparkles, CheckCircle,
  RefreshCw, RotateCcw, BarChart2, ArrowRight, VideoOff, Play, Lightbulb, Smile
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
  const [interviewerNotes, setInterviewerNotes] = useState(""); // optional interviewer input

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

  const [activeTab, setActiveTab] = useState("code");
  const [videoOn, setVideoOn] = useState(true);
  const [candidateToken, setCandidateToken] = useState("");

  // Live interview chat state (must be top-level — Rules of Hooks)
  const [chatLog, setChatLog] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const chatEndRef = useRef(null);
  const pollRef = useRef(null);

  // Candidate monitor state (right panel)
  const [candidateStatus, setCandidateStatus] = useState("waiting"); // waiting|question_sent|evaluating
  const [candidateAnswer, setCandidateAnswer] = useState("");
  const [liveEvaluation, setLiveEvaluation] = useState(null);
  const [liveHistory, setLiveHistory] = useState([]);
  const [sendingQuestion, setSendingQuestion] = useState(false);
  const [sentQuestion, setSentQuestion] = useState("");
  const [linkCopied, setLinkCopied] = useState(false);

  // Auto-scroll chat to bottom whenever chat log or phase changes
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatLog, phase, currentQuestion, evaluation]);

  const call = (fn) => { 
    setError(""); 
    return fn().catch(e => {
      if (e.response?.status === 401) {
        navigate("/login?expired=1");
        return;
      }
      setError(e.response?.data?.error || e.message || "Request failed");
    }); 
  };

  const runAnalysis = async () => {
    if (!repoUrl.trim()) { setError("GitHub URL required"); return; }
    setLoading(true);
    await call(async () => {
      const repoRes = await axios.post("/api/ai-interview/analyze-repo", { repoUrl }, { withCredentials: true });
      setRepoSession(repoRes.data.session_id);
      setGithubReport(repoRes.data.github_report);

      if (leetcodeUser.trim()) {
        const cRes = await axios.post("/api/ai-interview/analyze-coding", { leetcodeUsername: leetcodeUser }, { withCredentials: true });
        setCodingProfile(cRes.data.coding_profile);
      }
      if (jdText.trim()) {
        const jRes = await axios.post("/api/ai-interview/analyze-jd", { jdText }, { withCredentials: true });
        setJobProfile(jRes.data.job_profile);
      }
      setStep(STEPS.ANALYSIS);
    });
    setLoading(false);
  };

  const buildStrategy = async () => {
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/build-strategy", {
        repoSessionId: repoSession, codingProfile, jobProfile, difficulty, maxTurns,
        interviewerNotes: interviewerNotes.trim() || undefined,
      }, { withCredentials: true });
      setStrategy(res.data.strategy);
      setStep(STEPS.STRATEGY);
    });
    setLoading(false);
  };

  const startInterview = async () => {
    setLoading(true);
    await call(async () => {
      const res = await axios.post("/api/ai-interview/start", {
        repoSessionId: repoSession, maxTurns, difficulty, jobProfile, strategy,
      }, { withCredentials: true });
      setInterviewSessionId(res.data.interview_session_id);
      setCandidateToken(res.data.candidate_token || "");
      const generatedSuggestions = res.data.suggestions || [];
      if (!generatedSuggestions.length) {
        setError("AI did not generate interview questions. Try a different repository.");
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
        setError(res.data.error || "Failed to select question.");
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
        setAnswer(""); setPhase("answering");
      } else if (res.data.status === "completed") {
        setFinalReport(res.data.final_report);
        setPhase("evaluated");
        setTimeout(() => setStep(STEPS.REPORT), 1500);
      } else {
        setError(res.data.error || "Submission failed.");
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

  const endInterview = async () => {
    setLoading(true);
    try {
      const res = await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "end",
      }, { withCredentials: true });
      if (res.data.final_report) setFinalReport(res.data.final_report);
      // Also store history from live session
      if (liveHistory.length) setHistory(liveHistory);
    } catch (e) {
      // Even if backend call fails, still show report with what we have
      if (liveHistory.length) { setHistory(liveHistory); setFinalReport(null); }
    }
    setStep(STEPS.REPORT);
    setLoading(false);
  };


  // Fallback helpers for report (in case LangGraph didn't return final_report)
  const computeAvgScore = (hist) => {
    const scores = (hist || []).map(h => h.evaluation?.score).filter(s => s != null);
    if (!scores.length) return "N/A";
    return `${(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1)}/10`;
  };
  const getScoreColor = (score) => {
    if (score == null) return "#818cf8";
    return score >= 7 ? "#34d399" : score >= 4 ? "#fbbf24" : "#f87171";
  };
  const autoHireDecision = (score, hist) => {
    const s = score ?? ((hist || []).map(h => h.evaluation?.score).filter(Boolean).reduce((a,b,_,arr) => a + b/arr.length, 0));
    return s >= 6.5 ? "Yes ✓" : s >= 4 ? "Maybe" : "No";
  };
  const autoLevel = (score) => {
    if (score == null) return "Evaluated";
    return score >= 8 ? "Senior" : score >= 6 ? "Mid-Level" : score >= 4 ? "Junior" : "Needs Work";
  };

  // ── Polling: track candidate status (top-level — Rules of Hooks) ────────────────

  useEffect(() => {
    if (!candidateToken || step !== STEPS.INTERVIEW) return;
    const poll = async () => {
      try {
        const res = await axios.get(`/api/ai-interview/live/${candidateToken}/status`, { withCredentials: true });
        const { status, candidate_answer, evaluation: ev, suggestions: newSuggs, turns_completed, history } = res.data;
        setCandidateStatus(status);
        if (candidate_answer) setCandidateAnswer(candidate_answer);
        if (ev && ev.score) setLiveEvaluation(ev);
        if (history?.length) setLiveHistory(history);
        if (status === "waiting" && newSuggs?.length) setSuggestions(newSuggs);
        if (turns_completed !== undefined) setTurnsCompleted(turns_completed);
      } catch {}
    };
    pollRef.current = setInterval(poll, 2500);
    poll();
    return () => clearInterval(pollRef.current);
  }, [candidateToken, step]);

  const sendQuestionToCandidate = async (question, idx) => {
    setSendingQuestion(true);
    try {
      await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "select", index: idx, instruction,
      }, { withCredentials: true });
      await axios.post("/api/ai-interview/live/send-question", {
        candidateToken, question, questionIndex: turnsCompleted,
      }, { withCredentials: true });
      setSentQuestion(question);
      setCurrentQuestion(question);
      setCandidateAnswer("");
      setLiveEvaluation(null);
      setCandidateStatus("question_sent");
      setInstruction("");
    } catch (e) {
      setError(e.response?.data?.error || "Failed to send question.");
    }
    setSendingQuestion(false);
  };

  const handleInstruct = async () => {
    if (!instruction.trim()) return;
    setLoading(true);
    try {
      const res = await axios.post("/api/ai-interview/answer", {
        interviewSessionId, action: "instruct", instruction
      }, { withCredentials: true });
      if (res.data.suggestions) { setSuggestions(res.data.suggestions); setInstruction(""); }
    } catch (e) { setError(e.response?.data?.error || e.message); }
    setLoading(false);
  };

  const copyLink = () => {
    const link = `${window.location.origin}/live/${candidateToken}`;
    navigator.clipboard.writeText(link).then(() => { setLinkCopied(true); setTimeout(() => setLinkCopied(false), 2500); });
  };

  const statusColor = { waiting: "#f59e0b", question_sent: "#3b82f6", evaluating: "#8b5cf6" };
  const statusLabel = { waiting: "Waiting for answer", question_sent: "Question displayed", evaluating: "Evaluating..." };

  // UI for Setup, Analysis, Strategy, Report
  if (step !== STEPS.INTERVIEW) {
    return (
      <div className="min-h-screen bg-slate-50 p-6 md:p-12 font-sans text-slate-900">
        <div className="max-w-4xl mx-auto space-y-6">
          
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg text-white">
                <Bot size={28} />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">AI Interview Co-Pilot</h1>
                <p className="text-slate-500 text-sm mt-1">Practice smarter with AI-generated questions and real-time evaluation.</p>
              </div>
            </div>
            
            <div className="flex flex-wrap gap-2 items-center">
              {[
                { label: "Setup", s: STEPS.SETUP },
                { label: "Analysis", s: STEPS.ANALYSIS },
                { label: "Strategy", s: STEPS.STRATEGY },
                { label: "Interview", s: STEPS.INTERVIEW },
                { label: "Report", s: STEPS.REPORT },
              ].map(item => (
                <span key={item.label} className={`px-3 py-1 rounded-full text-xs font-bold border ${step >= item.s ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-50 text-slate-400 border-transparent'}`}>
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-center justify-between text-sm">
              <div className="flex items-center gap-2"><AlertCircle size={16} /> <span className="font-semibold">{error}</span></div>
              <button onClick={() => setError("")} className="font-bold hover:underline">Dismiss</button>
            </div>
          )}

          {step === STEPS.SETUP && (
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 space-y-6 animate-in fade-in">
              <h2 className="text-xl font-bold flex items-center gap-2"><SlidersHorizontal className="text-indigo-600" /> Setup Interview</h2>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">GitHub Repository URL *</label>
                <input value={repoUrl} onChange={e => setRepoUrl(e.target.value)} placeholder="https://github.com/username/repo" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">LeetCode Username</label>
                  <input value={leetcodeUser} onChange={e => setLeetcodeUser(e.target.value)} placeholder="your_id" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Difficulty</label>
                  <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all">
                    <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Job Description</label>
                <textarea rows={3} value={jdText} onChange={e => setJdText(e.target.value)} placeholder="Paste JD..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-y" />
              </div>
              
              <button onClick={runAnalysis} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition-all">
                {loading ? <><RefreshCw size={18} className="animate-spin" /> Analyzing (30-60s)...</> : <><Sparkles size={18} /> Analyze & Continue</>}
              </button>
            </div>
          )}

          {step === STEPS.ANALYSIS && (
            <div className="space-y-5 animate-in fade-in">

              {/* ── GitHub Repo Report ─────────────────────────────────────── */}
              {githubReport && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 flex items-center justify-center">
                      <BarChart2 className="w-5 h-5 text-indigo-600" />
                    </div>
                    <div>
                      <h2 className="font-bold text-slate-900">GitHub Repository Analysis</h2>
                      <p className="text-xs text-slate-500 mt-0.5">AI-powered deep scan of your codebase</p>
                    </div>
                    <span className="ml-auto px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold">✓ Complete</span>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Stats grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "Architecture", value: githubReport.architecture_style || "—", icon: "🏗️" },
                        { label: "Complexity", value: githubReport.complexity_level || "—", icon: "⚡" },
                        { label: "Skill Level", value: githubReport.estimated_skill_level || "—", icon: "🎯" },
                        { label: "Files Scanned", value: githubReport.file_count || githubReport.fileCount || "—", icon: "📁" },
                      ].map(({ label, value, icon }) => (
                        <div key={label} className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-center">
                          <div className="text-xl mb-1">{icon}</div>
                          <p className="text-xs text-indigo-500 font-bold uppercase tracking-wider mb-1">{label}</p>
                          <p className="font-bold text-indigo-800 text-sm">{value}</p>
                        </div>
                      ))}
                    </div>

                    {/* Tech Stack */}
                    {githubReport.tech_stack?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tech Stack</p>
                        <div className="flex flex-wrap gap-2">
                          {githubReport.tech_stack.map((t, i) => (
                            <span key={i} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-sm font-semibold">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Key Modules / Notable Patterns */}
                    {(githubReport.key_modules || githubReport.notable_patterns)?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Key Modules & Patterns</p>
                        <ul className="space-y-1.5">
                          {[...(githubReport.key_modules || []), ...(githubReport.notable_patterns || [])].slice(0, 6).map((f, i) => (
                            <li key={i} className="flex gap-2 text-sm text-slate-700"><span className="text-indigo-400 shrink-0">▸</span>{f}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Strengths & Weaknesses — correct field names: strong_points / weak_points */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {githubReport.strong_points?.length > 0 && (
                        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                          <p className="text-xs font-bold text-green-700 uppercase tracking-wider mb-2">💪 Strengths</p>
                          <ul className="space-y-1">
                            {githubReport.strong_points.slice(0, 4).map((s, i) => <li key={i} className="text-sm text-green-800 flex gap-2"><span>✓</span>{s}</li>)}
                          </ul>
                        </div>
                      )}
                      {githubReport.weak_points?.length > 0 && (
                        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                          <p className="text-xs font-bold text-red-700 uppercase tracking-wider mb-2">⚠️ Areas to Improve</p>
                          <ul className="space-y-1">
                            {githubReport.weak_points.slice(0, 4).map((w, i) => <li key={i} className="text-sm text-red-800 flex gap-2"><span>•</span>{w}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>

                    {/* Summary */}
                    {githubReport.summary && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">AI Summary</p>
                        <p className="text-sm text-slate-700 leading-relaxed">{githubReport.summary}</p>
                      </div>
                    )}

                    {/* Interview Topics from this repo — correct field: interview_topics */}
                    {githubReport.interview_topics?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Expected Interview Topics</p>
                        <div className="flex flex-wrap gap-2">
                          {githubReport.interview_topics.map((t, i) => (
                            <span key={i} className="px-2.5 py-1 bg-yellow-50 text-yellow-800 border border-yellow-100 rounded-lg text-xs font-semibold">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── LeetCode Profile ───────────────────────────────────────── */}
              {codingProfile && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50">
                    <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center text-lg">🧩</div>
                    <div>
                      <h2 className="font-bold text-slate-900">LeetCode / Coding Profile</h2>
                      <p className="text-xs text-slate-500 mt-0.5">DSA & problem-solving assessment</p>
                    </div>
                    <span className="ml-auto px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold">✓ Complete</span>
                  </div>

                  <div className="p-6 space-y-5">
                    {/* Stats — LeetCode stats nested under leetcode_stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(() => {
                        const lc = codingProfile.leetcode_stats || {};
                        const total = lc.total_solved ?? codingProfile.problem_count ?? 0;
                        const ranking = lc.ranking || 0;
                        return [
                          { label: "Total Solved", value: total || "—", icon: "✅" },
                          { label: "Easy / Med / Hard", value: `${lc.easy_solved ?? 0} / ${lc.medium_solved ?? 0} / ${lc.hard_solved ?? 0}`, icon: "🧩" },
                          { label: "DSA Level", value: codingProfile.dsa_level || "—", icon: "📊" },
                          { label: "Ranking", value: ranking ? `#${Number(ranking).toLocaleString()}` : "—", icon: "🏆" },
                        ].map(({ label, value, icon }) => (
                          <div key={label} className="bg-orange-50 border border-orange-100 rounded-xl p-4 text-center">
                            <div className="text-xl mb-1">{icon}</div>
                            <p className="text-xs text-orange-600 font-bold uppercase tracking-wider mb-1">{label}</p>
                            <p className="font-bold text-orange-900 text-sm">{String(value)}</p>
                          </div>
                        ));
                      })()}
                    </div>

                    {/* Difficulty breakdown — from leetcode_stats */}
                    {(() => {
                      const lc = codingProfile.leetcode_stats || {};
                      if (!lc.easy_solved && !lc.medium_solved && !lc.hard_solved) return null;
                      return (
                        <div>
                          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Difficulty Breakdown</p>
                          <div className="flex gap-3">
                            {[
                              { label: "Easy", val: lc.easy_solved || 0, color: "bg-green-500" },
                              { label: "Medium", val: lc.medium_solved || 0, color: "bg-yellow-500" },
                              { label: "Hard", val: lc.hard_solved || 0, color: "bg-red-500" },
                            ].map(({ label, val, color }) => {
                              const total = (lc.easy_solved || 0) + (lc.medium_solved || 0) + (lc.hard_solved || 0);
                              return (
                                <div key={label} className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-3">
                                  <div className="flex justify-between items-center mb-1.5">
                                    <span className="text-xs font-bold text-slate-600">{label}</span>
                                    <span className="text-xs font-black text-slate-800">{val}</span>
                                  </div>
                                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                                    <div className={`h-full ${color} rounded-full`} style={{ width: total ? `${Math.min(100,(val/total)*100)}%` : "0%" }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Strong topics */}
                    {codingProfile.strong_topics?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Strong Topics</p>
                        <div className="flex flex-wrap gap-2">
                          {codingProfile.strong_topics.map((t, i) => (
                            <span key={i} className="px-2.5 py-1 bg-green-50 text-green-800 border border-green-100 rounded-lg text-xs font-semibold">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Weak topics */}
                    {codingProfile.weak_topics?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Topics to Practice</p>
                        <div className="flex flex-wrap gap-2">
                          {codingProfile.weak_topics.map((t, i) => (
                            <span key={i} className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-100 rounded-lg text-xs font-semibold">{t}</span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Summary */}
                    {codingProfile.summary && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">AI Assessment</p>
                        <p className="text-sm text-slate-700 leading-relaxed">{codingProfile.summary}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── JD Profile ────────────────────────────────────────────── */}
              {jobProfile && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50">
                    <div className="w-9 h-9 rounded-xl bg-cyan-100 flex items-center justify-center text-lg">📋</div>
                    <div>
                      <h2 className="font-bold text-slate-900">Job Description Analysis</h2>
                      <p className="text-xs text-slate-500 mt-0.5">Key requirements extracted from JD</p>
                    </div>
                    <span className="ml-auto px-3 py-1 bg-green-50 text-green-700 border border-green-200 rounded-full text-xs font-bold">✓ Complete</span>
                  </div>
                  <div className="p-6 space-y-4">
                    {jobProfile.required_skills?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Required Skills</p>
                        <div className="flex flex-wrap gap-2">
                          {jobProfile.required_skills.map((s, i) => <span key={i} className="px-2.5 py-1 bg-cyan-50 text-cyan-800 border border-cyan-100 rounded-lg text-xs font-semibold">{s}</span>)}
                        </div>
                      </div>
                    )}
                    {jobProfile.nice_to_have?.length > 0 && (
                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Good to Have</p>
                        <div className="flex flex-wrap gap-2">
                          {jobProfile.nice_to_have.map((s, i) => <span key={i} className="px-2.5 py-1 bg-slate-50 text-slate-600 border border-slate-200 rounded-lg text-xs font-semibold">{s}</span>)}
                        </div>
                      </div>
                    )}
                    {jobProfile.summary && (
                      <p className="text-sm text-slate-600 bg-slate-50 border border-slate-100 p-4 rounded-xl leading-relaxed">{jobProfile.summary}</p>
                    )}
                  </div>
                </div>
              )}


              {/* ── Interviewer Notes (optional) ───────────────────────── */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-100 bg-slate-50">
                  <div className="w-9 h-9 rounded-xl bg-violet-100 flex items-center justify-center text-lg">📝</div>
                  <div>
                    <h2 className="font-bold text-slate-900">Interviewer Focus Notes</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Guide the AI on what to prioritize in the strategy</p>
                  </div>
                  <span className="ml-auto px-2.5 py-1 bg-slate-100 text-slate-500 border border-slate-200 rounded-full text-xs font-semibold">Optional</span>
                </div>
                <div className="p-5">
                  <textarea
                    value={interviewerNotes}
                    onChange={e => setInterviewerNotes(e.target.value)}
                    placeholder={`Examples:\n• "Focus on system design and scalability questions"
• "Candidate is weak in databases, probe deeper there"
• "Skip frontend questions, we need a backend engineer"
• "Ask about real-world experience with CI/CD pipelines"`}
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 focus:border-violet-400 rounded-xl px-4 py-3 text-sm text-slate-700 focus:outline-none resize-none transition-colors placeholder:text-slate-400"
                  />
                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-slate-400">Leave blank to let AI decide the strategy automatically</p>
                    {interviewerNotes && (
                      <button onClick={() => setInterviewerNotes("")} className="text-xs text-slate-400 hover:text-slate-600 transition-colors">
                        Clear ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <button onClick={buildStrategy} disabled={loading} className="w-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-700 hover:to-indigo-700 text-white font-bold rounded-xl py-4 flex items-center justify-center gap-2 shadow-lg transition-all text-base">
                {loading ? <><RefreshCw size={18} className="animate-spin" /> Building Strategy...</> : <><Brain size={18} /> Build Interview Strategy →</>}
              </button>
            </div>
          )}


          {step === STEPS.STRATEGY && strategy && (
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 space-y-6 animate-in fade-in">
              <h2 className="text-xl font-bold flex items-center gap-2"><TrendingUp className="text-cyan-600" /> Interview Strategy</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{strategy.strategy_summary}</p>
              <div className="flex flex-wrap gap-2">
                {strategy.technical_topics?.slice(0, 6).map((t, i) => (
                  <span key={i} className="px-3 py-1 bg-cyan-50 text-cyan-700 border border-cyan-100 rounded-full text-xs font-bold">{t}</span>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-6 pt-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Total Rounds</label>
                  <select value={maxTurns} onChange={e => setMaxTurns(Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none">
                    {[3, 5, 7, 10].map(n => <option key={n} value={n}>{n} rounds</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Difficulty</label>
                  <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 outline-none">
                    <option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
                  </select>
                </div>
              </div>
              <button onClick={startInterview} disabled={loading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3.5 flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 transition-all mt-4">
                {loading ? <><RefreshCw size={18} className="animate-spin" /> Starting...</> : <><Bot size={18} /> Start AI Interview</>}
              </button>
            </div>
          )}

          {step === STEPS.REPORT && (
            <div style={{ fontFamily: "'Inter', sans-serif" }}>
              {/* Hero */}
              <div style={{ background: "linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)", borderRadius: 20, padding: "2rem", marginBottom: "1.5rem", color: "#fff", position: "relative", overflow: "hidden" }}>
                <div style={{ position: "absolute", top: -40, right: -40, width: 180, height: 180, background: "rgba(99,102,241,0.15)", borderRadius: "50%" }} />
                <div style={{ position: "relative" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1.25rem" }}>
                    <div style={{ width: 52, height: 52, background: "linear-gradient(135deg, #6366f1, #8b5cf6)", borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem" }}>📋</div>
                    <div>
                      <h2 style={{ margin: 0, fontSize: "1.4rem", fontWeight: 900, letterSpacing: "-0.02em" }}>Interview Report</h2>
                      <p style={{ margin: 0, fontSize: "0.8rem", color: "#a5b4fc" }}>{(history.length || liveHistory.length)} rounds completed · AI-generated analysis</p>
                    </div>
                  </div>
                  {/* Score cards */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem" }}>
                    {[
                      { label: "Overall Score", value: finalReport?.overall_score != null ? `${Number(finalReport.overall_score).toFixed(1)}/10` : computeAvgScore(liveHistory), color: getScoreColor(finalReport?.overall_score) },
                      { label: "Hire Decision", value: finalReport?.hiring_recommendation || autoHireDecision(finalReport?.overall_score, liveHistory), color: (finalReport?.hiring_recommendation || "").includes("Yes") ? "#34d399" : "#f59e0b" },
                      { label: "Level", value: finalReport?.performance_level || autoLevel(finalReport?.overall_score), color: "#818cf8" },
                      { label: "Rounds", value: String(finalReport?.total_rounds || history.length || liveHistory.length || turnsCompleted), color: "#94a3b8" },
                    ].map((item, i) => (
                      <div key={i} style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: "0.875rem", textAlign: "center" }}>
                        <p style={{ margin: "0 0 0.3rem", fontSize: "0.62rem", fontWeight: 700, color: "#94a3b8", letterSpacing: "0.06em", textTransform: "uppercase" }}>{item.label}</p>
                        <p style={{ margin: 0, fontSize: "1rem", fontWeight: 900, color: item.color }}>{item.value}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Executive Summary */}
              {finalReport?.executive_summary && (
                <div style={{ background: "#f0f4ff", border: "1px solid #c7d2fe", borderRadius: 16, padding: "1.25rem", marginBottom: "1.25rem" }}>
                  <p style={{ margin: "0 0 0.4rem", fontSize: "0.65rem", fontWeight: 700, color: "#6366f1", letterSpacing: "0.08em", textTransform: "uppercase" }}>Executive Summary</p>
                  <p style={{ margin: 0, fontSize: "0.9rem", color: "#1e1b4b", lineHeight: 1.7, fontWeight: 500 }}>{finalReport.executive_summary}</p>
                </div>
              )}

              {/* Round-by-round breakdown */}
              {(liveHistory.length > 0 || history.length > 0) && (
                <div style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ margin: "0 0 1rem", fontSize: "0.85rem", fontWeight: 800, color: "#1e293b", display: "flex", alignItems: "center", gap: "0.5rem" }}>📊 Round-by-Round Breakdown</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    {(liveHistory.length ? liveHistory : history).map((h, i) => {
                      const score = h.evaluation?.score;
                      const scoreColor = score >= 7 ? "#16a34a" : score >= 4 ? "#d97706" : "#dc2626";
                      const scoreBg = score >= 7 ? "#dcfce7" : score >= 4 ? "#fef3c7" : "#fee2e2";
                      return (
                        <div key={i} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "1rem", borderLeft: `4px solid ${scoreColor}` }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                            <p style={{ margin: 0, fontSize: "0.72rem", fontWeight: 700, color: "#64748b", letterSpacing: "0.05em" }}>ROUND {i + 1}</p>
                            {score != null && <span style={{ background: scoreBg, color: scoreColor, fontSize: "0.75rem", fontWeight: 800, padding: "2px 10px", borderRadius: 999 }}>{score}/10</span>}
                          </div>
                          <p style={{ margin: "0 0 0.5rem", fontSize: "0.85rem", fontWeight: 600, color: "#1e293b", lineHeight: 1.5 }}>Q: {h.question}</p>
                          <p style={{ margin: "0 0 0.5rem", fontSize: "0.8rem", color: "#475569", lineHeight: 1.6, borderLeft: "2px solid #e2e8f0", paddingLeft: "0.5rem" }}>{h.answer?.slice(0, 200)}{h.answer?.length > 200 ? "..." : ""}</p>
                          {h.evaluation?.feedback && <p style={{ margin: 0, fontSize: "0.75rem", color: "#64748b", fontStyle: "italic" }}>💬 {h.evaluation.feedback?.slice(0, 150)}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Strengths & Weaknesses */}
              {finalReport && (finalReport.strengths?.length > 0 || finalReport.areas_for_improvement?.length > 0) && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.25rem" }}>
                  {finalReport.strengths?.length > 0 && (
                    <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 14, padding: "1rem" }}>
                      <p style={{ margin: "0 0 0.75rem", fontSize: "0.65rem", fontWeight: 700, color: "#16a34a", letterSpacing: "0.08em", textTransform: "uppercase" }}>✓ Strengths</p>
                      {finalReport.strengths.map((s, i) => <p key={i} style={{ margin: "0 0 0.4rem", fontSize: "0.8rem", color: "#166534", display: "flex", gap: "0.4rem" }}><span>•</span>{s}</p>)}
                    </div>
                  )}
                  {finalReport.areas_for_improvement?.length > 0 && (
                    <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 14, padding: "1rem" }}>
                      <p style={{ margin: "0 0 0.75rem", fontSize: "0.65rem", fontWeight: 700, color: "#c2410c", letterSpacing: "0.08em", textTransform: "uppercase" }}>↗ Improve</p>
                      {finalReport.areas_for_improvement.map((s, i) => <p key={i} style={{ margin: "0 0 0.4rem", fontSize: "0.8rem", color: "#9a3412", display: "flex", gap: "0.4rem" }}><span>•</span>{s}</p>)}
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={() => { setStep(STEPS.SETUP); setHistory([]); setLiveHistory([]); setTurnsCompleted(0); setFinalReport(null); setCandidateToken(""); setSentQuestion(""); }}
                className="mt-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl px-6 py-3 transition-colors flex items-center justify-center gap-2 mx-auto"
              >
                <RotateCcw size={16} /> Start New Interview
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }


  // ── Interviewer Co-Pilot UI (Step 4) ───────────────────────────────────────
  return (
    <div style={{ height: "100vh", background: "#0f172a", display: "flex", flexDirection: "column", fontFamily: "Inter, sans-serif", color: "#e2e8f0", overflow: "hidden" }}>

      {/* ── Top Bar ── */}
      <header style={{ background: "rgba(0,0,0,0.4)", borderBottom: "1px solid rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.75rem 1.5rem", flexShrink: 0, backdropFilter: "blur(8px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link to="/" style={{ color: "#818cf8", fontWeight: 900, fontSize: "1rem", textDecoration: "none" }}>CareerAI</Link>
          <span style={{ background: "rgba(99,102,241,0.2)", border: "1px solid rgba(99,102,241,0.4)", color: "#a5b4fc", fontSize: "0.7rem", fontWeight: 700, padding: "3px 10px", borderRadius: "999px", letterSpacing: "0.08em" }}>INTERVIEWER CO-PILOT</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <span style={{ fontSize: "0.75rem", color: "#94a3b8" }}>Round <strong style={{ color: "#a5b4fc" }}>{turnsCompleted}/{maxTurns}</strong></span>
          <div style={{ width: 80, height: 6, background: "rgba(255,255,255,0.1)", borderRadius: 999, overflow: "hidden" }}>
            <div style={{ height: "100%", background: "linear-gradient(90deg, #6366f1, #8b5cf6)", width: `${(turnsCompleted / maxTurns) * 100}%`, transition: "width 0.5s" }} />
          </div>
          <button onClick={endInterview} disabled={loading} style={{ background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.4)", color: "#f87171", fontSize: "0.75rem", fontWeight: 700, padding: "4px 12px", borderRadius: 8, cursor: "pointer" }}>
            {loading ? "Generating Report..." : "⬛ End Interview"}
          </button>
        </div>
      </header>

      {/* ── Main Two-Panel Layout ── */}
      <main style={{ flex: 1, display: "flex", overflow: "hidden" }}>

        {/* ══ LEFT PANEL: AI Co-Pilot ══ */}
        <div style={{ width: "55%", display: "flex", flexDirection: "column", borderRight: "1px solid rgba(255,255,255,0.08)", overflow: "hidden" }}>

          {/* Share Link Banner */}
          {candidateToken && (
            <div style={{ background: "rgba(16,185,129,0.1)", borderBottom: "1px solid rgba(16,185,129,0.25)", padding: "0.75rem 1.25rem", display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
              <span style={{ fontSize: "1rem" }}>🔗</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: "0.7rem", fontWeight: 700, color: "#34d399", margin: 0, letterSpacing: "0.05em" }}>CANDIDATE LINK — Share this with the candidate</p>
                <p style={{ fontSize: "0.78rem", color: "#94a3b8", margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{window.location.origin}/live/{candidateToken}</p>
              </div>
              <button onClick={copyLink} style={{ background: linkCopied ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.12)", color: linkCopied ? "#34d399" : "#94a3b8", fontSize: "0.75rem", fontWeight: 700, padding: "5px 12px", borderRadius: 8, cursor: "pointer", whiteSpace: "nowrap", transition: "all 0.2s" }}>
                {linkCopied ? "✓ Copied!" : "Copy Link"}
              </button>
            </div>
          )}

          {/* Panel title */}
          <div style={{ padding: "1rem 1.25rem 0.75rem", borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
            <h2 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 800, color: "#fff", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>🤖</span> AI Question Suggestions
              <span style={{ marginLeft: "auto", fontSize: "0.7rem", color: "#64748b", fontWeight: 500 }}>Select one to send to candidate</span>
            </h2>
          </div>

          {/* Suggestion cards */}
          <div style={{ flex: 1, overflowY: "auto", padding: "1rem 1.25rem" }}>
            {error && (
              <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 10, padding: "0.6rem 1rem", marginBottom: "1rem", color: "#f87171", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <AlertCircle size={14} /> {error}
              </div>
            )}

            {loading && !suggestions.length && (
              <div style={{ textAlign: "center", padding: "2rem", color: "#64748b" }}>
                <RefreshCw size={24} style={{ animation: "spin 1s linear infinite", margin: "0 auto 0.5rem" }} />
                <p style={{ fontSize: "0.85rem" }}>AI generating questions...</p>
              </div>
            )}

            {suggestions.map((s, i) => (
              <div key={i} style={{ background: "rgba(255,255,255,0.04)", border: sentQuestion === s.question ? "1px solid #6366f1" : "1px solid rgba(255,255,255,0.09)", borderRadius: 14, padding: "1rem", marginBottom: "0.75rem", transition: "all 0.2s" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
                      <span style={{ background: "rgba(99,102,241,0.2)", color: "#a5b4fc", fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: 999, textTransform: "uppercase" }}>{s.type || "technical"}</span>
                      <span style={{ background: s.difficulty === "hard" ? "rgba(239,68,68,0.15)" : s.difficulty === "easy" ? "rgba(16,185,129,0.15)" : "rgba(245,158,11,0.15)", color: s.difficulty === "hard" ? "#f87171" : s.difficulty === "easy" ? "#34d399" : "#fbbf24", fontSize: "0.65rem", fontWeight: 700, padding: "2px 8px", borderRadius: 999, textTransform: "capitalize" }}>{s.difficulty}</span>
                    </div>
                    <p style={{ margin: 0, fontSize: "0.875rem", color: "#e2e8f0", lineHeight: 1.6 }}>{s.question}</p>
                  </div>
                  <button
                    onClick={() => sendQuestionToCandidate(s.question, i)}
                    disabled={sendingQuestion}
                    style={{ background: sentQuestion === s.question ? "rgba(16,185,129,0.2)" : "linear-gradient(135deg, #6366f1, #8b5cf6)", border: "none", color: "#fff", fontSize: "0.75rem", fontWeight: 700, padding: "6px 14px", borderRadius: 8, cursor: sendingQuestion ? "not-allowed" : "pointer", whiteSpace: "nowrap", opacity: sendingQuestion ? 0.6 : 1, flexShrink: 0 }}
                  >
                    {sentQuestion === s.question ? "✓ Sent" : "→ Send"}
                  </button>
                </div>
              </div>
            ))}

            {/* Interview history */}
            {liveHistory.length > 0 && (
              <div style={{ marginTop: "1.5rem", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "1rem" }}>
                <p style={{ fontSize: "0.7rem", fontWeight: 700, color: "#64748b", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>COMPLETED ROUNDS</p>
                {liveHistory.map((h, i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: 10, padding: "0.75rem", marginBottom: "0.5rem" }}>
                    <p style={{ fontSize: "0.75rem", color: "#94a3b8", margin: "0 0 0.25rem" }}>Q{i+1}: {h.question}</p>
                    {h.evaluation?.score && (
                      <span style={{ fontSize: "0.7rem", fontWeight: 700, color: h.evaluation.score >= 7 ? "#34d399" : h.evaluation.score >= 4 ? "#fbbf24" : "#f87171" }}>
                        Score: {h.evaluation.score}/10
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Instruct AI input */}
          <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", padding: "0.875rem 1.25rem", flexShrink: 0 }}>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                value={instruction}
                onChange={e => setInstruction(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleInstruct()}
                placeholder="Instruct AI: 'Ask about system design', 'Make it harder', 'Focus on React...' "
                style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 10, padding: "0.6rem 0.875rem", color: "#e2e8f0", fontSize: "0.8rem", outline: "none" }}
              />
              <button
                onClick={handleInstruct}
                disabled={loading || !instruction.trim()}
                style={{ background: "rgba(99,102,241,0.3)", border: "1px solid rgba(99,102,241,0.5)", color: "#a5b4fc", fontSize: "0.75rem", fontWeight: 700, padding: "0.6rem 1rem", borderRadius: 10, cursor: "pointer", opacity: loading || !instruction.trim() ? 0.5 : 1 }}
              >
                {loading ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : "Ask AI"}
              </button>
            </div>
            <p style={{ fontSize: "0.65rem", color: "#475569", margin: "0.4rem 0 0" }}>AI will regenerate the question list based on your instruction</p>
          </div>
        </div>

        {/* ══ RIGHT PANEL: Candidate Monitor ══ */}
        <div style={{ width: "45%", display: "flex", flexDirection: "column", overflow: "hidden" }}>

          {/* Panel title + status */}
          <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.06)", flexShrink: 0 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h2 style={{ margin: 0, fontSize: "0.9rem", fontWeight: 800, color: "#fff", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span>📡</span> Candidate Monitor
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor[candidateStatus] || "#64748b", animation: candidateStatus === "evaluating" ? "pulse 1.5s infinite" : "none" }} />
                <span style={{ fontSize: "0.7rem", fontWeight: 700, color: statusColor[candidateStatus] || "#64748b" }}>
                  {statusLabel[candidateStatus] || "Idle"}
                </span>
              </div>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "1.25rem" }}>

            {/* Current question being shown to candidate */}
            {sentQuestion && (
              <div style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.3)", borderRadius: 14, padding: "1rem", marginBottom: "1rem" }}>
                <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "#60a5fa", margin: "0 0 0.5rem", letterSpacing: "0.08em" }}>QUESTION SENT TO CANDIDATE</p>
                <p style={{ fontSize: "0.875rem", color: "#e2e8f0", margin: 0, lineHeight: 1.6 }}>{sentQuestion}</p>
              </div>
            )}

            {/* Candidate status visual */}
            {!candidateAnswer && (
              <div style={{ textAlign: "center", padding: "2rem 1rem" }}>
                <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>
                  {candidateStatus === "waiting" && "⏳"}
                  {candidateStatus === "question_sent" && "📝"}
                  {candidateStatus === "evaluating" && "🧠"}
                </div>
                <p style={{ fontSize: "0.875rem", color: "#94a3b8", margin: 0 }}>
                  {candidateStatus === "waiting" && "Waiting for candidate to read and answer the question..."}
                  {candidateStatus === "question_sent" && "Candidate is viewing the question. Waiting for their answer..."}
                  {candidateStatus === "evaluating" && "Candidate submitted their answer. AI is evaluating..."}
                </p>
                {candidateStatus === "question_sent" && (
                  <div style={{ display: "flex", justifyContent: "center", gap: 6, marginTop: "1.5rem" }}>
                    {[0,1,2].map(i => (
                      <div key={i} style={{ width: 8, height: 8, background: "#3b82f6", borderRadius: "50%", animation: `bounce 1.4s ${i*0.2}s infinite ease-in-out` }} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Candidate answer */}
            {candidateAnswer && (
              <div style={{ marginBottom: "1rem" }}>
                <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 14, padding: "1rem" }}>
                  <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "#94a3b8", margin: "0 0 0.5rem", letterSpacing: "0.08em" }}>CANDIDATE'S ANSWER</p>
                  <p style={{ fontSize: "0.875rem", color: "#e2e8f0", margin: 0, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{candidateAnswer}</p>
                </div>
              </div>
            )}

            {/* AI Evaluation */}
            {liveEvaluation && (
              <div style={{ background: liveEvaluation.score >= 7 ? "rgba(16,185,129,0.1)" : liveEvaluation.score >= 4 ? "rgba(245,158,11,0.1)" : "rgba(239,68,68,0.1)", border: `1px solid ${liveEvaluation.score >= 7 ? "rgba(16,185,129,0.3)" : liveEvaluation.score >= 4 ? "rgba(245,158,11,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 14, padding: "1rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                  <p style={{ fontSize: "0.65rem", fontWeight: 700, color: "#94a3b8", margin: 0, letterSpacing: "0.08em" }}>AI EVALUATION</p>
                  <span style={{ fontSize: "1.25rem", fontWeight: 900, color: liveEvaluation.score >= 7 ? "#34d399" : liveEvaluation.score >= 4 ? "#fbbf24" : "#f87171" }}>
                    {liveEvaluation.score}/10
                  </span>
                </div>
                {liveEvaluation.strengths?.map((s, i) => (
                  <p key={i} style={{ fontSize: "0.78rem", color: "#34d399", margin: "0 0 0.25rem", display: "flex", gap: "0.4rem" }}>✓ {s}</p>
                ))}
                {liveEvaluation.weaknesses?.map((w, i) => (
                  <p key={i} style={{ fontSize: "0.78rem", color: "#f87171", margin: "0.25rem 0 0", display: "flex", gap: "0.4rem" }}>↗ {w}</p>
                ))}
                {liveEvaluation.feedback && (
                  <p style={{ fontSize: "0.78rem", color: "#94a3b8", margin: "0.75rem 0 0", lineHeight: 1.6, fontStyle: "italic" }}>{liveEvaluation.feedback}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes bounce { 0%,80%,100% { transform: scale(0.8); opacity: 0.5; } 40% { transform: scale(1.2); opacity: 1; } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
      `}</style>
    </div>
  );
}
