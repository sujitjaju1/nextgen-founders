import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
    const { isAuthenticated } = useAuth()

    if (!isAuthenticated) {
        return <Navigate to="/login-or-register" replace />
    }

    // If children are rendered (layout with Navbar), show children + Outlet
    return (
        <>
            {children}
            <Outlet />
        </>
    )
}
