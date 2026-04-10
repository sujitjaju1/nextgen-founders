# Aarogya AI — Integration Guide

Complete backend + frontend for the RAG-based disease prediction and post-diagnosis advice system.

---

## Project Structure

```
aarogya_project/
│
├── app.py                        ← Flask API server (run this)
├── aarogya_pipeline.py           ← Both RAG pipelines (core engine)
├── requirements.txt              ← Python dependencies
│
├── data/
│   ├── disease_symptoms_tuned.xlsx   ← Symptom knowledge base (7,880 rows, 77 diseases)
│   └── rag_ready_disease_data.csv    ← Advice knowledge base (63 diseases)
│
└── frontend/
    └── AarogyaDiagnosis.jsx      ← Drop-in React component
```

---

## Step 1 — Backend Setup

```bash
# 1. Create and activate a virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Start the server
python app.py
```

Server runs at **http://localhost:5000**

**Verify it's working:**
```bash
curl http://localhost:5000/api/health
# → {"message": "Aarogya AI is running.", "status": "ok"}
```

---

## Step 2 — Test the API

```bash
curl -X POST http://localhost:5000/api/diagnose \
  -H "Content-Type: application/json" \
  -d '{"symptoms": "yellow eyes, dark urine, fever, abdominal pain"}'
```

**Response shape:**

```json
{
  "status": "ok",
  "disease": "Jaundice",
  "confidence": 70.5,
  "differential": [
    { "rank": 1, "disease": "Jaundice",    "confidence": 70.5, "hits": 30 },
    { "rank": 2, "disease": "Hepatitis A", "confidence": 29.5, "hits": 12 }
  ],
  "specialist": "Gastroenterologist",
  "questions": [
    "What is causing my jaundice?",
    "Do I need liver tests?",
    "Is this a bile duct blockage?",
    "How long is recovery?",
    "Are there long-term risks?"
  ],
  "precautions": "Avoid alcohol and oily food.",
  "diet": "Fruits and boiled vegetables.",
  "advice_source": "knowledge_base"
}
```

**When confidence is too low (< 60%):**

```json
{
  "status": "low_confidence",
  "confidence": 42.1,
  "message": "Confidence too low (42.1%). Please add more specific symptoms.",
  "differential": [ ... ]
}
```

---

## Step 3 — Frontend Integration

The `AarogyaDiagnosis.jsx` component is self-contained. Drop it into any React project:

```jsx
// In your page or App.jsx
import AarogyaDiagnosis from "./components/AarogyaDiagnosis";

export default function App() {
  return <AarogyaDiagnosis />;
}
```

**If your backend URL is different** (e.g. deployed), change line 3 of the component:

```js
const API_BASE = "https://your-backend-url.com";
```

No additional npm packages required — only React itself.

---

## API Endpoint Reference

| Method | Endpoint        | Description              |
|--------|-----------------|--------------------------|
| GET    | `/api/health`   | Health check             |
| POST   | `/api/diagnose` | Full diagnosis pipeline  |

### POST `/api/diagnose`

**Request body:**
```json
{ "symptoms": "comma-separated symptom string" }
```

**Response — status values:**

| Status            | Meaning                                      |
|-------------------|----------------------------------------------|
| `ok`              | Disease predicted with ≥ 60% confidence      |
| `low_confidence`  | Need more symptoms from the user             |
| `error`           | Missing/empty symptoms field                 |

---

## Claude API Key (Optional but recommended)

The system covers 63 diseases from the advice KB. For the remaining 14 diseases (Whooping Cough, Leptospirosis, PTSD, etc.), it falls back to the Claude API for richer, AI-generated advice.

To enable this, add your Anthropic API key to the request headers in `aarogya_pipeline.py`, line ~143:

```python
headers={
    "Content-Type": "application/json",
    "x-api-key": "YOUR_ANTHROPIC_API_KEY",       # ← add this
    "anthropic-version": "2023-06-01",            # ← add this
},
```

Get a key at: https://console.anthropic.com

Without the key, the 14 gap diseases return a sensible generic response — the app still works.

---

## Confidence Tuning

The 60% threshold is set in `aarogya_pipeline.py`:

```python
class AarogyaAI:
    LOW_CONFIDENCE_THRESHOLD = 60.0   # ← change this if needed
```

**Key disease confidence values (by design):**

| Symptoms used                                    | Disease      | Confidence |
|--------------------------------------------------|--------------|------------|
| yellow eyes, dark urine, fever, abdominal pain   | Jaundice     | ~70%       |
| runny nose, sneezing, sore throat, mild fever    | Common Cold  | ~72%       |
| cyclical fever, chills, sweating, headache       | Malaria      | ~83%       |

---

## Deployment Checklist

- [ ] Backend running and `/api/health` returns 200
- [ ] CORS origin in `app.py` updated to your frontend domain
- [ ] `API_BASE` in the React component updated to production URL
- [ ] Data files in the `data/` folder
- [ ] (Optional) Claude API key added for gap disease advice
- [ ] Run `python app.py` behind gunicorn for production:
      `gunicorn -w 2 -b 0.0.0.0:5000 app:app`
