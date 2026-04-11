from typing import Literal
import logging
from html import unescape

import httpx
from fastapi import APIRouter
from pydantic import BaseModel, Field

try:
    from deep_translator import GoogleTranslator
except Exception:  # pragma: no cover - optional dependency fallback
    GoogleTranslator = None

router = APIRouter(tags=["Translation"])
logger = logging.getLogger(__name__)

MYMEMORY_URL = "https://api.mymemory.translated.net/get"


class TranslateRequest(BaseModel):
    q: str = Field(..., min_length=1)
    source: str = "en"
    target: str = "hi"
    format: Literal["text"] = "text"


class TranslateResponse(BaseModel):
    translatedText: str


def _looks_translated(source_text: str, translated_text: str, target_lang: str) -> bool:
    source = (source_text or "").strip()
    translated = (translated_text or "").strip()

    if not translated:
        return False
    if translated.lower() == source.lower():
        return False

    # For Hindi, require at least one Devanagari character to avoid silent English fallbacks.
    if target_lang.lower() == "hi":
        return any("\u0900" <= ch <= "\u097F" for ch in translated)

    return True


@router.post("/translate", response_model=TranslateResponse)
async def translate_text(payload: TranslateRequest):
    source_text = payload.q

    try:
        params = {
            "q": source_text,
            "langpair": f"{payload.source}|{payload.target}",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(MYMEMORY_URL, params=params)
            response.raise_for_status()
            data = response.json()

        translated_text = unescape(data.get("responseData", {}).get("translatedText") or "").strip()
        if _looks_translated(source_text, translated_text, payload.target):
            return TranslateResponse(translatedText=translated_text)

        logger.warning("MyMemory returned empty/unchanged translation, trying GoogleTranslator fallback")

        if GoogleTranslator is not None:
            try:
                translated_text = (
                    GoogleTranslator(source=payload.source, target=payload.target)
                    .translate(source_text)
                    .strip()
                )
                if _looks_translated(source_text, translated_text, payload.target):
                    return TranslateResponse(translatedText=translated_text)
            except Exception as exc:
                logger.warning("GoogleTranslator fallback failed: %s", exc)

        logger.warning("All translation providers failed; returning source text")
        return TranslateResponse(translatedText=source_text)
    except httpx.HTTPStatusError as exc:
        logger.warning("Translation API HTTP error: %s", exc)
        if GoogleTranslator is not None:
            try:
                translated_text = (
                    GoogleTranslator(source=payload.source, target=payload.target)
                    .translate(source_text)
                    .strip()
                )
                if _looks_translated(source_text, translated_text, payload.target):
                    return TranslateResponse(translatedText=translated_text)
            except Exception as fallback_exc:
                logger.warning("GoogleTranslator fallback after HTTP error failed: %s", fallback_exc)
        return TranslateResponse(translatedText=source_text)
    except httpx.RequestError as exc:
        logger.warning("Translation API request error: %s", exc)
        if GoogleTranslator is not None:
            try:
                translated_text = (
                    GoogleTranslator(source=payload.source, target=payload.target)
                    .translate(source_text)
                    .strip()
                )
                if _looks_translated(source_text, translated_text, payload.target):
                    return TranslateResponse(translatedText=translated_text)
            except Exception as fallback_exc:
                logger.warning("GoogleTranslator fallback after request error failed: %s", fallback_exc)
        return TranslateResponse(translatedText=source_text)
    except ValueError as exc:
        logger.warning("Translation API invalid JSON: %s", exc)
        if GoogleTranslator is not None:
            try:
                translated_text = (
                    GoogleTranslator(source=payload.source, target=payload.target)
                    .translate(source_text)
                    .strip()
                )
                if _looks_translated(source_text, translated_text, payload.target):
                    return TranslateResponse(translatedText=translated_text)
            except Exception as fallback_exc:
                logger.warning("GoogleTranslator fallback after JSON error failed: %s", fallback_exc)
        return TranslateResponse(translatedText=source_text)
    except Exception as exc:
        logger.exception("Unexpected translation error: %s", exc)
        return TranslateResponse(translatedText=source_text)