import { useState, useRef } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { ImagePlus, Upload, X, Loader2 } from 'lucide-react'

export default function ImageUpload() {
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
        if (!file) return toast.error('Please select an image first')
        setLoading(true)
        try {
            const formData = new FormData()
            formData.append('file', file)
            const { data } = await api.post('/predict-image', formData, {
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
                
                {/* Header */}
                <div className="mb-10">
                    <h1 className="text-3xl font-black flex items-center gap-3 mb-2">
                        <ImagePlus className="w-8 h-8 text-[var(--text-accent)]" /> 
                        Medical Image AI
                    </h1>
                    <p className="text-[var(--text-muted)] font-medium">
                        Upload X-rays, CT scans, or MRIs for instant AI classification.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    
                    {/* LEFT: Upload Zone */}
                    <div className="space-y-4">
                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={handleDrop}
                            onClick={() => inputRef.current.click()}
                            className={`
                                relative border-2 border-dashed rounded-[2rem] p-10 
                                flex flex-col items-center justify-center cursor-pointer 
                                transition-all duration-300 min-h-[320px] shadow-sm
                                ${dragging 
                                    ? 'border-[var(--text-accent)] bg-[var(--text-accent)]/10 scale-[0.98]' 
                                    : 'border-[var(--border)] bg-[var(--background-secondary)] hover:border-[var(--text-accent)]/50'
                                }
                            `}
                        >
                            <input
                                ref={inputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => handleFile(e.target.files[0])}
                            />

                            {preview ? (
                                <div className="relative w-full animate-in zoom-in-95 duration-300">
                                    <img src={preview} alt="preview" className="w-full max-h-64 object-contain rounded-2xl shadow-lg" />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); setResult(null) }}
                                        className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-2 shadow-xl hover:bg-red-600 transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <div className="w-16 h-16 bg-[var(--background-primary)] rounded-2xl flex items-center justify-center mx-auto mb-4 border border-[var(--border)]">
                                        <Upload className="w-8 h-8 text-[var(--text-muted)]" />
                                    </div>
                                    <p className="text-[var(--text-main)] font-bold text-lg">Drop your scan here</p>
                                    <p className="text-[var(--text-muted)] text-sm mt-2 font-medium">or click to browse from files</p>
                                    <div className="mt-6 flex gap-2 justify-center">
                                        <span className="px-3 py-1 bg-[var(--background-primary)] border border-[var(--border)] rounded-full text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-tight">DICOM / JPG / PNG</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {file && (
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="w-full bg-[var(--text-accent)] text-white font-black py-4 rounded-2xl flex items-center justify-center gap-3 transition-all hover:brightness-110 active:scale-[0.98] shadow-xl shadow-[var(--text-accent)]/20 disabled:opacity-50"
                            >
                                {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Analysing...</> : <><ImagePlus className="w-5 h-5" /> Start AI Analysis</>}
                            </button>
                        )}
                    </div>

                    {/* RIGHT: Result Display */}
                    <div className="h-full">
                        {result ? (
                            <div className="animate-in slide-in-from-right-4 duration-500">
                                <ResultCard result={result} type="image" />
                            </div>
                        ) : (
                            <div className="
                                h-full min-h-[320px] flex flex-col items-center justify-center text-center p-10
                                bg-[var(--background-secondary)] border border-[var(--border)] rounded-[2rem]
                            ">
                                <div className="w-20 h-20 bg-[var(--background-primary)] rounded-full flex items-center justify-center mb-4 opacity-20">
                                    <ImagePlus className="w-10 h-10 text-[var(--text-muted)]" />
                                </div>
                                <h3 className="text-[var(--text-main)] font-bold text-lg mb-2">Waiting for Scan</h3>
                                <p className="text-[var(--text-muted)] text-sm max-w-xs mx-auto leading-relaxed">
                                    Once you upload a medical image, our neural network will process the patterns and display the results here.
                                </p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    )
}