import { useEffect, useState } from "react";
import axios from "axios";
import AppLayout from "../../components/layout/AppLayout";
import {
  Building2,
  Mail,
  Globe,
  MapPin,
  Briefcase,
  FileText,
  CheckCircle,
  AlertCircle
} from "lucide-react";

const CompanyProfile = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get("/api/company/profile", { withCredentials: true })
      .then((res) => setCompany(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="max-w-4xl mx-auto space-y-6 p-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-2xl border border-slate-200" />
          ))}
        </div>
      </AppLayout>
    );
  }

  const InfoRow = ({ label, icon: Icon, value }) => (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between py-4 border-b border-slate-100 last:border-0 gap-2 sm:gap-4">
      <span className="flex items-center gap-2 text-sm font-bold text-slate-500 shrink-0 sm:w-48">
        <Icon size={16} className="text-cyan-500" /> {label}
      </span>
      <span className="text-sm font-semibold text-slate-900 text-left sm:text-right break-words">
        {value || <span className="text-slate-400 italic">Not set</span>}
      </span>
    </div>
  );

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6 p-6">

        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Company Profile</h1>
          <p className="text-slate-500 mt-2">
            View and manage your organizational details.
          </p>
        </div>

        {/* Profile Hero Card */}
        <div className="bg-gradient-to-br from-cyan-50 to-indigo-50 border border-cyan-100 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center gap-6 sm:gap-8 shadow-sm">
          {/* Avatar / Logo Box */}
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center text-3xl font-extrabold text-white shadow-lg shadow-cyan-200 shrink-0">
            {company?.companyName?.[0]?.toUpperCase() || "C"}
          </div>

          <div className="flex-1 w-full">
            <h3 className="text-2xl font-bold text-slate-900 mb-1">
              {company?.companyName || "—"}
            </h3>
            <p className="text-sm font-medium text-slate-500 mb-4">
              {company?.industry || "Technology"} • {company?.location || "Not set"}
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border bg-green-50 text-green-700 border-green-200">
                <CheckCircle size={12} /> Verified Organization
              </span>
              {company?.website && (
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1 bg-cyan-50 text-cyan-700 hover:bg-cyan-100 border border-cyan-200 rounded-full text-xs font-bold transition-colors">
                  <Globe size={12} /> {company.website.replace(/^https?:\/\/(www\.)?/, "")}
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Company Details */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-600 flex items-center gap-2 mb-4">
            <Building2 size={16} /> Organizational Information
          </h3>
          <div className="flex flex-col">
            <InfoRow label="Company Name" icon={Building2} value={company?.companyName} />
            <InfoRow label="Official Email" icon={Mail} value={company?.email} />
            <InfoRow label="Location" icon={MapPin} value={company?.location} />
            <InfoRow label="Industry Sector" icon={Briefcase} value={company?.industry} />
            <InfoRow 
              label="Company Website" 
              icon={Globe} 
              value={company?.website ? (
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-cyan-600 hover:text-cyan-700 hover:underline">
                  {company.website}
                </a>
              ) : null} 
            />
          </div>
        </div>

        {/* Description */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-600 flex items-center gap-2 mb-4">
            <FileText size={16} /> About Company
          </h3>
          <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap font-medium">
            {company?.description || (
              <span className="flex items-center gap-2 text-slate-400 italic bg-slate-50 border border-slate-100 p-4 rounded-xl">
                <AlertCircle size={16} /> No description provided yet. Complete your profile to share details about your organization's mission and culture.
              </span>
            )}
          </p>
        </div>

      </div>
    </AppLayout>
  );
};

export default CompanyProfile;
