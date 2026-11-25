# UniPilot — AI-Powered Student Success Platform

## Milestone 1: Foundation
React + Vite frontend, Express API, PostgreSQL starter schema, responsive dashboard shell and Git configuration.

### Requirements
- Node.js 20+
- npm 10+
- PostgreSQL 15+

### Setup
1. Copy `.env.example` to `.env` and configure it.
2. Create a PostgreSQL database named `unipilot`.
3. Run `psql -d unipilot -f server/sql/schema.sql`.
4. Run `npm install`.
5. Run `npm run dev`.

Frontend: http://localhost:5173  
API health: http://localhost:5000/api/health

AI, authentication, PDF/RAG, planner and quiz features will be implemented in later milestones. This foundation does not claim live AI functionality.
Never commit `.env`, API keys, passwords or student documents.
