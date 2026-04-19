
import React, { useState, useEffect } from "react";
import {
  CalendarCheck,
  X,
  Clock,
  Search,
  ChevronRight,
  MessageSquare,
  CheckCircle2,
  Ban,
  History,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import styles from "../../style/styles.json";
import { applyTheme } from "../../utils/themeHelper";
import api from "../../api/axios";
import toast from "react-hot-toast";

export default function AppointmentsManager() {
  const [active_tab, set_active_tab] = useState("requests");
  const [selected_appt, set_selected_appt] = useState(null);
  const [upcoming_appts, set_upcoming_appts] = useState([]);
  const [requests, set_requests] = useState([]);
  const [completed_appts, set_completed_appts] = useState([]);
  const [cancelled_appts, set_cancelled_appts] = useState([]);
  const [loading, set_loading] = useState(true);
  const [notesDrafts, set_notesDrafts] = useState({});

  const is_dark =
    localStorage.getItem("theme") === "dark" ||
    (!("theme" in localStorage) &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const themeData = is_dark ? styles.themes.dark : styles.themes.light;
    applyTheme(themeData);
  }, [is_dark]);

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    set_loading(true);
    try {
      const response = await api.get("/doctor/appointments");
      const appointments = response.data || [];
      categorizeAppointments(appointments);
    } catch (error) {
      console.error("Failed to load appointments:", error);
      toast.error("Could not load doctor appointments. Showing local data.");
      set_requests([
        { id: 101, name: "Priya Dhar", time: "03:00 PM", date: "22 March", type: "Checkup", notes: "", status: "pending" },
      ]);
      set_upcoming_appts([
        { id: 1, name: "Rahul Sharma", time: "10:30 AM", date: "Today", type: "First Visit", notes: "", status: "confirmed" },
        { id: 2, name: "Sneha Kapoor", time: "12:45 PM", date: "Today", type: "Follow-up", notes: "Mild headache reported.", status: "confirmed" },
      ]);
      set_completed_appts([]);
      set_cancelled_appts([]);
    } finally {
      set_loading(false);
    }
  };

  const categorizeAppointments = (appointments) => {
    const requestsList = [];
    const upcomingList = [];
    const completedList = [];
    const cancelledList = [];

    appointments.forEach((appt) => {
      const formatted = {
        ...appt,
        name: appt.doctor_name,
        time: appt.appointment_time,
        date: new Date(appt.appointment_date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        type: appt.reason || "Consultation",
        notes: appt.notes_from_doctor || "",
      };

      if (appt.status === "pending") {
        requestsList.push(formatted);
      } else if (appt.status === "confirmed") {
        upcomingList.push(formatted);
      } else if (appt.status === "completed") {
        completedList.push(formatted);
      } else {
        cancelledList.push(formatted);
      }
    });

    set_requests(requestsList);
    set_upcoming_appts(upcomingList);
    set_completed_appts(completedList);
    set_cancelled_appts(cancelledList);
  };

  const handle_request_action = async (id, action) => {
    const status = action === "accept" ? "confirmed" : "rejected";
    const notes = notesDrafts[id] || "";

    try {
      const response = await api.put(`/appointments/${id}/decision`, {
        status,
        notes_from_doctor: notes,
      });

      const updatedAppt = {
        ...response.data,
        name: response.data.doctor_name,
        time: response.data.appointment_time,
        date: new Date(response.data.appointment_date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        type: response.data.reason || "Consultation",
        notes: response.data.notes_from_doctor || "",
      };

      await loadAppointments();
      toast.success(status === "confirmed" ? "Appointment confirmed." : "Appointment rejected.");
    } catch (error) {
      console.error("Error updating appointment decision:", error);
      toast.error(error.response?.data?.detail || "Failed to update appointment decision");
    }
  };

  const handle_modal_action = async (id, action, updatedNotes) => {
    const statusMap = {
      cancel: "cancelled",
      complete: "completed",
      save: null,
    };
    const status = statusMap[action];

    if (action === "save") {
      const appointment = upcoming_appts.find((appt) => appt.id === id);
      if (!appointment) {
        toast.error("Appointment not found.");
        return;
      }

      try {
        const response = await api.put(`/appointments/${id}/decision`, {
          status: appointment.status,
          notes_from_doctor: updatedNotes,
        });

        const updatedAppt = {
          ...response.data,
          name: response.data.doctor_name,
          time: response.data.appointment_time,
          date: new Date(response.data.appointment_date).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          type: response.data.reason || "Consultation",
          notes: response.data.notes_from_doctor || "",
        };

        await loadAppointments();
        set_selected_appt(updatedAppt);
        set_notesDrafts((prev) => ({ ...prev, [id]: updatedNotes }));
        toast.success("Notes saved.");
      } catch (error) {
        console.error("Failed to save notes:", error);
        toast.error(error.response?.data?.detail || "Could not save notes");
      }
      return;
    }

    try {
      const response = await api.put(`/appointments/${id}/decision`, {
        status,
        notes_from_doctor: updatedNotes,
      });
      const updatedAppt = {
        ...response.data,
        name: response.data.doctor_name,
        time: response.data.appointment_time,
        date: new Date(response.data.appointment_date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        type: response.data.reason || "Consultation",
        notes: response.data.notes_from_doctor || "",
      };

      await loadAppointments();
      set_selected_appt(null);
      if (status === "completed") {
        toast.success("Appointment marked complete.");
      } else {
        toast.success("Appointment cancelled.");
      }
    } catch (error) {
      console.error("Failed to update appointment:", error);
      toast.error(error.response?.data?.detail || "Could not update appointment");
    }
  };

  const get_active_list = () => {
    switch (active_tab) {
      case "upcoming":
        return upcoming_appts;
      case "requests":
        return requests;
      case "completed":
        return completed_appts;
      case "cancelled":
        return cancelled_appts;
      default:
        return [];
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-24 pb-12 px-4 bg-[var(--background-primary)] text-[var(--text-main)] flex items-center justify-center">
        <div className="text-center">
          <div className="loader mx-auto mb-4 h-10 w-10 rounded-full border-4 border-[var(--accent)] border-t-transparent animate-spin"></div>
          <p className="text-sm font-black uppercase opacity-50">Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 md:px-10 transition-colors duration-500 bg-[var(--background-primary)] text-[var(--text-main)]">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <QuickStat icon={<CalendarCheck className="text-emerald-500" />} label="Confirmed" value={upcoming_appts.length} />
          <QuickStat icon={<MessageSquare className="text-amber-500" />} label="Requests" value={requests.length} />
          <QuickStat icon={<CheckCircle2 className="text-blue-500" />} label="Completed" value={completed_appts.length} />
          <QuickStat icon={<Ban className="text-red-500" />} label="Canceled" value={cancelled_appts.length} />
        </div>

        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-6">
          <div className="flex bg-[var(--background-island)] p-1.5 rounded-2xl border border-[var(--border)] backdrop-blur-xl overflow-x-auto max-w-full">
            <TabBtn active={active_tab === "upcoming"} label="Upcoming" onClick={() => set_active_tab("upcoming")} count={upcoming_appts.length} />
            <TabBtn active={active_tab === "requests"} label="Requests" onClick={() => set_active_tab("requests")} count={requests.length} />
            <TabBtn active={active_tab === "completed"} label="History" onClick={() => set_active_tab("completed")} count={completed_appts.length} />
            <TabBtn active={active_tab === "cancelled"} label="Cancelled" onClick={() => set_active_tab("cancelled")} count={cancelled_appts.length} />
          </div>

          <div className="relative w-full md:w-64">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30" size={16} />
            <input type="text" placeholder="Search..." className="w-full pl-11 pr-4 py-3 rounded-2xl text-xs outline-none border border-[var(--border)] bg-[var(--background-island)] text-[var(--text-main)] focus:border-[var(--accent)] transition-all" />
          </div>
        </div>

        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {get_active_list().length > 0 ? (
              get_active_list().map((item) => (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  onClick={() => set_selected_appt(item)}
                  className="group flex flex-col md:flex-row md:items-center justify-between p-6 rounded-[2.5rem] border border-[var(--border)] bg-[var(--background-island)] shadow-lg transition-all cursor-pointer hover:border-[var(--accent)]"
                >
                  <div className="flex items-center gap-6">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-white text-xl shadow-lg ${active_tab === "cancelled" ? "bg-gray-500" : "bg-[var(--accent)]"}`}>
                      {item.name?.charAt(0) ?? "D"}
                    </div>
                    <div>
                      <h3 className="text-lg font-black">{item.name}</h3>
                      <div className="flex gap-3 mt-1 text-[var(--text-muted)]">
                        <span className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest">
                          <Clock size={12} /> {item.time} • {item.date}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mt-6 md:mt-0">
                    {active_tab === "requests" ? (
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handle_request_action(item.id, "decline");
                          }}
                          className="p-3 rounded-xl border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-all"
                        >
                          <X size={18} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handle_request_action(item.id, "accept");
                          }}
                          className="px-6 py-3 rounded-xl bg-[var(--accent)] text-white text-xs font-black uppercase shadow-lg hover:scale-105 transition-all"
                        >
                          Accept
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 opacity-30 group-hover:opacity-100 transition-all">
                        <span className="text-[10px] font-black uppercase">{active_tab === "upcoming" ? "Manage" : "View Summary"}</span>
                        <ChevronRight size={18} />
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 opacity-20">
                <History className="mx-auto mb-4" size={48} />
                <p className="font-black uppercase tracking-widest text-sm">Nothing to show here</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {selected_appt && (
          <AppointmentModal
            appt={selected_appt}
            isReadOnly={active_tab === "completed" || active_tab === "cancelled" || active_tab === "requests"}
            onClose={() => set_selected_appt(null)}
            onAction={handle_modal_action}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function AppointmentModal({ appt, onClose, onAction, isReadOnly }) {
  const [notes, set_notes] = useState(appt.notes || "");

  useEffect(() => {
    set_notes(appt.notes || "");
  }, [appt]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        className="w-full max-w-lg bg-[var(--background-island)] border border-[var(--border)] rounded-[3rem] p-8 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between mb-8">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[var(--accent)] flex items-center justify-center text-white font-black text-2xl">
              {appt.name?.charAt(0) ?? "D"}
            </div>
            <div>
              <h2 className="text-2xl font-black">{appt.name}</h2>
              <span className="text-[10px] font-black uppercase opacity-50">{appt.type}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-red-500 hover:text-white rounded-full transition-all">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-[var(--background-primary)] border border-[var(--border)] space-y-4">
            <label className="text-[10px] font-black uppercase opacity-50 flex items-center gap-2">
              <MessageSquare size={14} /> Clinical Notes
            </label>
            <textarea
              readOnly={isReadOnly}
              value={notes}
              onChange={(e) => set_notes(e.target.value)}
              placeholder={isReadOnly ? "No notes recorded." : "Enter clinical details..."}
              className="w-full bg-transparent text-sm outline-none min-h-[120px] resize-none disabled:opacity-50"
            />
          </div>

          {!isReadOnly && (
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => onAction(appt.id, "cancel", notes)}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl border border-red-500/20 text-red-500 text-[10px] font-black uppercase hover:bg-red-500 hover:text-white transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => onAction(appt.id, "complete", notes)}
                className="flex items-center justify-center gap-2 py-4 rounded-2xl bg-[var(--accent)] text-white text-[10px] font-black uppercase shadow-lg"
              >
                Complete
              </button>
            </div>
          )}

          {!isReadOnly && (
            <button
              onClick={() => onAction(appt.id, "save", notes)}
              className="w-full text-[9px] font-black uppercase opacity-40 hover:opacity-100 transition-all"
            >
              Save Progress
            </button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

function QuickStat({ icon, label, value }) {
  return (
    <div className="p-6 rounded-[2rem] border border-[var(--border)] bg-[var(--background-island)] flex items-center gap-5">
      <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-[var(--accent)] bg-opacity-10">{icon}</div>
      <div>
        <p className="text-2xl font-black">{value}</p>
        <p className="text-[10px] font-black uppercase opacity-50">{label}</p>
      </div>
    </div>
  );
}

function TabBtn({ active, label, onClick, count }) {
  return (
    <button
      onClick={onClick}
      className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${
        active ? "bg-[var(--accent)] text-white shadow-lg" : "opacity-50 hover:opacity-100"
      }`}
    >
      {label}
      <span className={`px-1.5 py-0.5 rounded-md text-[9px] ${active ? "bg-white/20" : "bg-[var(--border)]"}`}>
        {count}
      </span>
    </button>
  );
}
