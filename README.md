# Project 3 — AI Customer Support Chatbot

An enterprise-grade LLM-powered Customer Support Chatbot system built with FastAPI, SQLAlchemy, and an interactive frontend dashboard.

## 🚀 Core Features
- **Simulated RAG Search:** Matches user questions to context chunks using vector search scoring.
- **NLP Sentiment Detection:** Dynamic frustration parser that routes users to human specialists on negative sentiment.
- **Widget Customizer:** Live control panel allowing tuning of bot names, greeting headers, theme colors, and avatars.
- **Support Analytics:** Chat workload trend graphs and user sentiment distribution charts via Chart.js.

## 💾 5TB Scale Database Design
- **Monthly Declarative Partitioning:** Messages are partitioned range-wise on `created_at`.
- **GiST Vector Indexes:** pgvector indexing setup on the RAG text embeddings.

## 🛠️ Tech Stack
- **Backend:** Python, FastAPI, SQLAlchemy, Uvicorn
- **Database:** PostgreSQL (pgvector), Redis Cache
- **Frontend:** Vanilla HTML5, CSS3, JavaScript, Chart.js

## 🐳 Docker Deployment
```bash
docker-compose up -d --build
```
