import { useEffect, useState } from "react";
import axios from "axios";
import CompanyNavbar from "../../components/company/companynavbar";
import { useTheme } from "../../context/ThemeContext";
import {
  Building2,
  Mail,
  Globe,
  MapPin,
  Briefcase,
  FileText
} from "lucide-react";

const CompanyProfile = () => {
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const { theme } = useTheme();

  useEffect(() => {
    axios
      .get("/api/company/profile", { withCredentials: true })
      .then((res) => setCompany(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const card = {
    background: "var(--theme-card-solid)",
    border: "1px solid var(--theme-border)",
    borderRadius: 14,
    padding: "1.5rem",
    marginBottom: "1.25rem",
    transition: "background 0.25s, border-color 0.25s",
  };

  const sectionTitle = {
    fontSize: "0.75rem",
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "var(--cyan-400)",
    marginBottom: "1rem",
    display: "flex",
    alignItems: "center",
    gap: 8,
  };

  const infoRow = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    padding: "0.75rem 0",
    borderBottom: "1px solid var(--theme-border)",
    fontSize: "0.875rem",
    gap: 16,
  };

  const labelStyle = {
    color: "var(--theme-text-muted)",
    fontWeight: 500,
    flexShrink: 0,
    width: 140,
    display: "flex",
    alignItems: "center",
    gap: 8,
  };

  const valueStyle = {
    color: "var(--theme-text)",
    textAlign: "right",
    wordBreak: "break-word",
  };

  if (loading) {
    return (
      <div className="dashboard-layout">
        <CompanyNavbar />
        <div className="dashboard-content">
          <div style={{ maxWidth: 760, margin: "0 auto" }}>
            {[1, 2].map((i) => (
              <div key={i} className="skeleton" style={{ height: 160, marginBottom: "1.25rem", borderRadius: 14 }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <CompanyNavbar companyName={company?.companyName} />

      <div className="dashboard-content" style={{ backgroundImage: "var(--theme-hero)" }}>
        <div style={{ maxWidth: 760, margin: "0 auto" }}>

          {/* Page header */}
          <div style={{ marginBottom: "1.75rem" }}>
            <h2 style={{
              fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.03em",
              background: "linear-gradient(135deg, var(--theme-text), var(--cyan-300))",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>Company Profile</h2>
            <p style={{ color: "var(--theme-text-muted)", marginTop: 4, fontSize: "0.875rem" }}>
              View and manage your organizational details.
            </p>
          </div>

          {/* Profile Hero Card */}
          <div style={{
            ...card,
            background: "linear-gradient(135deg, rgba(6,182,212,0.12) 0%, rgba(139,92,246,0.08) 100%)",
            border: "1px solid rgba(6,182,212,0.2)",
            display: "flex",
            alignItems: "center",
            gap: "1.5rem",
            flexWrap: "wrap",
          }}>
            {/* Avatar / Logo Box */}
            <div style={{
              width: 72, height: 72, borderRadius: 16, flexShrink: 0,
              background: "linear-gradient(135deg, #06b6d4, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.75rem", fontWeight: 800, color: "#fff",
              boxShadow: "0 0 30px rgba(6,182,212,0.35)",
            }}>
              {company?.companyName?.[0]?.toUpperCase() || "C"}
            </div>

            <div style={{ flex: 1, minWidth: 180 }}>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 800, marginBottom: 4 }}>
                {company?.companyName || "—"}
              </h3>
              <p style={{ fontSize: "0.875rem", color: "var(--theme-text-muted)", marginBottom: 8 }}>
                {company?.industry || "Technology"} · {company?.location || "Not set"}
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="badge badge-cyan">✓ Verified Organization</span>
                {company?.website && (
                  <span className="badge badge-purple">
                    <Globe size={10} style={{ marginRight: 4 }} /> {company.website.replace(/^https?:\/\/(www\.)?/, "")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Company Details */}
          <div style={card}>
            <p style={sectionTitle}>🏢 Organizational Information</p>
            {[
              { label: "Company Name", icon: Building2, val: company?.companyName },
              { label: "Official Email", icon: Mail, val: company?.email },
              { label: "Location", icon: MapPin, val: company?.location },
              { label: "Industry Sector", icon: Briefcase, val: company?.industry },
              { label: "Company Website", icon: Globe, val: company?.website ? (
                  <a href={company.website} target="_blank" rel="noopener noreferrer" style={{ color: "var(--cyan-400)", textDecoration: "underline" }}>
                    {company.website}
                  </a>
                ) : null
              },
            ].map(({ label, icon: Icon, val }) => (
              <div key={label} style={infoRow}>
                <span style={labelStyle}>
                  <Icon size={16} style={{ color: "var(--cyan-400)" }} />
                  {label}
                </span>
                <span style={valueStyle}>{val || <span style={{ color: "var(--theme-placeholder)" }}>Not set</span>}</span>
              </div>
            ))}
          </div>

          {/* Description */}
          <div style={card}>
            <p style={sectionTitle}>
              <FileText size={14} style={{ marginRight: 6 }} />
              About Company
            </p>
            <p style={{
              fontSize: "0.875rem",
              lineHeight: 1.6,
              color: "var(--theme-text-2)",
              whiteSpace: "pre-wrap"
            }}>
              {company?.description || "No description provided yet. Complete your profile to share details about your organization's mission and culture."}
            </p>
          </div>

        </div>
      </div>
    </div>
  );
};

export default CompanyProfile;
