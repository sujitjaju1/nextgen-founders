import { useState } from 'react'
import { Link } from 'react-router-dom' // Ensure react-router-dom is installed
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { ClipboardList, Loader2, RotateCcw, Activity, CalendarDays } from 'lucide-react'

const ALL_SYMPTOMS = [
    'fever', 'cough', 'fatigue', 'shortness_of_breath', 'headache',
    'nausea', 'vomiting', 'diarrhea', 'body_ache', 'chills',
    'sore_throat', 'runny_nose', 'loss_of_taste', 'loss_of_smell',
    'chest_pain', 'joint_pain', 'rash', 'sweating', 'dizziness', 'weight_loss',
]

const formatLabel = (s) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const hasHindiText = (value) => /[\u0900-\u097F]/.test(String(value || ''))

export default function SymptomForm() {
    const [selected, setSelected] = useState([])
    const [result, setResult] = useState(null)
    const [hindiResult, setHindiResult] = useState(null)
    const [showHindi, setShowHindi] = useState(false)
    const [translatingHindi, setTranslatingHindi] = useState(false)
    const [loading, setLoading] = useState(false)

    const toggle = (sym) =>
        setSelected((prev) => prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym])

    const handleSubmit = async () => {
        if (selected.length === 0) return toast.error('Select at least one symptom')
        setLoading(true)
        setHindiResult(null)
        setShowHindi(false)
        try {
            const { data } = await api.post('/predict-symptom', { symptoms: selected })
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
            const translatedPrediction = await translateTextToHindi(result?.prediction)
            const translatedExplanation = await translateTextToHindi(result?.explanation)

            const translatedMatchedSymptoms = await Promise.all(
                (Array.isArray(result?.matched_symptoms) ? result.matched_symptoms : []).map((item) => translateTextToHindi(item))
            )

            const translatedAllScoresEntries = await Promise.all(
                Object.entries(result?.all_scores || {}).map(async ([label, score]) => [await translateTextToHindi(label), score])
            )

            const translatedTopPredictions = await Promise.all(
                (Array.isArray(result?.top_predictions) ? result.top_predictions : []).map(async (item) => ({
                    ...item,
                    disease: await translateTextToHindi(item?.disease),
                }))
            )

            const translatedResult = {
                ...result,
                prediction: translatedPrediction,
                explanation: translatedExplanation,
                matched_symptoms: translatedMatchedSymptoms,
                all_scores: Object.fromEntries(translatedAllScoresEntries),
                top_predictions: translatedTopPredictions,
            }

            setHindiResult(translatedResult)
            setShowHindi(true)

            const hasHindi =
                hasHindiText(translatedPrediction) ||
                hasHindiText(translatedExplanation) ||
                translatedMatchedSymptoms.some(hasHindiText) ||
                translatedAllScoresEntries.some(([label]) => hasHindiText(label)) ||
                translatedTopPredictions.some((item) => hasHindiText(item?.disease))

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

    const activeResult = showHindi && hindiResult ? hindiResult : result

    return (
        <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500 px-6 pb-12">
            <div className="max-w-6xl mx-auto">
                
                {/* Header Section Updated */}
                <div className="mb-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                        <h1 className="text-3xl font-black flex items-center gap-3 mb-2">
                            <ClipboardList className="w-8 h-8 text-[var(--text-accent)]" /> 
                            Symptom Analyser
                        </h1>
                        <p className="text-[var(--text-muted)] font-medium max-w-xl">
                            Select all symptoms you are currently experiencing for an AI-predicted diagnosis.
                        </p>
                    </div>

                    {/* Book Appointment Button */}
                    <Link 
                        to="/appointment"
                        className="group flex items-center gap-3 px-6 py-4 bg-[var(--background-secondary)] border border-[var(--border)] text-[var(--text-main)] rounded-2xl font-bold text-sm hover:border-[var(--text-accent)] transition-all active:scale-95 shadow-sm w-fit"
                    >
                        <div className="p-2 bg-[var(--text-accent)]/10 rounded-lg group-hover:bg-[var(--text-accent)] transition-colors">
                            <CalendarDays className="w-5 h-5 text-[var(--text-accent)] group-hover:text-white" />
                        </div>
                        <div className="flex flex-col items-start leading-tight">
                            <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">Need a doctor?</span>
                            <span>Book Appointment</span>
                        </div>
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
                    
                    {/* LEFT: Symptom Selection Area */}
                    <div className="flex flex-col h-full bg-[var(--background-secondary)] border border-[var(--border)] p-8 rounded-[2rem] shadow-sm">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                Available Symptoms
                            </h3>
                            <span className="bg-[var(--text-accent)]/10 text-[var(--text-accent)] px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                                {selected.length} Selected
                            </span>
                        </div>

                        <div className="flex flex-wrap gap-2 flex-grow overflow-y-auto max-h-[350px] pr-2 custom-scrollbar content-start">
                            {ALL_SYMPTOMS.map((sym) => (
                                <button
                                    key={sym}
                                    onClick={() => toggle(sym)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${
                                        selected.includes(sym)
                                            ? 'bg-[var(--text-accent)] text-white border-transparent shadow-lg shadow-[var(--text-accent)]/20 scale-[0.98]'
                                            : 'bg-[var(--background-primary)] text-[var(--text-muted)] border-[var(--border)] hover:border-[var(--text-muted)]'
                                    }`}
                                >
                                    {formatLabel(sym)}
                                </button>
                            ))}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3 mt-8">
                            <button
                                onClick={handleSubmit}
                                disabled={loading || selected.length === 0}
                                className="flex-grow bg-[var(--text-accent)] text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 transition-all hover:brightness-110 active:scale-[0.98] shadow-xl shadow-[var(--text-accent)]/20 disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Activity className="w-5 h-5" /> Predict Condition</>}
                            </button>
                            <button 
                                onClick={() => { setSelected([]); setResult(null) }} 
                                className="px-6 rounded-2xl bg-[var(--background-primary)] border border-[var(--border)] text-[var(--text-muted)] hover:text-red-400 hover:border-red-400 transition-all active:scale-95"
                                title="Reset Selection"
                            >
                                <RotateCcw className="w-5 h-5" />
                            </button>
                        </div>
                    </div>

                    {/* RIGHT: Prediction Result */}
                    <div className="h-full">
                        {activeResult ? (
                            <div className="animate-in slide-in-from-right-4 duration-500">
                                <div className="flex justify-end mb-4 gap-2">
                                    <button
                                        onClick={handleHindiToggle}
                                        disabled={translatingHindi}
                                        className="text-[10px] font-black uppercase tracking-widest bg-[var(--background-secondary)] border border-[var(--border)] px-4 py-2 rounded-full hover:bg-[var(--text-accent)]/10 hover:text-[var(--text-accent)] transition-all disabled:opacity-60"
                                    >
                                        {translatingHindi ? 'Translating...' : showHindi ? 'Show English' : 'Show Hindi'}
                                    </button>
                                    <button
                                        onClick={() => { setResult(null); setHindiResult(null); setShowHindi(false); setSelected([]) }}
                                        className="text-[10px] font-black uppercase tracking-widest bg-[var(--background-secondary)] border border-[var(--border)] px-4 py-2 rounded-full hover:bg-red-500/10 hover:text-red-500 transition-all"
                                    >
                                        Reset
                                    </button>
                                </div>
                                <ResultCard result={activeResult} type="symptom" />
                            </div>
                        ) : (
                            <div className="
                                h-full min-h-[450px] flex flex-col items-center justify-center text-center p-10
                                bg-[var(--background-secondary)] border border-[var(--border)] rounded-[2rem]
                            ">
                                <div className="w-20 h-20 bg-[var(--background-primary)] rounded-full flex items-center justify-center mb-6 opacity-20 shadow-inner">
                                    <ClipboardList className="w-10 h-10 text-[var(--text-muted)]" />
                                </div>
                                <h3 className="text-[var(--text-main)] font-black text-xl mb-3">Analysis Pending</h3>
                                <p className="text-[var(--text-muted)] text-sm max-w-xs mx-auto leading-relaxed opacity-70">
                                    Pick your symptoms from the list on the left and our AI will calculate the most likely health conditions.
                                </p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    )
}