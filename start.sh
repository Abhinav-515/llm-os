#!/bin/bash
CYAN='\033[0;36m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
ROOT="$(cd "$(dirname "$0")" && pwd)"
if [ -z "$GROQ_API_KEY" ]; then source ~/.zprofile 2>/dev/null || true; fi
if [ -z "$GROQ_API_KEY" ]; then
  echo -e "${RED}  GROQ_API_KEY not set!${NC}"
  echo -e "  Run: export GROQ_API_KEY=gsk_your_key_here"
  exit 1
fi
echo "Starting LLM OS..."
lsof -ti:8000 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true
sleep 1
cd "$ROOT/backend"
source venv/bin/activate
GROQ_API_KEY="$GROQ_API_KEY" uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
sleep 2
cd "$ROOT/frontend"
npm run dev &
FRONTEND_PID=$!
echo "LLM OS running at http://localhost:5173"
sleep 2
open "http://localhost:5173" 2>/dev/null || true
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT
wait
