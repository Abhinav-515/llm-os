import json
import os
import sqlite3
import uuid
from datetime import datetime
from typing import Optional

try:
    import chromadb
    from chromadb.utils import embedding_functions
    HAS_CHROMA = True
except ImportError:
    HAS_CHROMA = False

DB_PATH = os.path.join(os.path.dirname(__file__), "../data/memory.db")


class MemoryManager:
    def __init__(self):
        os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
        self.conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        self._init_db()
        if HAS_CHROMA:
            self.chroma = chromadb.PersistentClient(
                path=os.path.join(os.path.dirname(__file__), "../data/chroma")
            )
            self.ef = embedding_functions.DefaultEmbeddingFunction()
            self.episodes_col = self.chroma.get_or_create_collection(
                "episodes", embedding_function=self.ef
            )
        else:
            self.chroma = None
            self.episodes_col = None

    def _init_db(self):
        cur = self.conn.cursor()
        cur.executescript("""
            CREATE TABLE IF NOT EXISTS episodes (
                id TEXT PRIMARY KEY,
                session_id TEXT,
                task TEXT,
                result TEXT,
                tools_used TEXT,
                created_at TEXT
            );
            CREATE TABLE IF NOT EXISTS facts (
                id TEXT PRIMARY KEY,
                key TEXT UNIQUE,
                value TEXT,
                updated_at TEXT
            );
            CREATE TABLE IF NOT EXISTS procedures (
                id TEXT PRIMARY KEY,
                name TEXT,
                steps TEXT,
                success_count INTEGER DEFAULT 0,
                created_at TEXT
            );
        """)
        self.conn.commit()

    def save_episode(self, session_id: str, task: str, result: str, tools_used: list) -> str:
        ep_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO episodes VALUES (?,?,?,?,?,?)",
            (ep_id, session_id, task, result, json.dumps(tools_used), now)
        )
        self.conn.commit()
        if self.episodes_col:
            try:
                self.episodes_col.add(
                    documents=[f"Task: {task}\nResult: {result}"],
                    ids=[ep_id],
                    metadatas=[{"session_id": session_id, "created_at": now}]
                )
            except Exception:
                pass
        return ep_id

    def search_episodes(self, query: str, k: int = 5) -> list:
        if self.episodes_col:
            try:
                res = self.episodes_col.query(query_texts=[query], n_results=min(k, 10))
                docs = res.get("documents", [[]])[0]
                metas = res.get("metadatas", [[]])[0]
                return [{"content": d, "meta": m} for d, m in zip(docs, metas)]
            except Exception:
                pass
        cur = self.conn.cursor()
        cur.execute(
            "SELECT task, result, created_at FROM episodes WHERE task LIKE ? OR result LIKE ? ORDER BY created_at DESC LIMIT ?",
            (f"%{query}%", f"%{query}%", k)
        )
        rows = cur.fetchall()
        return [{"content": f"Task: {r[0]}\nResult: {r[1]}", "meta": {"created_at": r[2]}} for r in rows]

    def get_recent_episodes(self, limit: int = 20) -> list:
        cur = self.conn.cursor()
        cur.execute(
            "SELECT id, session_id, task, result, tools_used, created_at FROM episodes ORDER BY created_at DESC LIMIT ?",
            (limit,)
        )
        rows = cur.fetchall()
        return [
            {"id": r[0], "session_id": r[1], "task": r[2],
             "result": r[3], "tools_used": json.loads(r[4] or "[]"), "created_at": r[5]}
            for r in rows
        ]

    def set_fact(self, key: str, value: str):
        now = datetime.now().isoformat()
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO facts (id,key,value,updated_at) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at",
            (str(uuid.uuid4()), key, value, now)
        )
        self.conn.commit()

    def get_fact(self, key: str) -> Optional[str]:
        cur = self.conn.cursor()
        cur.execute("SELECT value FROM facts WHERE key=?", (key,))
        row = cur.fetchone()
        return row[0] if row else None

    def get_all_facts(self) -> list:
        cur = self.conn.cursor()
        cur.execute("SELECT key, value, updated_at FROM facts ORDER BY updated_at DESC")
        return [{"key": r[0], "value": r[1], "updated_at": r[2]} for r in cur.fetchall()]

    def save_procedure(self, name: str, steps: list):
        cur = self.conn.cursor()
        cur.execute(
            "INSERT INTO procedures (id,name,steps,created_at) VALUES (?,?,?,?)",
            (str(uuid.uuid4()), name, json.dumps(steps), datetime.now().isoformat())
        )
        self.conn.commit()

    def get_procedures(self) -> list:
        cur = self.conn.cursor()
        cur.execute("SELECT id,name,steps,success_count,created_at FROM procedures ORDER BY success_count DESC")
        return [
            {"id": r[0], "name": r[1], "steps": json.loads(r[2]), "success_count": r[3], "created_at": r[4]}
            for r in cur.fetchall()
        ]

    def build_memory_context(self, task: str) -> str:
        episodes = self.search_episodes(task, k=3)
        facts = self.get_all_facts()[:5]
        context = ""
        if facts:
            context += "## Known facts about the user:\n"
            for f in facts:
                context += f"- {f['key']}: {f['value']}\n"
        if episodes:
            context += "\n## Relevant past episodes:\n"
            for ep in episodes:
                context += f"- {ep['content'][:200]}\n"
        return context
