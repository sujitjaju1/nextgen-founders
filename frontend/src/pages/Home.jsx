import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Activity,
  ShieldCheck,
  Zap,
  HeartPulse,
  ImagePlus,
  ClipboardList,
  FlaskConical,
  MessageSquare,
  CalendarPlus,
  Github,
  Linkedin,
} from "lucide-react";
import Particles from "../components/Particles.jsx";

const features = [
  {
    title: "Medical Image AI",
    desc: "Advanced neural networks for instant X-ray and MRI classification.",
    icon: ImagePlus,
    gradient: "from-blue-600 to-cyan-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Symptom Analyser",
    desc: "AI-driven diagnosis based on real-time symptom processing.",
    icon: ClipboardList,
    gradient: "from-violet-600 to-purple-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Lab Report AI",
    desc: "Detailed breakdown of medical biomarkers from your digital reports.",
    icon: FlaskConical,
    gradient: "from-rose-600 to-pink-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "MedBot Chat",
    desc: "24/7 medical assistant for your health-related queries.",
    icon: MessageSquare,
    gradient: "from-amber-600 to-orange-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Specialist Booking",
    desc: "Seamlessly bridge the gap between AI diagnosis and human care.",
    icon: CalendarPlus,
    gradient: "from-emerald-600 to-teal-500",
    bg: "var(--background-secondary)",
  },
];

const team = [
  { name: "Student One", role: "Lead Developer", image: "https://i.pravatar.cc/150?u=1" },
  { name: "Student Two", role: "AI Specialist", image: "https://i.pravatar.cc/150?u=2" },
  { name: "Student Three", role: "UI/UX Designer", image: "https://i.pravatar.cc/150?u=3" },
  { name: "Student Four", role: "Backend Engineer", image: "https://i.pravatar.cc/150?u=4" },
];

