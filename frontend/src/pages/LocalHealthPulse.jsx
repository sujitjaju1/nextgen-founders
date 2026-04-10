import { useState, useEffect } from "react";
import { 
  MapPin, AlertTriangle, Wind, Droplets, 
  ChevronDown, ChevronUp, Activity, User, 
  CheckCircle2, Info, Map as MapIcon, TrendingUp,
  ShieldAlert, Zap, Bell, Target
} from "lucide-react";

// --- MOCK DATA ---
const MOCK_DATA = {
  lastUpdated: '07 Apr 2026, 05:30 PM',
  userLocation: 'Sarasnagar, Ahmednagar',
  pincode: '414001',
  overallRisk: 'high',

  activeAlerts: [
    { id: 1, type: 'civic', icon: <ShieldAlert size={24} />, title: 'Drainage work in progress', area: 'Vrundavan Colony', since: '3 days ago', reportedBy: '14 residents', riskLevel: 'high', color: '#E8593C' },
    { id: 2, type: 'weather', icon: <Droplets size={24} />, title: 'Unseasonal rain alert', area: 'Savedi Road', since: 'Yesterday', reportedBy: 'Weather data', riskLevel: 'high', color: '#3B8BD4' },
    { id: 3, type: 'civic', icon: <Wind size={24} />, title: 'High Dust Levels', area: 'Jail Road', since: '1 week ago', reportedBy: '7 residents', riskLevel: 'medium', color: '#BA7517' },
  ],

  diseaseRisks: [
    { id: 1, name: 'Gastroenteritis', localName: 'Stomach Infection', riskLevel: 'high', riskScore: 87, casesNearby: 23, reason: 'Open drainage + contaminated water source in Vrundavan Colony area', symptoms: ['Loose motion', 'Stomach cramps', 'Vomiting'], precautions: ['Drink only boiled water', 'Avoid street food', 'Wash hands before eating'], specialist: 'General Physician', color: '#E8593C' },
    { id: 2, name: 'Typhoid', localName: 'Typhoid Fever', riskLevel: 'high', riskScore: 74, casesNearby: 8, reason: 'Waterborne risk elevated due to drainage contamination', symptoms: ['Prolonged fever', 'Headache'], precautions: ['Avoid unknown water sources', 'Eat freshly cooked food'], specialist: 'Infectious Disease', color: '#E8593C' },
    { id: 3, name: 'Dengue', localName: 'Dengue Fever', riskLevel: 'medium', riskScore: 58, casesNearby: 5, reason: 'Waterlogging after rain creates breeding grounds', symptoms: ['High fever', 'Joint pain', 'Rash'], precautions: ['Use mosquito repellent', 'Wear full-sleeves'], specialist: 'General Physician', color: '#BA7517' },
  ],

  trendingSymptoms: [
    { symptom: 'Loose motion', count: 23, change: '+8 this week' },
    { symptom: 'Vomiting', count: 19, change: '+6 this week' },
    { symptom: 'Fever', count: 31, change: '+3 this week' },
  ],

  nearbyHotspots: [
    { name: 'Vrundavan Colony', risk: 'high', distance: '0.3 km', cases: 12, x: 52, y: 38 },
    { name: 'Station Road', risk: 'high', distance: '0.8 km', cases: 7, x: 44, y: 55 },
    { name: 'Savedi', risk: 'medium', distance: '2.1 km', cases: 5, x: 68, y: 22 },
    { name: 'Jail Road', risk: 'medium', distance: '1.4 km', cases: 4, x: 35, y: 44 },
  ],
};

const RISK_CONFIG = {
  high:   { label: 'High Risk',   dot: 'var(--semantic-error)' },
  medium: { label: 'Medium Risk', dot: 'var(--semantic-warning)' },
  low:    { label: 'Low Risk',    dot: 'var(--semantic-success)' },
};

// --- HELPER COMPONENTS ---

