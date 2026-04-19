import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {

    const [user, setUser] = useState(() => {
        try {
            const stored_user = JSON.parse(localStorage.getItem('medai_user'))

            if (stored_user) return stored_user

            // default guest user (login bypass)
            return {
                id: "guest",
                name: "Guest User",
                email: "guest@medai.com"
            }

        } catch {
            return {
                id: "guest",
                name: "Guest User",
                email: "guest@medai.com"
            }
        }
    })

    const login = useCallback((token_data) => {
        const user_data = {
            id: token_data.user_id,
            name: token_data.name,
            email: token_data.email,
        }

        localStorage.setItem('medai_token', token_data.access_token)
        localStorage.setItem('medai_user', JSON.stringify(user_data))
        setUser(user_data)

    }, [])

    const logout = useCallback(() => {
        localStorage.removeItem('medai_token')
        localStorage.removeItem('medai_user')

        // logout ke baad bhi guest mode
        setUser({
            id: "guest",
            name: "Guest User",
            email: "guest@medai.com"
        })

    }, [])

    const updateUser = useCallback((updates) => {
        setUser((current) => {
            const updated = { ...current, ...updates }
            localStorage.setItem('medai_user', JSON.stringify(updated))
            return updated
        })
    }, [])

    const isAuthenticated = user && user.id !== "guest";

    return (
        <AuthContext.Provider value={{ user, login, logout, updateUser, isAuthenticated }}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used within AuthProvider')
    return ctx
}