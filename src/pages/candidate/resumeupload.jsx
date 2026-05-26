import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { FileText, UploadCloud, Zap, Bot, TrendingUp, ShieldCheck, CheckCircle } from "lucide-react";

const ResumeUpload = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);

  const uploadResume = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append("resume", file);
    try {
      const res = await axios.post("/api/candidate/resume/upload", formData);
      navigate("/candidate/register", { state: { response: res.data } });
    } catch (err) {
      alert(err.response?.data?.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const skipResume = async () => {
    try {
      const res = await axios.post("/api/candidate/create-empty");
      navigate("/candidate/register", { state: { candidateId: res.data.candidateId } });
    } catch (err) {
      alert("Could not initialize profile. Please try again.");
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-96 h-96 bg-indigo-100 rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
        <div className="absolute -bottom-40 right-20 w-96 h-96 bg-cyan-100 rounded-full mix-blend-multiply filter blur-3xl opacity-60"></div>
      </div>

      <div className="w-full max-w-xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-500 mb-4 shadow-lg shadow-indigo-200 text-white">
            <FileText className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
            Upload Your Resume
          </h1>
          <p className="text-slate-500 font-medium">
            Our AI will parse your resume and pre-fill your profile automatically.
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100">

          {/* Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById("resumeInput").click()}
            className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-200 mb-6 flex flex-col items-center justify-center min-h-[220px] ${
              dragging 
                ? "border-indigo-400 bg-indigo-50" 
                : file 
                  ? "border-indigo-200 bg-slate-50 hover:bg-indigo-50/50" 
                  : "border-slate-200 bg-slate-50 hover:bg-slate-100"
            }`}
          >
            <input
              id="resumeInput"
              type="file"
              accept=".pdf,.doc,.docx"
              className="hidden"
              onChange={(e) => setFile(e.target.files[0])}
            />
            {file ? (
              <>
                <CheckCircle className="w-12 h-12 text-emerald-500 mb-3" />
                <p className="font-bold text-indigo-700 mb-1 text-lg">
                  {file.name}
                </p>
                <p className="text-sm font-medium text-slate-500">
                  {(file.size / 1024).toFixed(0)} KB • Click to change
                </p>
              </>
            ) : (
              <>
                <UploadCloud className="w-12 h-12 text-slate-400 mb-4" />
                <p className="font-bold text-slate-700 mb-1 text-lg">
                  Drag & drop your resume here
                </p>
                <p className="text-sm text-slate-500 font-medium mb-3">
                  or <span className="text-indigo-600 font-bold">browse files</span>
                </p>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Supports PDF, DOC, DOCX
                </p>
              </>
            )}
          </div>

          {/* Features */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
            {[
              { icon: Zap, label: "Auto-fills your profile", color: "text-amber-500", bg: "bg-amber-50" },
              { icon: Bot, label: "AI skills extraction", color: "text-indigo-500", bg: "bg-indigo-50" },
              { icon: TrendingUp, label: "Profile score boost", color: "text-emerald-500", bg: "bg-emerald-50" },
              { icon: ShieldCheck, label: "Secure & private", color: "text-cyan-500", bg: "bg-cyan-50" },
            ].map(({ icon: Icon, label, color, bg }) => (
              <div key={label} className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl p-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${bg} ${color}`}>
                  <Icon size={16} />
                </div>
                <span className="text-sm font-bold text-slate-700">{label}</span>
              </div>
            ))}
          </div>

          {/* Upload button */}
          <button
            onClick={uploadResume}
            disabled={!file || loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded-xl py-4 transition-colors shadow-lg shadow-indigo-200 mb-4 flex items-center justify-center gap-2 text-lg"
          >
            {loading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing resume...
              </>
            ) : "Upload & Continue"}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-4 mb-4">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* Skip button */}
          <button
            onClick={skipResume}
            className="w-full bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3.5 rounded-xl transition-colors"
          >
            Skip for now — fill profile manually
          </button>
        </div>

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="text-indigo-600 font-bold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default ResumeUpload;
