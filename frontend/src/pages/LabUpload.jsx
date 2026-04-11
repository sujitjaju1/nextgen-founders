import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom' // Navigation ke liye
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { 
    FlaskConical, Upload, Loader2, FileText, 
    MessageSquareText, ChevronDown, Sparkles, GitCompare 
} from 'lucide-react'

/** Human-readable label for Thyrocare-style keys (lab-only). */
function formatBiomarkerLabel(key) {
    if (key === 'Gender_encoded') return 'Gender'
    return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

/** Display value for extracted biomarkers (lab-only). */
function formatBiomarkerValue(key, val) {
    if (key === 'Gender_encoded') {
        if (val === 1 || val === 1.0) return 'Male'
        if (val === 0 || val === 0.0) return 'Female'
    }
    if (typeof val === 'number') {
        return Number.isInteger(val) ? String(val) : val.toFixed(2)
    }
    return val != null ? String(val) : '—'
}

function hasHindiText(value) {
    if (!value) return false
    return /[\u0900-\u097F]/.test(String(value))
}

export default function LabUpload() {
    const navigate = useNavigate(); // Hook for navigation
    const [file, setFile] = useState(null)
    const [result, setResult] = useState(null)
    const [hindiResult, setHindiResult] = useState(null)
    const [showHindi, setShowHindi] = useState(false)
    const [translatingHindi, setTranslatingHindi] = useState(false)
    const [loading, setLoading] = useState(false)
    const [dragging, setDragging] = useState(false)
    
    const [prompt, setPrompt] = useState('')
    const [reportType, setReportType] = useState('General Blood Test')
    const [isFullAnalysis, setIsFullAnalysis] = useState(false)
    
    const inputRef = useRef()

    const reportOptions = [
        "Thyroid Profile",
    ]

    const handleFile = (f) => {
        if (!f) return
        setFile(f)
        setResult(null)
        setHindiResult(null)
        setShowHindi(false)
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setDragging(false)
        handleFile(e.dataTransfer.files[0])
    }

    const handleSubmit = async () => {
        if (!file) return toast.error('Please select a file first')
        setLoading(true)
        setHindiResult(null)
        setShowHindi(false)
        try {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('prompt', isFullAnalysis ? "Perform a complete and detailed analysis of all biomarkers." : prompt)
            formData.append('report_type', reportType)

            const { data } = await api.post('/predict-lab', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            setResult(data)
            toast.success('Analysis complete!')
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Prediction failed')
        } finally {
            setLoading(false)
        }
    }

    const translateTextToHindi = async (text) => {
        if (!text || !String(text).trim()) return text
        try {
            const { data } = await api.post('/translate', {
                q: String(text),
                source: 'en',
                target: 'hi',
            })
            return data?.translatedText || text
        } catch {
            return text
        }
    }

    const handleHindiToggle = async () => {
        if (!result) return

        if (showHindi) {
            setShowHindi(false)
            return
        }

        if (hindiResult) {
            setShowHindi(true)
            return
        }

        setTranslatingHindi(true)
        try {
            const translatedExplanation = await translateTextToHindi(result?.explanation)
            const translatedBiomarkersAnalysis = await translateTextToHindi(result?.biomarkers_analysis)

            const translatedConditions = await Promise.all(
                (Array.isArray(result?.results) ? result.results : []).map(async (item) => ({
                    ...item,
                    condition: await translateTextToHindi(item?.condition),
                    reason: await translateTextToHindi(item?.reason),
                    solution: await translateTextToHindi(item?.solution),
                }))
            )

            setHindiResult({
                ...result,
                explanation: translatedExplanation,
                biomarkers_analysis: translatedBiomarkersAnalysis,
                results: translatedConditions,
            })
            setShowHindi(true)

            const hasHindi =
                hasHindiText(translatedExplanation) ||
                hasHindiText(translatedBiomarkersAnalysis) ||
                translatedConditions.some((item) =>
                    hasHindiText(item?.condition) || hasHindiText(item?.reason) || hasHindiText(item?.solution)
                )

            if (hasHindi) {
                toast.success('Hindi translation ready')
            } else {
                toast('Hindi translation service unavailable, showing original text')
            }
        } catch {
            toast.error('Unable to translate analysis right now')
        } finally {
            setTranslatingHindi(false)
        }
    }

    const extractedValues = result?.extracted_values && typeof result.extracted_values === 'object'
        ? Object.entries(result.extracted_values)
        : []

    const activeResult = showHindi && hindiResult ? hindiResult : result
    const conditionResults = Array.isArray(activeResult?.results) ? activeResult.results : []

    return (
        <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500 px-6 pb-12">
            <div className="max-w-6xl mx-auto">
                
                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-6">
                    <div>
                        <h1 className="text-4xl font-black flex items-center gap-3 mb-2 tracking-tight">
                            <FlaskConical className="w-10 h-10 text-[var(--text-accent)]" /> 
                            Lab Report <span className="text-[var(--text-accent)]">AI</span>
                        </h1>
                        <p className="text-[var(--text-muted)] font-medium max-w-xl">
                            Upload your medical reports for a smart AI-powered breakdown. Get instant clarity on your health markers.
                        </p>
                    </div>

                    {/* NEW: Compare Button in Header */}
                    <button 
                        onClick={() => navigate("/compare")}
                        className="flex items-center gap-3 px-6 py-4 rounded-[1.5rem] font-bold border-2 transition-all hover:bg-[var(--text-accent)]/10 active:scale-95 whitespace-nowrap"
                        style={{ borderColor: "var(--text-accent)", color: "var(--text-accent)" }}
                    >
                        <GitCompare size={20} />
                        Compare Trends
                    </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    
                    {/* LEFT: Controls (40%) */}
                    <div className="lg:col-span-5 space-y-6">
                        {/* Report Type Selection */}
                        <div className="bg-[var(--background-secondary)] p-6 rounded-[2rem] border border-[var(--border)] shadow-sm">
                            <label className="flex items-center gap-2 text-sm font-bold mb-4 opacity-80 uppercase tracking-wider">
                                <FileText className="w-4 h-4 text-[var(--text-accent)]" /> Report Category
                            </label>
                            <div className="relative">
                                <select 
                                    value={reportType}
                                    onChange={(e) => setReportType(e.target.value)}
                                    className="w-full bg-[var(--background-primary)] border border-[var(--border)] rounded-xl px-4 py-3 outline-none appearance-none font-bold focus:ring-2 ring-[var(--text-accent)]/20 transition-all cursor-pointer"
                                >
                                    {reportOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 opacity-50 pointer-events-none" />
                            </div>
                        </div>

                        {/* Prompt Box */}
                        <div className="bg-[var(--background-secondary)] p-6 rounded-[2rem] border border-[var(--border)] shadow-sm">
                            <div className="flex items-center justify-between mb-4">
                                <label className="flex items-center gap-2 text-sm font-bold opacity-80 uppercase tracking-wider">
                                    <MessageSquareText className="w-4 h-4 text-[var(--text-accent)]" /> Analysis Instructions
                                </label>
                                <button 
                                    onClick={() => setIsFullAnalysis(!isFullAnalysis)}
                                    className={`flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase transition-all border ${
                                        isFullAnalysis 
                                        ? 'bg-[var(--text-accent)] border-[var(--text-accent)] text-white shadow-lg' 
                                        : 'bg-transparent border-[var(--border)] text-[var(--text-muted)]'
                                    }`}
                                >
                                    <Sparkles className={`w-3 h-3 ${isFullAnalysis ? 'animate-pulse' : ''}`} />
                                    Full Analysis
                                </button>
                            </div>
                            <textarea 
                                disabled={isFullAnalysis}
                                value={isFullAnalysis ? "Complete health analysis mode enabled..." : prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="E.g., 'Explain my cholesterol levels'..."
                                className={`w-full bg-[var(--background-primary)] border border-[var(--border)] rounded-2xl p-4 min-h-[120px] outline-none transition-all resize-none font-medium text-sm
                                    ${isFullAnalysis ? 'opacity-50 cursor-not-allowed italic' : 'focus:border-[var(--text-accent)]/50'}
                                `}
                            />
                        </div>

                        {/* Action Button */}
                        {file && (
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="w-full bg-[var(--text-accent)] text-white font-black py-5 rounded-[2rem] flex items-center justify-center gap-3 transition-all hover:brightness-110 active:scale-[0.98] shadow-xl shadow-[var(--text-accent)]/20 disabled:opacity-50"
                            >
                                {loading ? <><Loader2 className="w-6 h-6 animate-spin" /> Processing...</> : <><Sparkles className="w-6 h-6" /> Generate AI Insights</>}
                            </button>
                        )}

                        {/* NEW: Secondary Compare Prompt */}
                        <div className="p-6 rounded-[2rem] border-2 border-dashed border-[var(--border)] text-center bg-black/5 dark:bg-white/5">
                            <p className="text-[10px] font-bold opacity-40 uppercase tracking-widest mb-2">Track your progress</p>
                            <h4 className="font-black text-sm mb-3">Want to see how your health changed?</h4>
                            <button 
                                onClick={() => navigate("/compare")}
                                className="text-xs font-black text-[var(--text-accent)] hover:underline flex items-center justify-center gap-2 mx-auto"
                            >
                                <GitCompare size={14} /> Start Smart Comparison
                            </button>
                        </div>
                    </div>

                    {/* RIGHT: Upload & Result (60%) */}
                    <div className="lg:col-span-7 space-y-6">
                        {!result && (
                            <div
                                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={handleDrop}
                                onClick={() => inputRef.current.click()}
                                className={`
                                    relative border-2 border-dashed rounded-[3rem] p-12 
                                    flex flex-col items-center justify-center cursor-pointer 
                                    transition-all duration-500 min-h-[450px] shadow-sm
                                    ${dragging 
                                        ? 'border-[var(--text-accent)] bg-[var(--text-accent)]/5 scale-[0.99]' 
                                        : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--text-accent)]/40'
                                    }
                                `}
                            >
                                <input
                                    ref={inputRef}
                                    type="file"
                                    accept="image/*,application/pdf"
                                    className="hidden"
                                    onChange={(e) => handleFile(e.target.files[0])}
                                />
                                {file ? (
                                    <div className="flex flex-col items-center gap-6 animate-in zoom-in-95 duration-300">
                                        <div className="w-24 h-24 bg-[var(--text-accent)]/10 rounded-[2rem] flex items-center justify-center border border-[var(--text-accent)]/20">
                                            <FileText className="w-12 h-12 text-[var(--text-accent)]" />
                                        </div>
                                        <div className="text-center">
                                            <p className="text-[var(--text-main)] font-black text-xl mb-1">{file.name}</p>
                                            <p className="text-[var(--text-accent)] text-xs font-bold uppercase tracking-widest">{(file.size / 1024).toFixed(1)} KB READY</p>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); setFile(null); setResult(null) }}
                                            className="px-6 py-2 rounded-full border border-red-500/20 text-red-500 hover:bg-red-500/10 text-[11px] font-black uppercase tracking-widest transition-colors"
                                        >
                                            Change File
                                        </button>
                                    </div>
                                ) : (
                                    <div className="text-center">
                                        <div className="w-20 h-20 bg-[var(--background-primary)] rounded-[2rem] flex items-center justify-center mx-auto mb-6 border border-[var(--border)] shadow-sm">
                                            <Upload className="w-10 h-10 text-[var(--text-accent)]" />
                                        </div>
                                        <h3 className="text-[var(--text-main)] font-black text-2xl mb-2">Upload Lab Report</h3>
                                        <p className="text-[var(--text-muted)] text-sm font-medium opacity-70">Drag and drop your PDF or Image here</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {result && (
                            <div className="animate-in slide-in-from-bottom-10 duration-700">
                                <div className="flex justify-end mb-4">
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handleHindiToggle}
                                            disabled={translatingHindi}
                                            className="text-[10px] font-black uppercase tracking-widest bg-[var(--background-secondary)] border border-[var(--border)] px-4 py-2 rounded-full hover:bg-[var(--text-accent)]/10 hover:text-[var(--text-accent)] transition-all disabled:opacity-60"
                                        >
                                            {translatingHindi ? 'Translating...' : showHindi ? 'Show English' : 'Show Hindi'}
                                        </button>
                                        <button 
                                            onClick={() => {setResult(null); setHindiResult(null); setShowHindi(false); setFile(null)}}
                                            className="text-[10px] font-black uppercase tracking-widest bg-[var(--background-secondary)] border border-[var(--border)] px-4 py-2 rounded-full hover:bg-red-500/10 hover:text-red-500 transition-all"
                                        >
                                            Analyze Another Report
                                        </button>
                                    </div>
                                </div>
                                <ResultCard result={activeResult} type="lab" />

                                {activeResult?.biomarkers_analysis && (
                                    <div className="mt-4 bg-[var(--background-secondary)] p-5 rounded-2xl border border-[var(--border)]">
                                        <h4 className="text-sm font-black uppercase tracking-wider mb-2 opacity-80">Biomarker Summary</h4>
                                        <p className="text-sm text-[var(--text-muted)] leading-relaxed whitespace-pre-wrap">
                                            {activeResult.biomarkers_analysis}
                                        </p>
                                    </div>
                                )}

                                {conditionResults.length > 0 && (
                                    <div className="mt-4 bg-[var(--background-secondary)] p-5 rounded-2xl border border-[var(--border)]">
                                        <h4 className="text-sm font-black uppercase tracking-wider mb-3 opacity-80">Detailed Condition Analysis</h4>
                                        <div className="space-y-3">
                                            {conditionResults.map((item, idx) => (
                                                <div key={`${item.condition || 'condition'}-${idx}`} className="bg-[var(--background-primary)] border border-[var(--border)] rounded-xl p-4">
                                                    <p className="text-sm font-black text-[var(--text-main)] mb-1">
                                                        {item.condition || `Condition ${idx + 1}`}
                                                    </p>
                                                    {item.reason && (
                                                        <p className="text-sm text-[var(--text-muted)] mb-1">
                                                            <span className="font-bold text-[var(--text-main)]">Reason:</span> {item.reason}
                                                        </p>
                                                    )}
                                                    {item.solution && (
                                                        <p className="text-sm text-[var(--text-muted)]">
                                                            <span className="font-bold text-[var(--text-main)]">Suggested Action:</span> {item.solution}
                                                        </p>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {extractedValues.length > 0 && (
                                    <div className="mt-4 bg-[var(--background-secondary)] p-5 rounded-2xl border border-[var(--border)]">
                                        <h4 className="text-sm font-black uppercase tracking-wider mb-3 opacity-80">Extracted Biomarkers</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {extractedValues.map(([key, val]) => (
                                                <div key={key} className="bg-[var(--background-primary)] border border-[var(--border)] rounded-xl p-3">
                                                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1">
                                                        {formatBiomarkerLabel(key)}
                                                    </p>
                                                    <p className="text-base font-black text-[var(--text-main)]">
                                                        {formatBiomarkerValue(key, val)}
                                                    </p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}