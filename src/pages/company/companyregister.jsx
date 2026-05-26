import { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Mail, Globe, MapPin, Factory, Lock, Eye, EyeOff, AlertCircle } from "lucide-react";

const CompanyRegister = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    companyName: "", email: "", website: "", location: "",
    industry: "", description: "", password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await axios.post("/api/company/register", formData);
      setSuccess("Company registered successfully! Logging in...");
      
      // Auto-login after registration
      await axios.post("/api/company/login", { email: formData.email, password: formData.password }, { withCredentials: true });
      
      // Redirect to dashboard
      setTimeout(() => navigate("/company/dashboard"), 1000);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { icon: Building2, name: "companyName", label: "Company Name *", type: "text", placeholder: "Acme Corp", required: true },
    { icon: Mail, name: "email", label: "Company Email *", type: "email", placeholder: "hr@company.com", required: true },
    { icon: Globe, name: "website", label: "Website", type: "text", placeholder: "https://yourcompany.com" },
    { icon: MapPin, name: "location", label: "Location", type: "text", placeholder: "Bengaluru, India" },
    { icon: Factory, name: "industry", label: "Industry", type: "text", placeholder: "Technology, Finance, Healthcare…" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background decorations */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-20 w-96 h-96 bg-cyan-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob"></div>
        <div className="absolute -bottom-40 right-20 w-96 h-96 bg-indigo-200 rounded-full mix-blend-multiply filter blur-3xl opacity-50 animate-blob animation-delay-2000"></div>
      </div>

      <div className="w-full max-w-xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 mb-4 shadow-lg shadow-cyan-200 text-white">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Register your company</h1>
          <p className="text-slate-500 font-medium">
            Start hiring top AI-vetted talent today
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-3xl p-8 shadow-xl shadow-slate-200/50 border border-slate-100">
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {fields.map(({ icon: Icon, name, label, type, placeholder, required }) => (
              <div key={name}>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">{label}</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <Icon size={18} />
                  </span>
                  <input
                    type={type}
                    name={name}
                    placeholder={placeholder}
                    required={required}
                    onChange={handleChange}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all"
                  />
                </div>
              </div>
            ))}

            {/* Description textarea */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Company Description</label>
              <textarea
                name="description"
                placeholder="Tell candidates about your company culture, mission, and what makes you unique…"
                rows={3}
                onChange={handleChange}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all resize-y min-h-[80px]"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Password *</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <Lock size={18} />
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="Create a strong password"
                  required
                  onChange={handleChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-12 text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all"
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

            {/* Feedback */}
            {error && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-red-600 text-sm flex items-center gap-2 mt-2">
                <AlertCircle size={16} className="shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-green-600 text-sm font-medium mt-2">
                ✅ {success}
              </div>
            )}

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-xl py-3.5 transition-colors shadow-lg shadow-cyan-200 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Registering...
                  </>
                ) : (
                  "Create Company Account"
                )}
              </button>
            </div>
          </form>
        </div>

        <p className="text-center mt-8 text-sm font-medium text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="text-cyan-600 font-bold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default CompanyRegister;
