import { useState, useRef } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { Scan, Upload, X, Loader2 } from 'lucide-react'

export default function BrainTumor() {
    const [file, setFile] = useState(null)
    const [preview, setPreview] = useState(null)
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)
    const [dragging, setDragging] = useState(false)
    const inputRef = useRef()

    const handleFile = (f) => {
        if (!f) return
        setFile(f)
        setResult(null)
        const reader = new FileReader()
        reader.onload = (e) => setPreview(e.target.result)
        reader.readAsDataURL(f)
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setDragging(false)
        handleFile(e.dataTransfer.files[0])
    }

    const handleSubmit = async () => {
        if (!file) return toast.error('Please select an MRI image first')
        setLoading(true)
        setResult(null)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const { data } = await api.post('/predict-brain-tumor', formData, {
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

    return (
        <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500 px-6 pb-12">
            <div className="max-w-6xl mx-auto">
                
                {/* Header Section */}
                <div className="mb-12">
                    <h1 className="text-3xl md:text-4xl font-black mb-4 flex items-center gap-3 tracking-tight">
                        <Scan className="w-8 h-8 text-[var(--text-accent)]" /> 
                        Brain Tumor <span className="text-[var(--text-accent)] italic">Detection</span>
                    </h1>
                    <p className="text-[var(--text-muted)] text-lg font-medium max-w-2xl">
                        Upload a brain MRI for AI classification and tumor localization using Grad-CAM visualization.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Upload Zone */}
                    <div className="flex flex-col gap-4">
                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={handleDrop}
                            onClick={() => inputRef.current?.click()}
                            className={`
                                relative border-2 border-dashed rounded-[2rem] p-8 
                                flex flex-col items-center justify-center cursor-pointer 
                                transition-all duration-500 min-h-[350px]
                                bg-[var(--background-secondary)]
                                ${dragging 
                                    ? 'border-[var(--text-accent)] bg-[var(--text-accent)]/5 scale-[1.02]' 
                                    : 'border-[var(--border)] hover:border-[var(--text-accent)]/50'}
                            `}
                        >
                            <input
                                ref={inputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleFile(e.target.files?.[0])}
                            />

                            {preview ? (
                                <div className="relative w-full h-full flex items-center justify-center">
                                    <img 
                                        src={preview} 
                                        alt="preview" 
                                        className="max-h-64 object-contain rounded-2xl shadow-lg border border-[var(--border)]" 
                                    />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); setResult(null) }}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-2 hover:bg-red-600 transition-colors shadow-xl"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <div className="w-20 h-20 bg-[var(--text-accent)]/10 rounded-3xl flex items-center justify-center mx-auto mb-6">
                                        <Upload className="w-10 h-10 text-[var(--text-accent)]" />
                                    </div>
                                    <p className="text-[var(--text-main)] font-bold text-xl mb-2">Drop MRI scan here</p>
                                    <p className="text-[var(--text-muted)] font-medium">or click to browse files</p>
                                    <p className="text-[var(--text-muted)] text-xs mt-4 opacity-60 uppercase tracking-widest font-bold">
                                        Supported: JPEG, PNG (Max 10MB)
                                    </p>
                                </div>
                            )}
                        </div>

                        {file && (
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className={`
                                    w-full py-4 rounded-2xl font-black uppercase tracking-widest transition-all duration-300
                                    flex items-center justify-center gap-3 shadow-lg
                                    ${loading 
                                        ? 'bg-[var(--border)] text-[var(--text-muted)] cursor-not-allowed' 
                                        : 'bg-[var(--text-accent)] text-white hover:opacity-90 hover:-translate-y-1 active:scale-95'}
                                `}
                            >
                                {loading ? (
                                    <><Loader2 className="w-5 h-5 animate-spin" /> Analysing Scan...</>
                                ) : (
                                    <>Analyse MRI <Scan className="w-5 h-5" /></>
                                )}
                            </button>
                        )}
                    </div>

                    {/* Result Display */}
                    <div className="space-y-6">
                        {result ? (
                            <div className="animate-in fade-in slide-in-from-right-4 duration-700">
                                <ResultCard result={result} type="image" />
                                
                                {result.result_image_base64 && (
                                    <div className="mt-6 p-6 rounded-[2rem] bg-[var(--background-secondary)] border border-[var(--border)] shadow-xl">
                                        <div className="flex items-center justify-between mb-4">
                                            <p className="text-[var(--text-accent)] text-xs font-black uppercase tracking-widest">
                                                AI Localization (Grad-CAM)
                                            </p>
                                            <div className="px-3 py-1 bg-blue-500/10 text-blue-500 rounded-full text-[10px] font-bold">
                                                HEATMAP ENABLED
                                            </div>
                                        </div>
                                        <img
                                            src={`data:image/png;base64,${result.result_image_base64}`}
                                            alt="Tumor localization"
                                            className="w-full rounded-2xl border border-[var(--border)] shadow-inner"
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="h-full min-h-[400px] rounded-[2rem] border border-[var(--border)] bg-[var(--background-secondary)]/50 flex flex-col items-center justify-center text-center p-8">
                                <div className="w-16 h-16 border-4 border-[var(--border)] border-t-[var(--text-accent)] rounded-full mb-6 opacity-20" />
                                <p className="text-[var(--text-muted)] font-medium max-w-[250px]">
                                    Awaiting scan upload to generate diagnostic report.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer Disclaimer */}
                <div className="mt-20 pt-8 border-t border-[var(--border)] text-center">
                    <p className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-2">
                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        Confidential AI Processing
                    </p>
                </div>
            </div>
        </div>
    )
}