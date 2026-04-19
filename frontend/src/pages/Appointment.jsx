import { useState, useEffect, useMemo } from 'react'
import { GoogleMap, useJsApiLoader, MarkerF } from '@react-google-maps/api'
import { 
    Loader2, Star, MapPin, Clock, Activity, Phone, User, MessageSquare
} from 'lucide-react'
import api from '../api/axios'
import toast from 'react-hot-toast'

const DOC_TYPES = ['All', 'General', 'Cardiologist', 'Neurologist', 'Dermatologist', 'Pediatrician'];

export default function Appointment() {
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: "AIzaSyDbf-0RE5tPCnf-J5rBKbpT81IPY6mlHVM"
    });

    const [selectedType, setSelectedType] = useState('All');
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [doctors, setDoctors] = useState([]);
    const [doctorReviews, setDoctorReviews] = useState({});
    const [myAppointments, setMyAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [userPos, setUserPos] = useState({ lat: 18.5204, lng: 73.8567 });
    const safeUserPos = userPos || { lat: 18.5204, lng: 73.8567 };

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserPos({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    });
                },
                () => {
                    // keep default location if user denies geo permission
                }
            );
        }
    }, []);

    useEffect(() => {
        setIsDarkMode(document.documentElement.classList.contains('dark'));
        const observer = new MutationObserver(() => {
            setIsDarkMode(document.documentElement.classList.contains('dark'));
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        loadDoctors();
        loadMyAppointments();
    }, []);

    const loadDoctors = async () => {
        try {
            setLoading(true);
            const response = await api.get('/doctor/list');
            const doctorsList = response.data || [];
            
            // Transform doctors data
            const transformedDoctors = doctorsList.map(doc => ({
                id: doc.id,
                name: doc.name,
                type: doc.specialization,
                lat: doc.clinic_latitude ?? 18.5204,
                lng: doc.clinic_longitude ?? 73.8567,
                rating: Number(doc.average_rating?.toFixed(1) ?? 0),
                exp: `${doc.experience_years} yrs`,
                fees: doc.fees_per_session.toString(),
                address: doc.clinic_address,
                contact: doc.email || 'N/A',
                slots: ['10:00 AM', '02:00 PM', '05:00 PM'],
                bio: doc.bio || 'Experienced medical professional',
                reviewsCount: doc.total_reviews ?? 0,
            }));
            
            setDoctors(transformedDoctors);
            
            // Load reviews for each doctor
            for (const doc of transformedDoctors) {
                try {
                    const reviewsRes = await api.get(`/reviews/doctor/${doc.id}`);
                    const reviews = (reviewsRes.data || []).map(r => ({
                        id: r.id,
                        user: `Patient ${r.user_id}`,
                        comment: r.comment,
                        rating: r.rating
                    }));
                    setDoctorReviews(prev => ({
                        ...prev,
                        [doc.id]: reviews
                    }));
                } catch (error) {
                    console.error(`Error loading reviews for doctor ${doc.id}:`, error);
                }
            }
        } catch (error) {
            console.error('Error loading doctors:', error);
            toast.error('Failed to load doctors');
        } finally {
            setLoading(false);
        }
    };

    const loadMyAppointments = async () => {
        try {
            const response = await api.get('/appointments');
            setMyAppointments(response.data || []);
        } catch (error) {
            console.error('Error loading my appointments:', error);
            toast.error('Could not load your appointment status');
        }
    };

    const filteredDocs = useMemo(() => {
        if (selectedType === 'All') return doctors;
        return doctors.filter(doc => doc.type === selectedType);
    }, [selectedType, doctors]);

    // Booking Handler
    const getStatusBadgeClass = (status) => {
        if (status === 'confirmed') return 'bg-emerald-500/10 text-emerald-500';
        if (status === 'pending') return 'bg-amber-500/10 text-amber-500';
        return 'bg-red-500/10 text-red-500';
    };

    const handleBooking = async (e, doc) => {
        e.stopPropagation();
        if (!selectedSlot) {
            alert("Please select a time slot first!");
            return;
        }

        const today = new Date().toISOString().split('T')[0];
        const bookingPayload = {
            doctor_id: doc.id,
            appointment_date: today,
            appointment_time: selectedSlot,
            reason: ""
        };

        try {
            await api.post('/book-appointment', bookingPayload);
            toast.success(`Booking requested for ${doc.name} on ${today} at ${selectedSlot}`);
            setSelectedSlot(null);
            await loadMyAppointments();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.detail || "Failed to book appointment. Please make sure the doctor exists in the database.");
        }
    };

    if (loading || (!isLoaded && !loadError)) return (
        <div className="h-screen bg-[var(--background-primary)] flex items-center justify-center">
            <Loader2 className="animate-spin text-[var(--text-accent)] w-8 h-8" />
        </div>
    );

    return (
        <div className="pt-24 pb-4 h-screen bg-[var(--background-primary)] text-[var(--text-main)] overflow-hidden flex flex-col items-center transition-colors duration-500">
            
            <div className="w-full max-w-6xl flex flex-col h-full px-4 gap-4">
                
                {/* Slim Header & Filter */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-[var(--text-accent)] rounded-lg flex items-center justify-center shadow-lg shadow-[#10b981]/20">
                            <Activity className="w-4 h-4 text-white" />
                        </div>
                        <div>
                            <h1 className="text-sm font-black uppercase tracking-tight">Scheduler</h1>
                            <p className="text-[10px] opacity-60">Book a doctor and track appointment status in real time.</p>
                        </div>
                    </div>

                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                        {DOC_TYPES.map(type => (
                            <button 
                                key={type}
                                onClick={() => { setSelectedType(type); setSelectedDoctor(null); setSelectedSlot(null); }}
                                className={`px-3 py-1.5 rounded-xl border text-[10px] font-bold transition-all whitespace-nowrap ${
                                    selectedType === type 
                                    ? 'bg-[var(--text-accent)] border-transparent text-white shadow-md' 
                                    : 'bg-[var(--background-secondary)] border-[var(--border)] opacity-60 hover:opacity-100'
                                }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
                    <div className="col-span-1 p-4 rounded-[2rem] border border-[var(--border)] bg-[var(--background-secondary)] shadow-sm">
                        <p className="text-[9px] uppercase font-black opacity-50 mb-2">Your Upcoming Appointments</p>
                        {myAppointments.length === 0 ? (
                            <p className="text-[11px] opacity-60">You have no booked appointments yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {myAppointments.slice(0, 3).map((appt) => (
                                    <div key={appt.id} className="p-3 rounded-2xl bg-[var(--background-primary)] border border-[var(--border)]">
                                        <p className="text-[11px] font-bold">{appt.doctor_name || 'Doctor'}</p>
                                        <p className="text-[10px] opacity-70">{new Date(appt.appointment_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} • {appt.appointment_time}</p>
                                        <p className="text-[10px] mt-1"><span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${getStatusBadgeClass(appt.status)}`}>{appt.status}</span></p>
                                        {appt.notes_from_doctor && <p className="text-[9px] opacity-70 mt-1">Doctor notes: {appt.notes_from_doctor}</p>}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="col-span-2 p-4 rounded-[2rem] border border-[var(--border)] bg-[var(--background-secondary)] shadow-sm">
                        <p className="text-[9px] uppercase font-black opacity-50 mb-2">How it works</p>
                        <p className="text-[11px] opacity-70">Select a doctor from the list, choose a slot, and request a booking. Your confirmed or rejected appointment statuses will appear here after the doctor responds.</p>
                    </div>
                </div>

                {/* Main Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 mb-4">
                    
                    {/* LEFT: Doctor List */}
                    <div className="lg:col-span-5 flex flex-col gap-3 overflow-y-auto pr-1 custom-scrollbar">
                        {filteredDocs.map(doc => {
                            const isExpanded = selectedDoctor?.id === doc.id;
                            return (
                                <div 
                                    key={doc.id}
                                    tabIndex={0}
                                    onClick={() => {
                                        setSelectedDoctor(doc);
                                        setSelectedSlot(null); // Reset slot on doctor change
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === 'Enter' || event.key === ' ') {
                                            setSelectedDoctor(doc);
                                            setSelectedSlot(null);
                                        }
                                    }}
                                    className={`transition-all duration-300 rounded-[1.2rem] border cursor-pointer overflow-hidden ${
                                        isExpanded 
                                        ? 'bg-[var(--background-secondary)] border-[var(--text-accent)] shadow-xl' 
                                        : 'bg-[var(--background-secondary)] border-[var(--border)] hover:border-[var(--text-accent)]/40'
                                    }`}
                                >
                                    <div className="p-3.5 flex gap-3">
                                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-black transition-colors flex-shrink-0 ${
                                            isExpanded ? 'bg-[var(--text-accent)] text-white' : 'bg-[var(--background-primary)] text-[var(--text-accent)] border border-[var(--border)]'
                                        }`}>
                                            {doc.name ? doc.name.charAt(0).toUpperCase() : 'D'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start">
                                                <div className="truncate">
                                                    <h3 className="font-bold text-[13px] leading-none mb-1 truncate">{doc.name}</h3>
                                                    <p className="text-[9px] font-black text-[var(--text-accent)] uppercase tracking-widest">{doc.type}</p>
                                                </div>
                                                <div className="flex items-center gap-1 text-amber-500 font-bold text-[11px]">
                                                    <Star className="w-3 h-3 fill-current" /> {doc.rating}
                                                </div>
                                            </div>
                                            {!isExpanded && (
                                                <p className="text-[10px] opacity-50 mt-1 font-bold">{doc.exp} • ₹{doc.fees}</p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Expanded Section */}
                                    <div className={`px-4 overflow-hidden transition-all duration-500 ${isExpanded ? 'max-h-[1000px] pb-4' : 'max-h-0'}`}>
                                        <div className="grid grid-cols-2 gap-2 mt-1">
                                            <div className="p-2.5 bg-[var(--background-primary)] rounded-xl border border-[var(--border)]">
                                                <p className="text-[8px] uppercase font-black opacity-30 mb-0.5">Contact & Fees</p>
                                                <p className="text-[10px] font-bold flex items-center gap-1">
                                                   <Phone className="w-2.5 h-2.5 text-[var(--text-accent)]" /> {doc.contact}
                                                </p>
                                                <p className="text-[10px] font-bold mt-1">₹{doc.fees} per visit</p>
                                            </div>
                                            <div className="p-2.5 bg-[var(--background-primary)] rounded-xl border border-[var(--border)] overflow-hidden">
                                                <p className="text-[8px] uppercase font-black opacity-30 mb-0.5">Location</p>
                                                <p className="text-[10px] font-bold truncate flex items-center gap-1">
                                                    <MapPin className="w-2.5 h-2.5 text-[var(--text-accent)]" /> {doc.address}
                                                </p>
                                                <p className="text-[10px] opacity-50 text-[9px] mt-1 italic">{doc.exp} experience</p>
                                            </div>
                                        </div>

                                        {/* Slot Selection */}
                                        <div className="mt-4">
                                            <p className="text-[8px] uppercase font-black opacity-30 mb-2 flex items-center gap-1.5">
                                                <Clock className="w-2.5 h-2.5" /> Select Time Slot
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {doc.slots.map(slot => (
                                                    <button 
                                                        key={slot}
                                                        onClick={(e) => { e.stopPropagation(); setSelectedSlot(slot); }}
                                                        className={`px-3 py-1.5 rounded-lg text-[9px] font-bold border transition-all ${
                                                            selectedSlot === slot 
                                                            ? 'bg-[var(--text-accent)] text-white border-transparent shadow-md' 
                                                            : 'bg-[var(--background-primary)] border-[var(--border)] hover:border-[var(--text-accent)]'
                                                        }`}
                                                    >
                                                        {slot}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Reviews Cards */}
                                        <div className="mt-4">
                                            <p className="text-[8px] uppercase font-black opacity-30 mb-2 flex items-center gap-1.5">
                                                <MessageSquare className="w-2.5 h-2.5" /> Patient Feedback
                                            </p>
                                            <div className="flex flex-col gap-2">
                                                {(doctorReviews[doc.id] || []).slice(0, 2).map(review => (
                                                    <div key={review.id} className="p-2.5 bg-[var(--background-primary)]/60 border border-[var(--border)] rounded-xl">
                                                        <div className="flex justify-between items-center mb-1">
                                                            <div className="flex items-center gap-1.5">
                                                                <div className="w-4 h-4 bg-[var(--border)] rounded-full flex items-center justify-center">
                                                                    <User className="w-2.5 h-2.5 opacity-50" />
                                                                </div>
                                                                <span className="text-[9px] font-black">{review.user}</span>
                                                            </div>
                                                            <div className="flex items-center gap-0.5 text-amber-500 text-[8px] font-bold">
                                                                <Star className="w-2 h-2 fill-current" /> {review.rating}
                                                            </div>
                                                        </div>
                                                        <p className="text-[9px] opacity-70 leading-relaxed italic">"{review.comment}"</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <button 
                                            onClick={(e) => handleBooking(e, doc)}
                                            className="w-full mt-5 bg-[var(--text-accent)] text-white py-3 rounded-xl text-[10px] font-black shadow-lg shadow-[#10b981]/20 hover:scale-[0.98] active:scale-95 transition-all uppercase tracking-[0.2em]"
                                        >
                                            Confirm Booking
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* RIGHT: Map Section */}
                    <div className="lg:col-span-7 bg-[var(--background-secondary)] border border-[var(--border)] rounded-[1.8rem] overflow-hidden shadow-xl relative min-h-[300px]">
                        {isLoaded ? (
                            <GoogleMap
                                mapContainerStyle={{ width: '100%', height: '100%' }}
                                center={selectedDoctor ? { lat: selectedDoctor.lat, lng: selectedDoctor.lng } : safeUserPos}
                                zoom={selectedDoctor ? 15 : 13}
                                options={{ 
                                    disableDefaultUI: true,
                                    styles: isDarkMode ? darkMapStyles : lightMapStyles
                                }}
                            >
                                <MarkerF position={safeUserPos} />
                                {filteredDocs.map(doc => (
                                    <MarkerF 
                                        key={doc.id}
                                        position={{ lat: doc.lat, lng: doc.lng }}
                                        onClick={() => setSelectedDoctor(doc)}
                                    />
                                ))}
                            </GoogleMap>
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-sm text-[var(--text-muted)]">
                                <p className="font-bold mb-2">Map unavailable</p>
                                <p>Please continue using the doctor list on the left.</p>
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
}

const darkMapStyles = [
    { "elementType": "geometry", "stylers": [{ "color": "#f5f5f5" }] },
    { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#c9c9c9" }] },
    { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#ffffff" }] }
];

const lightMapStyles = [
    { "elementType": "geometry", "stylers": [{ "color": "#0B1F1A" }] },
    { "elementType": "labels.text.fill", "stylers": [{ "color": "#34D399" }] },
    { "featureType": "road", "elementType": "geometry", "stylers": [{ "color": "#112D27" }] },
    { "featureType": "water", "elementType": "geometry", "stylers": [{ "color": "#05110E" }] }
];