export default function LandingPage() {
  return (
    <div className="bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500 selection:bg-[var(--accent)]/30 min-h-screen w-full">
      {/* --- HERO SECTION --- */}
      {/* h-screen forces it to 100% of the viewport height */}
      <section className="relative w-full h-screen min-h-[600px] overflow-hidden flex flex-col items-center justify-center">
        
        {/* Background Layer */}
        <div className="absolute inset-0 z-0">
          <div className="w-full h-full relative">
            <Particles
              particleColors={["#ffffff"]}
              particleCount={300}
              particleSpread={10}
              speed={0.1}
              particleBaseSize={100}
              moveParticlesOnHover
              alphaParticles={false}
              disableRotation={false}
              pixelRatio={1}
            />
          </div>
          {/* Theme overlay to keep text readable */}
          <div className="absolute inset-0 bg-[var(--background-primary)]/40 pointer-events-none"></div>
        </div>

        {/* Content Layer */}
        <div className="relative z-10 text-center px-6 flex flex-col items-center justify-center">
          <div className="mb-6 flex justify-center w-full">
            <p className="text-lg md:text-2xl font-mono text-[var(--accent)] animate-typewriter border-r-4 border-[var(--accent)] overflow-hidden whitespace-nowrap leading-relaxed w-fit mx-auto">
              Your Onestop solution to all health requirements
            </p>
          </div>
          
          <h1 className="text-6xl md:text-9xl font-black tracking-tighter text-[var(--text-main)] mb-10 drop-shadow-2xl">
            Arogya <span className="text-[var(--accent)]">AI</span>
          </h1>

          <Link
            to="/login-or-register"
            className="px-10 py-4 bg-[var(--accent)] text-white rounded-full font-bold shadow-xl hover:scale-105 transition-all flex items-center gap-2"
          >
            Get Started Free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>

        {/* Floating Scroll Indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce opacity-40 text-[10px] tracking-[0.3em] uppercase font-bold pointer-events-none">
          Scroll to Explore
        </div>
      </section>

      {/* --- SCROLL STACK FEATURES --- */}
      <section className="py-16 px-6 flex flex-col items-center">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-black mb-4">Powerful AI Features</h2>
          <p className="text-[var(--text-muted)] font-medium max-w-lg mx-auto">
            Precision diagnostics at your fingertips, powered by advanced machine learning.
          </p>
        </div>

        <div className="w-full h-full max-w-5xl flex flex-col gap-25">
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                top: `${80 + i * 5}px`, 
                backgroundColor: f.bg,
              }}
              className="sticky w-full h-full flex flex-col items-center text-center p-10 md:p-14 rounded-[3rem] border border-[var(--border)] shadow-2xl backdrop-blur-3xl transition-all duration-500 group"
            >
              <div className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${f.gradient} flex items-center justify-center mb-8 shadow-xl group-hover:scale-110 transition-transform`}>
                <f.icon className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-3xl md:text-5xl font-black mb-6 tracking-tight text-[var(--text-main)]">{f.title}</h2>
              <p className="text-[var(--text-muted)] text-lg md:text-xl font-medium leading-relaxed mb-10">{f.desc}</p>
              <button className="inline-flex items-center gap-3 text-[var(--accent)] font-bold text-lg hover:gap-5 transition-all">
                Explore Feature
                <span className="p-2 rounded-full border border-[var(--accent)]">
                  <ArrowRight className="w-5 h-5" />
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* --- ABOUT US --- */}
      <section className="py-32 px-6 bg-[var(--background-secondary)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
            <div>
              <div className="inline-block px-4 py-1 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold mb-4 uppercase tracking-widest">
                Who We Are
              </div>
              <h2 className="text-4xl md:text-6xl font-black mb-6 leading-tight">
                Built in Pune, <br />
                For the <span className="text-[var(--accent)]">World.</span>
              </h2>
            </div>
            <div className="text-[var(--text-muted)] text-lg md:text-xl font-medium leading-relaxed">
              <p className="mb-6">We are a passionate team of 4 students from Pune dedicated to revolutionizing digital healthcare.</p>
              <p>Combining the spirit of Pune's innovation with cutting-edge AI, we've built Arogya AI to bridge the gap between symptoms and solutions.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {team.map((member, i) => (
              <div key={i} className="group flex flex-col items-center text-center">
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-[var(--accent)] rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-all duration-500 group-hover:scale-125"></div>
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-2 border-[var(--border)] group-hover:border-[var(--accent)] transition-all duration-500 relative z-10 grayscale hover:grayscale-0"
                  />
                </div>
                <h4 className="text-xl font-bold mb-1 text-[var(--text-main)]">{member.name}</h4>
                <p className="text-[var(--accent)] text-sm font-medium uppercase tracking-wider mb-4">{member.role}</p>
                <div className="flex gap-4 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--text-muted)]">
                  <Linkedin className="w-4 h-4 cursor-pointer hover:text-[var(--accent)]" />
                  <Github className="w-4 h-4 cursor-pointer hover:text-[var(--accent)]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- TRUST BAR --- */}
      <div className="max-w-5xl mx-auto px-6 py-20 flex flex-wrap justify-center gap-8 md:gap-16 opacity-40 grayscale pointer-events-none text-[var(--text-main)]">
        <div className="flex items-center gap-2 font-bold"><ShieldCheck className="w-5 h-5 text-[var(--accent)]" /> HIPAA Compliant</div>
        <div className="flex items-center gap-2 font-bold"><Zap className="w-5 h-5 text-[var(--accent)]" /> Instant Analysis</div>
        <div className="flex items-center gap-2 font-bold"><HeartPulse className="w-5 h-5 text-[var(--accent)]" /> Doctor Verified</div>
      </div>

      {/* --- CTA SECTION --- */}
      <section className="px-6 pb-24 flex justify-center">
        <div className="w-full max-w-5xl bg-[#132D27] rounded-[3.5rem] p-12 md:p-20 text-center text-white relative overflow-hidden shadow-2xl">
          <h2 className="text-4xl md:text-6xl font-black mb-8 leading-tight">Ready to prioritize <br /> your health?</h2>
          <Link to="/login-or-register" className="inline-flex px-12 py-5 bg-white text-[#132D27] rounded-full font-black text-lg hover:scale-105 transition-transform">
            Join Arogya AI Today
          </Link>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="py-12 border-t border-[var(--border)] text-center px-6">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Activity className="w-6 h-6 text-[var(--accent)]" />
          <span className="font-black text-xl tracking-tight text-[var(--text-main)]">Arogya <span className="text-[var(--accent)]">AI</span></span>
        </div>
        <p className="max-w-xl mx-auto text-xs text-[var(--text-muted)] opacity-70 leading-relaxed">
          Arogya AI is an assistive tool and does not provide clinical diagnosis.
        </p>
      </footer>

      <style
        dangerouslySetInnerHTML={{
          __html: `
            @keyframes typing { from { width: 0 } to { width: 100% } }
            @keyframes blink-caret { from, to { border-color: transparent } 50% { border-color: var(--accent) } }
            .animate-typewriter {
                animation: typing 3.5s steps(45, end) forwards, blink-caret 0.75s step-end infinite;
            }
          `,
        }}
      />
    </div>
  );
}