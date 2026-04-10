"""
Chatbot Service
Uses Gemini when GEMINI_API_KEY is set,
falls back to a rule-based medical Q&A bot otherwise.
"""

import logging
from typing import List, Dict
from app.config import settings

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """You are MedBot, a compassionate and knowledgeable AI medical assistant.
You help users understand symptoms, conditions, medications, and general health advice.
Always remind users to consult a licensed physician for diagnosis and treatment.
Keep responses clear, empathetic, and concise (2-4 sentences max per reply).
Do NOT provide definitive diagnoses.
"""

RULE_BASED_RESPONSES = {
    "fever": "Fever is often a sign of infection. Stay hydrated, rest, and take paracetamol if needed. See a doctor if it exceeds 103°F or lasts more than 3 days.",
    "cough": "A persistent cough can be due to allergies, cold, or respiratory infections. Steam inhalation and warm fluids may help. Consult a doctor if it lasts over 2 weeks.",
    "headache": "Headaches are commonly caused by tension, dehydration, or stress. Rest, hydration, and OTC pain relievers often help. Seek care if severe or sudden.",
    "stomach": "Stomach pain can result from indigestion, gas, or infections. Avoid spicy food, stay hydrated, and see a doctor if pain is severe or persistent.",
    "cold": "Common cold symptoms include runny nose, sore throat, and mild fever. Rest, fluids, and OTC cold medicine can help. It usually resolves in 7-10 days.",
    "pain": "Pain can have many causes depending on location and severity. OTC pain relievers may provide temporary relief, but persistent or severe pain warrants a doctor visit.",
    "diabetes": "Diabetes requires careful blood sugar monitoring, a healthy diet, and medication as prescribed. Regular check-ups with your doctor are essential for management.",
    "blood pressure": "High blood pressure (hypertension) can be managed with lifestyle changes, reduced salt intake, and medication. Always follow your doctor's advice for treatment.",
    "default": "I'm here to help with general health questions. Could you describe your symptoms in more detail? For personalized medical advice, please consult a licensed healthcare professional.",
}


async def get_bot_response(message: str, history: List[Dict]) -> str:
    if settings.GEMINI_API_KEY:
        logger.info("Using Gemini AI for chatbot response")
        return await _gemini_response(message, history)
    logger.warning("No GEMINI_API_KEY set – using rule-based fallback")
    return _rule_based_response(message)


async def _gemini_response(message: str, history: List[Dict]) -> str:
    try:
        from google import genai

        client = genai.Client(api_key=settings.GEMINI_API_KEY)

        # Build conversation context from history
        conversation_context = ""
        if history:
            for turn in history[-6:]:  # Keep last 6 turns for context
                role = "User" if turn.get("role") == "user" else "MedBot"
                conversation_context += f"{role}: {turn.get('content', '')}\n"

        full_prompt = f"{SYSTEM_PROMPT}\n\n{conversation_context}User: {message}\nMedBot:"

        # Use the async API to properly await the response
        response = await client.aio.models.generate_content(
            model="gemini-2.0-flash",
            contents=full_prompt,
        )

        reply = response.text.strip()
        logger.info("Gemini response received successfully")
        return reply

    except Exception as e:
        logger.error(f"Gemini error: {e}")
        return _rule_based_response(message)


def _rule_based_response(message: str) -> str:
    msg_lower = message.lower()
    for keyword, response in RULE_BASED_RESPONSES.items():
        if keyword != "default" and keyword in msg_lower:
            return response
    return RULE_BASED_RESPONSES["default"]