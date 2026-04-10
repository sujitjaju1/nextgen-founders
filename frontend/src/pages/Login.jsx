import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import toast from 'react-hot-toast'
import styles from '../style/styles.json'
import { applyTheme } from '../utils/themeHelper'
import { Activity, Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight, ShieldCheck } from 'lucide-react'

export default function Auth() {
    const { login } = useAuth()
    const navigate = useNavigate()
    const [isLogin, setIsLogin] = useState(true)
    const [loading, setLoading] = useState(false)
    const [showPwd, setShowPwd] = useState(false)
    const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })

    useEffect(() => {
        const isDark = localStorage.getItem('theme') === 'dark' || 
                      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
        applyTheme(isDark ? styles.themes.dark : styles.themes.light)
        document.documentElement.classList.toggle('dark', isDark)
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            if (isLogin) {
                const { data } = await api.post('/login', { email: form.email, password: form.password })
                login(data)
                toast.success(`Welcome back!`)
                navigate('/')
            } else {
                if (form.password !== form.confirm) throw new Error('Passwords do not match')
                await api.post('/register', { name: form.name, email: form.email, password: form.password })
                toast.success('Account created! Please sign in.')
                setIsLogin(true)
            }
        } catch (err) {
            toast.error(err.message || err.response?.data?.detail || 'Error')
        } finally {
            setLoading(false)
        }
    }

    // Dynamic classes based on your theme variables
    const inputClasses = "w-full bg-[var(--background-primary)] border border-[var(--border)] focus:border-[var(--text-accent)] text-[var(--text-main)] rounded-xl pl-11 pr-4 py-3.5 outline-none transition-all duration-300 font-medium placeholder:text-[var(--text-muted)]/30 focus:ring-2 focus:ring-[var(--text-accent)]/10";

    return (
        // Added pt-24 and pb-12 to ensure it doesn't hit the Navbar and has room to breathe
        <div className="min-h-screen flex items-center justify-center px-4 relative bg-[var(--background-primary)] text-[var(--text-main)] overflow-y-auto pt-24 pb-12 transition-colors duration-500">
            
            {/* Background Accents using your Theme Color */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className={`absolute top-1/4 ${isLogin ? 'right-1/4' : 'left-1/4'} w-[400px] h-[400px] bg-[var(--text-accent)]/10 rounded-full blur-[120px] transition-all duration-1000`} />
            </div>

            <div className="w-full max-w-[420px] z-10 animate-in fade-in zoom-in-95 duration-500">
                
                {/* Minimal Header */}
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
                        {isLogin ? 'Welcome Back' : 'Create Account'}
                    </h1>
                    <div className="h-1 w-10 bg-[var(--text-accent)] rounded-full mx-auto mt-2 opacity-60" />
                </div>

                {/* Main Card */}
                <div className="bg-[var(--background-secondary)] border border-[var(--border)] p-6 md:p-8 rounded-[2rem] shadow-2xl relative backdrop-blur-md">
                    
                    {/* Integrated Tab Switcher */}
                    <div className="flex bg-[var(--background-primary)] p-1 rounded-xl mb-6 border border-[var(--border)]">
                        <button 
                            onClick={() => setIsLogin(true)}
                            className={`flex-1 py-2 rounded-lg text-xs font-black tracking-widest transition-all duration-300 ${isLogin ? 'bg-[var(--text-accent)] text-white shadow-lg shadow-[var(--text-accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            SIGN IN
                        </button>
                        <button 
                            onClick={() => setIsLogin(false)}
                            className={`flex-1 py-2 rounded-lg text-xs font-black tracking-widest transition-all duration-300 ${!isLogin ? 'bg-[var(--text-accent)] text-white shadow-lg shadow-[var(--text-accent)]/20' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}
                        >
                            REGISTER
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div className="space-y-1.5 animate-in slide-in-from-top-2 duration-300">
                                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.15em] ml-1">Full Name</label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--text-accent)] transition-colors" />
                                    <input type="text" required value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} placeholder="e.g. Aman Sharma" className={inputClasses} />
                                </div>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.15em] ml-1">Email Address</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--text-accent)] transition-colors" />
                                <input type="email" required value={form.email} onChange={(e) => setForm({...form, email: e.target.value})} placeholder="name@example.com" className={inputClasses} />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <div className="flex justify-between items-center px-1">
                                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.15em]">Password</label>
                                {isLogin && <button type="button" className="text-[10px] font-bold text-[var(--text-accent)] uppercase hover:underline">Forgot?</button>}
                            </div>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--text-accent)] transition-colors" />
                                <input type={showPwd ? 'text' : 'password'} required value={form.password} onChange={(e) => setForm({...form, password: e.target.value})} placeholder="••••••••" className={inputClasses} />
                                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]">
                                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        {!isLogin && (
                            <div className="space-y-1.5 animate-in slide-in-from-top-2 duration-400">
                                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.15em] ml-1">Confirm Security</label>
                                <div className="relative group">
                                    <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--text-accent)] transition-colors" />
                                    <input type="password" required value={form.confirm} onChange={(e) => setForm({...form, confirm: e.target.value})} placeholder="Confirm password" className={inputClasses} />
                                </div>
                            </div>
                        )}

                        <button 
                            type="submit" disabled={loading} 
                            className="w-full bg-[var(--text-accent)] text-white font-black py-4 rounded-xl transition-all active:scale-[0.98] hover:brightness-110 shadow-xl shadow-[var(--text-accent)]/20 flex items-center justify-center gap-2 uppercase tracking-[0.2em] text-xs mt-6 disabled:opacity-50"
                        >
                            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : (isLogin ? 'Enter Platform' : 'Create Account')}
                            {!loading && <ArrowRight className="w-4 h-4" />}
                        </button>
                    </form>
                </div>

                <p className="mt-8 text-center text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-[0.2em] opacity-40">
                    {isLogin ? '🔒 Secured End-to-End' : 'By registering, you agree to our Terms'}
                </p>
            </div>
        </div>
    )
}