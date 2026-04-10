"""
Aarogya AI — Unified Disease Prediction + Post-Diagnosis Advisor
================================================================
Pipeline 1 : Symptom → Disease  (TF-IDF RAG on symptom KB)
Pipeline 2 : Disease → Advice   (Direct lookup on advice CSV + Claude API fallback)

Quick start:
    from aarogya_pipeline import AarogyaAI
    ai = AarogyaAI()
    result = ai.diagnose("yellow eyes, dark urine, fever, abdominal pain")
    print(result)

Run the demo:
    python aarogya_pipeline.py
"""

import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from collections import Counter, defaultdict
import json
import warnings
warnings.filterwarnings("ignore")

# ─────────────────────────────────────────────────────────────────────────────
# Pipeline 1 — Disease Predictor (TF-IDF RAG)
# ─────────────────────────────────────────────────────────────────────────────

class DiseaseRAG:
    def __init__(self, dataset_path: str, top_k: int = 30):
        self.top_k = top_k
        self._build_index(dataset_path)

    def _build_index(self, path: str):
        df = pd.read_excel(path)
        self.labels = df["title"].tolist()
        docs = [self._norm(c) for c in df["content"].tolist()]
        self.vectorizer = TfidfVectorizer(
            ngram_range=(1, 2), min_df=2, max_df=0.95, sublinear_tf=True
        )
        self.matrix = self.vectorizer.fit_transform(docs)
        print(f"[Pipeline 1] {len(self.labels)} docs · {self.matrix.shape[1]} features")

    @staticmethod
    def _norm(text: str) -> str:
        return " ".join(text.lower().replace("symptoms:", "").replace(",", " ").split())

    def predict(self, symptoms: str, top_n: int = 5) -> list[dict]:
        q = self.vectorizer.transform([self._norm(symptoms)])
        sims = cosine_similarity(q, self.matrix).flatten()
        top_idx = np.argsort(sims)[::-1][: self.top_k]

        score_sum = defaultdict(float)
        hits      = Counter()
        for i in top_idx:
            score_sum[self.labels[i]] += float(sims[i])
            hits[self.labels[i]]      += 1

        combined = {
            d: (score_sum[d] / hits[d]) * np.log1p(hits[d])
            for d in score_sum
        }
        total = sum(combined.values()) or 1.0
        ranked = sorted(combined.items(), key=lambda x: x[1], reverse=True)

        return [
            {
                "rank":       r + 1,
                "disease":    disease,
                "confidence": round(score / total * 100, 1),
                "hits":       hits[disease],
            }
            for r, (disease, score) in enumerate(ranked[:top_n])
        ]


# ─────────────────────────────────────────────────────────────────────────────
# Pipeline 2 — Post-Diagnosis Advisor (lookup + Claude fallback)
# ─────────────────────────────────────────────────────────────────────────────

