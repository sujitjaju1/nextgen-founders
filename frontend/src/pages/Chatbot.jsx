import { useState, useRef, useEffect } from 'react'
import api from '../api/axios'
import toast from 'react-hot-toast'
import { Send, Loader2, Bot, Sparkles } from 'lucide-react'

const WELCOME = {
  role: 'assistant',
  content: "👋 Hi! I'm **MedBot**, your AI health assistant. How can I help you today?",
}

export default function Chatbot() {
  const [messages, setMessages] = useState([WELCOME])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  // Auto-scroll logic
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text }
    const updatedHistory = [...messages, userMsg]
    setMessages(updatedHistory)
    setInput('')
    setLoading(true)

    try {
      const { data } = await api.post('/chatbot', {
        message: text,
        history: messages.map(m => ({
          role: m.role,
          content: m.content.replace(/<[^>]+>/g, '')
        }))
      })

      const replyText = data?.reply || "No response"
      setMessages(prev => [...prev, { role: 'assistant', content: replyText }])

    } catch (err) {
      console.error(err)
      toast.error('Connection error!')
      setMessages(prev => [...prev, { role: 'assistant', content: "⚠️ Error fetching response. Try again." }])
    } finally {
      setLoading(false)
    }
  }

  const renderContent = (text) => {
    // Dynamic accent color for bold text using CSS variable
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--accent)">$1</strong>')
      .replace(/\n/g, '<br />')
  }

  return (
    <div className="pt-28 pb-10 h-screen flex flex-col items-center px-4 transition-colors duration-300"
         style={{ backgroundColor: 'var(--background-primary)' }}>
      
      <div className="w-full max-w-3xl flex flex-col h-full rounded-3xl overflow-hidden shadow-2xl border"
           style={{ 
             backgroundColor: 'var(--background-secondary)', 
             borderColor: 'var(--border)' 
           }}>

        {/* Header */}
        <div className="px-6 py-4 border-b flex items-center justify-between"
             style={{ borderColor: 'var(--border)', backgroundColor: 'var(--background-island)' }}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg" style={{ backgroundColor: 'var(--accent)', color: 'white' }}>
              <Bot size={20} />
            </div>
            <div>
              <h1 className="font-bold text-lg" style={{ color: 'var(--text-main)' }}>MedBot AI</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Online | Powered by Llama 3.1</p>
            </div>
          </div>
          <Sparkles size={18} style={{ color: 'var(--accent)' }} className="animate-pulse" />
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] px-4 py-3 rounded-2xl shadow-sm text-sm leading-relaxed`}
                   style={{ 
                     backgroundColor: msg.role === 'user' ? 'var(--accent)' : 'var(--background-island)',
                     color: msg.role === 'user' ? '#fff' : 'var(--text-main)',
                     border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                     borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px'
                   }}>
                <span dangerouslySetInnerHTML={{ __html: renderContent(msg.content) }} />
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs font-medium animate-pulse" style={{ color: 'var(--accent)' }}>
              <Loader2 size={14} className="animate-spin" /> MedBot is thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-transparent border-t" style={{ borderColor: 'var(--border)' }}>
          <div className="relative flex items-center">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your symptoms..."
              className="w-full pl-4 pr-14 py-3.5 rounded-xl outline-none border transition-all"
              style={{ 
                backgroundColor: 'var(--background-primary)', 
                color: 'var(--text-main)',
                borderColor: 'var(--border)'
              }}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <button 
              onClick={send} 
              className="absolute right-2 p-2.5 rounded-lg transition-transform active:scale-90 flex items-center justify-center"
              style={{ backgroundColor: 'var(--accent)', color: 'white' }}
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
            </button>
          </div>
        </div>

      </div>
    </div>
  )
}