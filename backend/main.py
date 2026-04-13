import asyncio
import base64
import json
import os
import uuid
from datetime import datetime
from typing import Optional

import anthropic
import pytesseract
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, ImageGrab
from pydantic import BaseModel

from memory.manager import MemoryManager
from agents.orchestrator import Orchestrator
from tools.registry import ToolRegistry

app = FastAPI(title="LLM OS Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

memory_manager = MemoryManager()
tool_registry = ToolRegistry()
orchestrator = Orchestrator(memory_manager, tool_registry)
active_connections: list[WebSocket] = []


@app.get("/health")
async def health():
    return {"status": "ok", "timestamp": datetime.now().isoformat()}


@app.get("/memory/episodes")
async def get_episodes():
    return {"episodes": memory_manager.get_recent_episodes(limit=20)}


@app.get("/memory/facts")
async def get_facts():
    return {"facts": memory_manager.get_all_facts()}


@app.get("/memory/procedures")
async def get_procedures():
    return {"procedures": memory_manager.get_procedures()}


@app.get("/tools")
async def get_tools():
    return {"tools": tool_registry.list_tools()}


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_connections.append(websocket)
    session_id = str(uuid.uuid4())

    async def send_event(event_type: str, data: dict):
        try:
            await websocket.send_json({
                "type": event_type,
                "session_id": session_id,
                "timestamp": datetime.now().isoformat(),
                **data
            })
        except Exception:
            pass

    try:
        await send_event("connected", {"session_id": session_id, "message": "LLM OS ready"})
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "task":
                task = msg.get("task", "")
                await send_event("thinking", {"message": f"Processing: {task}"})
                async for event in orchestrator.run_task(task, session_id):
                    await send_event(event["type"], event)

            elif msg_type == "screenshot":
                try:
                    img = ImageGrab.grab()
                    img = img.resize((800, 500), Image.LANCZOS)
                    import io
                    buf = io.BytesIO()
                    img.save(buf, format="PNG")
                    b64 = base64.b64encode(buf.getvalue()).decode()
                    text = pytesseract.image_to_string(img)
                    await send_event("screenshot", {"image": b64, "ocr_text": text[:400]})
                except Exception as e:
                    await send_event("error", {"message": str(e)})

            elif msg_type == "tool_call":
                tool_name = msg.get("tool")
                params = msg.get("params", {})
                await send_event("tool_start", {"tool": tool_name, "params": params})
                try:
                    result = await tool_registry.execute(tool_name, params)
                    await send_event("tool_result", {"tool": tool_name, "result": str(result)})
                except Exception as e:
                    await send_event("tool_error", {"tool": tool_name, "error": str(e)})

            elif msg_type == "memory_search":
                query = msg.get("query", "")
                results = memory_manager.search_episodes(query, k=5)
                await send_event("memory_results", {"query": query, "results": results})

            elif msg_type == "ping":
                await send_event("pong", {})

    except WebSocketDisconnect:
        active_connections.remove(websocket)
    except Exception as e:
        try:
            await send_event("error", {"message": str(e)})
        except Exception:
            pass
        if websocket in active_connections:
            active_connections.remove(websocket)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