class AdvisorRAG:
    def __init__(self, csv_path: str):
        df = pd.read_csv(csv_path)
        self.index = df.set_index("Disease").to_dict("index")
        print(f"[Pipeline 2] {len(self.index)} diseases in advice KB")

    def get(self, disease: str) -> dict:
        if disease in self.index:
            return self._from_kb(disease)
        print(f"[Pipeline 2] '{disease}' not in KB — calling Claude fallback")
        return self._claude_fallback(disease)

    def _from_kb(self, disease: str) -> dict:
        row = self.index[disease]

        raw_q = row.get("Questions", "")

        # 🔥 HANDLE NaN properly
        if pd.isna(raw_q):
            raw_q = ""

        questions = self._parse_questions(str(raw_q))

        # 🔥 FALLBACK if empty
        if not questions:
            questions = [
                "What is causing this condition?",
                "What tests do I need?",
                "What treatment options are available?",
                "Are there any complications to watch for?",
                "When should I follow up?"
            ]

        return {
            "source": "knowledge_base",
            "specialist": str(row.get("Doctor", "General Physician")).strip(),
            "questions": questions,
            "precautions": str(row.get("Precautions", "")).strip(),
            "diet": str(row.get("Diet", "")).strip(),
        }

    @staticmethod
    def _parse_questions(raw: str) -> list[str]:
        import re

        if not raw.strip():
            return []

        # Split by numbering OR newline
        parts = re.split(r"(?:\d+\.\s*|\n+)", raw)

        questions = []
        for p in parts:
            p = p.strip()
            if not p:
                continue
            if not p.endswith("?"):
                p += "?"
            questions.append(p)

        return questions[:5]

    def _claude_fallback(self, disease: str) -> dict:
        """
        Call the Anthropic API for diseases not in the advice KB.
        Returns structured advice identical in shape to _from_kb().
        """
        try:
            import urllib.request
            import json

            prompt = f"""A patient has been diagnosed with {disease}.
Return ONLY a JSON object with exactly these keys:
{{
  "specialist": "type of doctor to see",
  "questions": ["question 1?", "question 2?", "question 3?", "question 4?", "question 5?"],
  "precautions": "2-3 short precautions",
  "diet": "1-2 sentence diet recommendation"
}}
No extra text, no markdown, only the JSON object."""

            payload = json.dumps({
                "model": "claude-sonnet-4-20250514",
                "max_tokens": 512,
                "messages": [{"role": "user", "content": prompt}]
            }).encode()

            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST"
            )

            with urllib.request.urlopen(req, timeout=15) as resp:
                data = json.loads(resp.read())
                text = data["content"][0]["text"].strip()
                parsed = json.loads(text)
                parsed["source"] = "claude_api"
                return parsed

        except Exception as e:
            print(f"[Fallback] Claude API error: {e}")
            return {
                "source":      "fallback_default",
                "specialist":  "General Physician",
                "questions":   [
                    "What is causing this condition?",
                    "What treatment do you recommend?",
                    "Are there any lifestyle changes I should make?",
                    "When should I come back for a follow-up?",
                    "Are there any warning signs I should watch for?",
                ],
                "precautions": "Rest well, stay hydrated, and avoid self-medication.",
                "diet":        "Eat a balanced diet rich in fruits, vegetables, and whole grains.",
            }


# ─────────────────────────────────────────────────────────────────────────────
# Unified Engine — AarogyaAI
# ─────────────────────────────────────────────────────────────────────────────

class AarogyaAI:
    """
    Single entry point for the Aarogya AI backend.

    Usage:
        ai = AarogyaAI()
        result = ai.diagnose("yellow eyes, dark urine, fever, abdominal pain")
    """

    LOW_CONFIDENCE_THRESHOLD = 60.0

    def __init__(
        self,
        symptom_kb: str = "disease_symptoms_tuned.xlsx",
        advice_kb:  str = "rag_ready_disease_data.csv",
    ):
        self.disease_rag = DiseaseRAG(symptom_kb)
        self.advisor_rag = AdvisorRAG(advice_kb)

    def diagnose(self, symptoms: str) -> dict:
        """
        Full pipeline: symptoms → disease prediction → advice card.

        Returns a dict with:
          status          : "ok" | "low_confidence"
          disease         : predicted disease name
          confidence      : float (0-100)
          differential    : list of top 5 predictions
          specialist      : doctor type to see
          questions       : list of 5 questions for the doctor
          precautions     : string
          diet            : string
          advice_source   : "knowledge_base" | "claude_api" | "fallback_default"
        """
        if not symptoms or not symptoms.strip():
            return {"status": "error", "message": "No symptoms provided."}

        # ── Step 1: predict disease ──────────────────────────────────────────
        predictions = self.disease_rag.predict(symptoms, top_n=5)
        if not predictions:
            return {"status": "error", "message": "Could not process symptoms."}

        top = predictions[0]

        # ── Step 2: confidence gate ──────────────────────────────────────────
        if top["confidence"] < self.LOW_CONFIDENCE_THRESHOLD:
            return {
                "status":       "low_confidence",
                "confidence":   top["confidence"],
                "differential": predictions,
                "message":      (
                    f"Confidence too low ({top['confidence']}%). "
                    "Please add more specific symptoms."
                ),
            }

        # ── Step 3: get advice for predicted disease ─────────────────────────
        advice = self.advisor_rag.get(top["disease"])

        return {
            "status":         "ok",
            "disease":        top["disease"],
            "confidence":     top["confidence"],
            "differential":   predictions,
            "specialist":     advice.get("specialist", "General Physician"),
            "questions":      advice.get("questions", []),
            "precautions":    advice.get("precautions", ""),
            "diet":           advice.get("diet", ""),
            "advice_source":  advice.get("source", "knowledge_base"),
        }


