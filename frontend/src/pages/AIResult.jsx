import { useState, useEffect } from 'react'
import api from '../api/axios'
import ResultCard from '../components/ResultCard'
import { BarChart3, RefreshCw } from 'lucide-react'

export default function AIResult() {
    const [results, setResults] = useState([])
    const [loading, setLoading] = useState(false)

    // Last result retrieval logic
    const storedResult = sessionStorage.getItem('last_result')
    const lastResult = storedResult ? JSON.parse(storedResult) : null

    return (
        // 'bg-[var(--background-primary)]' aur 'text-[var(--text-main)]' add kiya hai
        <div className="min-h-screen pt-24 pb-10 px-4 transition-colors duration-500 bg-[var(--background-primary)] text-[var(--text-main)]">
            <div className="max-w-4xl mx-auto">
                
                {/* Header Section */}
                <h1 className="text-3xl font-bold flex items-center gap-3 mb-2">
                    <BarChart3 className="w-8 h-8 text-[var(--text-accent)]" /> 
                    AI Analysis Results
                </h1>
                <p className="text-[var(--text-muted)] mb-8">
                    View your latest AI predictions below.
                </p>

                {/* Content Section */}
                {lastResult ? (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <ResultCard result={lastResult} type={lastResult.type} />
                    </div>
                ) : (
                    <div className="
                        p-12 text-center rounded-3xl
                        bg-[var(--background-secondary)] 
                        border border-[var(--border)]
                        shadow-xl shadow-black/5
                    ">
                        <div className="w-20 h-20 bg-[var(--background-primary)] rounded-full flex items-center justify-center mx-auto mb-6 border border-[var(--border)]">
                            <BarChart3 className="w-10 h-10 text-[var(--text-muted)] opacity-50" />
                        </div>
                        
                        <p className="text-xl font-semibold text-[var(--text-main)] mb-2">
                            No results yet.
                        </p>
                        <p className="text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
                            Run an analysis from the <span className="text-[var(--text-accent)] font-medium">Image AI</span>, 
                            <span className="text-[var(--text-accent)] font-medium"> Symptom Analyser</span>, 
                            or <span className="text-[var(--text-accent)] font-medium">Lab Report</span> pages. 
                            Results will automatically appear here.
                        </p>

                        <button 
                            onClick={() => window.history.back()}
                            className="mt-8 px-6 py-2 rounded-full bg-[var(--text-accent)] text-white font-medium hover:opacity-90 transition-all active:scale-95"
                        >
                            Go Back
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}