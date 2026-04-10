from flask import Flask, request, jsonify
from flask_cors import CORS
from aarogya_pipeline import AarogyaAI
from deep_translator import GoogleTranslator
import os, json, traceback, logging

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

app = Flask(__name__)
CORS(app)

# ── Load pipeline ──────────────────────────────────────
BASE = os.path.dirname(__file__)
ai = AarogyaAI(
    symptom_kb=os.path.join(BASE, "data", "disease_symptoms_tuned.xlsx"),
    advice_kb=os.path.join(BASE, "data", "rag_ready_disease_data.csv"),
)
print("[Aarogya AI] Server ready.")

# ── Translation: Hindi → English (NO GEMINI) ───────────
def translate_symptoms_hi_to_en(symptoms_hi: str) -> str:
    try:
        translated = GoogleTranslator(source='hi', target='en').translate(symptoms_hi)
        return translated
    except Exception as e:
        print(f"[Translation error] {e}")
        return symptoms_hi

# ── Translation: English → Hindi (NO GEMINI) ───────────
def translate_result_to_hindi(result: dict) -> dict:
    try:
        translator = GoogleTranslator(source='en', target='hi')

        return {
            "disease_hi": translator.translate(result.get("disease", "")),
            "specialist_hi": translator.translate(result.get("specialist", "")),
            "precautions_hi": translator.translate(result.get("precautions", "")),
            "diet_hi": translator.translate(result.get("diet", "")),
            "questions_hi": [
                translator.translate(q) for q in result.get("questions", [])
            ]
        }
    except Exception as e:
        print(f"[Hindi translation error] {e}")
        return {}

# ── Simple fallback (NO GEMINI) ───────────
def simple_advisor_fallback(disease: str) -> dict:
    return {
        "source": "fallback_default",
        "specialist": "General Physician",
        "questions": [
            "What is causing this condition?",
            "What treatment do you recommend?",
            "Are there lifestyle changes I should make?",
            "When should I come for a follow-up?",
            "What warning signs should I watch for?"
        ],
        "precautions": "Rest well, stay hydrated, avoid self-medication.",
        "diet": "Eat a balanced diet with fruits and vegetables."
    }

# ── Routes ─────────────────────────────────────────────

@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "message": "Aarogya AI is running."})

@app.route("/api/translate_symptoms", methods=["POST"])
def translate_symptoms():
    body = request.get_json(silent=True)

    if not body or "symptoms_hi" not in body:
        return jsonify({"status": "error", "message": "Missing symptoms_hi field."}), 400

    symptoms_hi = str(body["symptoms_hi"]).strip()

    if not symptoms_hi:
        return jsonify({"status": "error", "message": "symptoms_hi cannot be empty."}), 400

    try:
        symptoms_en = translate_symptoms_hi_to_en(symptoms_hi)
        return jsonify({"status": "ok", "symptoms_en": symptoms_en})
    except Exception as e:
        logger.exception("translate_symptoms failed")
        return jsonify({
            "status": "error",
            "message": str(e),
            "detail": traceback.format_exc(),
        }), 500

@app.route("/api/diagnose", methods=["POST"])
def diagnose():
    body = request.get_json(silent=True)

    if not body or "symptoms" not in body:
        return jsonify({
            "status": "error",
            "message": "Request body must include a 'symptoms' field."
        }), 400

    symptoms = str(body["symptoms"]).strip()

    if not symptoms:
        return jsonify({
            "status": "error",
            "message": "Symptoms field cannot be empty."
        }), 400

    lang = str(body.get("lang", "en")).strip().lower()

    result = ai.diagnose(symptoms)

    # fallback if needed
    if result.get("status") == "ok" and result.get("advice_source") == "fallback_default":
        fallback = simple_advisor_fallback(result.get("disease", ""))
        result.update(fallback)

    # Hindi translation
    if lang == "hi" and result.get("status") == "ok":
        try:
            hi = translate_result_to_hindi(result)
            result.update(hi)
        except Exception as e:
            print(f"[Hindi translation failed] {e}")

    result["lang"] = lang
    return jsonify(result), 200

# ── Run server ─────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, port=5000)