import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Mic, Volume2, BarChart, RefreshCw, Rocket, Target, FileText, ArrowLeft, Bot, Square, CheckCircle, Download } from "lucide-react";
import AppLayout from "../components/layout/AppLayout";

const INTERVIEW_TYPES = ["Technical", "HR", "Behavioral", "System Design", "Leadership"];

export default function InterviewPage() {
  const navigate = useNavigate();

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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Simple Header */}
      <header className="bg-white border-b border-slate-200 h-16 flex items-center px-6">
        <button onClick={() => navigate("/candidate/dashboard")} className="flex items-center gap-2 text-slate-500 hover:text-slate-900 font-medium transition-colors">
          <ArrowLeft size={18} /> Back
        </button>
        <div className="w-px h-6 bg-slate-200 mx-6"></div>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-sm">
            <Mic size={16} />
          </div>
          <span className="font-bold text-slate-900">AI Mock Interview</span>
        </div>
        
        {step === 2 && (
          <div className="ml-auto flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-1.5 shadow-sm">
            <span className="text-sm font-bold text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">Q{questionNum}</span>
            {isSpeaking && <span className="text-sm font-bold text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded animate-pulse">🔊 Speaking</span>}
          </div>
        )}
      </header>

      <main className="flex-1 flex items-center justify-center p-6 py-12">
        <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-3xl p-8 md:p-12 shadow-xl shadow-slate-200/50 relative overflow-hidden">
          
          {/* Decorative blur */}
          <div className="absolute -top-32 -right-32 w-80 h-80 bg-indigo-50 rounded-full blur-3xl opacity-60 pointer-events-none"></div>

          {/* ── STEP 1: Setup ── */}
          {step === 1 && (
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6 shadow-sm border border-indigo-100">
                <Target className="w-8 h-8 text-indigo-500" />
              </div>
              
              <h1 className="text-2xl font-bold text-slate-900 mb-2">Practice with our AI interviewer and get instant feedback</h1>
              <p className="text-slate-500 text-sm mb-10 text-center">Customize your mock interview experience to match your goals.</p>

              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Interview Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                  >
                    {INTERVIEW_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">Target Role</label>
                  <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Full Stack Developer"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div className="w-full mb-8">
                <label className="block text-sm font-bold text-slate-700 mb-2">Brief Introduction <span className="text-slate-400 font-normal">(optional)</span></label>
                <textarea
                  rows={4}
                  placeholder="Example: I'm a software engineer with 2 years of experience in React and Node.js. I've worked on several e-commerce projects..."
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y min-h-[100px]"
                />
                <p className="text-xs font-medium text-slate-400 mt-2">Leave blank for an auto-generated intro based on your selected role.</p>
              </div>

              <div className="w-full flex flex-wrap gap-3 mb-10 justify-center">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                  <Mic size={14} /> Voice input
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                  <Volume2 size={14} /> AI reads questions
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                  <BarChart size={14} /> Instant report
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
                  <RefreshCw size={14} /> Adaptive questions
                </span>
              </div>

              <button
                onClick={startInterview}
                disabled={isLoading}
                className="w-full bg-[#3730A3] hover:bg-indigo-900 text-white font-bold py-4 px-8 rounded-xl transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Starting interview...</>
                ) : (
                  <><Rocket size={18} /> Start Interview</>
                )}
              </button>
            </div>
          )}

          {/* ── STEP 2: Interview ── */}
          {step === 2 && (
            <div className="relative z-10 space-y-6">
              
              {/* AI Question bubble */}
              <div className="bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 rounded-2xl p-6 relative">
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-sm ${isSpeaking ? 'animate-pulse' : ''}`}>
                    <Bot size={20} />
                  </div>
                  <span className="font-bold text-indigo-900">AI Interviewer</span>
                  {isSpeaking && <span className="ml-auto text-xs font-bold text-cyan-700 bg-cyan-100 px-2 py-1 rounded-full animate-pulse">Speaking...</span>}
                </div>

                <p className="text-lg font-medium text-slate-800 leading-relaxed mb-6">
                  {question}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => speakText(question)}
                    disabled={isSpeaking}
                    className="flex items-center gap-2 bg-white border border-slate-200 hover:border-indigo-200 text-slate-600 hover:text-indigo-600 font-bold text-sm px-4 py-2 rounded-lg transition-colors"
                  >
                    <Volume2 size={16} /> Replay
                  </button>
                  {isSpeaking && (
                    <button 
                      onClick={stopSpeaking} 
                      className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 font-bold text-sm px-4 py-2 rounded-lg transition-colors"
                    >
                      <Square size={14} fill="currentColor" /> Stop
                    </button>
                  )}
                </div>
              </div>

              {/* Answer area */}
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Your Answer</label>
                <textarea
                  rows={6}
                  placeholder="Type your answer here, or use the microphone button below to speak..."
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y"
                />
                <div className="flex justify-between items-center mt-2">
                  <p className="text-xs font-bold text-slate-400">
                    {answer.trim().split(/\s+/).filter(Boolean).length} words
                  </p>
                </div>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  onClick={startListening}
                  disabled={isListening || isLoading}
                  className={`flex items-center justify-center gap-2 font-bold py-3 px-6 rounded-xl transition-colors border ${
                    isListening 
                      ? "bg-red-50 border-red-200 text-red-600 animate-pulse" 
                      : "bg-white border-slate-200 text-slate-700 hover:border-indigo-200 hover:text-indigo-600"
                  }`}
                >
                  <Mic size={18} /> {isListening ? "Listening..." : "Speak Answer"}
                </button>
                <button
                  onClick={submitAnswer}
                  disabled={isLoading || !answer.trim()}
                  className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-md shadow-indigo-200"
                >
                  {isLoading ? (
                    <><RefreshCw size={18} className="animate-spin" /> Submitting...</>
                  ) : (
                    <><CheckCircle size={18} /> Submit Answer</>
                  )}
                </button>
              </div>

              <button
                onClick={submitAnswer}
                disabled={isLoading}
                className="w-full text-center text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors py-2"
              >
                Skip this question &rarr;
              </button>
            </div>
          )}

          {/* ── STEP 3: Report ── */}
          {step === 3 && (
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200 mb-6">
                <CheckCircle size={40} />
              </div>
              
              <h2 className="text-3xl font-extrabold text-slate-900 mb-2">Interview Complete!</h2>
              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-sm font-bold border border-emerald-100 mb-8">
                <CheckCircle size={16} /> {questionNum} question{questionNum !== 1 ? "s" : ""} answered
              </span>

              {/* Report display */}
              <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-6 max-h-96 overflow-y-auto mb-8 text-left">
                <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 leading-relaxed">
                  {report}
                </pre>
              </div>

              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button onClick={resetInterview} className="flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-6 rounded-xl transition-colors shadow-md shadow-indigo-200">
                  <RefreshCw size={18} /> New Interview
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
                  className="flex justify-center items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 px-6 rounded-xl transition-colors"
                >
                  <Download size={18} /> Download Report
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
