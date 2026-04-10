import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/DocNavbar';
import Login from './pages/DocLogin';
import Dashboard from './pages/DocDashboard';
import Reviews from './pages/DocReview';
import Appointments from './pages/DocAppt';
import EditProfile from './pages/DocProfile';
import DocHome from './pages/DocHome'; 

export default function App1() {
  const is_doctor = !!localStorage.getItem("doctor");

  return (
    <>
      <Navbar />

      <Routes>
        <Route
          index
          element={is_doctor ? <Navigate to="dashboard" replace /> : <DocHome />}
        />

        {/* 🔓 PUBLIC ROUTE: Login or Register */}
        <Route 
          path="login-or-register" 
          element={is_doctor ? <Navigate to="/doctor/dashboard" replace /> : <Login />} 
        />

        {/* 🔐 PROTECTED ROUTES
            Agar logged in nahi hai, to redirect to "/" (DocHome)
        */}
        <Route
          path="dashboard"
          element={is_doctor ? <Dashboard /> : <Navigate to="/doctor" replace />}
        />
        <Route
          path="appointments"
          element={is_doctor ? <Appointments /> : <Navigate to="/doctor" replace />}
        />
        <Route
          path="edit-profile"
          element={is_doctor ? <EditProfile /> : <Navigate to="/doctor" replace />}
        />
        <Route
          path="reviews"
          element={is_doctor ? <Reviews /> : <Navigate to="/doctor" replace />}
        />

        <Route
          path="*"
          element={<Navigate to={is_doctor ? "dashboard" : "/doctor"} replace />}
        />
      </Routes>
    </>
  );
}