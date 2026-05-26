import { useLocation, useNavigate } from "react-router-dom";
import { useState } from "react";
import axios from "axios";
import { User, Mail, Phone, MapPin, TrendingUp, Cpu, MessageCircle, Target, Briefcase, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";

const STEPS = ["Personal Info", "Skills & Preferences", "Set Password"];

const Field = ({ icon: Icon, label, name, type = "text", placeholder, value, onChange, children }) => (
  <div className="mb-4">
    <label className="block text-sm font-bold text-slate-700 mb-1.5">{label}</label>
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
        <Icon size={18} />
      </span>
      {children || (
        <input
          type={type}
          name={name}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
        />
      )}
    </div>
  </div>
);

const CandidateRegister = () => {
  const navigate = useNavigate();
  const { state } = useLocation();

  const candidateId = state?.candidateId || state?.response?.candidateId;
  const parsedData = state?.response?.parsedData;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: parsedData?.personalInfo?.name || "",
    email: parsedData?.personalInfo?.email || "",
    phone: parsedData?.personalInfo?.phone || "",
    location: parsedData?.personalInfo?.location || "",
    technicalSkills: parsedData?.skills?.technical?.join(", ") || "",
    softSkills: parsedData?.skills?.soft?.join(", ") || "",
    experienceLevel: parsedData?.professional?.experienceLevel || parsedData?.experienceLevel || "",
    domains: "",
    internshipType: "",
    password: "",
    passwordConfirm: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const nextStep = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep((s) => Math.max(s - 1, 0));

  const submitForm = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.passwordConfirm) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (form.password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }
    setPasswordError("");
    setLoading(true);
    if (!candidateId) {
      setError("No candidate ID found. Please go back and start again.");
      setLoading(false);
      return;
    }
    try {
      await axios.post("/api/candidate/register", {
        candidateId,
        name: form.name,
        email: form.email,
        phone: form.phone,
        location: form.location,
        technicalSkills: form.technicalSkills.split(",").map((s) => s.trim()).filter(Boolean),
        softSkills: form.softSkills.split(",").map((s) => s.trim()).filter(Boolean),
        experienceLevel: form.experienceLevel,
        domains: form.domains.split(",").map((s) => s.trim()).filter(Boolean),
        internshipType: form.internshipType.split(",").map((s) => s.trim()).filter(Boolean),
        password: form.password,
      });
      await axios.post("/api/candidate/login", { email: form.email, password: form.password }, { withCredentials: true });
      navigate("/candidate/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-20 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
        <div className="absolute -bottom-40 -left-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      </div>

      <div className="w-full max-w-xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Create your account</h1>
          <p className="text-slate-500 font-medium">
            Step {step + 1} of {STEPS.length} — <span className="text-indigo-600">{STEPS[step]}</span>
          </p>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-slate-200 rounded-full mb-8 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-full transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* No candidateId warning */}
        {!candidateId && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6 text-yellow-700 text-sm font-medium flex items-start gap-3">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <p>
              No candidate record found.{" "}
              <button onClick={() => navigate("/candidate/resume-upload")} className="font-bold underline hover:text-yellow-800 transition-colors">
                Go back
              </button>{" "}
              and upload your resume or skip.
            </p>
          </div>
        )}

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
          <form onSubmit={step === STEPS.length - 1 ? submitForm : (e) => { e.preventDefault(); nextStep(); }}>
            {/* Error Message */}
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-red-600 text-sm flex items-center gap-2 mb-6">
                <AlertCircle size={16} className="shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Step 0 — Personal Info */}
            {step === 0 && (
              <div className="space-y-2 animate-in fade-in duration-300">
                <Field icon={User} label="Full Name *" name="name" placeholder="Your full name" value={form.name} onChange={handleChange} />
                <Field icon={Mail} label="Email *" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handleChange} />
                <Field icon={Phone} label="Phone" name="phone" placeholder="+91 98765 43210" value={form.phone} onChange={handleChange} />
                <Field icon={MapPin} label="Location" name="location" placeholder="City, State" value={form.location} onChange={handleChange} />
              </div>
            )}

            {/* Step 1 — Skills & Preferences */}
            {step === 1 && (
              <div className="space-y-2 animate-in fade-in duration-300">
                <div className="mb-4">
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Experience Level *</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <TrendingUp size={18} />
                    </span>
                    <select
                      name="experienceLevel"
                      value={form.experienceLevel}
                      onChange={handleChange}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
                    >
                      <option value="">Select level</option>
                      <option value="Fresher">Fresher</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <Field icon={Cpu} label="Technical Skills (comma separated)" name="technicalSkills" placeholder="React, Node.js, Python…" value={form.technicalSkills} onChange={handleChange} />
                <Field icon={MessageCircle} label="Soft Skills (comma separated)" name="softSkills" placeholder="Communication, Leadership…" value={form.softSkills} onChange={handleChange} />
                <Field icon={Target} label="Preferred Domains (comma separated)" name="domains" placeholder="AI, Web, Cybersecurity…" value={form.domains} onChange={handleChange} />
                <Field icon={Briefcase} label="Internship Type (comma separated)" name="internshipType" placeholder="Remote, Onsite, Hybrid" value={form.internshipType} onChange={handleChange} />
              </div>
            )}

            {/* Step 2 — Password */}
            {step === 2 && (
              <div className="space-y-4 animate-in fade-in duration-300">
                <p className="text-slate-500 text-sm font-medium mb-4">
                  Set a strong password to secure your account.
                </p>
                
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Password *</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={18} />
                    </span>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Min. 6 characters"
                      value={form.password}
                      onChange={handleChange}
                      required
                      minLength={6}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-12 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Confirm Password *</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <Lock size={18} />
                    </span>
                    <input
                      type={showConfirm ? "text" : "password"}
                      name="passwordConfirm"
                      placeholder="Repeat your password"
                      value={form.passwordConfirm}
                      onChange={handleChange}
                      required
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-12 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {passwordError && (
                  <p className="text-red-500 text-sm font-bold flex items-center gap-1.5">
                    <AlertCircle size={16} /> {passwordError}
                  </p>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="flex gap-4 mt-8 pt-6 border-t border-slate-100">
              {step > 0 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl py-3.5 transition-colors"
                >
                  ← Back
                </button>
              )}
              <button
                type="submit"
                disabled={loading || !candidateId}
                className="flex-[2] bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl py-3.5 transition-colors shadow-lg shadow-indigo-200 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating account...
                  </>
                ) : (
                  step === STEPS.length - 1 ? "Complete Registration ✓" : "Continue →"
                )}
              </button>
            </div>
          </form>
        </div>

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
          Already have an account?{" "}
          <a href="/login" className="text-indigo-600 font-bold hover:underline">Sign in</a>
        </p>
      </div>
    </div>
  );
};

export default CandidateRegister;
