import { useState, useEffect, useRef } from "react";
import styles from "../style/styles.json";
import { applyTheme } from "../utils/themeHelper";
import { 
  User, Mail, MapPin, Phone, Calendar, 
  UserRound, Droplets, AlertCircle, HeartPulse, Save, 
  Camera, Eye, ImagePlus 
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";
import toast from "react-hot-toast";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [show_pic_options, set_show_pic_options] = useState(false);
  const [loading, setLoading] = useState(false);
  const pic_menu_ref = useRef(null);
  
  const [is_dark, set_is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" || 
    (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });
  const colors = is_dark ? styles.themes.dark : styles.themes.light;

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    gender: "",
    dob: "",
    address: "",
    mobile: "", // Iska state handle properly ho raha hai ab
    bloodGroup: "",
    allergies: "",
    emergencyContact: ""
  });

  useEffect(() => {
    applyTheme(colors);
    const observer = new MutationObserver(() => {
      set_is_dark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const handleClickOutside = (e) => {
      if (pic_menu_ref.current && !pic_menu_ref.current.contains(e.target)) {
        set_show_pic_options(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      observer.disconnect();
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [colors]);

const normalizeDate = (value) => {
      if (!value) return "";
      return value.toString().split('T')[0];
    };

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const response = await api.get('/profile');
                const profile = response.data || {};
                setFormData({
                  name: profile.name || user?.name || "",
                  email: profile.email || user?.email || "",
                  gender: profile.gender || "",
                  dob: normalizeDate(profile.dob),
          address: profile.address || "",
          mobile: profile.mobile || "",
          bloodGroup: profile.blood_group || "",
          allergies: profile.allergies || "",
          emergencyContact: profile.emergency_contact || ""
        });
      } catch (err) {
        console.error('Unable to load profile:', err);
      }
    };

    loadProfile();
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Mobile number ke liye sirf digits allow karne ka logic (optional)
    if (name === "mobile") {
      const onlyNums = value.replace(/[^0-9]/g, '');
      if (onlyNums.length <= 10) {
        setFormData({ ...formData, [name]: onlyNums });
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSaveProfile = async () => {
    setLoading(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        gender: formData.gender || null,
        dob: formData.dob || null,
        address: formData.address || null,
        mobile: formData.mobile || null,
        blood_group: formData.bloodGroup || null,
        allergies: formData.allergies || null,
        emergency_contact: formData.emergencyContact || null,
      };

      const response = await api.put('/profile', payload);
      const profile = response.data;
      setFormData({
        name: profile.name || "",
        email: profile.email || "",
        gender: profile.gender || "",
        dob: normalizeDate(profile.dob),
        address: profile.address || "",
        mobile: profile.mobile || "",
        bloodGroup: profile.blood_group || "",
        allergies: profile.allergies || "",
        emergencyContact: profile.emergency_contact || ""
      });
      updateUser({ name: profile.name, email: profile.email });
      toast.success('Profile saved successfully');
    } catch (err) {
      console.error('Failed to save profile:', err);
      toast.error(err.response?.data?.detail || 'Could not save profile');
    } finally {
      setLoading(false);
    }
  };

  const InputGroup = ({ icon: Icon, label, name, type = "text", placeholder, options }) => (
    <div className="flex flex-col gap-2 w-full">
      <label className="text-[13px] font-bold uppercase tracking-wider ml-1" style={{ color: colors.text.muted }}>
        {label}
      </label>
      <div className="relative flex items-center group">
        <div className="absolute left-4 z-10" style={{ color: colors.text.muted }}>
          <Icon size={20} />
        </div>
        {options ? (
          <select
            name={name}
            value={formData[name]}
            onChange={handleChange}
            className="w-full pl-12 pr-4 py-4 rounded-2xl border bg-transparent outline-none transition-all focus:ring-2 appearance-none"
            style={{ backgroundColor: colors.background.island, borderColor: colors.border, color: colors.text.main }}
          >
            <option value="">Select {label}</option>
            {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        ) : (
          <input
            type={name === "mobile" ? "tel" : type} // Mobile ke liye 'tel' type use kiya
            name={name}
            value={formData[name]}
            onChange={handleChange}
            placeholder={placeholder}
            // Mobile number ke liye auto-focus issues avoid karne ke liye
            autoComplete={name === "mobile" ? "tel" : "off"}
            className="w-full pl-12 pr-4 py-4 rounded-2xl border bg-transparent outline-none transition-all focus:ring-2"
            style={{ backgroundColor: colors.background.island, borderColor: colors.border, color: colors.text.main }}
          />
        )}
      </div>
    </div>
  );

  return (
       <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12 overflow-x-hidden">
    <div className="max-w-4xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row items-center gap-8 mb-12 p-8 rounded-[40px] border backdrop-blur-3xl shadow-2xl relative" 
             style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
          
          <div className="relative" ref={pic_menu_ref}>
            <button 
              onClick={() => set_show_pic_options(!show_pic_options)}
              className="w-32 h-32 rounded-full flex items-center justify-center text-4xl font-black border-4 shadow-xl transition-transform hover:scale-105 relative group"
              style={{ backgroundColor: `${colors.accent}20`, color: colors.accent, borderColor: `${colors.accent}40` }}
            >
              {formData.name?.charAt(0).toUpperCase() || "U"}
              <div className="absolute inset-0 rounded-full bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <Camera size={24} className="text-white" />
              </div>
            </button>

            {show_pic_options && (
              <div className="absolute top-full mt-3 left-0 w-48 rounded-2xl shadow-2xl border backdrop-blur-xl p-2 z-50 animate-in fade-in zoom-in duration-200"
                   style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
                <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-black/5 transition-colors" style={{ color: colors.text.main }}>
                  <Eye size={18} style={{ color: colors.accent }} /> View Photo
                </button>
                <button className="w-full flex items-center gap-3 px-4 py-3 rounded-xl hover:bg-black/5 transition-colors" style={{ color: colors.text.main }}>
                  <ImagePlus size={18} style={{ color: colors.accent }} /> Change Photo
                </button>
              </div>
            )}
          </div>

          <div className="text-center md:text-left">
            <h1 className="text-4xl font-black tracking-tight" style={{ color: colors.text.main }}>Profile Settings</h1>
            <p className="text-lg opacity-70" style={{ color: colors.text.muted }}>Manage your details for personalized medical insights.</p>
          </div>
        </div>

        {/* Form Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Personal Details */}
          <div className="flex flex-col gap-6 p-8 rounded-[40px] border shadow-xl" style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
            <h2 className="flex items-center gap-3 text-xl font-bold mb-2" style={{ color: colors.text.main }}>
              <User size={24} style={{ color: colors.accent }}/> Personal Info
            </h2>
            <InputGroup icon={User} label="Full Name" name="name" placeholder="Mohit..." />
            <InputGroup icon={Mail} label="Email Address" name="email" type="email" placeholder="mohit@example.com" />
            
            <div className="flex gap-4">
              <InputGroup icon={UserRound} label="Gender" name="gender" options={["Male", "Female", "Other"]} />
              <InputGroup icon={Calendar} label="Date of Birth" name="dob" type="date" />
            </div>
            
            {/* Mobile Number Fix Applied Here */}
            <InputGroup icon={Phone} label="Mobile Number" name="mobile" placeholder="9876543210" />
          </div>

          {/* Health Profile */}
          <div className="flex flex-col gap-6 p-8 rounded-[40px] border shadow-xl" style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
            <h2 className="flex items-center gap-3 text-xl font-bold mb-2" style={{ color: colors.text.main }}>
              <HeartPulse size={24} style={{ color: colors.accent }}/> Health Profile
            </h2>
            <InputGroup icon={Droplets} label="Blood Group" name="bloodGroup" options={["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]} />
            <InputGroup icon={AlertCircle} label="Known Allergies" name="allergies" placeholder="Dust, Peanuts, etc." />
            <InputGroup icon={MapPin} label="Home Address" name="address" placeholder="City, State, Country" />
            <InputGroup icon={Phone} label="Emergency Contact" name="emergencyContact" placeholder="Name & Number" />
          </div>
        </div>

        <div className="mt-12 flex justify-center">
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={loading}
            className="flex items-center gap-3 px-14 py-5 rounded-full text-xl font-black text-white transition-all hover:scale-105 active:scale-95 shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ backgroundColor: colors.accent, boxShadow: `0 15px 30px -10px ${colors.accent}60` }}
          >
            <Save size={24} /> {loading ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

      </div>
    </div>
  );
}