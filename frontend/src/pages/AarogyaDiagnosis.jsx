import { useState, useRef, useEffect } from "react";
import styles from "../style/styles.json"; // Theme import
import { applyTheme } from "../utils/themeHelper";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
// ── Symptom tag input ─────────────────────────────────────────────────────────
function SymptomInput({ symptoms, setSymptoms, colors }) {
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
        background: colors.background.island,
        border: `1.5px solid ${colors.border}`,
        borderRadius: "14px",
        minHeight: "56px",
        cursor: "text",
        transition: "all 0.3s ease",
      }}
      className="symptom-box"
    >
      {symptoms.map((s, i) => (
        <span key={i} className="tag" style={{
          backgroundColor: `${colors.accent}20`,
          color: colors.accent,
          padding: "4px 10px",
          borderRadius: "99px",
          fontSize: "13px",
          fontWeight: "600",
          display: "inline-flex",
          alignItems: "center",
          gap: "5px"
        }}>
          {s}
          <button onClick={(e) => { e.stopPropagation(); remove(i); }} className="tag-x" style={{ color: colors.accent, border: 'none', background: 'none', cursor: 'pointer', opacity: 0.7 }}>×</button>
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
          color: colors.text.main,
          fontFamily: "inherit",
        }}
      />
    </div>
  );
}

