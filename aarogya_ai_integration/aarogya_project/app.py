from flask import Flask, request, jsonify
from flask_cors import CORS
from aarogya_pipeline import AarogyaAI
import os, json, traceback, logging

try:
    from deep_translator import GoogleTranslator
except Exception:  # pragma: no cover - optional dependency fallback
    GoogleTranslator = None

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
        if GoogleTranslator is None:
            return symptoms_hi
        translated = GoogleTranslator(source='hi', target='en').translate(symptoms_hi)
        return translated
    except Exception as e:
        print(f"[Translation error] {e}")
        return symptoms_hi

def _translate_en_to_hi(text: str) -> str:
    if not text:
        return text
    if GoogleTranslator is None:
        return text
    try:
        translated = GoogleTranslator(source='en', target='hi').translate(str(text))
        return translated or text
    except Exception as e:
        print(f"[Hindi translation error] {e}")
        return text

# ── Translation: English → Hindi (NO GEMINI) ───────────
def translate_result_to_hindi(result: dict) -> dict:
    try:
        translated = {}

        if "disease" in result:
            translated["disease_hi"] = _translate_en_to_hi(result.get("disease", ""))
        if "specialist" in result:
            translated["specialist_hi"] = _translate_en_to_hi(result.get("specialist", ""))
        if "precautions" in result:
            translated["precautions_hi"] = _translate_en_to_hi(result.get("precautions", ""))
        if "diet" in result:
            translated["diet_hi"] = _translate_en_to_hi(result.get("diet", ""))
        if "questions" in result:
            translated["questions_hi"] = [
                _translate_en_to_hi(q) for q in result.get("questions", [])
            ]
        if "differential" in result:
            translated["differential_hi"] = [
                {
                    **item,
                    "disease_hi": _translate_en_to_hi(item.get("disease", "")),
                }
                for item in result.get("differential", [])
            ]
        if "message" in result:
            translated["message_hi"] = _translate_en_to_hi(result.get("message", ""))

        return translated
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

    if lang == "hi" and result.get("status") == "low_confidence":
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