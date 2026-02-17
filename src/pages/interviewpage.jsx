import { useState, useEffect } from "react";
import axios from "axios";

export default function InterviewPage() {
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

  const BACKEND_URL = "http://localhost:3000/api/interview";

  // Load voices when component mounts
  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }

    // Check for quick practice data
    const quickPracticeData = localStorage.getItem('quickPractice');
    if (quickPracticeData) {
      try {
        const { type, role } = JSON.parse(quickPracticeData);
        setType(type);
        setRole(role);
        // Clear the data after using it
        localStorage.removeItem('quickPractice');
      } catch (error) {
        console.error('Error parsing quick practice data:', error);
      }
    }
  }, []);

  // 🎤 Enhanced Speech to Text
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;

    setIsListening(true);

    recognition.onresult = (event) => {
      let interimTranscript = "";
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }

      setAnswer((prev) => prev + finalTranscript || interimTranscript);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setIsListening(false);
      if (event.error === "no-speech") {
        alert("No speech detected. Please try again.");
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  // 🔊 Enhanced Text to Speech with Natural Voice
  const speakText = (text) => {
    if (!window.speechSynthesis) {
      console.warn("Text-to-speech not supported");
      return;
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance();

    // Clean and format text for natural speech
    utterance.text = text
      .replace(/\n/g, ". ")
      .replace(/\.\./g, ".")
      .replace(/([.!?])/g, "$1 ")
      .trim();

    utterance.lang = "en-US";

    // Natural voice settings
    utterance.rate = 0.95; // Slightly slower for clarity
    utterance.pitch = 1.0; // Neutral pitch
    utterance.volume = 1.0;

    // Select the best available voice
    const voices = window.speechSynthesis.getVoices();
    
    // Priority order for natural-sounding voices
    const preferredVoices = [
      "Google US English",
      "Microsoft Zira - English (United States)",
      "Samantha",
      "Alex",
      "Google UK English Female",
      "Microsoft David - English (United States)"
    ];

    let selectedVoice = null;

    for (const preferred of preferredVoices) {
      selectedVoice = voices.find(v => v.name.includes(preferred));
      if (selectedVoice) break;
    }

    // Fallback to any English voice
    if (!selectedVoice) {
      selectedVoice = voices.find(v => v.lang.startsWith("en"));
    }

    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  // Stop speaking
  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  const startInterview = async () => {
    // Provide default introduction if none given
    const introText = introduction.trim() || `Hi, I'm a ${role} candidate practicing for ${type} interviews. I'm excited to demonstrate my skills and experience.`;

    setIsLoading(true);
    try {
      const res = await axios.post(`${BACKEND_URL}/start`, {
        introduction: introText,
        type,
        role,
      });

      setSessionId(res.data.sessionId);
      setQuestion(res.data.firstQuestion);
      
      // Small delay before speaking to feel more natural
      setTimeout(() => {
        speakText(res.data.firstQuestion);
      }, 500);
      
      setStep(2);
    } catch (error) {
      console.error("Error starting interview:", error);
      alert("Failed to start interview. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) {
      alert("Please provide an answer before submitting.");
      return;
    }

    setIsLoading(true);
    stopSpeaking();

    try {
      const res = await axios.post(`${BACKEND_URL}/answer`, {
        sessionId,
        answer,
      });

      setAnswer("");

      if (res.data.nextQuestion) {
        setQuestion(res.data.nextQuestion);
        
        // Natural pause between questions
        setTimeout(() => {
          speakText(res.data.nextQuestion);
        }, 800);
      } else {
        setReport(res.data.report);
        setStep(3);
        
        // Announce completion
        setTimeout(() => {
          speakText("Thank you for completing the interview. Here is your performance report.");
        }, 500);
      }
    } catch (error) {
      console.error("Error submitting answer:", error);
      alert("Failed to submit answer. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const skipQuestion = async () => {
    await submitAnswer();
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl p-8">
        <div className="flex items-center justify-center mb-8">
          <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center mr-3">
            <span className="text-2xl">🎯</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-800">
            AI Mock Interview
          </h1>
        </div>

        {/* STEP 1: Introduction */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold mb-3 text-gray-700">
                Welcome! Tell us about yourself
              </h2>
              <p className="text-sm text-gray-500 mb-4">
                Share your background, experience, and what makes you a great fit for this role. (Optional - we'll provide a default introduction)
              </p>

              <textarea
                rows="5"
                className="w-full border-2 border-gray-200 rounded-lg p-4 mb-4 focus:border-blue-500 focus:outline-none transition"
                placeholder="Example: I'm a software engineer with 3 years of experience in full-stack development. I've worked with React, Node.js, and PostgreSQL..."
                value={introduction}
                onChange={(e) => setIntroduction(e.target.value)}
              />
              <p className="text-xs text-gray-400">
                Leave blank for auto-generated introduction based on your selected role and type.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Interview Type
                </label>
                <select
                  className="w-full border-2 border-gray-200 rounded-lg p-3 focus:border-blue-500 focus:outline-none transition"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option>Technical</option>
                  <option>HR</option>
                  <option>Behavioral</option>
                  <option>System Design</option>
                  <option>Leadership</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Target Role
                </label>
                <input
                  className="w-full border-2 border-gray-200 rounded-lg p-3 focus:border-blue-500 focus:outline-none transition"
                  placeholder="e.g., Full Stack Developer"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
            </div>

            <button
              onClick={startInterview}
              disabled={isLoading}
              className="w-full bg-linear-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Starting Interview..." : "🚀 Start Interview"}
            </button>
          </div>
        )}

        {/* STEP 2: Interview Questions */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="bg-linear-to-r from-purple-50 to-blue-50 p-6 rounded-xl border-l-4 border-blue-600">
              <div className="flex items-center mb-3">
                <span className="text-2xl mr-2">👤</span>
                <p className="text-sm font-medium text-gray-600">Interviewer</p>
                {isSpeaking && (
                  <span className="ml-auto flex items-center text-blue-600 text-sm">
                    <span className="animate-pulse mr-2">🔊</span>
                    Speaking...
                  </span>
                )}
              </div>

              <p className="text-lg font-medium text-gray-800 leading-relaxed">
                {question}
              </p>

              {isSpeaking && (
                <button
                  onClick={stopSpeaking}
                  className="mt-3 text-sm text-red-600 hover:text-red-700 font-medium"
                >
                  ⏹️ Stop Audio
                </button>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Your Answer
              </label>
              <textarea
                rows="6"
                className="w-full border-2 border-gray-200 rounded-lg p-4 focus:border-blue-500 focus:outline-none transition"
                placeholder="Type your answer here or use the microphone button below..."
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={startListening}
                disabled={isListening || isLoading}
                className={`flex items-center justify-center gap-2 py-3 rounded-lg font-semibold transition ${
                  isListening
                    ? "bg-red-500 text-white animate-pulse"
                    : "bg-purple-600 text-white hover:bg-purple-700"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="text-xl">🎤</span>
                {isListening ? "Listening..." : "Speak Answer"}
              </button>

              <button
                onClick={submitAnswer}
                disabled={isLoading}
                className="bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Submitting..." : "✓ Submit Answer"}
              </button>
            </div>

            <button
              onClick={skipQuestion}
              className="w-full text-gray-500 text-sm hover:text-gray-700 transition"
            >
              Skip this question →
            </button>
          </div>
        )}

        {/* STEP 3: Performance Report */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="inline-block bg-green-100 text-green-800 px-6 py-2 rounded-full mb-4">
                ✓ Interview Completed
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Your Performance Report
              </h2>
              <p className="text-gray-600 text-sm">
                Here's detailed feedback on your interview performance
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 max-h-96 overflow-y-auto">
              <pre className="whitespace-pre-wrap text-sm text-gray-700 leading-relaxed font-sans">
                {report}
              </pre>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setStep(1);
                  setIntroduction("");
                  setAnswer("");
                  setQuestion("");
                  setReport("");
                  setSessionId("");
                  stopSpeaking();
                }}
                className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                🔄 Start New Interview
              </button>

              <button
                onClick={() => {
                  const blob = new Blob([report], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `interview-report-${new Date().toISOString().split('T')[0]}.txt`;
                  a.click();
                }}
                className="flex-1 bg-gray-600 text-white py-3 rounded-lg font-semibold hover:bg-gray-700 transition"
              >
                📥 Download Report
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}