import { useEffect, useMemo, useRef, useState } from 'react'
import { Volume2, Square, Languages } from 'lucide-react'
import { GoogleGenerativeAI } from '@google/generative-ai'

function getGeminiKey() {
  // Vite exposes only VITE_* env vars to the client
  return import.meta?.env?.VITE_GEMINI_API_KEY || ''
}

async function translateToHindiWithGemini(text) {
  const apiKey = getGeminiKey()
  if (!apiKey) return null

  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const prompt = [
    'Translate the following medical UI text to Hindi.',
    'Rules:',
    '- Keep numbers/units exactly as-is',
    '- Keep disease/condition names in English if commonly used',
    '- Output ONLY the translated Hindi text, no quotes, no extra commentary',
    '',
    text,
  ].join('\n')

  const res = await model.generateContent(prompt)
  const out = res?.response?.text?.()
  return out?.trim?.() ? out.trim() : null
}

function pickVoice(voices, lang) {
  if (!voices?.length) return null
  const exact = voices.find(v => (v.lang || '').toLowerCase() === lang.toLowerCase())
  if (exact) return exact
  const starts = voices.find(v => (v.lang || '').toLowerCase().startsWith(lang.toLowerCase()))
  return starts || null
}

export default function VoiceReadButton({
  text,
  className = '',
  defaultLang = 'en-IN',
  showLangToggle = true,
  title = 'Read aloud',
}) {
  const [lang, setLang] = useState(defaultLang) // 'en-IN' | 'hi-IN'
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const utterRef = useRef(null)

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window
  const canSpeak = isSupported && !!text?.trim?.()

  const resolvedText = useMemo(() => (text || '').trim(), [text])

  useEffect(() => {
    if (!isSupported) return
    const synth = window.speechSynthesis

    const load = () => setVoices(synth.getVoices())
    load()
    synth.onvoiceschanged = load

    return () => {
      if (synth.onvoiceschanged === load) synth.onvoiceschanged = null
    }
  }, [isSupported])

  useEffect(() => {
    // Stop speech when component unmounts or text changes drastically
    return () => {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel()
        }
      } catch {
        // ignore
      }
    }
  }, [])

  const stop = () => {
    if (!isSupported) return
    window.speechSynthesis.cancel()
    setSpeaking(false)
    utterRef.current = null
  }

  const speak = async () => {
    if (!canSpeak) return

    // If already speaking, treat as stop
    if (speaking) {
      stop()
      return
    }

    const synth = window.speechSynthesis
    synth.cancel()

    let toRead = resolvedText
    if (lang === 'hi-IN') {
      const translated = await translateToHindiWithGemini(resolvedText)
      if (translated) toRead = translated
    }

    const utter = new SpeechSynthesisUtterance(toRead)
    utter.lang = lang
    utter.rate = 1
    utter.pitch = 1
    utter.volume = 1

    const v = pickVoice(voices, lang)
    if (v) utter.voice = v

    utter.onend = () => {
      setSpeaking(false)
      utterRef.current = null
    }
    utter.onerror = () => {
      setSpeaking(false)
      utterRef.current = null
    }

    utterRef.current = utter
    setSpeaking(true)
    synth.speak(utter)
  }

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {showLangToggle && (
        <label className="inline-flex items-center gap-2 text-xs text-slate-400">
          <Languages className="w-4 h-4" />
          <select
            value={lang}
            onChange={(e) => {
              stop()
              setLang(e.target.value)
            }}
            className="bg-white/5 border border-white/10 rounded-lg px-2 py-1 text-slate-200"
            title="Language"
          >
            <option value="en-IN">English</option>
            <option value="hi-IN">Hindi</option>
          </select>
        </label>
      )}

      <button
        type="button"
        onClick={speak}
        disabled={!canSpeak}
        title={!isSupported ? 'Voice not supported in this browser' : title}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <Volume2 className="w-4 h-4" />
        {speaking ? 'Stop' : 'Voice'}
        {speaking && <Square className="w-4 h-4" />}
      </button>
    </div>
  )
}