function RiskBadge({ level }) {
  const cfg = RISK_CONFIG[level];
  return (
    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border transition-all"
          style={{ backgroundColor: `${cfg.dot}15`, color: cfg.dot, borderColor: `${cfg.dot}30` }}>
      <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

function HotspotMap({ hotspots, userLocation }) {
  const [hovered, setHovered] = useState(null);
  return (
    <div className="relative w-full aspect-video bg-black/5 dark:bg-white/5 rounded-[3rem] border border-[var(--border)] overflow-hidden cursor-crosshair group">
      <div className="absolute top-6 left-6 z-10 flex items-center gap-2 px-4 py-2 bg-[var(--background-secondary)] rounded-full border border-[var(--border)] shadow-xl">
        <Target size={14} className="text-[var(--semantic-success)] animate-pulse" />
        <span className="text-[10px] font-black uppercase tracking-widest">{userLocation}</span>
      </div>
      <svg viewBox="0 0 100 60" className="w-full h-full p-10" preserveAspectRatio="xMidYMid meet">
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map(v => (
          <line key={v} x1={v} y1="0" x2={v} y2="60" stroke="var(--border)" strokeWidth="0.1" opacity="0.3" />
        ))}
        <circle cx="50" cy="30" r="10" fill="none" stroke="var(--semantic-success)" strokeWidth="0.1" strokeDasharray="1 1" opacity="0.4" />
        <circle cx="50" cy="30" r="20" fill="none" stroke="var(--semantic-warning)" strokeWidth="0.1" strokeDasharray="1 1" opacity="0.3" />
        <circle cx="50" cy="30" r="30" fill="none" stroke="var(--semantic-error)" strokeWidth="0.1" strokeDasharray="1 1" opacity="0.2" />
        {hotspots.map((h, i) => {
          const cfg = RISK_CONFIG[h.risk];
          const isHov = hovered === i;
          return (
            <g key={i} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(null)}>
              <circle cx={h.x} cy={h.y} r={isHov ? 6 : 4} fill={cfg.dot} opacity="0.2" className="animate-pulse" />
              <circle cx={h.x} cy={h.y} r={isHov ? 2.5 : 1.8} fill={cfg.dot} stroke="white" strokeWidth="0.5" />
              {isHov && (
                <g className="animate-in fade-in duration-300">
                  <rect x={h.x - 12} y={h.y - 12} width="24" height="8" rx="2" fill="var(--background-secondary)" stroke="var(--border)" strokeWidth="0.2" />
                  <text x={h.x} y={h.y - 7} textAnchor="middle" fontSize="2.5" fill="var(--text-main)" fontWeight="900">{h.name}</text>
                </g>
              )}
            </g>
          );
        })}
        <g>
          <circle cx="50" cy="30" r="2.5" fill="var(--accent)" stroke="white" strokeWidth="0.8" />
          <circle cx="50" cy="30" r="5" fill="var(--accent)" opacity="0.2" className="animate-ping" />
        </g>
      </svg>
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 p-4 bg-[var(--background-secondary)]/80 backdrop-blur-md rounded-2xl border border-[var(--border)]">
        {['high', 'medium', 'low'].map(r => (
          <div key={r} className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: RISK_CONFIG[r].dot }} />
            <span className="text-[8px] font-black uppercase opacity-60">{r} zone</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DiseaseCard({ disease, isExpanded, onToggle }) {
  const cfg = RISK_CONFIG[disease.riskLevel];
  return (
    <div 
      onClick={onToggle}
      className={`group cursor-pointer rounded-[2.5rem] border p-8 transition-all duration-500 hover:shadow-2xl ${isExpanded ? 'scale-[1.02] shadow-xl' : 'hover:-translate-y-1'}`}
      style={{ backgroundColor: "var(--background-secondary)", borderColor: isExpanded ? cfg.dot : "var(--border)" }}
    >
      <div className="flex justify-between items-start mb-6">
        <div>
          <div className="text-2xl font-black leading-tight mb-1">{disease.name}</div>
          <div className="text-[10px] font-black opacity-40 uppercase tracking-widest">{disease.localName}</div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <RiskBadge level={disease.riskLevel} />
          <span className="text-[10px] font-bold opacity-60 flex items-center gap-1"><User size={10} /> {disease.casesNearby} reports</span>
        </div>
      </div>
      <div className="space-y-2 mb-6">
        <div className="flex justify-between text-[10px] font-black uppercase opacity-40"><span>Severity Score</span><span>{disease.riskScore}%</span></div>
        <div className="h-2 w-full bg-black/5 dark:bg-white/5 rounded-full overflow-hidden text-transparent">.
          <div className="h-full rounded-full transition-all duration-1000" style={{ width: `${disease.riskScore}%`, backgroundColor: cfg.dot }} />
        </div>
      </div>
      {isExpanded && (
        <div className="mt-6 pt-6 border-t space-y-6 animate-in fade-in slide-in-from-top-4 duration-500" style={{ borderColor: "var(--border)" }}>
          <div className="flex gap-4 p-5 rounded-3xl bg-[var(--accent)]/5 border border-[var(--accent)]/10 text-sm leading-relaxed">
            <Info size={20} className="shrink-0 text-[var(--accent)]" />
            <span style={{ color: "var(--text-main)" }} className="font-medium">{disease.reason}</span>
          </div>
          <div className="space-y-3">
            <div className="text-[10px] font-black uppercase opacity-40 tracking-widest">Safety Guidelines</div>
            <div className="grid grid-cols-1 gap-2">
              {disease.precautions.map((p, i) => (
                <div key={i} className="flex items-center gap-3 text-xs font-bold p-3 rounded-2xl bg-black/5 dark:bg-white/5">
                  <CheckCircle2 size={16} className="text-[var(--semantic-success)] shrink-0" /> {p}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="mt-4 flex justify-center opacity-30 group-hover:opacity-100 transition-opacity">
        {isExpanded ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
      </div>
    </div>
  );
}

// --- MAIN PAGE ---
export default function LocalHealthPulse() {
  const [expandedCard, setExpandedCard] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState('');
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const d = MOCK_DATA;

  const handleReport = () => {
    if (!selectedIssue) return;
    setReportSubmitted(true);
    setTimeout(() => setReportSubmitted(false), 3000);
    setSelectedIssue('');
  };

  return (
    <div className="min-h-screen pt-32 pb-20 px-6 lg:px-16 transition-colors duration-500"
         style={{ backgroundColor: "var(--background-primary)", color: "var(--text-main)" }}>
      
      <div className="max-w-7xl mx-auto space-y-16">
        {/* HERO SECTION */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-black uppercase tracking-widest border border-[var(--accent)]/20 shadow-sm">
              <Zap size={14} fill="currentColor" /> Community Health Network
            </div>
            <h1 className="text-7xl font-black tracking-tighter leading-[0.85]">Real-time <br/><span className="text-[var(--accent)]">Health Pulse.</span></h1>
            <p className="flex items-center gap-3 text-xl font-bold opacity-60"><MapPin size={24} className="text-[var(--semantic-error)]" />{d.userLocation} • {d.pincode}</p>
          </div>
          <div className="p-8 rounded-[3rem] border bg-[var(--background-secondary)] shadow-xl flex items-center gap-6" style={{ borderColor: "var(--border)" }}>
             <div className="text-right">
                <div className="text-[10px] font-black opacity-40 uppercase tracking-widest mb-1">Status</div>
                <div className="text-3xl font-black uppercase leading-none">{d.overallRisk}</div>
             </div>
             <div className="w-16 h-16 rounded-full border-4 border-[var(--semantic-error)] border-t-transparent animate-spin-slow flex items-center justify-center">
                <Activity size={28} className="text-[var(--semantic-error)]" />
             </div>
          </div>
        </div>

        {/* ALERTS SECTION */}
        <div className="space-y-6">
          <h3 className="text-xs font-black uppercase tracking-widest opacity-40 flex items-center gap-2"><Bell size={14} /> Critical Neighborhood Alerts</h3>
          <div className="flex gap-8 overflow-x-auto pb-6 no-scrollbar snap-x snap-mandatory">
            {d.activeAlerts.map(alert => (
              <div key={alert.id} className="min-w-[340px] snap-center p-10 rounded-[3.5rem] border transition-all hover:shadow-2xl bg-[var(--background-secondary)]" style={{ borderColor: `${alert.color}40` }}>
                <div className="flex justify-between items-center mb-8">
                  <div className="p-4 rounded-[1.5rem]" style={{ backgroundColor: `${alert.color}15`, color: alert.color }}>{alert.icon}</div>
                  <RiskBadge level={alert.riskLevel} />
                </div>
                <h4 className="font-black text-2xl mb-2">{alert.title}</h4>
                <p className="text-sm font-bold opacity-50 mb-8 leading-relaxed">{alert.area}</p>
                <div className="pt-6 border-t border-[var(--border)] flex justify-between items-center">
                    <span className="text-[10px] font-black opacity-30 uppercase">{alert.since}</span>
                    <span className="text-[10px] font-black text-[var(--accent)] uppercase">{alert.reportedBy}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ANALYSIS GRID: MAP + TRENDS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest opacity-40 ml-4 flex items-center gap-2"><MapIcon size={14} /> Interactive Radar</h3>
            <HotspotMap hotspots={d.nearbyHotspots} userLocation={d.userLocation} />
          </div>
          <div className="lg:col-span-4 space-y-8 pt-10">
            <div className="rounded-[3.5rem] border p-10 bg-[var(--background-secondary)] shadow-sm" style={{ borderColor: "var(--border)" }}>
              <h3 className="text-xl font-black mb-10 flex items-center gap-3"><TrendingUp size={24} className="text-[var(--accent)]" /> Weekly Trends</h3>
              <div className="space-y-8">
                {d.trendingSymptoms.map((s, i) => (
                  <div key={i} className="flex justify-between items-center group">
                    <div className="flex items-center gap-5">
                      <div className="w-10 h-10 rounded-2xl bg-black/5 dark:bg-white/5 flex items-center justify-center text-xs font-black opacity-40 group-hover:bg-[var(--accent)] group-hover:text-white transition-all">0{i+1}</div>
                      <span className="font-black text-lg">{s.symptom}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black leading-none">{s.count}</div>
                      <div className="text-[10px] font-black text-[var(--semantic-success)] uppercase mt-1">{s.change}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RISK CARDS SECTION */}
        <div className="space-y-10 pt-10">
          <div className="flex items-end justify-between px-6">
             <h3 className="text-5xl font-black tracking-tight">Active Risks</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
            {d.diseaseRisks.map(disease => (
              <DiseaseCard key={disease.id} disease={disease} isExpanded={expandedCard === disease.id} onToggle={() => setExpandedCard(expandedCard === disease.id ? null : disease.id)} />
            ))}
          </div>
        </div>

        {/* ACTION CARD */}
        <div className="rounded-[5rem] p-20 bg-[var(--accent)] text-white shadow-2xl flex flex-col lg:flex-row items-center gap-16 relative overflow-hidden">
            <div className="flex-1 space-y-8 relative z-10 text-center lg:text-left">
              <h2 className="text-6xl font-black tracking-tighter leading-[0.85]">Spotted <br/>a Hazard?</h2>
              <p className="text-2xl opacity-80 font-medium max-w-md">Help your community stay safe. Anonymous reports alert others instantly.</p>
            </div>
            <div className="flex-1 w-full max-w-lg space-y-8 relative z-10">
              <div className="grid grid-cols-2 gap-4">
                {['Drainage', 'Waterlog', 'Dust', 'Waste'].map(opt => (
                  <button key={opt} onClick={() => setSelectedIssue(opt)} className={`py-5 rounded-[2.5rem] text-sm font-black transition-all border-2 ${selectedIssue === opt ? 'bg-white text-[var(--accent)] border-white shadow-2xl scale-105' : 'bg-transparent border-white/20 hover:border-white'}`}>{opt}</button>
                ))}
              </div>
              <button onClick={handleReport} disabled={!selectedIssue || reportSubmitted} className="w-full py-8 rounded-[3rem] bg-white text-[var(--accent)] font-black text-2xl transition-all active:scale-95 disabled:opacity-50 shadow-2xl">
                {reportSubmitted ? '✓ Reported Successfully' : 'Submit Neighborhood Alert'}
              </button>
            </div>
            <div className="absolute top-0 right-0 w-1/2 h-full bg-white opacity-[0.03] rotate-12 translate-x-20" />
        </div>

        <footer className="text-center py-10 opacity-30 text-[10px] font-black uppercase tracking-[0.2em]">Data Aggregated by Aarogya Community Network • 2026</footer>
      </div>
    </div>
  );
}