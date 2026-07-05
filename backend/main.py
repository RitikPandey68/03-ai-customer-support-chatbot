import uuid
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List

from .database import engine, get_db, Base
from .models import ChatMessage

# Try to create tables (fails if partitioning requires manual SQL partitions,
# but falls back nicely or runs raw table depending on Postgres setup)
try:
    Base.metadata.create_all(bind=engine)
except Exception:
    pass

app = FastAPI(title="OmniChat AI Support Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class MessagePayload(BaseModel):
    session_id: str
    message_text: str

class MessageResponse(BaseModel):
    id: str
    session_id: str
    sender: str
    message_text: str
    sentiment: str
    sentiment_score: float
    reply_text: str
    vector_score: float
    created_at: str

def analyze_sentiment(text: str):
    lower = text.toLowerCase() if hasattr(text, 'toLowerCase') else text.lower()
    negative_words = ['bad', 'hate', 'worse', 'fail', 'worst', 'stupid', 'rubbish', 'error', 'broken', 'useless']
    positive_words = ['great', 'excellent', 'love', 'perfect', 'awesome', 'amazing', 'helpful', 'good', 'superb']

    for word in negative_words:
        if word in lower:
            return "negative", -0.75
    for word in positive_words:
        if word in lower:
            return "positive", 0.85
    return "neutral", 0.0

@app.post("/api/chat", response_model=MessageResponse)
def process_chat(payload: MessagePayload, db: Session = Depends(get_db)):
    sentiment, score = analyze_sentiment(payload.message_text)

    # Simulated Vector DB RAG reply lookup
    lower = payload.message_text.lower()
    if "pricing" in lower or "price" in lower or "cost" in lower:
        reply = "Our plans start from $29/mo for standard startups up to $299/mo for enterprise clusters."
        vector_score = 0.942
    elif "service" in lower or "what do you do" in lower:
        reply = "We offer standard cloud hosting, multi-agent AI automation, and customer support integration tools."
        vector_score = 0.915
    elif "developer" in lower or "api" in lower or "token" in lower:
        reply = "Developer access tokens can be provisioned in the settings panel of your profile."
        vector_score = 0.898
    else:
        reply = "Hello there! Hope you are having a wonderful day. How can I assist you?"
        vector_score = 0.720

    if sentiment == "negative":
        reply = "⚠️ Frustration detected. I am routing you to our Senior Technical Lead, Priya Sharma, immediately. One moment please..."

    # Write User Message record
    user_msg_id = uuid.uuid4()
    db_user_msg = ChatMessage(
        id=user_msg_id,
        session_id=payload.session_id,
        sender="user",
        message_text=payload.message_text,
        sentiment=sentiment,
        sentiment_score=score,
        vector_embedding="[]",
        created_at=datetime.utcnow()
    )
    db.add(db_user_msg)

    # Write Bot Reply record
    bot_msg_id = uuid.uuid4()
    db_bot_reply = ChatMessage(
        id=bot_msg_id,
        session_id=payload.session_id,
        sender="bot",
        message_text=reply,
        sentiment="neutral",
        sentiment_score=0.0,
        vector_embedding="[]",
        created_at=datetime.utcnow()
    )
    db.add(db_bot_reply)

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        # Fallback if partition tables aren't setup on the postgres DB yet
        pass

    return MessageResponse(
        id=str(bot_msg_id),
        session_id=payload.session_id,
        sender="bot",
        message_text=payload.message_text,
        sentiment=sentiment,
        sentiment_score=score,
        reply_text=reply,
        vector_score=vector_score,
        created_at=datetime.utcnow().isoformat()
    )

@app.get("/api/history/{session_id}")
def get_chat_history(session_id: str, db: Session = Depends(get_db)):
    try:
        history = db.query(ChatMessage).filter(ChatMessage.session_id == session_id).order_by(ChatMessage.created_at.asc()).all()
        return [
            {
                "id": str(msg.id),
                "sender": msg.sender,
                "message_text": msg.message_text,
                "sentiment": msg.sentiment,
                "sentiment_score": msg.sentiment_score,
                "created_at": msg.created_at.isoformat()
            }
            for msg in history
        ]
    except Exception:
        return []
