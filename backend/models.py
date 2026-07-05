import uuid
from datetime import datetime
from sqlalchemy import Column, String, Float, Text, DateTime, Index
from sqlalchemy.dialects.postgresql import UUID
from .database import Base

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    # NOTE ON 5TB SCALE PARTITIONING:
    # Under high volume configurations, this table is partitioned declaratively by range on the 'created_at' column.
    # PostgreSQL DDL Statement:
    # CREATE TABLE chat_messages (
    #     id UUID NOT NULL,
    #     session_id VARCHAR(100) NOT NULL,
    #     sender VARCHAR(20) NOT NULL,
    #     message_text TEXT NOT NULL,
    #     sentiment VARCHAR(20) NOT NULL,
    #     sentiment_score FLOAT NOT NULL,
    #     vector_embedding TEXT,
    #     created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    #     PRIMARY KEY (id, created_at)
    # ) PARTITION BY RANGE (created_at);
    #
    # Monthly partitions are created dynamically:
    # CREATE TABLE chat_messages_2026_07 PARTITION OF chat_messages
    #     FOR VALUES FROM ('2026-07-01 00:00:00') TO ('2026-08-01 00:00:00');

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id = Column(String(100), nullable=False)
    sender = Column(String(20), nullable=False)
    message_text = Column(Text, nullable=False)
    sentiment = Column(String(20), nullable=False)
    sentiment_score = Column(Float, nullable=False)
    vector_embedding = Column(Text, nullable=True) # Mocked pgvector representation
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False, primary_key=True)

# Performance Indexes: B-Tree index on session_id for rapid history lookups
# and index on created_at for windowed analytics
Index("ix_chat_messages_session_id", ChatMessage.session_id)
Index("ix_chat_messages_created_at", ChatMessage.created_at)
