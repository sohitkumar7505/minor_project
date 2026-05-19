import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import {
  LayoutDashboard,
  Briefcase,
  ClipboardList,
  Users,
  Building2,
  Sun,
  Moon,
  Menu,
  X
} from "lucide-react";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/company/dashboard" },
  { icon: Briefcase, label: "Post Job", path: "/company/create-job" },
  { icon: ClipboardList, label: "My Listings", path: "/company/jobs" },
  { icon: Users, label: "Applicants", path: "/company/dashboard" },
  { icon: Building2, label: "Company Profile", path: "/company/profile" },
];

const CompanyNavbar = ({ companyName }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await axios.post("/api/company/logout", {}, { withCredentials: true });
    } catch (_) { /* ignore */ }
    navigate("/");
  };

  return (
    <>
      <div className="top-navbar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {/* Hamburger Menu on Mobile */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="mobile-menu-toggle"
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={18} /> : <Menu size={18} />}
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: "linear-gradient(135deg, #06b6d4, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff",
            }}>
              <Building2 size={16} />
            </div>
            <span style={{ fontWeight: 800, fontSize: "1rem", letterSpacing: "-0.02em" }}>
              Intern<span style={{ color: "var(--cyan-400)" }}>AI</span>
              <span style={{ marginLeft: 8, fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 400 }}>for Companies</span>
            </span>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            style={{
              width: 36, height: 36, borderRadius: 8, cursor: "pointer",
              background: "transparent",
              border: "1px solid var(--theme-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "border-color 0.15s",
              color: "var(--theme-text)",
            }}
            onMouseOver={e => e.currentTarget.style.borderColor = "var(--cyan-400)"}
            onMouseOut={e => e.currentTarget.style.borderColor = "var(--theme-border)"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="navbar-user-block" style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "var(--theme-card-solid)", borderRadius: 8,
            padding: "0.375rem 0.75rem",
            border: "1px solid var(--theme-border)",
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%",
              background: "linear-gradient(135deg, #06b6d4, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.75rem", fontWeight: 700, color: "#fff",
            }}>
              {companyName ? companyName[0].toUpperCase() : "C"}
            </div>
            <span className="navbar-user-name" style={{ fontSize: "0.875rem", color: "var(--theme-text-2)", fontWeight: 500 }}>
              {companyName || "Company"}
            </span>
          </div>
          <button onClick={handleLogout} className="btn btn-ghost btn-sm">Logout</button>
        </div>
      </div>

      {/* Mobile Sidebar Overlay Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          style={{
            position: "fixed",
            top: 64,
            left: 0,
            width: "100vw",
            height: "calc(100vh - 64px)",
            background: "rgba(3, 7, 18, 0.4)",
            backdropFilter: "blur(4px)",
            zIndex: 40,
          }}
        />
      )}

      <div className={`sidebar ${isOpen ? "open" : ""}`} style={{ position: "fixed", top: 64, left: 0, height: "calc(100vh - 64px)" }}>
        <nav style={{ flex: 1, padding: "0.5rem 0" }}>
          {NAV_ITEMS.map(({ icon: Icon, label, path }) => (
            <div
              key={path + label}
              className={`sidebar-nav-item ${location.pathname === path ? "active" : ""}`}
              onClick={() => {
                setIsOpen(false);
                navigate(path);
              }}
            >
              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20 }}>
                <Icon size={18} />
              </span>
              <span>{label}</span>
            </div>
          ))}
        </nav>
        <div style={{ padding: "1rem 1.5rem", borderTop: "1px solid var(--border-default)" }}>
          <button
            onClick={() => {
              setIsOpen(false);
              navigate("/company/create-job");
            }}
            className="btn btn-primary"
            style={{ width: "100%", fontSize: "0.8125rem" }}
          >
            + Post New Job
          </button>
        </div>
      </div>
    </>
  );
};

export default CompanyNavbar;
