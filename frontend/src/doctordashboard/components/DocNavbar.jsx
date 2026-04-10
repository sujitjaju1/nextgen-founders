import { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import styles from "../../style/styles.json";
import { applyTheme } from "../../utils/themeHelper";
import {
  LayoutDashboard,
  CalendarCheck,
  UserCog,
  Star,
  LogOut,
  Activity,
  Sun,
  Moon,
  LogIn,
} from "lucide-react";

const doctor_nav_links = [
  { to: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/doctor/appointments", label: "Upcoming Appt", icon: CalendarCheck },
  { to: "/doctor/reviews", label: "Reviews", icon: Star },
  { to: "/doctor/edit-profile", label: "Edit Profile", icon: UserCog },
];

export default function DoctorNavbar() {
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ Helper to fetch user from storage
  const get_user = () => {
    try {
      const storedUser = localStorage.getItem("doctor");
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      return null;
    }
  };

  const [user, set_user] = useState(get_user());
  const is_doctor = !!user;

  // 🔄 Sync user state across tabs/focus
  useEffect(() => {
    const sync_user = () => set_user(get_user());
    window.addEventListener("storage", sync_user);
    window.addEventListener("focus", sync_user);
    return () => {
      window.removeEventListener("storage", sync_user);
      window.removeEventListener("focus", sync_user);
    };
  }, []);

  // 🌙 Theme Logic
  const [is_dark, set_is_dark] = useState(() => {
    return (
      localStorage.getItem("theme") === "dark" ||
      (!("theme" in localStorage) &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });

  const current_theme_colors = is_dark ? styles.themes.dark : styles.themes.light;

  useEffect(() => {
    if (!styles?.themes) return;
    applyTheme(current_theme_colors);
    if (is_dark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [is_dark, current_theme_colors]);

  // 🚪 Logout: Deletes the user object and redirects
  const handle_logout = () => {
    localStorage.removeItem("doctor"); // Clear doctor object from storage
    set_user(null);                  // Reset state for UI reactivity
    navigate("/", { replace: true }); // Redirect to main landing page
  };

  return (
    <div className="fixed top-5 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
      <nav
        className="pointer-events-auto flex items-center justify-between px-6 py-2 backdrop-blur-xl rounded-full shadow-lg transition-all duration-300 border"
        style={{
          backgroundColor: current_theme_colors.background.island,
          borderColor: current_theme_colors.border,
          minWidth: "75%",
        }}
      >
        {/* 🔹 Logo: Points to /doctor as requested */}
        <NavLink to="/doctor" className="flex items-center group">
          <div className="flex items-center gap-2">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-transform group-hover:scale-105"
              style={{ backgroundColor: current_theme_colors.accent }}
            >
              <Activity className="w-5 h-5 text-white" />
            </div>
            <span
              className="text-lg font-bold"
              style={{ color: current_theme_colors.text.main }}
            >
              DocPanel
            </span>
          </div>
        </NavLink>

        {/* 🔹 Links: Only shown to logged-in doctors */}
        {is_doctor && (
          <div className="flex items-center gap-1 mx-auto">
            {doctor_nav_links.map(({ to, label, icon: Icon }) => {
              const is_active = location.pathname === to;
              return (
                <NavLink
                  key={to}
                  to={to}
                  style={{
                    backgroundColor: is_active ? `${current_theme_colors.accent}15` : "transparent",
                    color: is_active ? current_theme_colors.accent : current_theme_colors.text.muted,
                  }}
                  className="flex items-center gap-2 px-4 py-2 rounded-full text-[13px] font-bold transition-all hover:bg-opacity-10"
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden lg:block">{label}</span>
                </NavLink>
              );
            })}
          </div>
        )}

        {/* 🔹 Action Buttons */}
        <div className="flex items-center gap-3">
          {/* Theme Toggle */}
          <button
            onClick={() => set_is_dark(!is_dark)}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
            style={{ color: current_theme_colors.text.main }}
          >
            {is_dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>

          {is_doctor ? (
            <div className="flex items-center gap-3 border-l pl-3" style={{ borderColor: current_theme_colors.border }}>
              <button
                onClick={handle_logout}
                className="flex items-center gap-1.5 text-[13px] font-medium hover:text-red-500 transition-colors"
                style={{ color: current_theme_colors.text.muted }}
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>

              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2"
                style={{
                  backgroundColor: `${current_theme_colors.accent}10`,
                  borderColor: current_theme_colors.accent,
                  color: current_theme_colors.accent,
                }}
              >
                {user?.name?.charAt(0).toUpperCase() || "D"}
              </div>
            </div>
          ) : (
            /* ✅ Login path updated to /doctor/login-or-register */
            <NavLink
              to="/doctor/login-or-register"
              className="flex items-center gap-2 px-5 py-2 text-white rounded-full text-[13px] font-bold transition-transform active:scale-95"
              style={{ backgroundColor: current_theme_colors.accent }}
            >
              <LogIn className="w-4 h-4" />
              Portal Login
            </NavLink>
          )}
        </div>
      </nav>
    </div>
  );
}