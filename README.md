# inApp AI — MVP
Application-aware AI assistant (Understand · Guide · Assist) embeddable via a small JS SDK.

## Run
```
cd inapp-ai && cp .env.example .env     # set LLM_API_KEY, ADMIN_TOKEN
cd backend && pip install -r requirements.txt
uvicorn main:app --port 8000
```
- Demo college site: http://localhost:8000/demo/
- Dashboard: http://localhost:8000/dashboard/ (prompts for ADMIN_TOKEN)
- Second host app using the same SDK: http://localhost:8000/demo/library.html
Seeded tenant: `college-demo` / key `demo-key` — **rotate the key in the dashboard before any real deployment.**

## Architecture
- `sdk/inapp-ai.js` widget, context payload, action registry, local highlight (`data-inapp-id`), confirmation, client-side schema validation.
- `backend/main.py` tenant auth (hashed API keys), rate limit (30/min/app, in-memory), TF-IDF retrieval (swap `retrieve()` for pgvector/embeddings), provider-independent `llm()` (Anthropic / OpenAI-compatible), prompt building, server-side action allow-list, analytics from real events.
- The model never runs code: it can only propose `{id,args}` for actions the host registered AND the owner allowed; the host validates, asks confirmation where flagged, executes, and reports the result (logged).

## Data & privacy (be explicit with customers)
Page context, the user's message and retrieved knowledge are sent from the browser to this backend and then to your configured LLM provider. Conversation history stays in the browser session only. Question text is stored in the events table for FAQ analytics and purged after `RETENTION_DAYS`. Model keys live only in server env vars.

## Deviations / not yet done
- SQLite (stdlib) for zero-setup; schema is plain SQL, port to PostgreSQL via `DATABASE_URL`-style change. Dashboard & demo are static HTML, SDK is plain JS (no build step) instead of Next.js/TypeScript. Document upload, per-key listing, Docker/deploy files and automated tests are not included. Demo library page reuses the demo tenant; create a second tenant row for true multi-tenant testing.
