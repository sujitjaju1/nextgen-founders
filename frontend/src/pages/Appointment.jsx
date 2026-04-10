import { useState, useEffect, useMemo } from 'react'
import { GoogleMap, useJsApiLoader, MarkerF } from '@react-google-maps/api'
import api from '../api/axios'
import { 
    Loader2, Star, MapPin, Clock, Activity, Phone, User, MessageSquare, AlertTriangle
} from 'lucide-react'

const DOC_TYPES = ['All', 'General', 'Cardiologist', 'Neurologist', 'Dermatologist', 'Pediatrician'];

const DOCTORS_DATA = [
    { 
        id: 1, 
        name: 'Dr. Priya Sharma', 
        type: 'Cardiologist', 
        lat: 18.5204, lng: 73.8567, 
        rating: 4.8, exp: '12 yrs', fees: '800', 
        address: 'Kothrud, Pune', 
        contact: '+91 98765 43210',
        slots: ['10:00 AM', '02:00 PM', '05:00 PM'],
        reviews_list: [
            { id: 101, user: 'Amit K.', comment: 'Excellent diagnosis and very patient.', rating: 5 },
            { id: 102, user: 'Sonal M.', comment: 'Clean clinic, but wait time was 15 mins.', rating: 4 }
        ]
    },
    { 
        id: 2, 
        name: 'Dr. Rahul Mehta', 
        type: 'Cardiologist', 
        lat: 18.5304, lng: 73.8667, 
        rating: 4.5, exp: '8 yrs', fees: '600', 
        address: 'Shivajinagar, Pune', 
        contact: '+91 91234 56789',
        slots: ['11:30 AM', '04:00 PM'],
        reviews_list: [
            { id: 201, user: 'Rajesh V.', comment: 'Affordable fees and good advice.', rating: 5 }
        ]
    },
    { 
        id: 3, 
        name: 'Dr. Ananya Iyer', 
        type: 'Neurologist', 
        lat: 18.5104, lng: 73.8467, 
        rating: 4.9, exp: '15 yrs', fees: '1000', 
        address: 'Baner, Pune', 
        contact: '+91 99887 76655',
        slots: ['09:00 AM', '01:00 PM', '06:00 PM'],
        reviews_list: [
            { id: 301, user: 'Vikram S.', comment: 'Best neurologist in Pune.', rating: 5 },
            { id: 302, user: 'Pooja G.', comment: 'Very professional behavior.', rating: 5 }
        ]
    },
];

export default function Appointment() {
    const { isLoaded, loadError } = useJsApiLoader({
        id: 'google-map-script',
        googleMapsApiKey: GOOGLE_MAPS_API_KEY
    });

    const [selectedType, setSelectedType] = useState('All');
    const [selectedDoctor, setSelectedDoctor] = useState(null);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [userPos, setUserPos] = useState({ lat: 18.5204, lng: 73.8567 });
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        setIsDarkMode(document.documentElement.classList.contains('dark'));
        const observer = new MutationObserver(() => {
            setIsDarkMode(document.documentElement.classList.contains('dark'));
        });
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        return () => observer.disconnect();
    }, []);

    const filteredDocs = useMemo(() => {
        if (selectedType === 'All') return DOCTORS_DATA;
        return DOCTORS_DATA.filter(doc => doc.type === selectedType);
    }, [selectedType]);

    // Booking Handler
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
            alert(`Booking confirmed for ${doc.name} on ${today} at ${selectedSlot}!`);
            setSelectedSlot(null);
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.detail || "Failed to book appointment. Please make sure the doctor exists in the database.");
        }
    };

    if (!GOOGLE_MAPS_API_KEY) {
        return (
            <MapUnavailable message="Google Maps API key is missing. Add VITE_GOOGLE_MAPS_API_KEY in frontend/.env to enable the map." />
        );
    }

    if (loadError) {
        return (
            <MapUnavailable message="Google Maps failed to load. Please check the API key and browser console for Maps errors." />
        );
    }

    if (!isLoaded) return (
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
                        <h1 className="text-sm font-black uppercase tracking-tight">Scheduler</h1>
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

                {/* Main Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 mb-4">
                    
                    {/* LEFT: Doctor List */}
                    <div className="lg:col-span-5 flex flex-col gap-3 overflow-y-auto pr-1 custom-scrollbar">
                        {filteredDocs.map(doc => {
                            const isExpanded = selectedDoctor?.id === doc.id;
                            return (
                                <div 
                                    key={doc.id}
                                    onClick={() => {
                                        setSelectedDoctor(doc);
                                        setSelectedSlot(null); // Reset slot on doctor change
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
                                            {doc.name.split(' ')[1][0]}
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
                                                {doc.reviews_list.map(review => (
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
                        <GoogleMap
                            mapContainerStyle={{ width: '100%', height: '100%' }}
                            center={selectedDoctor ? { lat: selectedDoctor.lat, lng: selectedDoctor.lng } : userPos}
                            zoom={selectedDoctor ? 15 : 13}
                            options={{ 
                                disableDefaultUI: true,
                                styles: isDarkMode ? darkMapStyles : lightMapStyles
                            }}
                        >
                            <MarkerF position={userPos} />
                            {filteredDocs.map(doc => (
                                <MarkerF 
                                    key={doc.id}
                                    position={{ lat: doc.lat, lng: doc.lng }}
                                    onClick={() => setSelectedDoctor(doc)}
                                />
                            ))}
                        </GoogleMap>
                    </div>

                </div>
            </div>
        </div>
    );
}

function MapUnavailable({ message }) {
    return (
        <div className="h-screen bg-[var(--background-primary)] text-[var(--text-main)] flex items-center justify-center px-6">
            <div className="max-w-xl w-full rounded-[2rem] border border-[var(--border)] bg-[var(--background-secondary)] p-8 text-center shadow-xl">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-500">
                    <AlertTriangle className="h-7 w-7" />
                </div>
                <h2 className="text-xl font-black mb-2">Map Unavailable</h2>
                <p className="text-sm opacity-70 mb-6">{message}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                    {DOCTORS_DATA.map((doc) => (
                        <div key={doc.id} className="rounded-2xl border border-[var(--border)] p-4">
                            <div className="font-bold text-sm">{doc.name}</div>
                            <div className="text-xs opacity-60 mt-1">{doc.address}</div>
                        </div>
                    ))}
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
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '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'
