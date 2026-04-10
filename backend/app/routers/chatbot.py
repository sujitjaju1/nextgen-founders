from fastapi import APIRouter, Depends
from pydantic import BaseModel
from typing import List, Dict

from app.services.chatbot_service import get_bot_response
from app.services.auth_service import get_current_user
from app.models.user import User

router = APIRouter(tags=["Chatbot"])


class ChatRequest(BaseModel):
    message: str
    history: List[Dict] = []


class ChatResponse(BaseModel):
    reply: str
    model: str


@router.post("/chatbot", response_model=ChatResponse)
async def chatbot(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
):
    reply = await get_bot_response(payload.message, payload.history)
    return ChatResponse(reply=reply, model="MedBot v1.0")
