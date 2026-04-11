import { CheckCircle, Info } from 'lucide-react'
import VoiceReadButton from './VoiceReadButton'

const confidenceColor = (c) => {
    if (!c) return 'text-slate-400'
    if (c >= 0.8) return 'text-accent-400'
    if (c >= 0.5) return 'text-yellow-400'
    return 'text-red-400'
}

export default function ResultCard({ result, type }) {
    if (!result) return null

    const confidence = result.confidence
    const pct = confidence ? `${(confidence * 100).toFixed(1)}%` : 'N/A'
    const toRead = [
        `Prediction: ${result.prediction || ''}`,
        `Confidence: ${pct}`,
        result.explanation ? `Explanation: ${result.explanation}` : '',
        result.matched_symptoms?.length ? `Recognised symptoms: ${result.matched_symptoms.join(', ')}` : '',
        'Disclaimer: This is an AI-assisted result. Always consult a qualified medical professional.',
    ].filter(Boolean).join('. ')

    return (
        <div className="glass-card p-6 animate-slide-up">
            {result.mock && (
                <p>Result </p>
            )}

            <div className="flex items-center justify-between mb-6">
                <div>
                    <p className="text-slate-400 text-sm mb-1">Prediction</p>
                    <h3 className="text-2xl font-bold text-white">{result.prediction}</h3>
                </div>
                <div className="text-right">
                    <p className="text-slate-400 text-sm mb-1">Confidence</p>
                    <p className={`text-2xl font-bold ${confidenceColor(confidence)}`}>{pct}</p>
                </div>
            </div>

            <div className="mb-5 flex justify-end">
                <VoiceReadButton text={toRead} />
            </div>

            {/* Confidence bar */}
            {confidence && (
                <div className="mb-6">
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-primary-500 to-accent-500 rounded-full transition-all duration-700"
                            style={{ width: `${(confidence * 100).toFixed(1)}%` }}
                        />
                    </div>
                </div>
            )}

            {/* All scores */}
            {result.all_scores && (
                <div>
                    <p className="text-slate-400 text-sm mb-3 flex items-center gap-1">
                        <Info className="w-3.5 h-3.5" /> All class probabilities
                    </p>
                    <div className="space-y-2">
                        {Object.entries(result.all_scores).map(([label, score]) => (
                            <div key={label} className="flex items-center gap-3">
                                <span className="text-slate-300 text-sm w-40 truncate">{label}</span>
                                <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-primary-500/60 rounded-full"
                                        style={{ width: `${(score * 100).toFixed(1)}%` }}
                                    />
                                </div>
                                <span className="text-slate-400 text-xs w-12 text-right">
                                    {(score * 100).toFixed(1)}%
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Explanation */}
            {result.explanation && (
                <div className="mt-5 p-4 rounded-xl bg-white/5 border border-white/10">
                    <p className="text-slate-400 text-sm mb-1 flex items-center gap-1">
                        <Info className="w-3.5 h-3.5" /> Explanation
                    </p>
                    <p className="text-slate-300 text-sm leading-relaxed">{result.explanation}</p>
                </div>
            )}

            {/* Matched symptoms */}
            {result.matched_symptoms && result.matched_symptoms.length > 0 && (
                <div className="mt-4">
                    <p className="text-slate-400 text-sm mb-2">Recognised symptoms</p>
                    <div className="flex flex-wrap gap-2">
                        {result.matched_symptoms.map((s) => (
                            <span
                                key={s}
                                className="px-2 py-0.5 bg-accent-500/20 text-accent-400 text-xs rounded-full border border-accent-500/30"
                            >
                                {s}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Disclaimer */}
            <div className="mt-6 flex items-start gap-2 text-slate-500 text-xs">
                <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-accent-500" />
                This is an AI-assisted result. Always consult a qualified medical professional.
            </div>
        </div>
    )
}
