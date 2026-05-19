import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { useTheme } from "../../context/ThemeContext";
import {
  LayoutDashboard,
  Briefcase,
  ClipboardList,
  Bot,
  Mic,
  User,
  Sun,
  Moon,
  Zap,
  Menu,
  X
} from "lucide-react";

const NAV_ITEMS = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/candidate/dashboard" },
  { icon: Briefcase, label: "Browse Jobs", path: "/candidate/all-jobs" },
  { icon: ClipboardList, label: "Applications", path: "/candidate/dashboard" },
  { icon: Bot, label: "AI Interview", path: "/ai-interview" },
  { icon: Mic, label: "Mock Interview", path: "/interview" },
  { icon: User, label: "Profile", path: "/candidate/profile" },
];

const CandidateNavbar = ({ candidateName }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await axios.post("/api/candidate/logout", {}, { withCredentials: true });
    } catch (_) { /* ignore */ }
    navigate("/");
  };

  return (
    <>
      {/* Top Navbar */}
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
              background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff",
            }}>
              <Zap size={16} fill="white" />
            </div>
            <span style={{ fontWeight: 800, fontSize: "1rem", letterSpacing: "-0.02em" }}>
              Intern<span style={{ color: "var(--purple-400)" }}>AI</span>
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            style={{
              width: 36, height: 36, borderRadius: 8, cursor: "pointer",
              background: "transparent",
              border: "1px solid var(--theme-border)",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "border-color 0.15s, background 0.15s",
              color: "var(--theme-text)",
            }}
            onMouseOver={e => e.currentTarget.style.borderColor = "var(--purple-500)"}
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
              background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "0.75rem", fontWeight: 700, color: "#fff",
            }}>
              {candidateName ? candidateName[0].toUpperCase() : "C"}
            </div>
            <span className="navbar-user-name" style={{ fontSize: "0.875rem", color: "var(--theme-text-2)", fontWeight: 500 }}>
              {candidateName || "Candidate"}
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

      {/* Sidebar */}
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
          <div style={{ fontSize: "0.75rem", color: "var(--text-placeholder)" }}>
            InternAI Platform v1.0
          </div>
        </div>
      </div>
    </>
  );
};

export default CandidateNavbar;
