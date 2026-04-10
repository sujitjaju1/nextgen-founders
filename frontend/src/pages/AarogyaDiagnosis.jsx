import { useState, useRef, useEffect } from "react";
import styles from "../style/styles.json";
import { applyTheme } from "../utils/themeHelper";
import { useNavigate } from "react-router-dom";

function SymptomInput({ symptoms, setSymptoms }) {
  const [input, setInput] = useState("");
  const inputRef = useRef(null);

  const add = (val) => {
    const trimmed = val.trim().replace(/,+$/, "").trim();
    if (trimmed && !symptoms.includes(trimmed)) {
      setSymptoms([...symptoms, trimmed]);
    }
    setInput("");
  };

  const handleKey = (e) => {
    if ((e.key === "Enter" || e.key === ",") && input.trim()) {
      e.preventDefault();
      add(input);
    }
    if (e.key === "Backspace" && !input && symptoms.length) {
      setSymptoms(symptoms.slice(0, -1));
    }
  };

  const remove = (i) => setSymptoms(symptoms.filter((_, idx) => idx !== i));

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className="flex flex-wrap gap-2 items-center px-4 py-3 rounded-2xl border border-[var(--border)] bg-[var(--background-secondary)] min-h-[60px] cursor-text"
    >
      {symptoms.map((s, i) => (
        <span
          key={i}
          className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[var(--text-accent)]/10 text-[var(--text-accent)]"
        >
          {s}
          <button onClick={(e) => { e.stopPropagation(); remove(i); }}>×</button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => input.trim() && add(input)}
        placeholder="Type symptom and press Enter..."
        className="flex-1 bg-transparent outline-none text-sm text-[var(--text-main)]"
      />
    </div>
  );
}

function ResultCard({ result }) {
  return (
    <div className="mt-6 p-6 rounded-2xl bg-[var(--background-secondary)] border border-[var(--border)] shadow-lg">
      <h2 className="text-xl font-bold mb-2">{result.disease}</h2>
      <p className="text-sm mb-4 text-[var(--text-muted)]">
        Confidence: {result.confidence}%
      </p>

      <div className="space-y-2">
        {result.differential.map((d) => (
          <div key={d.rank} className="flex justify-between text-sm">
            <span>{d.disease}</span>
            <span>{d.confidence}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AarogyaDiagnosis() {
  const [symptoms, setSymptoms] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const [is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });

  const current_colors = is_dark ? styles.themes.dark : styles.themes.light;

  useEffect(() => {
    applyTheme(current_colors);
  }, [current_colors]);

  const diagnose = async () => {
    if (!symptoms.length) return;
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: symptoms.join(", ") }),
      });
      const data = await res.json();
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pt-28 min-h-screen px-6 pb-12 bg-[var(--background-primary)] text-[var(--text-main)]">
      <div className="max-w-2xl mx-auto">

        <h1 className="text-3xl font-black mb-6">Symptom Checker</h1>

        <SymptomInput symptoms={symptoms} setSymptoms={setSymptoms} />

        <button
          onClick={diagnose}
          disabled={loading}
          className="mt-6 w-full py-3 rounded-xl bg-[var(--text-accent)] text-white font-bold transition-all active:scale-95 disabled:opacity-50"
        >
          {loading ? "Analyzing..." : "Diagnose Now"}
        </button>

        {result && <ResultCard result={result} />}
      </div>
    </div>
  );
}