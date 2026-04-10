import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import toast from 'react-hot-toast'
import styles from '../style/styles.json'
import { applyTheme } from '../utils/themeHelper'
import { Activity, Mail, Lock, User, Loader2 } from 'lucide-react'

export default function Register() {
    const navigate = useNavigate()
    const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
    const [loading, setLoading] = useState(false)

    // System theme detection for Register Page
    useEffect(() => {
        const isDark = localStorage.getItem('theme') === 'dark' || 
                      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
        
        const currentTheme = isDark ? styles.themes.dark : styles.themes.light
        applyTheme(currentTheme)
        
        if (isDark) document.documentElement.classList.add('dark')
        else document.documentElement.classList.remove('dark')
    }, [])

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (form.password !== form.confirm) {
            toast.error('Passwords do not match')
            return
        }
        setLoading(true)
        try {
            await api.post('/register', { name: form.name, email: form.email, password: form.password })
            toast.success('Account created! Please sign in.')
            navigate('/login')
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Registration failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500">
            
            {/* Dynamic Background Blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -left-40 w-96 h-96 bg-[var(--text-accent)]/10 rounded-full blur-[100px]" />
                <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-[var(--text-accent)]/5 rounded-full blur-[100px]" />
            </div>

            <div className="w-full max-w-md z-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Logo & Brand */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-accent-500 to-primary-500 rounded-[2rem] mb-6 shadow-2xl shadow-accent-500/20">
                        <Activity className="w-10 h-10 text-white" />
                    </div>
                    <h1 className="text-4xl font-black tracking-tight mb-2">Join MedAI</h1>
                    <p className="text-[var(--text-muted)] font-medium">Create your AI health profile</p>
                </div>

                {/* Registration Card */}
                <div className="bg-[var(--background-secondary)] border border-[var(--border)] p-8 md:p-10 rounded-[2.5rem] shadow-2xl">
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {[
                            { label: 'Full Name', key: 'name', type: 'text', icon: User, placeholder: 'John Doe' },
                            { label: 'Email Address', key: 'email', type: 'email', icon: Mail, placeholder: 'john@example.com' },
                            { label: 'Password', key: 'password', type: 'password', icon: Lock, placeholder: '••••••••' },
                            { label: 'Confirm Password', key: 'confirm', type: 'password', icon: Lock, placeholder: '••••••••' },
                        ].map(({ label, key, type, icon: Icon, placeholder }) => (
                            <div key={key} className="space-y-1.5">
                                <label className="text-[10px] font-black text-[var(--text-muted)] uppercase tracking-[0.15em] ml-1">{label}</label>
                                <div className="relative group">
                                    <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] group-focus-within:text-[var(--text-accent)] transition-colors" />
                                    <input
                                        type={type}
                                        required
                                        value={form[key]}
                                        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                                        placeholder={placeholder}
                                        className="w-full bg-[var(--background-primary)] border border-[var(--border)] text-[var(--text-main)] rounded-2xl pl-12 pr-4 py-3.5 outline-none focus:ring-2 focus:ring-[var(--text-accent)]/20 transition-all text-sm font-medium"
                                    />
                                </div>
                            </div>
                        ))}

                        <button 
                            type="submit" 
                            disabled={loading} 
                            className="w-full bg-[var(--text-accent)] text-white font-black py-4 rounded-2xl transition-all hover:brightness-110 active:scale-[0.98] shadow-xl shadow-[var(--text-accent)]/20 disabled:opacity-50 flex items-center justify-center gap-2 uppercase tracking-widest mt-4"
                        >
                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Create Account'}
                        </button>
                    </form>

                    {/* Footer link */}
                    <div className="mt-8 text-center border-t border-[var(--border)] pt-6">
                        <p className="text-[var(--text-muted)] text-sm font-medium">
                            Already a member?{' '}
                            <Link to="/login" className="text-[var(--text-accent)] font-bold hover:underline transition-all">
                                Sign In
                            </Link>
                        </p>
                    </div>
                </div>
                
                {/* Terms Note */}
                <p className="mt-6 text-center text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-widest opacity-40 max-w-xs mx-auto">
                    By joining, you agree to our Terms of Service and Privacy Policy.
                </p>
            </div>
        </div>
    )
}