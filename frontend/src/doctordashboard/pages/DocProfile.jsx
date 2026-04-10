import React, { useState, useCallback } from "react";
import { 
  Mail, Phone, MapPin, Briefcase, Edit3, Save, Camera,
  Globe, GraduationCap, Clock, Target, Search, AlertTriangle
} from "lucide-react";
import { GoogleMap, useJsApiLoader, Marker, StandaloneSearchBox } from "@react-google-maps/api";
import { motion } from "framer-motion";

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";

export default function DoctorProfile() {
  const [is_editing, set_is_editing] = useState(false);
  const [profile, set_profile] = useState({
    name: "Dr. Mohit",
    email: "mohit.dev@arogya.ai",
    phone: "+91 98765 43210",
    specialization: "Senior Neurosurgeon",
    experience: "12 Years",
    education: "MBBS, MD (AIIMS Delhi)",
    location: "Koregaon Park, Pune",
    coordinates: { lat: 18.5362, lng: 73.8940 },
    bio: "Dedicated neurosurgeon specializing in minimally invasive brain surgeries.",
    clinic_name: "Arogya Neurological Center",
    availability: "Mon - Sat (10:00 AM - 06:00 PM)"
  });

  const [temp_profile, set_temp_profile] = useState({ ...profile });

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    libraries: ['places']
  });

  const handle_save = () => {
    set_profile({ ...temp_profile });
    set_is_editing(false);
  };

  const handle_cancel = () => {
    set_temp_profile({ ...profile });
    set_is_editing(false);
  };

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 md:px-10 lg:px-20 bg-[var(--background-primary)] text-[var(--text-main)]">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Section */}
        <div className="flex justify-between items-center mb-10">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <h1 className="text-4xl font-black">My <span className="text-[var(--accent)]">Profile</span></h1>
          </motion.div>
          
          <div className="flex gap-3">
             {is_editing ? (
               <>
                 <button onClick={handle_cancel} className="px-6 py-3 rounded-2xl font-black text-xs uppercase opacity-50">Cancel</button>
                 <button onClick={handle_save} className="flex items-center gap-2 px-8 py-3 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl bg-emerald-500 text-white transition-transform active:scale-95"><Save size={16}/> Save Changes</button>
               </>
             ) : (
               <button onClick={() => set_is_editing(true)} className="flex items-center gap-2 px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl bg-[var(--accent)] text-white transition-transform active:scale-95"><Edit3 size={16}/> Edit Profile</button>
             )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Sidebar Info */}
          <div className="lg:col-span-1 space-y-6">
            <div className="p-8 rounded-[3rem] border border-[var(--border)] bg-[var(--background-island)] text-center shadow-2xl">
              <div className="relative group w-32 h-32 mx-auto mb-6">
                <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-tr from-emerald-400 to-cyan-500 flex items-center justify-center text-white text-5xl font-black shadow-xl">
                  {profile.name.charAt(4)}
                </div>
                {is_editing && (
                  <div className="absolute inset-0 bg-black/40 rounded-[2.5rem] flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100 transition-all text-white">
                    <Camera size={24} />
                  </div>
                )}
              </div>
              <h2 className="text-2xl font-black">{profile.name}</h2>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mt-1">{profile.specialization}</p>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-10 rounded-[3rem] border border-[var(--border)] bg-[var(--background-island)] shadow-2xl">
              
              <h3 className="text-xs font-black uppercase tracking-[0.3em] mb-8 opacity-30">Professional Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                <ProfileField label="Experience" value={temp_profile.experience} is_editing={is_editing} icon={<Briefcase size={16}/>} onChange={(v) => set_temp_profile({...temp_profile, experience: v})} />
                <ProfileField label="Education" value={temp_profile.education} is_editing={is_editing} icon={<GraduationCap size={16}/>} onChange={(v) => set_temp_profile({...temp_profile, education: v})} />
                <ProfileField label="Clinic Name" value={temp_profile.clinic_name} is_editing={is_editing} icon={<Globe size={16}/>} onChange={(v) => set_temp_profile({...temp_profile, clinic_name: v})} />
                <ProfileField label="Work Hours" value={temp_profile.availability} is_editing={is_editing} icon={<Clock size={16}/>} onChange={(v) => set_temp_profile({...temp_profile, availability: v})} />
              </div>

              {/* Address Field (Updated automatically by Map) */}
              <h3 className="text-xs font-black uppercase tracking-[0.3em] mb-6 opacity-30 pt-6 border-t border-[var(--border)]">Clinic Location</h3>
              <div className="mb-6">
                <ProfileField 
                  label="Physical Address" 
                  value={temp_profile.location} 
                  is_editing={is_editing} 
                  icon={<MapPin size={16}/>} 
                  onChange={(v) => set_temp_profile({...temp_profile, location: v})} 
                />
              </div>

              {/* 🗺️ Interactive Map Picker */}
              <div className="h-[400px] w-full rounded-[2.5rem] overflow-hidden border border-[var(--border)] relative bg-[var(--background-primary)]">
                {isLoaded ? (
                  <MapPicker 
                    coords={temp_profile.coordinates} 
                    is_editing={is_editing}
                    onChange={(newCoords) => set_temp_profile({...temp_profile, coordinates: newCoords})}
                    setAddress={(newAddr) => set_temp_profile(prev => ({...prev, location: newAddr}))}
                  />
                ) : loadError || !GOOGLE_MAPS_API_KEY ? (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center px-6 opacity-80">
                    <AlertTriangle className="mb-3 text-red-500" size={28} />
                    <div className="font-black mb-2">Map unavailable</div>
                    <div className="text-sm opacity-60">
                      {!GOOGLE_MAPS_API_KEY
                        ? "Add VITE_GOOGLE_MAPS_API_KEY in frontend/.env to enable map picking."
                        : "Google Maps failed to load. Check the API key and billing restrictions."}
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center opacity-20 font-black">Loading Maps...</div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Map Component Logic
function MapPicker({ coords, is_editing, onChange, setAddress }) {
  const [map, setMap] = useState(null);
  const [searchBox, setSearchBox] = useState(null);

  // Address fetch karne ka function
  const updateAddress = (lat, lng) => {
    const geocoder = new window.google.maps.Geocoder();
    geocoder.geocode({ location: { lat, lng } }, (results, status) => {
      if (status === "OK" && results[0]) {
        setAddress(results[0].formatted_address);
      }
    });
  };

  const onMapClick = useCallback((e) => {
    if (is_editing) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      onChange({ lat, lng });
      updateAddress(lat, lng);
    }
  }, [is_editing, onChange]);

  const onPlacesChanged = () => {
    const places = searchBox.getPlaces();
    if (places.length === 0) return;
    const place = places[0];
    const loc = { lat: place.geometry.location.lat(), lng: place.geometry.location.lng() };
    onChange(loc);
    setAddress(place.formatted_address || place.name);
    map?.panTo(loc);
  };

  const handle_locate_me = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        const pos = { lat: position.coords.latitude, lng: position.coords.longitude };
        onChange(pos);
        updateAddress(pos.lat, pos.lng);
        map?.panTo(pos);
        map?.setZoom(17);
      });
    }
  };

  return (
    <>
      {is_editing && (
        <div className="absolute top-4 left-4 right-4 z-10">
          <StandaloneSearchBox onLoad={setSearchBox} onPlacesChanged={onPlacesChanged}>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={16} />
              <input type="text" placeholder="Search for clinic address..." 
                className="w-full pl-11 pr-4 py-4 bg-[var(--background-island)] border border-[var(--border)] rounded-2xl shadow-2xl text-sm font-bold outline-none" />
            </div>
          </StandaloneSearchBox>
        </div>
      )}

      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={coords}
        zoom={15}
        onClick={onMapClick}
        onLoad={setMap}
        options={{ disableDefaultUI: !is_editing }}
      >
        <Marker position={coords} animation={is_editing ? window.google.maps.Animation.BOUNCE : null} />
      </GoogleMap>

      {is_editing && (
        <button onClick={handle_locate_me} className="absolute bottom-6 right-6 p-4 bg-white text-black rounded-2xl shadow-2xl flex items-center gap-2 font-black text-[10px] uppercase tracking-widest hover:bg-[var(--accent)] hover:text-white transition-all">
          <Target size={18} /> Use My GPS
        </button>
      )}
    </>
  );
}

function ProfileField({ label, value, is_editing, icon, onChange }) {
  return (
    <div className="space-y-2">
      <label className="text-[10px] font-black uppercase tracking-widest opacity-40 ml-1">{label}</label>
      <div className="relative">
        <div className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30 text-[var(--accent)]">{icon}</div>
        {is_editing ? (
          <input type="text" value={value} onChange={(e) => onChange(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--background-primary)] text-[var(--text-main)] outline-none text-sm font-bold"
          />
        ) : (
          <div className="w-full pl-11 pr-4 py-3 text-sm font-bold opacity-80">{value}</div>
        )}
      </div>
    </div>
  );
}
