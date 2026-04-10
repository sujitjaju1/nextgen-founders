import React, { useState } from "react";
import { Search, Pill, ShoppingCart, CheckCircle2, AlertCircle } from "lucide-react";
import styles from "../style/styles.json";

const MEDICINE_DATA = [
  { id: 1, name: "Paracetamol 500mg", price: 35, stock: 50, desc: "Effective for fever and mild to moderate pain.", type: "Tablet" },
  { id: 2, name: "Amoxicillin 250mg", price: 110, stock: 8, desc: "Antibiotic used to treat bacterial infections.", type: "Capsule" },
  { id: 3, name: "Cetirizine 10mg", price: 28, stock: 0, desc: "Provides relief from allergy symptoms and cold.", type: "Tablet" },
  { id: 4, name: "Vitamin D3", price: 180, stock: 20, desc: "Supports bone health and immune function.", type: "Softgel" },
  { id: 5, name: "Cough Syrup (Tulsi)", price: 95, stock: 15, desc: "Ayurvedic relief for dry and wet cough.", type: "Liquid" },
];

export default function Pharmacy({ addToCart }) {
  const [search, setSearch] = useState("");
  const is_dark = localStorage.getItem("theme") === "dark";
  const colors = is_dark ? styles.themes.dark : styles.themes.light;

  const filteredMeds = MEDICINE_DATA.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
         <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12 overflow-x-hidden">
    <div className="max-w-6xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black mb-2" style={{ color: colors.text.main }}>Pharmacy Store</h1>
            <p className="opacity-60 font-medium" style={{ color: colors.text.muted }}>Search and order medicines instantly</p>
          </div>
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-40" style={{ color: colors.text.main }} />
            <input
              type="text"
              placeholder="Search medicines..."
              className="w-full pl-12 pr-6 py-4 rounded-[24px] border-2 outline-none transition-all focus:ring-4"
              style={{ backgroundColor: colors.background.island, borderColor: colors.border, color: colors.text.main, '--tw-ring-color': `${colors.accent}15` }}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMeds.map(med => (
            <div key={med.id} className="p-6 rounded-[32px] border-2 transition-all hover:shadow-xl group"
                 style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ backgroundColor: `${colors.accent}15`, color: colors.accent }}>
                  <Pill size={24} />
                </div>
                <span className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${med.stock > 0 ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                  {med.stock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>

              <h3 className="text-xl font-black mb-2" style={{ color: colors.text.main }}>{med.name}</h3>
              <p className="text-sm opacity-60 mb-6 leading-relaxed" style={{ color: colors.text.muted }}>{med.desc}</p>
              
              <div className="flex items-center justify-between mt-auto">
                <span className="text-2xl font-black" style={{ color: colors.accent }}>₹{med.price}</span>
                <button 
                  disabled={med.stock === 0}
                  onClick={() => addToCart(med)}
                  className={`px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2 transition-all active:scale-95 ${med.stock > 0 ? 'hover:brightness-110' : 'opacity-40 cursor-not-allowed'}`}
                  style={{ backgroundColor: colors.accent, color: 'white' }}
                >
                  <ShoppingCart size={16}/> Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}