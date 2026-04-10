import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import MagicBento from "../components/MagicBento";
import {
  ImagePlus,
  ClipboardList,
  FlaskConical,
  MessageSquare,
  CalendarPlus,
  Activity,
  Clock,
  CheckCircle2,
  Calendar,
  Flame,
  PenLine,
  X,
  ChevronRight
} from "lucide-react";

// --- MOCK DATA ---
const features = [
  { title: "Medical Image AI", desc: "AI classification for X-rays & MRIs.", icon: ImagePlus, to: "/image", label: "Image AI" },
  { title: "Symptom Analyser", desc: "AI-predicted diagnosis based on symptoms.", icon: ClipboardList, to: "/symptoms", label: "Symptoms" },
  { title: "Lab Report AI", desc: "Automated report classification.", icon: FlaskConical, to: "/lab", label: "Lab AI" },
  { title: "MedBot Chat", desc: "24/7 AI health assistant.", icon: MessageSquare, to: "/chatbot", label: "Chat" },
  { title: "Book Appointment", desc: "Consult with specialists.", icon: CalendarPlus, to: "/appointment", label: "Doctor" },
];

const stats = [
  { label: "Health Score", value: "87%", trend: "+5%", icon: Activity },
  { label: "Last Checkup", value: "2 weeks ago", trend: "On schedule", icon: Clock },
  { label: "Active Symptoms", value: "0", trend: "All clear", icon: CheckCircle2 },
  { label: "Appointments", value: "1 upcoming", trend: "Tomorrow", icon: Calendar },
];

const activities = [
  { title: "Symptom check completed", sub: "Headache and fatigue - Low risk", time: "2 hours ago", icon: CheckCircle2 },
  { title: "Appointment scheduled", sub: "Dr. Smith - Cardiology", time: "1 day ago", icon: Calendar },
  { title: "Lab results uploaded", sub: "Blood work results.pdf", time: "3 days ago", icon: FlaskConical },
];

