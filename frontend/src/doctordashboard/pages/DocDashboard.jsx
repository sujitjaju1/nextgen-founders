import React, { useEffect, useState, useMemo } from "react";
import { 
  CalendarCheck, Star, Users, Activity, Clock, 
  ChevronRight, Calendar as CalendarIcon, Settings, 
  MessageSquare, Bell, PlayCircle, Search
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import styles from "../../style/styles.json";
import { applyTheme } from "../../utils/themeHelper";

export default function DoctorDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const doctor_name = user?.name || "Mohit";

  const [current_time, set_current_time] = useState(new Date());

  // Theme State
  const [is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" || 
           (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  useEffect(() => {
    const timer = setInterval(() => set_current_time(new Date()), 1000);
    const themeData = is_dark ? styles.themes.dark : styles.themes.light;
    applyTheme(themeData);
    return () => clearInterval(timer);
  }, [is_dark]);

  const greeting = useMemo(() => {
    const hour = current_time.getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
  }, [current_time]);

  const formatted_date = current_time.toLocaleDateString('en-US', { 
    weekday: 'short', day: 'numeric', month: 'short' 
  });
  const formatted_time = current_time.toLocaleTimeString('en-US', { 
    hour: '2-digit', minute: '2-digit', hour12: true 
  });

  return (
    <div className="min-h-screen pt-20 pb-12 px-4 md:px-10 lg:px-16 transition-colors duration-700 bg-[var(--background-primary)] text-[var(--text-main)]"
      style={{ 
        backgroundImage: `
          radial-gradient(at 0% 0%, var(--background-secondary) 0%, transparent 50%), 
          radial-gradient(at 100% 100%, rgba(var(--accent-rgb), 0.1) 0%, transparent 50%)
        ` 
      }}>
      
      <div className="max-w-7xl mx-auto">
        
        {/* 🔹 Hero Header */}
        <header className="mb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-8 h-[2px] bg-[var(--accent)]" />
              <span className="text-sm font-black uppercase tracking-[0.3em] text-[var(--accent)]">{greeting}</span>
            </div>
            <h1 className="text-5xl font-black tracking-tight leading-tight text-[var(--text-main)]">
              Dr. {doctor_name}
            </h1>
          </motion.div>
          
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="group flex items-center gap-6 p-6 rounded-[2rem] border border-[var(--border)] bg-[var(--background-island)] backdrop-blur-xl transition-all hover:shadow-2xl">
            <div className="text-right">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">Local Time</p>
              <div className="text-3xl font-mono font-bold">{formatted_time}</div>
            </div>
            <div className="h-10 w-[1px] opacity-20 bg-[var(--text-main)]" />
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1">Schedule</p>
              <div className="text-xl font-bold italic text-[var(--accent)]">{formatted_date}</div>
            </div>
          </motion.div>
        </header>

        {/* 🔹 Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          <StatCard icon={<Users />} title="Total Patients" value="1,284" trend="+12%" />
          <StatCard icon={<CalendarCheck />} title="Appointments" value="14" sub="8 completed" />
          <StatCard icon={<Star />} title="Satisfaction" value="98%" />
          <StatCard icon={<Activity />} title="Health Index" value="Good" active />
        </div>

        {/* 🔹 Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* 📅 Schedule List (8 columns) */}
          <div className="lg:col-span-8 p-10 rounded-[3rem] shadow-2xl relative overflow-hidden bg-[var(--background-island)] border border-[var(--border)]">
            
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-2xl font-black mb-1">Patient Queue</h2>
                <p className="text-xs font-medium opacity-50">You have 3 priority cases today</p>
              </div>
              <button className="p-3 rounded-2xl transition-all active:scale-95 bg-[var(--accent)] bg-opacity-10 text-[var(--accent)]">
                <CalendarIcon size={20} />
              </button>
            </div>

            <div className="space-y-6">
              {[
                { name: "Rahul Sharma", time: "10:30 AM", type: "Neurology", color: "#6366f1" },
                { name: "Sneha Kapoor", time: "11:15 AM", type: "Regular Checkup", color: "#10b981" },
                { name: "Amit Verma", time: "01:00 PM", type: "Follow-up", color: "#f59e0b" }
              ].map((appt, i) => (
                <motion.div key={i} whileHover={{ x: 10 }}
                  className="group flex items-center justify-between p-6 rounded-[2rem] border border-transparent hover:border-[var(--border)] transition-all bg-[var(--background-secondary)] bg-opacity-40">
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl text-white shadow-lg"
                        style={{ backgroundColor: appt.color }}>
                        {appt.name.charAt(0)}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-[var(--background-primary)] bg-green-500" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg">{appt.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: appt.color }} />
                        <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{appt.type}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-8">
                    <div className="hidden md:flex flex-col items-end">
                      <span className="text-sm font-bold">{appt.time}</span>
                      <span className="text-[10px] opacity-40 uppercase font-bold">Scheduled</span>
                    </div>
                    <button className="flex items-center gap-2 py-3 px-5 rounded-xl bg-white text-black text-xs font-black uppercase tracking-tighter transition-all hover:scale-105 active:scale-95">
                      <PlayCircle size={16} /> Start
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* ⚡ Sidebar Toolkit */}
          <div className="lg:col-span-4 space-y-8">
            <div className="p-8 rounded-[3rem] shadow-xl overflow-hidden relative bg-[var(--background-island)] border border-[var(--border)]">
              <div className="absolute top-0 right-0 w-32 h-32 blur-[80px] rounded-full bg-[var(--accent)] opacity-20" />
              <h2 className="text-xl font-black mb-8 relative">Quick Toolkit</h2>
              <div className="flex flex-col gap-4">
                <ActionBtn icon={<CalendarIcon size={20} />} label="New Appointment" primary />
                <ActionBtn icon={<MessageSquare size={20} />} label="Patient Inbox" />
                <ActionBtn icon={<Activity size={20} />} label="Lab Reports" />
                <ActionBtn icon={<Settings size={20} />} label="System Config" />
              </div>
            </div>

            <div className="p-8 rounded-[2.5rem] border italic text-sm text-center bg-[var(--accent)] bg-opacity-5 border-[var(--accent)] border-opacity-20 text-[var(--text-muted)]">
              "Health is a state of body. Wellness is a state of being."
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

// Sub-components cleaned
function StatCard({ icon, title, value, trend, sub, active }) {
  return (
    <motion.div whileHover={{ y: -5 }} className="p-8 rounded-[2.5rem] relative overflow-hidden shadow-lg border border-[var(--border)] bg-[var(--background-island)] transition-all">
      {active && <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-emerald-500 animate-ping" />}
      <div className="w-12 h-12 rounded-xl mb-6 flex items-center justify-center bg-[var(--accent)] bg-opacity-10 text-[var(--accent)]">
        {icon}
      </div>
      <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-1">{title}</p>
      <div className="flex items-baseline gap-3">
        <h3 className="text-3xl font-black">{value}</h3>
        {trend && <span className="text-[10px] font-bold text-emerald-500">{trend}</span>}
        {sub && <span className="text-[10px] font-bold opacity-30">{sub}</span>}
      </div>
    </motion.div>
  );
}

function ActionBtn({ label, icon, primary }) {
  return (
    <button className={`group flex items-center justify-between w-full px-6 py-4 rounded-2xl font-bold transition-all hover:translate-x-1 active:scale-95 ${
      primary ? 'bg-[var(--accent)] text-white border-none' : 'bg-transparent text-[var(--text-main)] border border-[var(--border)]'
    }`}>
      <div className="flex items-center gap-4">
        <span className="transition-transform group-hover:rotate-12">{icon}</span>
        <span className="text-xs font-black uppercase tracking-wider">{label}</span>
      </div>
      <ChevronRight size={16} className="opacity-20 group-hover:opacity-100 transition-opacity" />
    </button>
  );
}