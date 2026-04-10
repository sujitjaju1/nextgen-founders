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
  FileText,
  Lock,
  Github,
  Linkedin,
  CheckCircle2,
} from "lucide-react";
import Particles from "../../components/Particles.jsx";

const features = [
  {
    title: "Radiology Co-Pilot",
    desc: "Neural networks designed to provide preliminary findings for X-rays and MRIs, reducing radiologist review time by up to 40%.",
    icon: ImagePlus,
    gradient: "from-blue-600 to-cyan-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Automated Triage AI",
    desc: "Process patient symptoms in real-time to categorize urgency, ensuring critical cases reach your desk faster.",
    icon: ClipboardList,
    gradient: "from-violet-600 to-purple-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Biomarker Insight",
    desc: "Instant breakdown of lab reports with trend analysis and clinical flagging of out-of-range parameters.",
    icon: FlaskConical,
    gradient: "from-rose-600 to-pink-500",
    bg: "var(--background-secondary)",
  },
  {
    title: "Clinical Assistant (LLM)",
    desc: "A medical-grade assistant to help draft discharge summaries and research rare drug interactions.",
    icon: MessageSquare,
    gradient: "from-amber-600 to-orange-500",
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
      <section className="relative w-full h-screen min-h-[700px] overflow-hidden flex flex-col items-center justify-center">
        {/* Background Layer */}
        <div className="absolute inset-0 z-0">
          <div className="w-full h-full relative">
            <Particles
              particleColors={["#ffffff"]}
              particleCount={200}
              speed={0.1}
              moveParticlesOnHover
              alphaParticles={true}
              pixelRatio={1}
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[var(--background-primary)]"></div>
        </div>

        {/* Content Layer */}
        <div className="relative z-10 text-center px-6 max-w-5xl">
          <div className="mb-6 flex justify-center">
            <span className="px-4 py-1.5 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-sm font-bold tracking-wide flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
              Next-Gen Clinical Decision Support
            </span>
          </div>
          
          <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-[var(--text-main)] mb-6">
            Augmenting <span className="text-[var(--accent)]">Clinical</span> Expertise
          </h1>
          
          <p className="text-xl md:text-2xl text-[var(--text-muted)] font-medium mb-10 max-w-3xl mx-auto leading-relaxed">
            Arogya AI provides doctors with the data-driven insights needed to reduce burnout and improve patient outcomes.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/signup"
              className="px-10 py-4 bg-[var(--accent)] text-white rounded-full font-bold shadow-xl hover:scale-105 transition-all flex items-center gap-2"
            >
              Get Started for Free <ArrowRight className="w-5 h-5" />
            </Link>
            <button className="px-10 py-4 bg-transparent border border-[var(--border)] rounded-full font-bold hover:bg-[var(--text-main)] hover:text-[var(--background-primary)] transition-all">
              Request Clinical Whitepaper
            </button>
          </div>
        </div>

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 opacity-30 animate-bounce">
          <p className="text-[10px] uppercase tracking-widest font-bold">Explore the Ecosystem</p>
        </div>
      </section>

      {/* --- DOCTOR-CENTRIC VALUE PROP --- */}
      <section className="py-24 px-6 border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
          <div className="flex flex-col items-center">
            <div className="mb-4 p-4 rounded-2xl bg-blue-500/10 text-blue-500">
              <Zap className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold mb-2">Reduce Admin Load</h3>
            <p className="text-[var(--text-muted)] text-sm">Automate preliminary charting and summaries, giving you back 2+ hours daily.</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="mb-4 p-4 rounded-2xl bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold mb-2">HIPAA Compliant</h3>
            <p className="text-[var(--text-muted)] text-sm">Enterprise-grade encryption and data privacy measures for total patient security.</p>
          </div>
          <div className="flex flex-col items-center">
            <div className="mb-4 p-4 rounded-2xl bg-purple-500/10 text-purple-500">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold mb-2">Evidence-Based</h3>
            <p className="text-[var(--text-muted)] text-sm">Models trained on validated clinical datasets for high-precision diagnostic support.</p>
          </div>
        </div>
      </section>

      {/* --- SCROLL STACK FEATURES --- */}
      <section className="py-24 px-6 flex flex-col items-center">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-black mb-4">A Full Clinical Suite</h2>
          <p className="text-[var(--text-muted)] font-medium max-w-lg mx-auto">
            Tools designed to integrate into your workflow, not complicate it.
          </p>
        </div>

        <div className="w-full max-w-5xl flex flex-col gap-24">
          {features.map((f, i) => (
            <div
              key={i}
              style={{
                top: `${100 + i * 15}px`, 
                backgroundColor: f.bg,
              }}
              className="sticky w-full flex flex-col md:flex-row items-center gap-10 p-10 md:p-16 rounded-[3rem] border border-[var(--border)] shadow-2xl backdrop-blur-3xl"
            >
              <div className={`w-24 h-24 shrink-0 rounded-3xl bg-gradient-to-br ${f.gradient} flex items-center justify-center shadow-xl`}>
                <f.icon className="w-12 h-12 text-white" />
              </div>
              <div>
                <h2 className="text-3xl md:text-5xl font-black mb-6 tracking-tight">{f.title}</h2>
                <p className="text-[var(--text-muted)] text-lg md:text-xl font-medium mb-8 leading-relaxed">{f.desc}</p>
                <button className="flex items-center gap-3 text-[var(--accent)] font-bold hover:underline">
                  View Accuracy Benchmarks <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* --- THE PUNE STORY (ABOUT US) --- */}
      <section className="py-32 px-6 bg-[var(--background-secondary)] border-y border-[var(--border)]">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
            <div>
              <div className="inline-block px-4 py-1 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-xs font-bold mb-4 uppercase tracking-widest">
                Our Mission
              </div>
              <h2 className="text-4xl md:text-6xl font-black mb-6 leading-tight">
                Empowering India's <br /> Healthcare <span className="text-[var(--accent)]">Backbone.</span>
              </h2>
            </div>
            <div className="text-[var(--text-muted)] text-lg md:text-xl font-medium leading-relaxed">
              <p className="mb-6">Born in Pune's tech ecosystem, we are a team of students focused on solving the clinician burnout crisis.</p>
              <p>We believe AI shouldn't replace doctors, but should serve as the ultimate assistant—handling the data so you can handle the care.</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
            {team.map((member, i) => (
              <div key={i} className="group flex flex-col items-center text-center">
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-[var(--accent)] rounded-full blur-2xl opacity-0 group-hover:opacity-20 transition-all duration-500"></div>
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-32 h-32 md:w-40 md:h-40 rounded-full object-cover border-2 border-[var(--border)] group-hover:border-[var(--accent)] transition-all grayscale hover:grayscale-0"
                  />
                </div>
                <h4 className="text-xl font-bold text-[var(--text-main)]">{member.name}</h4>
                <p className="text-[var(--accent)] text-xs font-bold uppercase tracking-widest">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* --- CTA SECTION --- */}
      <section className="px-6 py-32 flex justify-center">
        <div className="w-full max-w-5xl bg-[#132D27] rounded-[3.5rem] p-12 md:p-24 text-center text-white relative overflow-hidden shadow-2xl">
          <h2 className="text-4xl md:text-6xl font-black mb-8 leading-tight">Ready to transform your practice?</h2>
          <div className="flex flex-wrap justify-center gap-6">
            <Link to="/signup" className="px-12 py-5 bg-[var(--accent)] text-white rounded-full font-black text-lg hover:scale-105 transition-all">
              Join the Pro Pilot
            </Link>
            <button className="px-12 py-5 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-full font-black text-lg hover:bg-white/20 transition-all">
              Schedule a Demo
            </button>
          </div>
          <p className="mt-8 text-white/50 text-sm font-medium">No credit card required. HIPAA-Ready.</p>
        </div>
      </section>

      {/* --- FOOTER --- */}
      <footer className="py-12 border-t border-[var(--border)] text-center px-6">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Activity className="w-6 h-6 text-[var(--accent)]" />
          <span className="font-black text-xl text-[var(--text-main)]">Arogya <span className="text-[var(--accent)]">Pro</span></span>
        </div>
        <p className="max-w-xl mx-auto text-xs text-[var(--text-muted)] opacity-70 mb-4">
          Arogya AI is a Clinical Decision Support System (CDSS) designed for medical professionals. It is not a replacement for professional medical judgment.
        </p>
        <div className="flex justify-center gap-6 text-[var(--text-muted)]">
          <Link to="/privacy" className="hover:text-[var(--accent)] transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-[var(--accent)] transition-colors">Terms of Service</Link>
          <Link to="/compliance" className="hover:text-[var(--accent)] transition-colors">Compliance</Link>
        </div>
      </footer>
    </div>
  );
}