const surveyQuestions = [
  { id: 1, q: "How would you rate your energy levels today?", type: "scale" },
  { id: 2, q: "Have you experienced any new physical discomfort?", type: "yesno" },
  { id: 3, q: "Is your previously reported 'Headache' still persisting?", type: "yesno" },
  { id: 4, q: "Did the 'Fatigue' improve after your last check-in?", type: "yesno" },
  { id: 5, q: "Have you taken any prescribed medications today?", type: "yesno" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const [showSurvey, setShowSurvey] = useState(false);
  const [surveyStep, setSurveyStep] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  const handleNext = () => {
    if (surveyStep < surveyQuestions.length - 1) {
      setSurveyStep(prev => prev + 1);
    } else {
      setIsCompleted(true);
      setTimeout(() => setShowSurvey(false), 2000);
    }
  };

  return (
    <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12 overflow-x-hidden">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* --- TOP SECTION: STREAK & SURVEY TRIGGER --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Streak Card */}
          <div className="p-6 rounded-[32px] bg-white/5 border border-white/10 flex items-center justify-between group hover:border-orange-500/40 transition-all">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-1">Health Streak</p>
              <h3 className="text-3xl font-black">12 Days</h3>
            </div>
            <div className="p-4 rounded-2xl bg-orange-500/10 group-hover:bg-orange-500/20 transition-colors">
              <Flame className="w-8 h-8 text-orange-500 animate-pulse" />
            </div>
          </div>

          {/* Daily Task Card */}
          <div className="md:col-span-2 p-6 rounded-[32px] bg-gradient-to-r from-[var(--text-accent)]/10 to-transparent border border-[var(--text-accent)]/20 flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="p-4 rounded-2xl bg-[var(--text-accent)]/20 text-[var(--text-accent)]">
                {isCompleted ? <CheckCircle2 className="w-7 h-7" /> : <PenLine className="w-7 h-7" />}
              </div>
              <div>
                <h3 className="text-lg font-bold">{isCompleted ? "Daily Pulse Completed" : "Daily Health Pulse"}</h3>
                <p className="text-sm opacity-60 max-w-sm">
                  {isCompleted ? "Your records are updated for today. Keep it up!" : "Spend 30 seconds to update your daily health status and maintain your streak."}
                </p>
              </div>
            </div>
            {!isCompleted && (
              <button 
                onClick={() => setShowSurvey(true)}
                className="px-8 py-3 bg-[var(--text-accent)] text-white rounded-2xl font-bold text-sm hover:scale-105 transition-transform shadow-lg shadow-[var(--text-accent)]/20"
              >
                Start Survey
              </button>
            )}
          </div>
        </div>

        {/* --- SECTION 1: HEALTH STATS --- */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 ml-2">
            <Activity className="w-4 h-4 text-[var(--text-accent)]" />
            <h2 className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">Health Overview</h2>
          </div>
          <MagicBento
            enableStars={false}
            enableSpotlight={true}
            enableBorderGlow={true}
            cardData={stats}
            renderCard={(stat) => (
              <div className="flex flex-col justify-between h-full py-2">
                <div className="flex justify-between items-start">
                  <div className="p-2 rounded-lg bg-white/5">
                    <stat.icon className="w-5 h-5 text-[var(--text-accent)]" />
                  </div>
                  <span className="text-[10px] font-bold text-[var(--text-accent)] bg-[var(--text-accent)]/10 px-2 py-0.5 rounded-full">{stat.trend}</span>
                </div>
                <div className="mt-4">
                  <h4 className="text-3xl font-black tracking-tight">{stat.value}</h4>
                  <p className="text-xs opacity-50 font-medium uppercase tracking-wider">{stat.label}</p>
                </div>
              </div>
            )}
          />
        </section>

        {/* --- MAIN LAYOUT: TOOLS & TIMELINE --- */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
          <section className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2 ml-2">
              <FlaskConical className="w-4 h-4 text-[var(--text-accent)]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">AI Diagnostic Tools</h2>
            </div>
            <MagicBento
              enableStars={true}
              enableSpotlight={true}
              enableBorderGlow={true}
              particleCount={10}
              cols={3}
              cardData={features.map(f => ({ ...f, description: f.desc }))}
              renderCard={(card) => (
                <Link to={card.to} className="flex flex-col justify-between h-full group py-1">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2.5 rounded-xl bg-[var(--text-accent)]/10 group-hover:bg-[var(--text-accent)]/20 transition-all">
                      <card.icon className="w-6 h-6 text-[var(--text-accent)]" />
                    </div>
                    <span className="text-[10px] font-bold tracking-widest opacity-40 uppercase">{card.label}</span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2 group-hover:text-[var(--text-accent)] transition-colors">{card.title}</h3>
                    <p className="text-xs opacity-60 leading-relaxed line-clamp-2">{card.description}</p>
                  </div>
                </Link>
              )}
            />
          </section>

          <section className="lg:col-span-1 space-y-4">
            <div className="flex items-center gap-2 ml-2">
              <Clock className="w-4 h-4 text-[var(--text-accent)]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.3em] opacity-60">Recent Timeline</h2>
            </div>
            <MagicBento
              enableStars={false}
              enableSpotlight={true}
              enableBorderGlow={true}
              alignment="vertical"
              cardData={activities}
              renderCard={(act) => (
                <div className="flex gap-5 items-start h-full group cursor-pointer py-2">
                  <div className="relative flex flex-col items-center">
                    <div className="p-2 rounded-full bg-[var(--background-primary)] border border-[var(--text-accent)]/30 group-hover:scale-110 transition-transform z-10">
                      <act.icon className="w-4 h-4 text-[var(--text-accent)]" />
                    </div>
                    <div className="absolute top-10 w-[1px] h-10 bg-gradient-to-b from-[var(--text-accent)]/30 to-transparent" />
                  </div>
                  <div className="flex-1 pt-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="text-sm font-bold group-hover:text-[var(--text-accent)] transition-colors">{act.title}</h4>
                      <span className="text-[9px] opacity-40 font-bold uppercase">{act.time}</span>
                    </div>
                    <p className="text-[11px] opacity-50 leading-snug">{act.sub}</p>
                  </div>
                </div>
              )}
            />
          </section>
        </div>

        {/* --- FOOTER --- */}
        <footer className="pt-12 border-t border-white/5 text-center">
          <p className="text-[10px] text-[var(--text-muted)] max-w-xl mx-auto leading-relaxed opacity-50 uppercase tracking-widest">
            Arogya AI: Tech Demo Only. Verify all data with professionals.
          </p>
        </footer>

        {/* --- SURVEY MODAL --- */}
        {showSurvey && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-xl bg-black/40">
            <div className="bg-[#121212] border border-white/10 w-full max-w-md rounded-[40px] p-8 relative overflow-hidden">
              <button onClick={() => setShowSurvey(false)} className="absolute top-6 right-6 opacity-40 hover:opacity-100 transition-opacity">
                <X className="w-5 h-5" />
              </button>
              
              {!isCompleted ? (
                <div className="space-y-8 text-center">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--text-accent)]">Question {surveyStep + 1} of 5</p>
                    <h2 className="text-xl font-bold leading-tight">{surveyQuestions[surveyStep].q}</h2>
                  </div>

                  <div className="flex flex-col gap-3">
                    {surveyQuestions[surveyStep].type === "yesno" ? (
                      <>
                        <button onClick={handleNext} className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-[var(--text-accent)] hover:text-white transition-all font-bold">Yes, Absolutely</button>
                        <button onClick={handleNext} className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-red-500/20 transition-all font-bold">No, Not really</button>
                      </>
                    ) : (
                      <div className="flex justify-between px-2">
                        {[1, 2, 3, 4, 5].map(val => (
                          <button key={val} onClick={handleNext} className="w-12 h-12 rounded-full border border-white/10 flex items-center justify-center hover:bg-[var(--text-accent)] transition-colors font-bold">{val}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 animate-in fade-in zoom-in duration-500">
                  <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                  </div>
                  <h2 className="text-2xl font-black mb-2">Well Done!</h2>
                  <p className="opacity-60 text-sm">Your health data is synced. +1 Day added to your streak.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}