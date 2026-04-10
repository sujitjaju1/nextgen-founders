import { useState, useRef } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import ResultCard from '../components/ResultCard'
import { Stethoscope } from 'lucide-react'

export default function TBUpload() {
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
        setResult(null)

        try {
            const formData = new FormData()
            formData.append('file', file)

            const { data } = await api.post('/predict-tb', formData)

            console.log("RAW API:", data)

            // 🔥 FINAL CLEAN FORMAT
            const formatted_result = {
                prediction: data.prediction || "Unknown",
                confidence: data.confidence || 0,
                all_scores: data.all_scores || {},
                image: data.result_image_base64 || null
            }

            console.log("FORMATTED:", formatted_result)

            setResult(formatted_result)

            toast.success('TB analysis complete!')

        } catch (err) {
            console.log("ERROR:", err)
            console.log("ERROR RESPONSE:", err.response?.data)

            toast.error(err.response?.data?.detail || 'Prediction failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12">
            <div className="max-w-6xl mx-auto">

                <h1 className="text-3xl font-black mb-6 flex items-center gap-3">
                    <Stethoscope className="w-8 h-8 text-[var(--text-accent)]" />
                    TB Detection
                </h1>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                    {/* Upload Box */}
                    <div
                        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => inputRef.current?.click()}
                        className={`border-2 border-dashed p-8 rounded-2xl cursor-pointer text-center
                        ${dragging ? 'border-blue-500' : 'border-gray-400'}`}
                    >
                        <input
                            ref={inputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleFile(e.target.files?.[0])}
                        />

                        {preview ? (
                            <img src={preview} className="max-h-64 mx-auto rounded-xl" />
                        ) : (
                            <p>Click or drag image</p>
                        )}
                    </div>

                    {/* Result */}
                    <div>
                        {file && (
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="w-full py-3 bg-blue-600 text-white rounded-xl"
                            >
                                {loading ? 'Analysing...' : 'Analyse TB'}
                            </button>
                        )}

                        {result && (
                            <div className="mt-6 space-y-4">

                                {/* 🔥 HEATMAP IMAGE */}
                                {result.image && (
                                    <img
                                        src={`data:image/png;base64,${result.image}`}
                                        className="rounded-xl shadow-lg"
                                    />
                                )}

                                {/* RESULT CARD */}
                                <ResultCard result={result} type="tb" />
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    )
}