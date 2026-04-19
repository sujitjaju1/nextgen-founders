import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import styles from "../style/styles.json";
import { applyTheme } from "../utils/themeHelper";
import {
  LayoutDashboard, ImagePlus, ClipboardList, FlaskConical, MessageSquare,
  LogOut, Activity, Sun, Moon, Scan, Stethoscope,
  ShieldAlert, ChevronDown, Layout, ShoppingCart, Pill,
  Calendar, FileText, UserCircle, Star // Added new icons
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar({ cartCount = 0 }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useAuth();
  const [active_group, set_active_group] = useState(null);
  const dropdownRef = useRef(null);

  const [is_dark, set_is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" ||
      (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });
  const colors = is_dark ? styles.themes.dark : styles.themes.light;

  // --- UPDATED NAVIGATION GROUPS ---
  const nav_groups = [
    { to: "/", label: "Feed", icon: Layout },
    { to: "/chatbot", label: "AI Chat", icon: MessageSquare }, 
    { 
      label: "Diagnosis", 
      icon: Stethoscope,
      links: [
        { to: "/aarogya-diagnosis", label: "Symptom Checker", icon: Stethoscope },
        { to: "/health-pulse", label: "Health Pulse", icon: Activity },
        { to: "/lab", label: "Lab Analysis", icon: FlaskConical },
        { to: "/brain-tumor", label: "Brain Tumor", icon: Scan },
        { to: "/ecg", label: "ECG Analysis", icon: Activity },
        { to: "/tb", label: "TB Detection", icon: ShieldAlert },
        { to: "/image", label: "General Image AI", icon: ImagePlus },
      ]
    },
    { to: "/appointment", label: "Appointments", icon: Calendar }, // Added Feature
    { to: "/ratings", label: "Reviews", icon: Star }, // Added Feature
    { to: "/docs", label: "My Docs", icon: FileText },             // Added Feature
    { to: "/pharmacy", label: "Pharmacy", icon: Pill }, 
    { to: "/cart", label: "Cart", icon: ShoppingCart, badge: cartCount }
  ];

  useEffect(() => {
    applyTheme(colors);
    document.documentElement.classList.toggle("dark", is_dark);
    localStorage.setItem("theme", is_dark ? "dark" : "light");
  }, [is_dark, colors]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) set_active_group(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="fixed top-6 left-0 right-0 z-50 flex justify-center px-6 pointer-events-none">
      <nav
        className="pointer-events-auto flex items-center justify-between px-8 py-3 backdrop-blur-2xl rounded-full shadow-2xl border transition-all duration-500"
        style={{
          backgroundColor: colors.background.island,
          borderColor: colors.border,
          minWidth: '95%', // Slightly wider to accommodate new links
          boxShadow: is_dark ? '0 10px 40px -10px rgba(0,0,0,0.5)' : '0 10px 40px -10px rgba(0,0,0,0.1)'
        }}
      >
        {/* LEFT: Logo */}
        <NavLink to="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-11 h-11 rounded-full flex items-center justify-center text-white transition-transform group-hover:scale-110 shadow-lg" style={{ backgroundColor: colors.accent }}>
            <Activity size={24} />
          </div>
          <span className="text-xl font-black tracking-tight hidden xl:block" style={{ color: colors.text.main }}>
            Arogya AI
          </span>
        </NavLink>

        {/* RIGHT: Navigation & Actions */}
        <div className="flex items-center gap-2 ml-auto" ref={dropdownRef}>
          {isAuthenticated && (
            <div className="flex items-center gap-1 mr-4 border-r pr-4" style={{ borderColor: colors.border }}>
              {nav_groups.map((item) => (
                <div key={item.label} className="relative">
                  {item.links ? (
                    <button
                      onClick={() => set_active_group(active_group === item.label ? null : item.label)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-bold transition-all hover:bg-black/5"
                      style={{
                        color: item.links.some(l => location.pathname === l.to) ? colors.accent : colors.text.muted,
                        backgroundColor: active_group === item.label ? `${colors.accent}15` : 'transparent'
                      }}
                    >
                      <item.icon size={20} />
                      <span className="hidden lg:block">{item.label}</span>
                      <ChevronDown size={14} className={`transition-transform duration-300 ${active_group === item.label ? 'rotate-180' : ''}`} />
                    </button>
                  ) : (
                    <NavLink
                      to={item.to}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-bold transition-all hover:bg-black/5 relative"
                      style={({ isActive }) => ({
                        color: isActive ? colors.accent : colors.text.muted,
                        backgroundColor: isActive ? `${colors.accent}15` : 'transparent'
                      })}
                    >
                      <item.icon size={20} />
                      <span className="hidden lg:block">{item.label}</span>
                      {item.badge > 0 && (
                        <span className="absolute top-0 right-1 w-5 h-5 bg-red-500 text-white text-[10px] flex items-center justify-center rounded-full border-2" style={{ borderColor: colors.background.island }}>
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  )}

                  {/* Dropdown Menu */}
                  {item.links && active_group === item.label && (
                    <div className="absolute top-full mt-4 right-0 w-64 rounded-3xl shadow-2xl border backdrop-blur-3xl p-3 animate-in fade-in slide-in-from-top-2"
                      style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
                      <div className="grid grid-cols-1 gap-1">
                        {item.links.map((link) => (
                          <NavLink key={link.to} to={link.to} onClick={() => set_active_group(null)}
                            className={({ isActive }) => `flex items-center gap-4 px-4 py-3 rounded-2xl text-[14px] font-semibold transition-all ${isActive ? '' : 'hover:bg-black/5'}`}
                            style={({ isActive }) => ({ color: isActive ? colors.accent : colors.text.main, backgroundColor: isActive ? `${colors.accent}15` : 'transparent' })}>
                            <link.icon size={18} /> {link.label}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* THEME & PROFILE */}
          <div className="flex items-center gap-2">
            <button onClick={() => set_is_dark(!is_dark)} className="p-2.5 rounded-full hover:bg-black/5 transition-all" style={{ color: colors.text.main }}>
              {is_dark ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <div onClick={() => navigate("/dashboard")} title="Dashboard" className="p-2.5 rounded-full hover:bg-black/5 cursor-pointer" style={{ color: colors.text.muted }}>
                  <LayoutDashboard size={20} />
                </div>
                <div onClick={() => navigate("/profile")} className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-black border-2 cursor-pointer shadow-sm transition-transform hover:scale-105"
                  style={{ backgroundColor: `${colors.accent}20`, color: colors.accent, borderColor: `${colors.accent}40` }}>
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </div>
                <button onClick={logout} className="p-2.5 hover:text-red-500 transition-colors" style={{ color: colors.text.muted }}>
                  <LogOut size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <NavLink to="/doctor/login-or-register" className="flex items-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-bold transition-all hover:bg-black/5 border" style={{ color: colors.accent, borderColor: colors.accent }}>
                  <Stethoscope size={18} />
                  <span className="hidden sm:inline">Doctor Portal</span>
                </NavLink>
                <NavLink to="/login-or-register" className="px-6 py-2.5 rounded-full text-[14px] font-bold text-white transition-all shadow-lg active:scale-95" style={{ backgroundColor: colors.accent }}>
                  Get Started
                </NavLink>
              </div>
            )}
          </div>
        </div>
      </nav>
    </div>
  );
}