# ─────────────────────────────────────────────────────────────────────────────
# Pretty printer
# ─────────────────────────────────────────────────────────────────────────────

def print_result(result: dict) -> None:
    print()
    if result["status"] == "low_confidence":
        print(f"⚠  Low confidence ({result['confidence']}%) — need more symptoms")
        print("   Top guesses:")
        for p in result["differential"]:
            print(f"     {p['rank']}. {p['disease']} ({p['confidence']}%)")
        return

    if result["status"] == "error":
        print(f"✗  Error: {result['message']}")
        return

    w = 58
    print("─" * w)
    print(f"  Predicted disease : {result['disease']}")
    print(f"  Confidence        : {result['confidence']}%")
    print(f"  See a             : {result['specialist']}")
    print(f"  Advice source     : {result['advice_source']}")
    print("─" * w)

    print("  Differential diagnosis:")
    for p in result["differential"]:
        bar = "█" * int(p["confidence"] / 5)
        print(f"    {p['rank']}. {p['disease']:<28} {p['confidence']:>5.1f}%  {bar}")

    print()
    print("  Questions to ask your doctor:")
    for i, q in enumerate(result["questions"], 1):
        print(f"    {i}. {q}")

    print()
    print(f"  Precautions : {result['precautions']}")
    print(f"  Diet        : {result['diet']}")
    print("─" * w)


# ─────────────────────────────────────────────────────────────────────────────
# Demo + interactive CLI
# ─────────────────────────────────────────────────────────────────────────────

def demo(ai: AarogyaAI) -> None:
    cases = [
        ("yellow eyes, dark urine, fever, abdominal pain",  "Jaundice"),
        ("runny nose, sneezing, sore throat, mild fever",   "Common Cold"),
        ("cyclical fever, chills, sweating, headache",      "Malaria"),
        ("cough",                                           None),   # low confidence test
    ]
    print("\n" + "=" * 58)
    print("  AAROGYA AI — DEMO")
    print("=" * 58)
    for symptoms, expected in cases:
        print(f"\nSymptoms: {symptoms}")
        result = ai.diagnose(symptoms)
        print_result(result)
        if expected and result.get("disease"):
            ok = "✓" if result["disease"] == expected else "✗"
            print(f"  Expected: {expected}  {ok}")


def interactive(ai: AarogyaAI) -> None:
    print("\n" + "=" * 58)
    print("  AAROGYA AI — Interactive")
    print("  Enter comma-separated symptoms | 'quit' to exit")
    print("=" * 58)
    while True:
        try:
            s = input("\nSymptoms: ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if s.lower() in {"quit", "exit", "q"}:
            break
        if not s:
            continue
        print_result(ai.diagnose(s))


if __name__ == "__main__":
    import sys

    ai = AarogyaAI(
        symptom_kb="disease_symptoms_tuned.xlsx",
        advice_kb="rag_ready_disease_data.csv",
    )

    demo(ai)

    if "--no-interactive" not in sys.argv:
        interactive(ai)
