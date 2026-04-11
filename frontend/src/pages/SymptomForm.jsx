import { useState } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { ClipboardList, Loader2, RotateCcw, Activity } from 'lucide-react'

const ALL_SYMPTOMS = [
    'fever', 'cough', 'fatigue', 'shortness_of_breath', 'headache',
    'nausea', 'vomiting', 'diarrhea', 'body_ache', 'chills',
    'sore_throat', 'runny_nose', 'loss_of_taste', 'loss_of_smell',
    'chest_pain', 'joint_pain', 'rash', 'sweating', 'dizziness', 'weight_loss',
]

const formatLabel = (s) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export default function SymptomForm() {
    const [selected, setSelected] = useState([])
    const [result, setResult] = useState(null)
    const [loading, setLoading] = useState(false)

    const toggle = (sym) =>
        setSelected((prev) => prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym])

    const handleSubmit = async () => {
        if (selected.length === 0) return toast.error('Select at least one symptom')
        setLoading(true)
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

    return (
        <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500 px-6 pb-12">
            <div className="max-w-6xl mx-auto">
                
                {/* Header */}
                <div className="mb-10">
                    <h1 className="text-3xl font-black flex items-center gap-3 mb-2">
                        <ClipboardList className="w-8 h-8 text-[var(--text-accent)]" /> 
                        Symptom Analyser
                    </h1>
                    <p className="text-[var(--text-muted)] font-medium">
                        Select all symptoms you are currently experiencing for an AI-predicted diagnosis.
                    </p>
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
                        {result ? (
                            <div className="animate-in slide-in-from-right-4 duration-500">
                                <ResultCard result={result} type="symptom" />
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