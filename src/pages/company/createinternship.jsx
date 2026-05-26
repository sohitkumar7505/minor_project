import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { PlusCircle, MapPin, Banknote, CalendarDays, MonitorSmartphone, Tags, Calendar, AlignLeft, RefreshCw, CheckCircle, AlertCircle, Building2 } from "lucide-react";

const Field = ({ icon: Icon, label, name, type = "text", placeholder, required, options, value, onChange }) => (
  <div>
    <label className="block text-sm font-bold text-slate-700 mb-1.5">{label} {required && "*"}</label>
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
        <Icon size={18} />
      </span>
      {options ? (
        <select
          name={name}
          required={required}
          value={value}
          onChange={onChange}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all appearance-none"
        >
          <option value="">Select type</option>
          {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
        </select>
      ) : (
        <input
          type={type}
          name={name}
          placeholder={placeholder}
          required={required}
          value={value}
          onChange={onChange}
          className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
        />
      )}
    </div>
  </div>
);

const CreateInternship = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "", location: "", stipend: "", internshipType: "",
    durationMonths: "", description: "", category: "", deadline: "",
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError(""); setSuccess("");
    try {
      await axios.post("/api/company/jobs/create", form, { withCredentials: true });
      setSuccess("Internship posted successfully! 🎉");
      setTimeout(() => navigate("/company/jobs"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create internship");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6 p-6">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-indigo-200 shrink-0">
              <PlusCircle size={24} />
            </div>
            Post a New Internship
          </h1>
          <p className="text-slate-500 mt-2 text-lg">
            Fill in the details to attract the best AI-vetted candidates.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-sm relative overflow-hidden">
          {/* Decorative background blur */}
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-cyan-100 rounded-full mix-blend-multiply filter blur-3xl opacity-50 pointer-events-none"></div>
          
          <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Field icon={Building2} label="Job Title" name="title" placeholder="Frontend Developer Intern" required value={form.title} onChange={handleChange} />
              <Field icon={MapPin} label="Location" name="location" placeholder="Bengaluru / Remote" required value={form.location} onChange={handleChange} />
              <Field icon={Banknote} label="Monthly Stipend (₹)" name="stipend" type="number" placeholder="15000" required value={form.stipend} onChange={handleChange} />
              <Field icon={CalendarDays} label="Duration (months)" name="durationMonths" type="number" placeholder="3" required value={form.durationMonths} onChange={handleChange} />
              <Field icon={MonitorSmartphone} label="Internship Type" name="internshipType" options={["Remote", "Onsite", "Hybrid"]} required value={form.internshipType} onChange={handleChange} />
              <Field icon={Tags} label="Category / Domain" name="category" placeholder="AI, Web Dev, Design…" value={form.category} onChange={handleChange} />
            </div>

            <div>
              <Field icon={Calendar} label="Application Deadline" name="deadline" type="date" value={form.deadline} onChange={handleChange} />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Job Description *</label>
              <div className="relative">
                <span className="absolute left-4 top-4 text-slate-400">
                  <AlignLeft size={18} />
                </span>
                <textarea
                  name="description"
                  placeholder="Describe the role, responsibilities, required skills, and what the intern will learn…"
                  rows={6}
                  required
                  value={form.description}
                  onChange={handleChange}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-11 pr-4 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-y min-h-[120px]"
                />
              </div>
            </div>

            {/* Feedback Messages */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-medium">
                <AlertCircle size={18} /> {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-medium">
                <CheckCircle size={18} /> {success}
              </div>
            )}

            {/* Actions */}
            <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-4">
              <button 
                type="button" 
                onClick={() => navigate("/company/jobs")} 
                className="w-full sm:w-auto bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 px-8 rounded-xl transition-colors order-2 sm:order-1"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading} 
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-xl transition-colors shadow-lg shadow-indigo-200 order-1 sm:order-2 flex-1 flex justify-center items-center gap-2"
              >
                {loading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Posting…</>
                ) : (
                  <><PlusCircle size={18} /> Post Internship</>
                )}
              </button>
            </div>
            
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

export default CreateInternship;
