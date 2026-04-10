import { useState, useRef, useEffect } from "react";

const API_BASE = "http://localhost:5000";

// ── Symptom tag input ─────────────────────────────────────────────────────────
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
      style={{
        display: "flex",
        flexWrap: "wrap",
        gap: "8px",
        alignItems: "center",
        padding: "12px 16px",
        background: "var(--surface)",
        border: "1.5px solid var(--border)",
        borderRadius: "14px",
        minHeight: "56px",
        cursor: "text",
        transition: "border-color 0.2s",
      }}
      className="symptom-box"
    >
      {symptoms.map((s, i) => (
        <span key={i} className="tag">
          {s}
          <button onClick={() => remove(i)} className="tag-x">×</button>
        </span>
      ))}
      <input
        ref={inputRef}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={handleKey}
        onBlur={() => input.trim() && add(input)}
        placeholder={symptoms.length === 0 ? "Type a symptom and press Enter…" : ""}
        style={{
          flex: 1,
          minWidth: "160px",
          border: "none",
          outline: "none",
          background: "transparent",
          fontSize: "15px",
          color: "var(--text)",
          fontFamily: "inherit",
        }}
      />
    </div>
  );
}

// ── Confidence bar ────────────────────────────────────────────────────────────
function ConfidenceBar({ value, label, highlight }) {
  return (
    <div style={{ marginBottom: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
        <span style={{
          fontSize: "13px",
          fontWeight: highlight ? "600" : "400",
          color: highlight ? "var(--accent)" : "var(--text-muted)",
        }}>{label}</span>
        <span style={{
          fontSize: "13px",
          fontWeight: "600",
          color: highlight ? "var(--accent)" : "var(--text-muted)",
        }}>{value}%</span>
      </div>
      <div style={{
        height: "6px", borderRadius: "99px",
        background: "var(--border)", overflow: "hidden",
      }}>
        <div style={{
          height: "100%",
          width: `${value}%`,
          borderRadius: "99px",
          background: highlight
            ? "linear-gradient(90deg, var(--accent), var(--accent-light))"
            : "var(--text-muted)",
          opacity: highlight ? 1 : 0.4,
          transition: "width 0.8s cubic-bezier(0.16,1,0.3,1)",
        }} />
      </div>
    </div>
  );
}

// ── Result card ───────────────────────────────────────────────────────────────
function ResultCard({ result }) {
  if (result.status === "low_confidence") {
    return (
      <div className="card warn-card">
        <div className="card-icon">⚠</div>
        <h3 style={{ margin: "0 0 6px", fontSize: "17px" }}>More symptoms needed</h3>
        <p style={{ margin: "0 0 16px", color: "var(--text-muted)", fontSize: "14px" }}>
          {result.message}
        </p>
        <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>Possible conditions:</div>
        {result.differential.map((d) => (
          <ConfidenceBar key={d.rank} value={d.confidence} label={d.disease} highlight={false} />
        ))}
      </div>
    );
  }

  return (
    <div className="result-grid">
      {/* ── Top diagnosis ── */}
      <div className="card main-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "6px" }}>
              Predicted condition
            </div>
            <h2 style={{ margin: 0, fontSize: "28px", fontWeight: "700", letterSpacing: "-0.5px" }}>
              {result.disease}
            </h2>
          </div>
          <div className="confidence-badge">
            {result.confidence}%
          </div>
        </div>
        <div style={{ marginTop: "18px", fontSize: "13px", color: "var(--text-muted)" }}>
          See a <strong style={{ color: "var(--text)" }}>{result.specialist}</strong>
        </div>
      </div>

      {/* ── Differential ── */}
      <div className="card">
        <div className="card-label">Differential diagnosis</div>
        {result.differential.map((d) => (
          <ConfidenceBar
            key={d.rank}
            value={d.confidence}
            label={d.disease}
            highlight={d.rank === 1}
          />
        ))}
      </div>

      {/* ── Questions ── */}
      <div className="card">
        <div className="card-label">Questions to ask your doctor</div>
        <ol style={{ margin: 0, paddingLeft: "20px" }}>
          {result.questions.map((q, i) => (
            <li key={i} style={{
              fontSize: "14px",
              lineHeight: "1.6",
              color: "var(--text)",
              marginBottom: "10px",
              paddingLeft: "4px",
            }}>{q}</li>
          ))}
        </ol>
      </div>

      {/* ── Precautions + Diet side by side ── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <div className="card small-card">
          <div className="card-label">Precautions</div>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.7", color: "var(--text)" }}>
            {result.precautions}
          </p>
        </div>
        <div className="card small-card">
          <div className="card-label">Diet</div>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.7", color: "var(--text)" }}>
            {result.diet}
          </p>
        </div>
      </div>

      {result.advice_source === "claude_api" && (
        <div style={{ fontSize: "12px", color: "var(--text-muted)", textAlign: "right" }}>
          Advice generated by Claude AI
        </div>
      )}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function AarogyaDiagnosis() {
  const [symptoms, setSymptoms] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const diagnose = async () => {
    if (!symptoms.length) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`${API_BASE}/api/diagnose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: symptoms.join(", ") }),
      });
      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError("Could not reach the Aarogya AI server. Make sure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSymptoms([]);
    setResult(null);
    setError(null);
  };

  return (
    <>
      <style>{`
        :root {
          --bg: #f7f6f3;
          --surface: #ffffff;
          --border: #e8e5df;
          --text: #1a1916;
          --text-muted: #8a8680;
          --accent: #2d6a4f;
          --accent-light: #52b788;
          --accent-bg: #d8f3dc;
          --warn: #e76f51;
          --warn-bg: #fdf0ec;
          --radius: 16px;
        }
        * { box-sizing: border-box; }
        .symptom-box:focus-within { border-color: var(--accent) !important; }
        .tag {
          display: inline-flex; align-items: center; gap: 5px;
          background: var(--accent-bg); color: var(--accent);
          padding: 4px 10px; border-radius: 99px;
          font-size: 13px; font-weight: 500;
        }
        .tag-x {
          background: none; border: none; cursor: pointer;
          color: var(--accent); font-size: 16px; line-height: 1;
          padding: 0; opacity: 0.6;
        }
        .tag-x:hover { opacity: 1; }
        .card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          padding: 22px 24px;
        }
        .main-card { border-color: var(--accent); border-width: 1.5px; }
        .warn-card { border-color: var(--warn); border-width: 1.5px; text-align: center; }
        .card-icon { font-size: 28px; margin-bottom: 10px; }
        .card-label {
          font-size: 11px; letter-spacing: 0.1em;
          text-transform: uppercase; color: var(--text-muted);
          margin-bottom: 14px; font-weight: 600;
        }
        .small-card { padding: 18px 20px; }
        .result-grid { display: flex; flex-direction: column; gap: 16px; }
        .confidence-badge {
          background: var(--accent-bg); color: var(--accent);
          font-size: 20px; font-weight: 700;
          padding: 8px 14px; border-radius: 10px;
        }
        .diagnose-btn {
          width: 100%;
          padding: 15px;
          background: var(--accent);
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s, transform 0.1s;
          letter-spacing: 0.02em;
        }
        .diagnose-btn:hover:not(:disabled) { opacity: 0.88; }
        .diagnose-btn:active:not(:disabled) { transform: scale(0.99); }
        .diagnose-btn:disabled { opacity: 0.45; cursor: not-allowed; }
        .spinner {
          display: inline-block; width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.35);
          border-top-color: white; border-radius: 50%;
          animation: spin 0.7s linear infinite;
          vertical-align: middle; margin-right: 8px;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .fade-in { animation: fadeUp 0.4s ease both; }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div style={{
        maxWidth: "600px",
        margin: "0 auto",
        padding: "32px 20px",
        fontFamily: "'Georgia', 'Times New Roman', serif",
        color: "var(--text)",
        background: "var(--bg)",
        minHeight: "100vh",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "36px" }}>
          <div style={{ fontSize: "13px", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--accent)", marginBottom: "8px" }}>
            Aarogya AI
          </div>
          <h1 style={{ margin: "0 0 10px", fontSize: "32px", fontWeight: "700", letterSpacing: "-0.5px" }}>
            Symptom Checker
          </h1>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "15px", lineHeight: "1.6" }}>
            Enter your symptoms one by one. Press <kbd style={{ background: "var(--border)", padding: "1px 6px", borderRadius: "4px", fontSize: "12px" }}>Enter</kbd> after each.
          </p>
        </div>

        {/* Input area */}
        <div style={{ marginBottom: "14px" }}>
          <SymptomInput symptoms={symptoms} setSymptoms={setSymptoms} />
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "32px" }}>
          <button
            className="diagnose-btn"
            onClick={diagnose}
            disabled={loading || symptoms.length === 0}
          >
            {loading
              ? <><span className="spinner" />Analysing…</>
              : "Analyse symptoms"}
          </button>
          {(result || symptoms.length > 0) && (
            <button
              onClick={reset}
              style={{
                padding: "15px 20px",
                background: "none",
                border: "1.5px solid var(--border)",
                borderRadius: "12px",
                fontSize: "15px",
                cursor: "pointer",
                color: "var(--text-muted)",
                whiteSpace: "nowrap",
              }}
            >
              Reset
            </button>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="card fade-in" style={{ borderColor: "var(--warn)", marginBottom: "20px" }}>
            <p style={{ margin: 0, color: "var(--warn)", fontSize: "14px" }}>{error}</p>
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="fade-in">
            <ResultCard result={result} />
          </div>
        )}

        {/* Disclaimer */}
        <p style={{
          marginTop: "40px",
          fontSize: "12px",
          color: "var(--text-muted)",
          textAlign: "center",
          lineHeight: "1.6",
        }}>
          This tool is for informational purposes only and does not replace professional medical advice.
          Always consult a qualified doctor for diagnosis and treatment.
        </p>
      </div>
    </>
  );
}
