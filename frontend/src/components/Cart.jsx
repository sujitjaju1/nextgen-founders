import React from "react";
import { Trash2, ArrowLeft, ShoppingBag, ChevronRight, Plus, Minus, Pill } from "lucide-react";
import { useNavigate } from "react-router-dom";
import styles from "../style/styles.json";

export default function Cart({ cart, updateQty, removeItem }) {
  const navigate = useNavigate();
  const is_dark = localStorage.getItem("theme") === "dark";
  const colors = is_dark ? styles.themes.dark : styles.themes.light;

  const subtotal = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const delivery = subtotal > 499 || subtotal === 0 ? 0 : 40;
  const total = subtotal + delivery;

  return (
    <div className="min-h-screen pt-32 pb-20 px-6" style={{ backgroundColor: colors.background.main }}>
      <div className="max-w-5xl mx-auto">
        <button onClick={() => navigate("/pharmacy")} className="flex items-center gap-2 mb-8 font-bold opacity-60 hover:opacity-100 transition-all" style={{ color: colors.text.main }}>
          <ArrowLeft size={18}/> Back to Pharmacy
        </button>

        <h2 className="text-4xl font-black mb-10" style={{ color: colors.text.main }}>My Cart</h2>

        {cart.length === 0 ? (
          <div className="text-center py-20 rounded-[40px] border-2 border-dashed" style={{ borderColor: colors.border }}>
            <ShoppingBag size={60} className="mx-auto mb-4 opacity-20" style={{ color: colors.text.main }}/>
            <p className="text-lg font-bold opacity-40 mb-6" style={{ color: colors.text.main }}>Your cart is empty</p>
            <button onClick={() => navigate("/pharmacy")} className="px-8 py-3 rounded-2xl font-black text-white" style={{ backgroundColor: colors.accent }}>Browse Meds</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cart.map(item => (
                <div key={item.id} className="p-5 rounded-[28px] border-2 flex items-center justify-between" 
                     style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
                  <div className="flex gap-4 items-center">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-black/5" style={{ color: colors.accent }}>
                      <Pill size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-[16px]" style={{ color: colors.text.main }}>{item.name}</h4>
                      <p className="text-sm font-black" style={{ color: colors.accent }}>₹{item.price}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex items-center bg-black/5 rounded-xl px-1">
                      <button className="p-2" onClick={() => updateQty(item.id, -1)} style={{ color: colors.text.main }}><Minus size={14}/></button>
                      <span className="w-8 text-center font-bold text-sm" style={{ color: colors.text.main }}>{item.quantity}</span>
                      <button className="p-2" onClick={() => updateQty(item.id, 1)} style={{ color: colors.text.main }}><Plus size={14}/></button>
                    </div>
                    <button onClick={() => removeItem(item.id)} className="p-2.5 text-red-500 hover:bg-red-500/10 rounded-xl transition-all">
                      <Trash2 size={18}/>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-8 rounded-[35px] border-2 h-fit" style={{ backgroundColor: colors.background.island, borderColor: colors.border }}>
              <h3 className="text-xl font-black mb-6" style={{ color: colors.text.main }}>Total Bill</h3>
              <div className="space-y-4 text-sm font-bold">
                <div className="flex justify-between opacity-60" style={{ color: colors.text.main }}>
                  <span>Items Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between opacity-60" style={{ color: colors.text.main }}>
                  <span>Delivery Charges</span>
                  <span className={delivery === 0 ? "text-green-500" : ""}>{delivery === 0 ? "Free" : `₹${delivery}`}</span>
                </div>
                <div className="border-t pt-4 flex justify-between text-xl font-black" style={{ color: colors.text.main }}>
                  <span>Amount Payable</span>
                  <span>₹{total}</span>
                </div>
              </div>
              <button className="w-full mt-8 py-4 rounded-[20px] font-black text-white flex items-center justify-center gap-2 hover:brightness-110 transition-all active:scale-95" 
                      style={{ backgroundColor: colors.accent }}>
                Confirm Order <ChevronRight size={18}/>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}