import React, { useState, useEffect } from "react";
import { 
  Star, MessageSquare, Send, CheckCircle, 
  TrendingUp, Users, Award, BarChart3, PieChart, ArrowLeft, Loader2
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import styles from "../../style/styles.json";
import { applyTheme } from "../../utils/themeHelper";
import api from "../../api/axios";
import toast from "react-hot-toast";

export default function PatientReviews() {
  const [reviews, set_reviews] = useState([]);
  const [selected_review, set_selected_review] = useState(null);
  const [temp_reply, set_temp_reply] = useState("");
  const [loading, set_loading] = useState(true);
  const [doctor, set_doctor] = useState(null);

  const [is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" || 
           (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  useEffect(() => {
    const themeData = is_dark ? styles.themes.dark : styles.themes.light;
    applyTheme(themeData);
  }, [is_dark]);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      set_loading(true);
      const doctorData = JSON.parse(localStorage.getItem("doctor") || "{}");
      
      if (!doctorData.doctor_id) {
        toast.error("Doctor profile not found");
        return;
      }

      set_doctor(doctorData);
      
      const response = await api.get(`/reviews/doctor/${doctorData.doctor_id}`);
      const reviewsData = response.data || [];
      
      // Map API reviews to component format
      const formattedReviews = reviewsData.map(r => ({
        id: r.id,
        doctor_id: r.doctor_id,
        user_id: r.user_id,
        rating: r.rating,
        date: new Date(r.created_at).toLocaleDateString(),
        comment: r.comment,
        replied: false,
        reply_text: "",
        created_at: r.created_at
      }));
      
      set_reviews(formattedReviews);
    } catch (error) {
      console.error("Error loading reviews:", error);
      toast.error("Failed to load reviews. Using demo data.");
      // Fallback to demo data
      set_reviews([
        { id: 1, name: "Sneha Rao", rating: 5, date: "2 days ago", comment: "Very patient doctor. Explained everything clearly.", replied: false, reply_text: "" },
        { id: 2, name: "Amit Patel", rating: 4, date: "1 week ago", comment: "Great experience, waiting time was long.", replied: false, reply_text: "" },
      ]);
    } finally {
      set_loading(false);
    }
  };

  const handle_send_reply = () => {
    if (!temp_reply.trim()) return;
    const updated = reviews.map(r => 
      r.id === selected_review.id ? { ...r, replied: true, reply_text: temp_reply } : r
    );
    set_reviews(updated);
    set_selected_review({ ...selected_review, replied: true, reply_text: temp_reply });
    set_temp_reply("");
    toast.success("Reply sent");
  };

  const rating_stats = [
    { stars: 5, count: reviews.filter(r => r.rating === 5).length, color: "#10b981" },
    { stars: 4, count: reviews.filter(r => r.rating === 4).length, color: "#34d399" },
    { stars: 3, count: reviews.filter(r => r.rating === 3).length, color: "#fbbf24" },
    { stars: 2, count: reviews.filter(r => r.rating === 2).length, color: "#f87171" },
    { stars: 1, count: reviews.filter(r => r.rating === 1).length, color: "#ef4444" },
  ];

  const avg_rating = reviews.length > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4 flex items-center justify-center bg-[var(--background-primary)] text-[var(--text-main)]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-[var(--text-accent)] animate-spin" />
          <p className="text-sm font-bold">Loading reviews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 md:px-8 lg:px-12 transition-colors duration-700 bg-[var(--background-primary)] text-[var(--text-main)]">
      
      <div className="max-w-7xl mx-auto h-[calc(100vh-160px)] flex flex-col">
        
        {/* 🔹 Top Stats Bar */}
        <header className="mb-8 grid grid-cols-2 md:grid-cols-4 gap-4 p-6 rounded-[2.5rem] border border-[var(--border)] backdrop-blur-md bg-[var(--background-island)] bg-opacity-80">
          <div className="flex items-center gap-4 px-4 border-r border-[var(--border)] border-opacity-40">
            <div className="text-4xl font-black text-[var(--accent)]">{avg_rating}</div>
            <div>
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={12} fill={i < Math.round(avg_rating) ? "currentColor" : "none"} />
                  ))}
                </div>
                <p className="text-[10px] font-black uppercase opacity-40">Avg Rating</p>
            </div>
          </div>
          <StatItem icon={<Users className="text-emerald-500" />} label="Total Reviews" value={reviews.length.toString()} />
          <StatItem icon={<TrendingUp className="text-blue-500" />} label="Recent" value={reviews.filter(r => r.rating >= 4).length.toString()} />
          <StatItem icon={<Award className="text-purple-500" />} label="5-Star Reviews" value={reviews.filter(r => r.rating === 5).length.toString()} />
        </header>

        <div className="flex-1 flex gap-8 overflow-hidden">
          
          {/* 📑 Left Side: Review List */}
          <div className="w-full md:w-1/3 flex flex-col gap-4 overflow-y-auto pr-2 custom-scrollbar">
            <div className="flex justify-between items-center px-2 mb-2">
                <h2 className="text-xs font-black uppercase tracking-[0.3em] opacity-40">Recent Feedback</h2>
                {selected_review && (
                    <button onClick={() => set_selected_review(null)} className="flex items-center gap-1 text-[10px] font-black uppercase text-[var(--accent)] hover:underline">
                      <ArrowLeft size={10}/> View Stats
                    </button>
                )}
            </div>
            {reviews.map((review) => (
              <motion.div 
                key={review.id}
                onClick={() => set_selected_review(review)}
                className={`p-6 rounded-[2rem] border transition-all cursor-pointer ${
                  selected_review?.id === review.id 
                  ? 'border-[var(--accent)] bg-[var(--background-island)] shadow-xl scale-[1.02]' 
                  : 'border-[var(--border)] bg-[var(--background-island)] bg-opacity-40 opacity-70 hover:opacity-100'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="font-bold text-sm">{review.name}</span>
                  <div className="flex items-center text-amber-400 gap-1 font-black text-xs">
                    <Star size={12} fill="currentColor" /> {review.rating}
                  </div>
                </div>
                <p className="text-xs line-clamp-2 opacity-60 mb-4 leading-relaxed">{review.comment}</p>
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-black uppercase opacity-30 tracking-widest">{review.date}</span>
                  {review.replied && (
                    <div className="flex items-center gap-1 text-emerald-500 text-[9px] font-black uppercase">
                      Replied <CheckCircle size={12} />
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          {/* 🔍 Right Side: Detail OR Analytics */}
          <div className="hidden md:flex flex-1 flex-col p-12 rounded-[3.5rem] border border-[var(--border)] shadow-2xl overflow-y-auto bg-[var(--background-island)] relative">
            
            <AnimatePresence mode="wait">
              {selected_review ? (
                // --- REVIEW DETAIL VIEW ---
                <motion.div 
                  key="detail" 
                  initial={{ opacity: 0, x: 20 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  exit={{ opacity: 0, x: -20 }} 
                  className="h-full flex flex-col"
                >
                  <div className="flex justify-between items-start mb-12">
                    <div className="flex gap-6 items-center">
                      <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-tr from-[var(--accent)] to-cyan-500 flex items-center justify-center text-white text-3xl font-black shadow-lg">
                        {selected_review.name.charAt(0)}
                      </div>
                      <div>
                        <h2 className="text-3xl font-black">{selected_review.name}</h2>
                        <div className="flex gap-1 text-amber-400 mt-2">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={18} fill={i < selected_review.rating ? "currentColor" : "none"} />
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-black opacity-30 uppercase tracking-widest">{selected_review.date}</span>
                  </div>

                  <div className="flex-1 flex flex-col">
                    <div className="relative mb-12">
                      <span className="absolute -top-6 -left-4 text-6xl opacity-10 font-serif">“</span>
                      <p className="text-2xl font-medium leading-relaxed italic opacity-90">
                        {selected_review.comment}
                      </p>
                    </div>

                    {selected_review.replied ? (
                      <div className="mt-auto p-8 rounded-[2.5rem] border-l-8 border-[var(--accent)] bg-[var(--background-primary)] bg-opacity-50">
                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[var(--accent)] mb-4">Official Response</p>
                        <p className="text-lg font-bold italic opacity-80 leading-relaxed">"{selected_review.reply_text}"</p>
                      </div>
                    ) : (
                      <div className="mt-auto space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-widest opacity-40 ml-2">Write a response</h3>
                        <div className="relative">
                          <textarea 
                            className="w-full p-8 rounded-[2.5rem] border border-[var(--border)] bg-[var(--background-primary)] text-[var(--text-main)] outline-none focus:border-[var(--accent)] transition-all h-44 text-lg font-medium"
                            placeholder={`Type your reply to ${selected_review.name}...`}
                            value={temp_reply}
                            onChange={(e) => set_temp_reply(e.target.value)}
                          />
                          <button 
                            onClick={handle_send_reply} 
                            className="absolute bottom-6 right-6 flex items-center gap-3 px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest shadow-2xl transition-all hover:scale-105 bg-[var(--accent)] text-white"
                          >
                            <Send size={16} /> Send Reply
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                // --- RATING ANALYTICS VIEW ---
                <motion.div 
                  key="analytics" 
                  initial={{ opacity: 0, y: 30 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  className="h-full flex flex-col"
                >
                  <div className="mb-12">
                    <h2 className="text-4xl font-black mb-3">Rating <span className="text-[var(--accent)]">Breakdown</span></h2>
                    <p className="text-sm opacity-50 font-medium">Performance metrics based on 1,284 verified patient encounters.</p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center flex-1">
                    {/* Progress Bars */}
                    <div className="space-y-8">
                      {rating_stats.map((stat) => (
                        <div key={stat.stars} className="space-y-3">
                          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest opacity-60">
                            <span>{stat.stars} Star Rating</span>
                            <span>{((stat.count / 1284) * 100).toFixed(0)}%</span>
                          </div>
                          <div className="h-3 w-full rounded-full bg-[var(--background-primary)] overflow-hidden border border-[var(--border)] border-opacity-20">
                            <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${(stat.count / 1284) * 100}%` }} 
                                transition={{ duration: 1.5, ease: "circOut" }}
                                className="h-full rounded-full" 
                                style={{ backgroundColor: stat.color }} 
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Fun Stats Cards */}
                    <div className="grid grid-cols-2 gap-6">
                        <div className="p-8 rounded-[2.5rem] border border-[var(--border)] border-dashed flex flex-col items-center justify-center text-center bg-[var(--background-primary)] bg-opacity-30">
                            <div className="p-4 rounded-2xl bg-emerald-500/10 mb-4 text-emerald-500">
                              <PieChart size={32} />
                            </div>
                            <h4 className="font-black text-3xl">94%</h4>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mt-1">Satisfaction</p>
                        </div>
                        <div className="p-8 rounded-[2.5rem] border border-[var(--border)] border-dashed flex flex-col items-center justify-center text-center bg-[var(--background-primary)] bg-opacity-30">
                            <div className="p-4 rounded-2xl bg-blue-500/10 mb-4 text-blue-500">
                              <BarChart3 size={32} />
                            </div>
                            <h4 className="font-black text-3xl">+42</h4>
                            <p className="text-[9px] font-black uppercase tracking-widest opacity-40 mt-1">Growth Score</p>
                        </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { 
          background: var(--border); 
          border-radius: 20px; 
        }
      `}</style>
    </div>
  );
}

function StatItem({ icon, label, value }) {
  return (
    <div className="flex items-center gap-4 px-4 border-r border-[var(--border)] border-opacity-40 last:border-0">
        <div className="p-3 rounded-xl bg-[var(--background-primary)]">
          {icon}
        </div>
        <div>
           <p className="font-black text-xl leading-none mb-1">{value}</p>
           <p className="text-[9px] font-black uppercase opacity-40 tracking-widest">{label}</p>
        </div>
    </div>
  );
}