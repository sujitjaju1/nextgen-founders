import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import toast from 'react-hot-toast'
import styles from '../../style/styles.json'
import { applyTheme } from '../../utils/themeHelper'
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, Stethoscope, User, Briefcase, DollarSign, MapPin } from 'lucide-react'

const SPECIALIZATIONS = [
    'General',
    'Cardiologist',
    'Neurologist',
    'Dermatologist',
    'Pediatrician',
    'Orthopedic',
    'Psychiatrist',
    'ENT',
    'Urologist',
    'Gynecologist',
    'Other'
]

export default function DoctorAuth() {
    const navigate = useNavigate()

    const [is_login, set_is_login] = useState(true)
    const [loading, set_loading] = useState(false)
    const [show_pwd, set_show_pwd] = useState(false)

    const [form, set_form] = useState({
        name: '',
        email: '',
        password: '',
        confirm: '',
        specialization: '',
        experience_years: '',
        fees_per_session: '',
        clinic_address: ''
    })

    // ✅ APPLY THEME & SYNC
    useEffect(() => {
        const isDark =
            localStorage.getItem('theme') === 'dark' ||
            (!('theme' in localStorage) &&
                window.matchMedia('(prefers-color-scheme: dark)').matches)

        const themeData = isDark ? styles.themes.dark : styles.themes.light;
        applyTheme(themeData);
        document.documentElement.classList.toggle('dark', isDark);
    }, []);

    const handle_submit = async (e) => {
        e.preventDefault()
        set_loading(true)

        try {
            if (is_login) {
                const { data } = await api.post('/doctor/login', {
                    email: form.email,
                    password: form.password
                })

                localStorage.setItem("doctor", JSON.stringify(data))
                localStorage.setItem("medai_token", data.access_token)
                localStorage.setItem("medai_user", JSON.stringify({
                    id: data.user_id,
                    name: data.name,
                    email: data.email
                }))
                toast.success("Welcome Doctor 🩺")
                navigate('/doctor/dashboard')
            } else {
                // Validation for register
                if (form.password !== form.confirm) {
                    throw new Error("Passwords do not match")
                }

                if (!form.specialization) {
                    throw new Error("Please select a specialization")
                }

                if (!form.experience_years || parseInt(form.experience_years) < 0) {
                    throw new Error("Please enter valid experience years")
                }

                if (!form.fees_per_session || parseInt(form.fees_per_session) <= 0) {
                    throw new Error("Please enter valid session fees")
                }

                if (!form.clinic_address.trim()) {
                    throw new Error("Please enter clinic address")
                }

                await api.post('/doctor/register', {
                    name: form.name,
                    email: form.email,
                    password: form.password,
                    specialization: form.specialization,
                    experience_years: parseInt(form.experience_years),
                    fees_per_session: parseInt(form.fees_per_session),
                    clinic_address: form.clinic_address
                })

                toast.success("Account created. Now login 😏")
                set_is_login(true)
                set_form({
                    name: '',
                    email: '',
                    password: '',
                    confirm: '',
                    specialization: '',
                    experience_years: '',
                    fees_per_session: '',
                    clinic_address: ''
                })
            }
        } catch (err) {
            toast.error(err.response?.data?.detail || err.message || "Error")
        } finally {
            set_loading(false)
        }
    }

    // ✅ UPDATED INPUT CLASSES (Using CSS Variables)
    const input_classes =
        "w-full bg-[var(--background-primary)] border border-[var(--border)] focus:border-[var(--accent)] text-[var(--text-main)] rounded-xl pl-11 pr-11 py-3 outline-none placeholder:text-[var(--text-muted)] transition-all"

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-[var(--background-primary)] text-[var(--text-main)] transition-colors duration-500">

            <div className="w-full max-w-[400px]">

                {/* Header */}
                <div className="text-center mb-6">
                    <div className="flex justify-center mb-2">
                        <div className="p-3 rounded-2xl bg-[var(--accent)] bg-opacity-10">
                            <Stethoscope className="w-8 h-8 text-[var(--accent)]" />
                        </div>
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-[var(--text-main)]">
                        {is_login ? "Doctor Login" : "Doctor Register"}
                    </h1>
                    <p className="text-[var(--text-muted)] text-sm mt-1">
                        {is_login ? "Access your dashboard" : "Create your account"}
                    </p>
                </div>

                {/* Card */}
                <div className="bg-[var(--background-island)] p-8 rounded-[2rem] border border-[var(--border)] shadow-2xl backdrop-blur-xl">

                    {/* Toggle Switch */}
                    <div className="flex mb-8 bg-[var(--background-primary)] p-1.5 rounded-2xl border border-[var(--border)]">
                        <button
                            onClick={() => set_is_login(true)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                                is_login
                                    ? "bg-[var(--accent)] text-white shadow-lg"
                                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                            }`}
                        >
                            Login
                        </button>
                        <button
                            onClick={() => set_is_login(false)}
                            className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
                                !is_login
                                    ? "bg-[var(--accent)] text-white shadow-lg"
                                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                            }`}
                        >
                            Register
                        </button>
                    </div>

                    <form onSubmit={handle_submit} className="space-y-5">

                        {!is_login && (
                            <div className="relative">
                                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                <input
                                    type="text"
                                    required
                                    placeholder="Full Name"
                                    value={form.name}
                                    onChange={(e) => set_form({ ...form, name: e.target.value })}
                                    className={input_classes}
                                />
                            </div>
                        )}

                        {/* Email */}
                        <div className="relative">
                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                            <input
                                type="email"
                                required
                                placeholder="doctor@email.com"
                                value={form.email}
                                onChange={(e) => set_form({ ...form, email: e.target.value })}
                                className={input_classes}
                            />
                        </div>

                        {/* Password */}
                        <div className="relative">
                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                            <input
                                type={show_pwd ? "text" : "password"}
                                required
                                placeholder="••••••••"
                                value={form.password}
                                onChange={(e) => set_form({ ...form, password: e.target.value })}
                                className={input_classes}
                            />
                            <button
                                type="button"
                                onClick={() => set_show_pwd(!show_pwd)}
                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
                            >
                                {show_pwd ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {!is_login && (
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                <input
                                    type="password"
                                    required
                                    placeholder="Confirm Password"
                                    value={form.confirm}
                                    onChange={(e) => set_form({ ...form, confirm: e.target.value })}
                                    className={input_classes}
                                />
                            </div>
                        )}

                        {/* Doctor-Specific Fields */}
                        {!is_login && (
                            <>
                                {/* Specialization */}
                                <div className="relative">
                                    <Stethoscope className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                    <select
                                        required
                                        value={form.specialization}
                                        onChange={(e) => set_form({ ...form, specialization: e.target.value })}
                                        className={input_classes}
                                    >
                                        <option value="">Select Specialization</option>
                                        {SPECIALIZATIONS.map(spec => (
                                            <option key={spec} value={spec}>{spec}</option>
                                        ))}
                                    </select>
                                </div>

                                {/* Experience Years */}
                                <div className="relative">
                                    <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                    <input
                                        type="number"
                                        required
                                        min="0"
                                        placeholder="Experience (years)"
                                        value={form.experience_years}
                                        onChange={(e) => set_form({ ...form, experience_years: e.target.value })}
                                        className={input_classes}
                                    />
                                </div>

                                {/* Session Fees */}
                                <div className="relative">
                                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        placeholder="Session Fees (₹)"
                                        value={form.fees_per_session}
                                        onChange={(e) => set_form({ ...form, fees_per_session: e.target.value })}
                                        className={input_classes}
                                    />
                                </div>

                                {/* Clinic Address */}
                                <div className="relative">
                                    <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                                    <input
                                        type="text"
                                        required
                                        placeholder="Clinic Address"
                                        value={form.clinic_address}
                                        onChange={(e) => set_form({ ...form, clinic_address: e.target.value })}
                                        className={input_classes}
                                    />
                                </div>
                            </>
                        )}

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-[var(--accent)] text-white py-4 rounded-2xl flex items-center justify-center gap-3 font-black uppercase tracking-widest text-xs hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[var(--accent)]/20 transition-all disabled:opacity-50 disabled:hover:scale-100"
                        >
                            {loading ? <Loader2 className="animate-spin" size={18} /> : (is_login ? "Sign In" : "Create Account")}
                            {!loading && <ArrowRight size={18} />}
                        </button>

                    </form>
                </div>

                {/* Footer Info */}
                <p className="text-center mt-8 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--text-muted)] opacity-50">
                    Secure Medical Portal • v3.0
                </p>
            </div>
        </div>
    )
}