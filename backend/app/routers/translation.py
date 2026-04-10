from typing import Literal
import logging

import httpx
from fastapi import APIRouter
from pydantic import BaseModel, Field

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


@router.post("/translate", response_model=TranslateResponse)
async def translate_text(payload: TranslateRequest):
    try:
        params = {
            "q": payload.q,
            "langpair": f"{payload.source}|{payload.target}",
        }

        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.get(MYMEMORY_URL, params=params)
            response.raise_for_status()
            data = response.json()

        translated_text = data.get("responseData", {}).get("translatedText")
        if not translated_text:
            logger.warning("Translation API returned empty translation, falling back to source text")
            translated_text = payload.q

        return TranslateResponse(translatedText=translated_text)
    except httpx.HTTPStatusError as exc:
        logger.warning("Translation API HTTP error: %s", exc)
        return TranslateResponse(translatedText=payload.q)
    except httpx.RequestError as exc:
        logger.warning("Translation API request error: %s", exc)
        return TranslateResponse(translatedText=payload.q)
    except ValueError as exc:
        logger.warning("Translation API invalid JSON: %s", exc)
        return TranslateResponse(translatedText=payload.q)
    except Exception as exc:
        logger.exception("Unexpected translation error: %s", exc)
        return TranslateResponse(translatedText=payload.q)