// ── Confidence bar ────────────────────────────────────────────────────────────
function ConfidenceBar({ value, label, highlight, colors }) {
  return (
    <div style={{ marginBottom: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
        <span style={{
          fontSize: "13px",
          fontWeight: highlight ? "600" : "400",
          color: highlight ? colors.accent : colors.text.muted,
        }}>{label}</span>
        <span style={{
          fontSize: "13px",
          fontWeight: "600",
          color: highlight ? colors.accent : colors.text.muted,
        }}>{value}%</span>
      </div>
      <div style={{
        height: "6px", borderRadius: "99px",
        background: colors.border, overflow: "hidden",
      }}>
        <div style={{
          height: "100%",
          width: `${value}%`,
          borderRadius: "99px",
          background: highlight ? colors.accent : colors.text.muted,
          opacity: highlight ? 1 : 0.4,
          transition: "width 0.8s cubic-bezier(0.16,1,0.3,1)",
        }} />
      </div>
    </div>
  );
}

function pickLocalizedText(lang, englishText, hindiText) {
  if (lang === "hi" && hindiText) return hindiText;
  return englishText;
}

function hasHindiText(value) {
  if (!value) return false;
  return /[\u0900-\u097F]/.test(String(value));
}

// ── Result card ───────────────────────────────────────────────────────────────
function ResultCard({ result, colors, lang }) {
  if (result.status === "low_confidence") {
    const differential = lang === "hi" && result.differential_hi?.length ? result.differential_hi : result.differential;
    return (
      <div className="card warn-card" style={{
        backgroundColor: colors.background.island,
        borderColor: colors.border,
        color: colors.text.main,
        padding: '24px',
        borderRadius: '16px',
        borderWidth: '1px',
        textAlign: 'center'
      }}>
        <div className="card-icon" style={{ fontSize: '28px', marginBottom: '10px' }}>⚠</div>
        <h3 style={{ margin: "0 0 6px", fontSize: "17px" }}>
          {lang === "hi" ? "और लक्षण जोड़ें" : "More symptoms needed"}
        </h3>
        <p style={{ margin: "0 0 16px", color: colors.text.muted, fontSize: "14px" }}>
          {pickLocalizedText(lang, result.message, result.message_hi)}
        </p>
        <div style={{ fontSize: "13px", color: colors.text.muted, textAlign: 'left', marginBottom: '10px' }}>
          {lang === "hi" ? "संभावित स्थितियाँ:" : "Possible conditions:"}
        </div>
        {(differential || []).map((d) => (
          <ConfidenceBar key={d.rank} value={d.confidence} label={pickLocalizedText(lang, d.disease, d.disease_hi)} highlight={false} colors={colors} />
        ))}
      </div>
    );
  }

  return (
    <div className="result-grid" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <div className="card main-card" style={{
        backgroundColor: colors.background.island,
        borderColor: colors.accent,
        borderWidth: '1.5px',
        padding: '24px',
        borderRadius: '16px'
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase", color: colors.accent, marginBottom: "6px", fontWeight: '700' }}>
              {lang === "hi" ? "अनुमानित स्थिति" : "Predicted condition"}
            </div>
            <h2 style={{ margin: 0, fontSize: "28px", fontWeight: "700", color: colors.text.main }}>
              {pickLocalizedText(lang, result.disease, result.disease_hi)}
            </h2>
          </div>
          <div className="confidence-badge" style={{ backgroundColor: `${colors.accent}20`, color: colors.accent, padding: '8px 14px', borderRadius: '10px', fontWeight: '700' }}>
            {result.confidence}%
          </div>
        </div>
        <div style={{ marginTop: "18px", fontSize: "13px", color: colors.text.muted }}>
          {lang === "hi" ? "देखें " : "See a "}
          <strong style={{ color: colors.text.main }}>
            {pickLocalizedText(lang, result.specialist, result.specialist_hi)}
          </strong>
        </div>
      </div>

      <div className="card" style={{ backgroundColor: colors.background.island, border: `1px solid ${colors.border}`, padding: '24px', borderRadius: '16px' }}>
        <div className="card-label" style={{ fontSize: '11px', textTransform: 'uppercase', color: colors.text.muted, marginBottom: '14px', fontWeight: '600' }}>
          {lang === "hi" ? "विभेदक निदान" : "Differential diagnosis"}
        </div>
        {(lang === "hi" && result.differential_hi?.length ? result.differential_hi : result.differential).map((d) => (
          <ConfidenceBar key={d.rank} value={d.confidence} label={pickLocalizedText(lang, d.disease, d.disease_hi)} highlight={d.rank === 1} colors={colors} />
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
        <div className="card" style={{ backgroundColor: colors.background.island, border: `1px solid ${colors.border}`, padding: '20px', borderRadius: '16px' }}>
          <div className="card-label" style={{ fontSize: '11px', color: colors.text.muted, fontWeight: '600', marginBottom: '10px' }}>{lang === "hi" ? "सावधानियाँ" : "Precautions"}</div>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.7", color: colors.text.main }}>{pickLocalizedText(lang, result.precautions, result.precautions_hi)}</p>
        </div>
        <div className="card" style={{ backgroundColor: colors.background.island, border: `1px solid ${colors.border}`, padding: '20px', borderRadius: '16px' }}>
          <div className="card-label" style={{ fontSize: '11px', color: colors.text.muted, fontWeight: '600', marginBottom: '10px' }}>{lang === "hi" ? "आहार" : "Diet"}</div>
          <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.7", color: colors.text.main }}>{pickLocalizedText(lang, result.diet, result.diet_hi)}</p>
        </div>
      </div>
    </div>
  );
}

// ── Hindi input panel (text + voice) ──────────────────────────────────────────
function HindiInputPanel({ onSymptomsAdded, lang, colors }) {
  const [hindiText, setHindiText] = useState("");
  const [translating, setTranslating] = useState(false);
  const [listening, setListening] = useState(false);
  const [translated, setTranslated] = useState("");
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);

  const handleTranslate = async () => {
    const text = hindiText.trim();
    if (!text) return;
    setTranslating(true);
    setError(null);
    setTranslated("");
    try {
      const aarogyaUrl = import.meta.env.VITE_AAROGYA_URL || "http://localhost:5000";
      const res = await fetch(`${aarogyaUrl}/api/translate_symptoms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms_hi: text }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.status === "ok") {
        const arr = String(data.symptoms_en || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        setTranslated(arr.join(", "));
        onSymptomsAdded(arr);
        setHindiText("");
      } else {
        const reason = data?.message || data?.detail || `HTTP ${res.status}`;
        if (import.meta.env.DEV) console.error("[translate_symptoms]", reason);
        setError(
          lang === "hi"
            ? `अनुवाद विफल: ${reason}`
            : `Translation failed: ${reason}`
        );
      }
    } catch (e) {
      setError(lang === "hi" ? "सर्वर से कनेक्ट नहीं हो सका।" : "Could not reach server.");
    } finally {
      setTranslating(false);
    }
  };

  const handleVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError(lang === "hi" ? "इस ब्राउज़र में voice समर्थित नहीं है" : "Voice not supported in this browser");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = "hi-IN";
    rec.continuous = false;
    rec.interimResults = false;
    recognitionRef.current = rec;

    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => {
      setListening(false);
      setError(lang === "hi" ? "आवाज़ पहचानने में त्रुटि।" : "Voice recognition error.");
    };
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript || "";
      setHindiText(text);
    };
    rec.start();
  };

  return (
    <div
      style={{
        marginTop: "14px",
        padding: "16px",
        background: `${colors.accent}10`,
        borderRadius: "14px",
        border: `1px dashed ${colors.accent}`,
      }}
    >
      <div style={{ fontSize: "12px", fontWeight: "700", color: colors.accent, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: "10px" }}>
        {lang === "hi" ? "हिंदी में लक्षण दर्ज करें" : "OR — Enter symptoms in Hindi"}
      </div>

      <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
        <input
          value={hindiText}
          onChange={(e) => setHindiText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleTranslate()}
          placeholder={lang === "hi" ? "हिंदी में लक्षण लिखें… (जैसे नाक बहना, बुखार)" : "हिंदी में लक्षण लिखें… (e.g. नाक बहना, बुखार)"}
          style={{
            flex: 1,
            padding: "10px 14px",
            borderRadius: "10px",
            border: `1px solid ${colors.border}`,
            fontSize: "15px",
            background: colors.background.island,
            color: colors.text.main,
            outline: "none",
          }}
        />
        <button
          onClick={handleTranslate}
          disabled={translating || !hindiText.trim()}
          style={{
            padding: "10px 14px",
            background: colors.accent,
            color: "white",
            border: "none",
            borderRadius: "10px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            whiteSpace: "nowrap",
            opacity: translating || !hindiText.trim() ? 0.5 : 1,
          }}
        >
          {translating ? (lang === "hi" ? "अनुवाद हो रहा है…" : "Translating…") : (lang === "hi" ? "अनुवाद करें और जोड़ें" : "Translate & Add")}
        </button>
      </div>

      <button
        onClick={handleVoice}
        style={{
          width: "100%",
          padding: "9px",
          background: listening ? "#fdecea" : colors.background.island,
          color: listening ? "#c0392b" : colors.accent,
          border: `1.5px solid ${listening ? "#c0392b" : colors.accent}`,
          borderRadius: "10px",
          fontSize: "14px",
          fontWeight: "700",
          cursor: "pointer",
          transition: "all 0.2s",
        }}
      >
        {listening ? (lang === "hi" ? "🔴 सुन रहा है…" : "🔴 Listening…") : (lang === "hi" ? "🎤 हिंदी में बोलें" : "🎤 Speak in Hindi")}
      </button>

      {translated && (
        <div style={{ marginTop: "10px", fontSize: "13px", color: colors.accent }}>
          ✓ {lang === "hi" ? "अंग्रेज़ी में अनुवाद:" : "Translated to English:"} <strong>{translated}</strong>
        </div>
      )}
      {error && <div style={{ marginTop: "8px", fontSize: "13px", color: "#e76f51" }}>{error}</div>}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function AarogyaDiagnosis() {
  const [lang, setLang] = useState("en");
  const [symptoms, setSymptoms] = useState([]);
  const [result, setResult] = useState(null);
  const [translatedHiResult, setTranslatedHiResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Theme Sync Logic
  const [is_dark, set_is_dark] = useState(() => {
    return localStorage.getItem("theme") === "dark" ||
      (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  const current_colors = is_dark ? styles.themes.dark : styles.themes.light;

  useEffect(() => {
    applyTheme(current_colors);
    // Listen for theme changes from Navbar
    const observer = new MutationObserver(() => {
      const isDarkNow = document.documentElement.classList.contains('dark');
      set_is_dark(isDarkNow);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [current_colors]);

  const diagnose = async () => {
    if (!symptoms.length) return;
    setLoading(true);
    setError(null);

    try {
      const aarogyaUrl = import.meta.env.VITE_AAROGYA_URL || "http://localhost:5000";
      const res = await fetch(`${aarogyaUrl}/api/diagnose`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symptoms: symptoms.join(", "), lang }),
      });
      const data = await res.json();
      setResult(data);
      setTranslatedHiResult(null);

    } catch (e) {
      setError(lang === "hi" ? "सर्वर से कनेक्ट नहीं हो सका।" : "Server connection failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const translateForHindiView = async () => {
      if (lang !== "hi" || !result) {
        setTranslatedHiResult(null);
        return;
      }

      const translateToHindi = async (text) => {
        if (!text) return text;
        if (hasHindiText(text)) return text;
        try {
          const { data } = await api.post("/translate", {
            q: String(text),
            source: "en",
            target: "hi",
          });
          const translated = data?.translatedText || text;
          return translated;
        } catch {
          return text;
        }
      };

      try {
        const disease_hi = await translateToHindi(result.disease_hi || result.disease || "");
        const specialist_hi = await translateToHindi(result.specialist_hi || result.specialist || "");
        const precautions_hi = await translateToHindi(result.precautions_hi || result.precautions || "");
        const diet_hi = await translateToHindi(result.diet_hi || result.diet || "");
        const message_hi = await translateToHindi(result.message_hi || result.message || "");

        const questionsSource = Array.isArray(result.questions_hi) && result.questions_hi.length
          ? result.questions_hi
          : (Array.isArray(result.questions) ? result.questions : []);
        const questions_hi = await Promise.all(questionsSource.map((q) => translateToHindi(q)));

        const differentialSource = Array.isArray(result.differential_hi) && result.differential_hi.length
          ? result.differential_hi
          : (Array.isArray(result.differential) ? result.differential : []);

        const differential_hi = await Promise.all(
          differentialSource.map(async (d) => ({
            ...d,
            disease_hi: await translateToHindi(d?.disease_hi || d?.disease || ""),
          }))
        );

        setTranslatedHiResult({
          ...result,
          disease_hi,
          specialist_hi,
          precautions_hi,
          diet_hi,
          message_hi,
          questions_hi,
          differential_hi,
        });
      } catch {
        setTranslatedHiResult(result);
      }
    };

    translateForHindiView();
  }, [lang, result]);

  const activeResult = lang === "hi" ? (translatedHiResult || result) : result;

  const displayResult = activeResult
    ? {
        ...activeResult,
        disease: pickLocalizedText(lang, activeResult.disease, activeResult.disease_hi),
        specialist: pickLocalizedText(lang, activeResult.specialist, activeResult.specialist_hi),
        precautions: pickLocalizedText(lang, activeResult.precautions, activeResult.precautions_hi),
        diet: pickLocalizedText(lang, activeResult.diet, activeResult.diet_hi),
        message: pickLocalizedText(lang, activeResult.message, activeResult.message_hi),
        differential: lang === "hi" && activeResult.differential_hi?.length ? activeResult.differential_hi : activeResult.differential,
        questions: lang === "hi" && activeResult.questions_hi?.length ? activeResult.questions_hi : activeResult.questions,
      }
    : null;

  return (
    <div className="pt-28 min-h-screen bg-[var(--background-primary)] text-[var(--text-main)] px-6 pb-12 overflow-x-hidden">

      <div style={{ maxWidth: "650px", margin: "0 auto" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <button
            onClick={() => { setLang((l) => (l === "en" ? "hi" : "en")); }}
            style={{
              position: "absolute",
              right: 24,
              top: 110,
              padding: "10px 16px",
              background: "transparent",
              border: `1.5px solid ${current_colors.accent}`,
              borderRadius: "999px",
              color: current_colors.accent,
              fontWeight: "800",
              cursor: "pointer",
            }}
          >
            {lang === "en" ? "हिंदी में देखें" : "View in English"}
          </button>
          <span style={{ color: current_colors.accent, fontWeight: "700", letterSpacing: "2px", fontSize: "12px", textTransform: "uppercase" }}>Aarogya Diagnosis</span>
          <h1 style={{ color: current_colors.text.main, fontSize: "36px", marginTop: "10px", fontWeight: "800" }}>
            {lang === "hi" ? "लक्षण जाँचकर्ता" : "Symptom Checker"}
          </h1>
          <p style={{ color: current_colors.text.muted, marginTop: "10px" }}>
            {lang === "hi" ? "AI आधारित स्वास्थ्य सुझाव आपके लक्षणों पर आधारित।" : "AI-powered health insights based on your symptoms."}
          </p>
        </div>

        <SymptomInput symptoms={symptoms} setSymptoms={setSymptoms} colors={current_colors} />
        <HindiInputPanel
          lang={lang}
          colors={current_colors}
          onSymptomsAdded={(arr) => setSymptoms((prev) => [...new Set([...prev, ...arr])])}
        />

        <div style={{ display: "flex", gap: "12px", marginTop: "20px", marginBottom: "40px" }}>
          <button
            onClick={diagnose}
            disabled={loading || symptoms.length === 0}
            style={{
              flex: 2,
              padding: "16px",
              backgroundColor: current_colors.accent,
              color: "#ffffff",
              border: "none",
              borderRadius: "14px",
              fontWeight: "700",
              cursor: "pointer",
              opacity: (loading || symptoms.length === 0) ? 0.5 : 1,
              transition: "transform 0.2s"
            }}
          >
            {loading ? "Analyzing..." : "Diagnose Now"}
          </button>
          <button
            onClick={() => { setSymptoms([]); setResult(null); setError(null); }}
            style={{
              flex: 1,
              padding: "16px",
              backgroundColor: "transparent",
              color: current_colors.text.muted,
              border: `1px solid ${current_colors.border}`,
              borderRadius: "14px",
              fontWeight: "600",
              cursor: "pointer"
            }}
          >
            Reset
          </button>
        </div>

        {error && <div style={{ color: '#e76f51', textAlign: 'center', marginBottom: '20px' }}>{error}</div>}
        {displayResult && (
          <>
            <ResultCard result={displayResult} colors={current_colors} lang={lang} />

            {/* 🔥 Questions Block */}
            {displayResult.questions && displayResult.questions.length > 0 && (
              <div
                style={{
                  marginTop: "20px",
                  background: current_colors.background.island,
                  border: `1px solid ${current_colors.border}`,
                  borderRadius: "16px",
                  padding: "20px",
                }}
              >
                <div
                  style={{
                    fontSize: "12px",
                    color: current_colors.text.muted,
                    fontWeight: "600",
                    marginBottom: "10px",
                    textTransform: "uppercase",
                  }}
                >
                  {lang === "hi" ? "डॉक्टर से पूछने के लिए प्रश्न" : "Questions to ask your doctor"}
                </div>

                <ul style={{ paddingLeft: "18px", margin: 0 }}>
                  {displayResult.questions.map((q, i) => (
                    <li
                      key={i}
                      style={{
                        marginBottom: "8px",
                        fontSize: "14px",
                        color: current_colors.text.main,
                        lineHeight: "1.6",
                      }}
                    >
                      {q}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* 🔥 Health Pulse CTA */}
            <div
              style={{
                marginTop: "20px",
                padding: "20px",
                borderRadius: "16px",
                background: `linear-gradient(135deg, ${current_colors.accent}15, ${current_colors.accent}05)`,
                border: `1px solid ${current_colors.accent}40`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: "700",
                    color: current_colors.text.main,
                    marginBottom: "4px",
                  }}
                >
                  {lang === "hi" ? "अपने क्षेत्र में स्वास्थ्य जोखिम देखें" : "Check health risks in your area"}
                </div>

                <div
                  style={{
                    fontSize: "13px",
                    color: current_colors.text.muted,
                  }}
                >
                  {lang === "hi" ? "पास के प्रकोप, लक्षण और डॉक्टर देखें" : "See nearby outbreaks, symptoms & doctors"}
                </div>
              </div>

              <button
                onClick={() =>
                  navigate("/health-pulse", {
                    state: { disease: result.disease }, // 🔥 optional smart pass
                  })
                }
                style={{
                  padding: "12px 18px",
                  backgroundColor: current_colors.accent,
                  color: "#fff",
                  border: "none",
                  borderRadius: "10px",
                  fontWeight: "600",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {lang === "hi" ? "देखें →" : "Explore →"}
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}