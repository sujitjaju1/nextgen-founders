import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'

// Pages
import ReportCompare from './components/ReportCompare';
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import ImageUpload from './pages/ImageUpload'
import AarogyaDiagnosis from './pages/AarogyaDiagnosis'
import LabUpload from './pages/LabUpload'
import AIResult from './pages/AIResult'
import Chatbot from './pages/Chatbot'
import Appointment from './pages/Appointment'
import Ratings from './pages/Ratings'
import BrainTumor from './pages/BrainTumor'
import Home from './pages/Home'
import ECGUpload from './pages/ECGUpload'
import TBUpload from './pages/TBUpload'
import App1 from './doctorDashboard/DocApp'
import Profile from './components/Profile'
import Feed from './components/Feed'
import Upload from './components/UploadDocs'
import Pharmacy from './components/PharmacyStore'
import Cart from './components/Cart'
import LocalHealthPulse from './pages/LocalHealthPulse'
function Layout() {
    const location = useLocation()
    const { isAuthenticated } = useAuth()

    // --- CART LOGIC START ---
    // LocalStorage se data load karna
    const [cart, setCart] = useState(() => {
        try {
            const savedCart = localStorage.getItem("arogya_cart");
            return savedCart ? JSON.parse(savedCart) : [];
        } catch {
            localStorage.removeItem("arogya_cart");
            return [];
        }
    });

    // Cart change hote hi LocalStorage update karna
    useEffect(() => {
        localStorage.setItem("arogya_cart", JSON.stringify(cart));
    }, [cart]);

    const addToCart = (product) => {
        setCart((prevCart) => {
            const isItemInCart = prevCart.find((item) => item.id === product.id);
            if (isItemInCart) {
                return prevCart.map((item) =>
                    item.id === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [...prevCart, { ...product, quantity: 1 }];
        });
    };

    const updateQty = (id, delta) => {
        setCart((prevCart) =>
            prevCart.map((item) =>
                item.id === id
                    ? { ...item, quantity: Math.max(1, item.quantity + delta) }
                    : item
            )
        );
    };

    const removeItem = (id) => {
        setCart((prevCart) => prevCart.filter((item) => item.id !== id));
    };
    // --- CART LOGIC END ---

    const hide_navbar = location.pathname.startsWith('/doctor')

    return (
        <>
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: '#1e293b',
                        color: '#f1f5f9',
                        border: '1px solid rgba(255,255,255,0.1)',
                    },
                }}
            />

            {/* Navbar ko cartCount pass kiya taaki cart icon par number dikhe */}
            {!hide_navbar && <Navbar cartCount={cart.length} />}

            <Routes>
                {/* Public */}
                <Route path="/login-or-register" element={<Login />} />

                {/* Root Logic */}
                <Route
                    path="/"
                    element={isAuthenticated ? <Feed /> : <Home />}
                />

                {/* Protected Routes */}
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/docs" element={<ProtectedRoute><Upload /></ProtectedRoute>} />
                <Route path="/image" element={<ProtectedRoute><ImageUpload /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/aarogya-diagnosis" element={<ProtectedRoute><AarogyaDiagnosis /></ProtectedRoute>} />
                    <Route path="/compare" element={<ReportCompare />} />
                
                {/* Pharmacy & Cart Routes with Props */}
                <Route path="/pharmacy" element={<ProtectedRoute><Pharmacy addToCart={addToCart} /></ProtectedRoute>} />
                <Route path="/cart" element={<ProtectedRoute><Cart cart={cart} updateQty={updateQty} removeItem={removeItem} /></ProtectedRoute>} />
                
                {/* Redirects */}
                <Route path="/symptoms" element={<Navigate to="/aarogya-diagnosis" replace />} />
                {/* <Route path="/health-pulse" element={<Navigate to="/local-health-pulse" replace />} /> */}
                <Route path="/health-pulse" element={<ProtectedRoute><LocalHealthPulse /></ProtectedRoute>} />

                {/* Analysis Tools */}
                <Route path="/lab" element={<ProtectedRoute><LabUpload /></ProtectedRoute>} />
                <Route path="/brain-tumor" element={<ProtectedRoute><BrainTumor /></ProtectedRoute>} />
                <Route path="/ecg" element={<ProtectedRoute><ECGUpload /></ProtectedRoute>} />
                <Route path="/tb" element={<ProtectedRoute><TBUpload /></ProtectedRoute>} />
                <Route path="/result" element={<ProtectedRoute><AIResult /></ProtectedRoute>} />

                {/* Services */}
                <Route path="/chatbot" element={<ProtectedRoute><Chatbot /></ProtectedRoute>} />
                <Route path="/appointment" element={<ProtectedRoute><Appointment /></ProtectedRoute>} />
                <Route path="/ratings" element={<ProtectedRoute><Ratings /></ProtectedRoute>} />

                {/* Doctor Dashboard */}
                <Route path="/doctor/*" element={<App1 />} />

                {/* Fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    )
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Layout />
            </BrowserRouter>
        </AuthProvider>
    )
}