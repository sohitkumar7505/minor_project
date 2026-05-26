import { useEffect, useState } from "react";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import { User, Zap, GraduationCap, Target, FileText, ChevronRight, CheckCircle, AlertCircle } from "lucide-react";

const Profile = () => {
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("/api/candidate/profile", { withCredentials: true })
      .then((res) => setCandidate(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto space-y-6 p-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
          ))}
        </div>
      </AppLayout>
    );
  }

  const completeness = candidate?.profileCompleted
    ? 100
    : candidate
    ? Math.min(
        100,
        [
          candidate.personalInfo?.name,
          candidate.personalInfo?.email,
          candidate.personalInfo?.phone,
          candidate.personalInfo?.location,
          candidate.experienceLevel,
          candidate.skills?.technical?.length > 0,
          candidate.resume?.resumeUrl,
        ].filter(Boolean).length * 15
      )
    : 0;

  const InfoRow = ({ label, value }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-3 border-b border-slate-100 last:border-0 gap-1 sm:gap-4">
      <span className="text-sm font-bold text-slate-500 shrink-0 sm:w-32">{label}</span>
      <span className="text-sm font-semibold text-slate-900 text-left sm:text-right break-words">{value || <span className="text-slate-400 italic">Not set</span>}</span>
    </div>
  );

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6 p-6">

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">My Profile</h1>
          <p className="text-slate-500 mt-2">
            Manage your personal information and preferences.
          </p>
        </div>

        {/* Profile Hero Card */}
        <div className="bg-gradient-to-br from-indigo-50 to-cyan-50 border border-indigo-100 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-8 shadow-sm">
          {/* Avatar */}
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-3xl font-extrabold text-white shadow-lg shadow-indigo-200 shrink-0">
            {candidate?.personalInfo?.name?.[0]?.toUpperCase() || "?"}
          </div>

          <div className="flex-1 w-full">
            <h3 className="text-2xl font-bold text-slate-900 mb-1">
              {candidate?.personalInfo?.name || "—"}
            </h3>
            <p className="text-sm font-medium text-slate-500 mb-4">
              {candidate?.personalInfo?.email || "—"} • {candidate?.personalInfo?.location || "—"}
            </p>
            <div className="flex flex-wrap gap-2">
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border ${candidate?.profileCompleted ? "bg-green-50 text-green-700 border-green-200" : "bg-yellow-50 text-yellow-700 border-yellow-200"}`}>
                {candidate?.profileCompleted ? <><CheckCircle size={12} /> Profile Complete</> : <><AlertCircle size={12} /> Incomplete Profile</>}
              </span>
              {candidate?.experienceLevel && (
                <span className="inline-flex items-center px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-xs font-bold">
                  {candidate.experienceLevel}
                </span>
              )}
              <span className="inline-flex items-center px-3 py-1 bg-cyan-50 text-cyan-700 border border-cyan-200 rounded-full text-xs font-bold">
                Score: {candidate?.aiProfile?.profileScore || 0}
              </span>
            </div>
          </div>

          {/* Profile Completeness */}
          <div className="w-full sm:w-48 bg-white/60 p-4 rounded-2xl border border-white shrink-0">
            <div className="flex justify-between items-center text-sm font-bold mb-2">
              <span className="text-slate-500">Strength</span>
              <span className="text-indigo-600">{completeness}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-500"
                style={{ width: `${completeness}%` }}
              />
            </div>
          </div>
        </div>

        {/* Personal Info */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-4">
            <User size={16} /> Personal Information
          </h3>
          <div className="flex flex-col">
            <InfoRow label="Full Name" value={candidate?.personalInfo?.name} />
            <InfoRow label="Email" value={candidate?.personalInfo?.email} />
            <InfoRow label="Phone" value={candidate?.personalInfo?.phone} />
            <InfoRow label="Location" value={candidate?.personalInfo?.location} />
          </div>
        </div>

        {/* Skills */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-6">
            <Zap size={16} /> Skills
          </h3>
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-slate-500 mb-3">Technical Skills</h4>
              {candidate?.skills?.technical?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.technical.map((s) => (
                    <span key={s} className="px-3 py-1.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg text-sm font-bold">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-sm font-medium text-slate-400 italic">No technical skills added</span>
              )}
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-500 mb-3">Soft Skills</h4>
              {candidate?.skills?.soft?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.soft.map((s) => (
                    <span key={s} className="px-3 py-1.5 bg-cyan-50 text-cyan-700 border border-cyan-100 rounded-lg text-sm font-bold">
                      {s}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-sm font-medium text-slate-400 italic">No soft skills added</span>
              )}
            </div>
          </div>
        </div>

        {/* Experience & Preferences Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-4">
              <GraduationCap size={16} /> Experience Level
            </h3>
            <div className="text-2xl font-extrabold text-slate-800">
              {candidate?.experienceLevel || "—"}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-4">
              <Target size={16} /> Preferences
            </h3>
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-500 mb-2">Domains</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate?.preferences?.domains?.length > 0 ? (
                    candidate.preferences.domains.map((d) => (
                      <span key={d} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">{d}</span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">None set</span>
                  )}
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 mb-2">Work Type</h4>
                <div className="flex flex-wrap gap-2">
                  {candidate?.preferences?.internshipType?.length > 0 ? (
                    candidate.preferences.internshipType.map((t) => (
                      <span key={t} className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded text-xs font-bold">{t}</span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 italic">None set</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Resume */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-4">
            <FileText size={16} /> Resume
          </h3>
          {candidate?.resume?.resumeUrl ? (
            <a
              href={`/api/candidate/resume/raw/${candidate._id}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm"
            >
              <FileText size={16} /> View Uploaded Resume
            </a>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-slate-600 text-sm font-medium">
                No resume uploaded yet.
              </span>
              <a href="/candidate/resume-upload" className="inline-flex items-center gap-1 bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-bold text-sm px-4 py-2 rounded-lg transition-colors">
                Upload Resume <ChevronRight size={16} />
              </a>
            </div>
          )}
        </div>

        {/* Education */}
        {candidate?.education?.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 flex items-center gap-2 mb-4">
              <GraduationCap size={16} /> Education
            </h3>
            <div className="space-y-4">
              {candidate.education.map((edu, i) => (
                <div key={i} className="border-b border-slate-100 last:border-0 pb-4 last:pb-0">
                  <p className="font-bold text-slate-900 text-base mb-1">
                    {edu.degree} in {edu.branch}
                  </p>
                  <p className="text-sm font-medium text-slate-500">
                    {edu.institute} • {edu.startYear} – {edu.endYear || "Present"}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
};

export default Profile;
