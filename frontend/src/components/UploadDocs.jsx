import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  LineChart, Line, XAxis, YAxis, Tooltip, 
  ResponsiveContainer, CartesianGrid, ReferenceArea 
} from "recharts";
import { 
  Activity, Check, Plus, Upload, X, 
  FilePlus, ExternalLink, GitCompare, Loader2
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";

export default function MedicalVault() {
  const navigate = useNavigate(); 
  const [trendData, setTrendData] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("Blood Report");
  const [activeMetrics, setActiveMetrics] = useState(["hb"]); 
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadData, setUploadData] = useState({ date: "", category: "Blood Report", fileName: "" });

  const fetchReports = async () => {
    try {
      const { data } = await api.get('/reports');
      // Format data for Recharts: flatten the metrics object. 
      // Also filter out any null values visually if needed, though Recharts handles nulls by breaking the line.
      const formatted = data.map(item => ({
        ...item,
        date: item.date,
        ...(item.metrics || {})
      }));
      setTrendData(formatted);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to fetch reports");
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const configs = {
    "Blood Report": [
      { key: "hb", label: "Hemoglobin", color: "#E11D48", min: 13.5, max: 17.5, yId: "left", unit: "g/dL" },
      { key: "wbc", label: "WBC Count", color: "#10B981", min: 4500, max: 11000, yId: "right", unit: "cells/mcL" },
      { key: "platelets", label: "Platelets", color: "#3B82F6", min: 150000, max: 450000, yId: "right", unit: "cells/mcL" },
    ],
    "Diabetes": [
      { key: "fasting", label: "Fasting Sugar", color: "#F59E0B", min: 70, max: 100, yId: "left", unit: "mg/dL" }
    ],
    "ECG/Radiology": [] 
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!uploadData.date || !uploadFile) return toast.error("Please provide both a date and a file");

    const formData = new FormData();
    formData.append("date", uploadData.date);
    formData.append("category", uploadData.category);
    formData.append("file", uploadFile);

    setIsUploading(true);
    try {
      const { data } = await api.post('/reports/upload', formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      // Optionally show extracted details to the user
      const ex = data.metrics || {};
      toast.success(
        `Report Vaulted! Found: \n` + 
        Object.entries(ex).map(([k,v]) => v !== null ? `${k.toUpperCase()}: ${v}` : '').filter(Boolean).join(' | ')
      );
      
      setIsUploadOpen(false);
      setUploadData({ date: "", category: "Blood Report", fileName: "" });
      setUploadFile(null);
      fetchReports(); // refresh graph
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to upload file");
    } finally {
      setIsUploading(false);
    }
  };

  const toggleMetric = (key) => {
    setActiveMetrics(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const focusedMetric = activeMetrics.length === 1 ? configs[selectedCategory]?.find(m => m.key === activeMetrics[0]) : null;

  // Filter trendData based on selected category before feeding to graph (if you want graphs separated by category)
  const categoryData = trendData.filter(t => t.category === selectedCategory);

  return (
    <div className="min-h-screen pt-28 pb-12 px-6 lg:px-12 transition-colors duration-500"
         style={{ backgroundColor: "var(--background-primary)", color: "var(--text-main)" }}>
      
      <div className="max-w-7xl mx-auto">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-12 gap-6">
            <div>
                <h1 className="text-6xl font-black tracking-tighter mb-3">Medical Vault</h1>
                <p className="text-lg opacity-60" style={{ color: "var(--text-muted)" }}>Your digital health history, organized & visualized.</p>
            </div>
            <div className="flex items-center gap-4">
                <button 
                    onClick={() => navigate("/compare")}
                    className="flex items-center gap-3 px-8 py-5 rounded-[2rem] font-black border-2 transition-all hover:bg-black/5 active:scale-95"
                    style={{ borderColor: "var(--accent)", color: "var(--accent)" }}
                >
                    <GitCompare size={22} />
                    Compare Reports
                </button>

                <button 
                    onClick={() => setIsUploadOpen(true)}
                    className="flex items-center gap-3 px-10 py-5 rounded-[2rem] font-black text-white transition-all hover:scale-105 active:scale-95 shadow-[0_20px_40px_-10px_var(--accent)]"
                    style={{ backgroundColor: "var(--accent)" }}
                >
                    <FilePlus size={22} />
                    Upload
                </button>
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
          
          {/* SIDEBAR: Categories */}
          <div className="lg:col-span-1 flex flex-col justify-between">
            <div className="space-y-4">
                <h3 className="text-xs font-black uppercase tracking-widest opacity-40 ml-4 mb-4">Categories</h3>
                {Object.keys(configs).map(cat => (
                <button 
                    key={cat}
                    onClick={() => { setSelectedCategory(cat); setActiveMetrics(configs[cat][0] ? [configs[cat][0].key] : []); }}
                    className={`w-full text-left p-6 rounded-[2.2rem] border transition-all flex items-center justify-between group ${selectedCategory === cat ? 'shadow-xl translate-x-2' : ''}`}
                    style={{ 
                    backgroundColor: selectedCategory === cat ? "var(--accent)" : "var(--background-secondary)",
                    borderColor: "var(--border)",
                    color: selectedCategory === cat ? "white" : "var(--text-main)"
                    }}
                >
                    <span className="font-bold">{cat}</span>
                    <ExternalLink size={16} className="opacity-20 group-hover:opacity-100 transition-opacity" />
                </button>
                ))}
            </div>

            <div className="mt-12 p-8 rounded-[3rem] border-2 border-dashed border-[var(--border)] text-center">
                <p className="text-xs font-bold opacity-40 mb-4 uppercase tracking-wider">Health Insights</p>
                <h4 className="font-black mb-4">Analyze Trends</h4>
                <button 
                    onClick={() => navigate("/compare")}
                    className="w-full py-4 rounded-2xl font-black transition-all bg-black/5 hover:bg-[var(--accent)] hover:text-white"
                >
                    Smart Comparison
                </button>
            </div>
          </div>

          {/* MAIN CONTENT */}
          <div className="lg:col-span-3 space-y-8">
            <div className="flex flex-wrap gap-3 p-1">
                {configs[selectedCategory].map(m => (
                    <button
                        key={m.key}
                        onClick={() => toggleMetric(m.key)}
                        className="flex items-center gap-2 px-6 py-3.5 rounded-full text-xs font-black transition-all border shadow-sm"
                        style={{ 
                            backgroundColor: activeMetrics.includes(m.key) ? m.color : "var(--background-secondary)",
                            borderColor: activeMetrics.includes(m.key) ? m.color : "var(--border)",
                            color: activeMetrics.includes(m.key) ? "white" : "var(--text-muted)"
                        }}
                    >
                        {activeMetrics.includes(m.key) ? <Check size={14} /> : <Plus size={14} />}
                        {m.label}
                    </button>
                ))}
            </div>

            <div className="rounded-[4rem] border p-10 transition-all shadow-sm relative overflow-hidden"
                 style={{ backgroundColor: "var(--background-secondary)", borderColor: "var(--border)" }}>
              
              {selectedCategory === "ECG/Radiology" ? (
                <div className="h-[450px] flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-20 h-20 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                        <Activity size={40} />
                    </div>
                    <h3 className="text-2xl font-black">Visual Analysis Not Available</h3>
                    <p className="max-w-xs opacity-60">ECG and Radiology reports are stored as high-res images/PDFs.</p>
                </div>
              ) : categoryData.length === 0 ? (
                <div className="h-[450px] flex flex-col items-center justify-center text-center space-y-4">
                    <h3 className="text-2xl font-black opacity-60">No data found</h3>
                    <p className="max-w-xs opacity-40">Upload reports in this category to track your metrics.</p>
                </div>
              ) : (
                <div className="h-[450px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={categoryData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.2} />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} dy={10} />
                        <YAxis yAxisId="left" hide={!activeMetrics.some(k => configs[selectedCategory].find(m => m.key === k).yId === 'left')} axisLine={false} tickLine={false} />
                        <YAxis yAxisId="right" orientation="right" hide={!activeMetrics.some(k => configs[selectedCategory].find(m => m.key === k).yId === 'right')} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '2rem', backgroundColor: 'var(--background-island)', border: '1px solid var(--border)' }} />
                        {focusedMetric && (
                            <ReferenceArea yAxisId={focusedMetric.yId} y1={focusedMetric.min} y2={focusedMetric.max} fill="#10B981" fillOpacity={0.1} />
                        )}
                        {configs[selectedCategory].filter(m => activeMetrics.includes(m.key)).map((m) => (
                            // Use connectNulls=true so graphs don't break randomly if metrics are null.
                            <Line connectNulls key={m.key} yAxisId={m.yId} type="monotone" dataKey={m.key} stroke={m.color} strokeWidth={6} dot={{ r: 6, fill: m.color }} animationDuration={1000} />
                        ))}
                    </LineChart>
                    </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* --- UPLOAD MODAL --- */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 backdrop-blur-2xl bg-black/20 dark:bg-white/5">
          <div className="w-full max-w-lg rounded-[3.5rem] p-12 shadow-2xl"
               style={{ backgroundColor: "var(--background-secondary)", border: "1px solid var(--border)" }}>
            <div className="flex justify-between items-center mb-10">
                <h3 className="text-3xl font-black tracking-tighter">Add Report</h3>
                <button onClick={() => !isUploading && setIsUploadOpen(false)} className="p-3 hover:bg-black/5 rounded-full disabled:opacity-50">
                    <X size={28} />
                </button>
            </div>
            <form onSubmit={handleFileUpload} className="space-y-8">
                <input 
                    type="date" required 
                    value={uploadData.date}
                    disabled={isUploading}
                    onChange={(e) => setUploadData({...uploadData, date: e.target.value})}
                    className="w-full p-6 rounded-[1.8rem] bg-black/5 dark:bg-white/5 border border-transparent focus:border-[var(--accent)] outline-none font-bold disabled:opacity-50"
                />
                <select 
                    value={uploadData.category}
                    disabled={isUploading}
                    onChange={(e) => setUploadData({...uploadData, category: e.target.value})}
                    className="w-full p-6 rounded-[1.8rem] bg-black/5 dark:bg-white/5 border border-transparent focus:border-[var(--accent)] outline-none font-bold appearance-none cursor-pointer disabled:opacity-50"
                >
                    {Object.keys(configs).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <div className="relative group">
                    <input 
                        type="file" 
                        accept=".pdf,.png,.jpg,.jpeg"
                        disabled={isUploading}
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                             setUploadFile(file);
                             setUploadData({...uploadData, fileName: file.name});
                          }
                        }}
                        className="absolute inset-0 opacity-0 cursor-pointer z-10 disabled:cursor-not-allowed"
                    />
                    <div className={`p-10 border-2 border-dashed rounded-[2rem] transition-all flex flex-col items-center justify-center bg-black/5 dark:bg-white/5 ${isUploading ? 'border-[var(--border)] opacity-50' : 'border-[var(--border)] group-hover:border-[var(--accent)]'}`}>
                        <Upload size={32} className={`mb-4 ${isUploading ? 'text-[var(--text-muted)]' : 'text-[var(--accent)]'}`} />
                        <span className="font-bold text-sm text-center">{uploadData.fileName || "Select PDF or Image"}</span>
                    </div>
                </div>
                <button type="submit" disabled={isUploading} className="w-full py-6 rounded-[2rem] font-black text-white transition-all shadow-xl active:scale-95 text-lg flex items-center justify-center gap-3 disabled:opacity-70 disabled:active:scale-100"
                        style={{ backgroundColor: "var(--accent)" }}>
                    {isUploading ? (
                      <>
                        <Loader2 className="animate-spin" size={24} />
                        Extracting Data...
                      </>
                    ) : (
                      "Add to Vault"
                    )}
                </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}