import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import toast from 'react-hot-toast'
import styles from '../style/styles.json'
import { applyTheme } from '../utils/themeHelper'
import { Mail, Lock, User, Eye, EyeOff, Loader2, ArrowRight, ShieldCheck } from 'lucide-react'

export default function Auth() {
    const { login } = useAuth()
    const navigate = useNavigate()
    
    // States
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

    // VALIDATION FUNCTIONS
    const validate_name = (name) => {
        if (name.length < 3) return "Name must be at least 3 characters long"
        return null
    }

    const validate_password = (password) => {
        if (password.length < 8) return "Password must be at least 8 characters long"
        return null
    }

    const handleSubmit = async (e) => {
        e.preventDefault()

        try {
            // REGISTER VALIDATIONS
            if (!isLogin) {
                const name_error = validate_name(form.name)
                if (name_error) throw new Error(name_error)

                const pass_error = validate_password(form.password)
                if (pass_error) throw new Error(pass_error)

                if (form.password !== form.confirm) {
                    throw new Error('Passwords do not match')
                }
            }

            setLoading(true)

            if (isLogin) {
                // LOGIN REQUEST
                const response = await api.post('/login', { 
                    email: form.email, 
                    password: form.password 
                })
                
                login(response.data)
                toast.success(`Welcome back!`)
                navigate('/') 
                
            } else {
                // REGISTER REQUEST
                await api.post('/register', { 
                    name: form.name, 
                    email: form.email, 
                    password: form.password 
                })
                toast.success('Account created! Please sign in.')
                setIsLogin(true)
            }
        } catch (err) {
            // Backend se aane wala "Invalid email or password" detail yahan dikhega
            const errorMsg = err.response?.data?.detail || err.message || 'Something went wrong'
            toast.error(errorMsg)
            // Yahan navigate nahi likha hai, isliye user isi page par rahega.
        } finally {
            setLoading(false)
        }
    }

    const inputClasses = "w-full bg-[var(--background-primary)] border border-[var(--border)] focus:border-[var(--text-accent)] text-[var(--text-main)] rounded-xl pl-11 pr-12 py-3.5 outline-none transition-all duration-300 font-medium placeholder:text-[var(--text-muted)]/30 focus:ring-2 focus:ring-[var(--text-accent)]/10";

    return (
        <div className="min-h-screen flex items-center justify-center px-4 relative bg-[var(--background-primary)] text-[var(--text-main)] overflow-y-auto pt-24 pb-12 transition-colors duration-500">
            
            {/* Background Blur Effect */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className={`absolute top-1/4 ${isLogin ? 'right-1/4' : 'left-1/4'} w-[400px] h-[400px] bg-[var(--text-accent)]/10 rounded-full blur-[120px] transition-all duration-1000`} />
            </div>

            <div className="w-full max-w-[420px] z-10 animate-in fade-in zoom-in-95 duration-500">
                
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-bold tracking-tight text-[var(--text-main)]">
                        {isLogin ? 'Welcome Back' : 'Create Account'}
                    </h1>
                    <div className="h-1 w-10 bg-[var(--text-accent)] rounded-full mx-auto mt-2 opacity-60" />
                </div>

                <div className="bg-[var(--background-secondary)] border border-[var(--border)] p-6 md:p-8 rounded-[2rem] shadow-2xl relative backdrop-blur-md">
                    
                    {/* Toggle Buttons */}
                    <div className="flex bg-[var(--background-primary)] p-1 rounded-xl mb-6 border border-[var(--border)]">
                        <button type="button" onClick={() => setIsLogin(true)}
                            className={`flex-1 py-2 rounded-lg text-xs font-black tracking-widest transition-all ${isLogin ? 'bg-[var(--text-accent)] text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}>
                            SIGN IN
                        </button>
                        <button type="button" onClick={() => setIsLogin(false)}
                            className={`flex-1 py-2 rounded-lg text-xs font-black tracking-widest transition-all ${!isLogin ? 'bg-[var(--text-accent)] text-white shadow-lg' : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'}`}>
                            REGISTER
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!isLogin && (
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                                <input type="text" required value={form.name}
                                    onChange={(e) => setForm({...form, name: e.target.value})}
                                    placeholder="Full Name"
                                    className={inputClasses} />
                            </div>
                        )}

                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                            <input type="email" required value={form.email}
                                onChange={(e) => setForm({...form, email: e.target.value})}
                                placeholder="Email"
                                className={inputClasses} />
                        </div>

                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                            <input type={showPwd ? 'text' : 'password'} required
                                value={form.password}
                                onChange={(e) => setForm({...form, password: e.target.value})}
                                placeholder="Password"
                                className={inputClasses} />
                            <button 
                                type="button"
                                onClick={() => setShowPwd(!showPwd)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-accent)] transition-colors"
                            >
                                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {!isLogin && (
                            <div className="relative">
                                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--text-muted)]" />
                                <input type="password" required value={form.confirm}
                                    onChange={(e) => setForm({...form, confirm: e.target.value})}
                                    placeholder="Confirm Password"
                                    className={inputClasses} />
                            </div>
                        )}

                        <button type="submit" disabled={loading}
                            className="w-full bg-[var(--text-accent)] hover:brightness-110 text-white py-3.5 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed">
                            {loading ? (
                                <Loader2 className="animate-spin" size={20} />
                            ) : (
                                <>
                                    {isLogin ? 'Login' : 'Register'}
                                    <ArrowRight size={18} />
                                </>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    )
}